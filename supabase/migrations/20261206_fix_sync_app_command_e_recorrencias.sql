BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint
             WHERE conname = 'domain_events_actor_id_fkey'
               AND conrelid = 'public.domain_events'::regclass
               AND confrelid = 'public.profiles'::regclass) THEN
    ALTER TABLE public.domain_events DROP CONSTRAINT domain_events_actor_id_fkey;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
                 WHERE conname = 'domain_events_actor_id_fkey'
                   AND conrelid = 'public.domain_events'::regclass) THEN
    ALTER TABLE public.domain_events
      ADD CONSTRAINT domain_events_actor_id_fkey
      FOREIGN KEY (actor_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_constraint
             WHERE conname = 'domain_events_target_aluno_id_fkey'
               AND conrelid = 'public.domain_events'::regclass
               AND confrelid = 'public.profiles'::regclass) THEN
    ALTER TABLE public.domain_events DROP CONSTRAINT domain_events_target_aluno_id_fkey;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
                 WHERE conname = 'domain_events_target_aluno_id_fkey'
                   AND conrelid = 'public.domain_events'::regclass) THEN
    ALTER TABLE public.domain_events
      ADD CONSTRAINT domain_events_target_aluno_id_fkey
      FOREIGN KEY (target_aluno_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.prevent_domain_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
    IF (TG_OP = 'DELETE') THEN
        IF pg_trigger_depth() > 1
           OR current_setting('request.jwt.claim.role', true) = 'service_role' THEN
            RETURN OLD;
        END IF;
        RAISE EXCEPTION 'Acesso negado (LGPD): Eventos de domínio não podem ser deletados pelo cliente.';
    END IF;

    IF (TG_OP = 'UPDATE') THEN
        IF (current_setting('request.jwt.claim.role', true) = 'service_role') THEN
            IF (NEW.id != OLD.id OR NEW.event_type != OLD.event_type OR NEW.payload != OLD.payload OR NEW.actor_id != OLD.actor_id) THEN
                 RAISE EXCEPTION 'Acesso negado: O Core do evento é imutável. Apenas ingestion_status pode ser atualizado pelo worker.';
            END IF;
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Acesso negado: Eventos de domínio são estritamente imutáveis (Append-Only).';
    END IF;

    RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.registrar_domain_event(
    p_command_id uuid,
    p_event_type text,
    p_aggregate_type text,
    p_aggregate_id uuid,
    p_actor_id uuid,
    p_target_aluno_id uuid,
    p_payload jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_event_id uuid := gen_random_uuid();
    v_seq integer;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('domain_events:' || p_aggregate_type || ':' || p_aggregate_id::text));

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq
    FROM public.domain_events
    WHERE aggregate_type = p_aggregate_type AND aggregate_id = p_aggregate_id;

    INSERT INTO public.domain_events (
        id, event_type, schema_version, aggregate_type, aggregate_id, sequence_number,
        actor_id, target_aluno_id, payload, occurred_at, source_command_id
    ) VALUES (
        v_event_id, p_event_type, 1, p_aggregate_type, p_aggregate_id, v_seq,
        p_actor_id, p_target_aluno_id, COALESCE(p_payload, '{}'::jsonb), now(), p_command_id
    );

    RETURN v_event_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_relatar_dor(p_command_id uuid, p_user_id uuid, p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_intensidade text := p_payload->>'intensidade';
    v_event_id uuid;
BEGIN
    IF v_intensidade IS NULL OR v_intensidade !~ '^\d{1,2}$' OR v_intensidade::int > 10 THEN
        RETURN jsonb_build_object('success', false, 'command_id', p_command_id,
            'error_type', 'PERMANENT', 'error_message', 'Intensidade da dor deve ser de 0 a 10.');
    END IF;

    v_event_id := public.registrar_domain_event(
        p_command_id, 'CMD_ALUNO_RELATAR_DOR', 'aluno', p_user_id,
        p_user_id, p_user_id, p_payload
    );

    RETURN jsonb_build_object('success', true, 'command_id', p_command_id, 'event_id', v_event_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_aprovar_sugestao(p_command_id uuid, p_user_id uuid, p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_suggestion_id uuid;
    v_status text;
    v_insight_id uuid;
    v_personal_id uuid;
    v_aluno_id uuid;
    v_event_id uuid;
BEGIN
    BEGIN
        v_suggestion_id := (p_payload->>'suggestion_id')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
        v_suggestion_id := NULL;
    END;

    SELECT s.status, s.insight_id, i.personal_id, i.aluno_id
      INTO v_status, v_insight_id, v_personal_id, v_aluno_id
    FROM public.ai_suggestions s
    JOIN public.insights i ON i.id = s.insight_id
    WHERE s.id = v_suggestion_id;

    IF NOT FOUND OR v_personal_id IS DISTINCT FROM p_user_id THEN
        RETURN jsonb_build_object('success', false, 'command_id', p_command_id,
            'error_type', 'PERMANENT', 'error_message', 'Sugestão não encontrada ou acesso negado.');
    END IF;

    IF v_status = 'APPROVED' THEN
        RETURN jsonb_build_object('success', true, 'command_id', p_command_id, 'message', 'Sugestão já estava aprovada.');
    END IF;

    UPDATE public.ai_suggestions SET status = 'APPROVED' WHERE id = v_suggestion_id;
    UPDATE public.insights SET is_resolved = true WHERE id = v_insight_id;

    v_event_id := public.registrar_domain_event(
        p_command_id, 'CMD_PERSONAL_APROVAR_SUGESTAO', 'ai_suggestion', v_suggestion_id,
        p_user_id, v_aluno_id, p_payload
    );

    RETURN jsonb_build_object('success', true, 'command_id', p_command_id, 'event_id', v_event_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_app_command(p_command jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_command_id uuid;
    v_type text := p_command->>'type';
    v_payload jsonb := COALESCE(p_command->'payload', '{}'::jsonb);
    v_user_id uuid := auth.uid();
    v_result jsonb;
BEGIN
    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error_type', 'PERMANENT', 'error_message', 'Usuário não autenticado.');
    END IF;

    BEGIN
        v_command_id := (p_command->>'command_id')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
        v_command_id := NULL;
    END;
    IF v_command_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error_type', 'PERMANENT', 'error_message', 'command_id inválido.');
    END IF;

    IF EXISTS (SELECT 1 FROM public.domain_events WHERE source_command_id = v_command_id) THEN
        RETURN jsonb_build_object('success', true, 'command_id', v_command_id, 'message', 'Idempotência.');
    END IF;

    BEGIN
        IF v_type = 'CMD_ALUNO_RELATAR_DOR' THEN
            v_result := public.handle_relatar_dor(v_command_id, v_user_id, v_payload);
        ELSIF v_type = 'CMD_PERSONAL_APROVAR_SUGESTAO' THEN
            v_result := public.handle_aprovar_sugestao(v_command_id, v_user_id, v_payload);
        ELSE
            RETURN jsonb_build_object('success', false, 'command_id', v_command_id,
                'error_type', 'PERMANENT', 'error_message', 'Comando desconhecido: ' || COALESCE(v_type, 'null'));
        END IF;
    EXCEPTION
        WHEN unique_violation THEN
            RETURN jsonb_build_object('success', true, 'command_id', v_command_id, 'message', 'Idempotência.');
        WHEN OTHERS THEN
            RETURN jsonb_build_object('success', false, 'command_id', v_command_id,
                'error_type', 'TRANSIENT', 'error_message', 'Falha ao processar o comando. Nova tentativa em breve.');
    END;

    RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trigger_event_consumer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_aluno_id uuid;
    v_personal_id uuid;
    v_intensidade int;
BEGIN
    IF NEW.event_type = 'CMD_ALUNO_RELATAR_DOR' THEN
        v_aluno_id := NEW.actor_id;
        v_intensidade := CASE WHEN (NEW.payload->>'intensidade') ~ '^\d{1,2}$'
                              THEN (NEW.payload->>'intensidade')::int END;

        SELECT c.personal_id INTO v_personal_id
        FROM public.conexoes c
        WHERE c.usuario_id = v_aluno_id
          AND c.status = 'aluno_ativo'
        ORDER BY c.atualizado_em DESC NULLS LAST
        LIMIT 1;

        IF v_personal_id IS NOT NULL THEN
            INSERT INTO public.insights (personal_id, aluno_id, type, priority, exercise_name, pain_location, pain_intensity)
            VALUES (
                v_personal_id, v_aluno_id, 'DOR_RELATADA',
                CASE
                    WHEN v_intensidade >= 7 THEN 'CRITICA'
                    WHEN v_intensidade >= 5 THEN 'ALTA'
                    ELSE 'MEDIA'
                END,
                NEW.payload->>'exercise_name', NEW.payload->>'local_dor', v_intensidade
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.registrar_domain_event(uuid,text,text,uuid,uuid,uuid,jsonb) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.registrar_domain_event(uuid,text,text,uuid,uuid,uuid,jsonb) TO service_role;

REVOKE EXECUTE ON FUNCTION public.handle_relatar_dor(uuid,uuid,jsonb)      FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_aprovar_sugestao(uuid,uuid,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trigger_event_consumer()                 FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_domain_event_mutation()          FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.handle_relatar_dor(uuid,uuid,jsonb)      TO service_role;
GRANT  EXECUTE ON FUNCTION public.handle_aprovar_sugestao(uuid,uuid,jsonb) TO service_role;

REVOKE EXECUTE ON FUNCTION public.sync_app_command(jsonb) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.sync_app_command(jsonb) TO authenticated, service_role;

DROP POLICY IF EXISTS "Usuarios inserem seus proprios eventos" ON public.domain_events;
REVOKE INSERT, UPDATE, DELETE ON public.domain_events FROM anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.processar_recorrencias_financeiras() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.processar_recorrencias_financeiras() TO authenticated, service_role;

COMMIT;
