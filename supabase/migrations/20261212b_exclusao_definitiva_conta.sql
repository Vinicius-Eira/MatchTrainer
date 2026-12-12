ALTER TABLE public.personals
  DROP CONSTRAINT IF EXISTS personals_id_fkey,
  ADD CONSTRAINT personals_id_fkey
    FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.usuarios
  DROP CONSTRAINT IF EXISTS usuarios_id_fkey,
  ADD CONSTRAINT usuarios_id_fkey
    FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.usuarios
  DROP CONSTRAINT IF EXISTS usuarios_personal_id_fkey,
  ADD CONSTRAINT usuarios_personal_id_fkey
    FOREIGN KEY (personal_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.convites_alunos
  DROP CONSTRAINT IF EXISTS convites_alunos_personal_id_fkey,
  ADD CONSTRAINT convites_alunos_personal_id_fkey
    FOREIGN KEY (personal_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.convites_alunos
  DROP CONSTRAINT IF EXISTS convites_alunos_usado_por_fkey,
  ADD CONSTRAINT convites_alunos_usado_por_fkey
    FOREIGN KEY (usado_por) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.feedbacks_app
  DROP CONSTRAINT IF EXISTS feedbacks_app_usuario_id_fkey,
  ADD CONSTRAINT feedbacks_app_usuario_id_fkey
    FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.historico_financeiro_logs
  DROP CONSTRAINT IF EXISTS historico_financeiro_logs_personal_id_fkey,
  ADD CONSTRAINT historico_financeiro_logs_personal_id_fkey
    FOREIGN KEY (personal_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.historico_financeiro_logs
  DROP CONSTRAINT IF EXISTS historico_financeiro_logs_aluno_id_fkey,
  ADD CONSTRAINT historico_financeiro_logs_aluno_id_fkey
    FOREIGN KEY (aluno_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;

ALTER TABLE public.termos_aceitos
  ALTER COLUMN usuario_id DROP NOT NULL;

ALTER TABLE public.termos_aceitos
  DROP CONSTRAINT IF EXISTS termos_aceitos_usuario_id_fkey,
  ADD CONSTRAINT termos_aceitos_usuario_id_fkey
    FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.avaliacoes
  DROP CONSTRAINT IF EXISTS avaliacoes_usuario_id_fkey,
  ADD CONSTRAINT avaliacoes_usuario_id_fkey
    FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;

ALTER TABLE public.ai_import_jobs
  DROP CONSTRAINT IF EXISTS ai_import_jobs_personal_id_fkey,
  ADD CONSTRAINT ai_import_jobs_personal_id_fkey
    FOREIGN KEY (personal_id) REFERENCES public.personals(id) ON DELETE CASCADE;

ALTER TABLE public.messages
  DROP CONSTRAINT IF EXISTS messages_sender_id_fkey,
  ADD CONSTRAINT messages_sender_id_fkey
    FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.training_sessions
  DROP CONSTRAINT IF EXISTS training_sessions_aluno_id_fkey,
  ADD CONSTRAINT training_sessions_aluno_id_fkey
    FOREIGN KEY (aluno_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.training_sessions
  DROP CONSTRAINT IF EXISTS training_sessions_personal_id_fkey,
  ADD CONSTRAINT training_sessions_personal_id_fkey
    FOREIGN KEY (personal_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.workout_sessions
  DROP CONSTRAINT IF EXISTS workout_sessions_workout_id_fkey,
  ADD CONSTRAINT workout_sessions_workout_id_fkey
    FOREIGN KEY (workout_id) REFERENCES public.workouts(id) ON DELETE CASCADE;

ALTER TABLE public.execution_sessions
  DROP CONSTRAINT IF EXISTS execution_sessions_workout_day_id_fkey,
  ADD CONSTRAINT execution_sessions_workout_day_id_fkey
    FOREIGN KEY (workout_day_id) REFERENCES public.workout_days(id) ON DELETE CASCADE;

ALTER TABLE public.execution_sets
  DROP CONSTRAINT IF EXISTS execution_sets_planned_exercise_id_fkey,
  ADD CONSTRAINT execution_sets_planned_exercise_id_fkey
    FOREIGN KEY (planned_exercise_id) REFERENCES public.planned_exercises(id) ON DELETE CASCADE;

CREATE OR REPLACE FUNCTION public.coletar_arquivos_exclusao_conta(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_conexoes_aluno uuid[] := '{}';
  v_refs           text[] := '{}';
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id obrigatorio.';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT c.id), '{}')
    INTO v_conexoes_aluno
    FROM public.conexoes c
   WHERE c.usuario_id = p_user_id;

  SELECT COALESCE(array_agg(DISTINCT val), '{}')
    INTO v_refs
    FROM (
      SELECT u.foto_url AS val FROM public.usuarios u WHERE u.id = p_user_id
      UNION ALL
      SELECT p.foto_url FROM public.personals p WHERE p.id = p_user_id
      UNION ALL
      SELECT p.capa_url FROM public.personals p WHERE p.id = p_user_id
      UNION ALL
      SELECT p.video_pitch FROM public.personals p WHERE p.id = p_user_id
      UNION ALL
      SELECT unnest(COALESCE(p.galeria_fotos, '{}'::text[])) FROM public.personals p WHERE p.id = p_user_id
      UNION ALL
      SELECT pp.imagem_url FROM public.personal_publicacoes pp WHERE pp.personal_id = p_user_id
      UNION ALL
      SELECT cv.storage_path FROM public.personal_cref_verificacoes cv WHERE cv.personal_id = p_user_id
      UNION ALL
      SELECT ae.arquivo_bioimpedancia_url
        FROM public.aluno_evolucao ae
       WHERE ae.user_id = p_user_id
          OR ae.conexao_id = ANY(v_conexoes_aluno)
      UNION ALL
      SELECT pl.documento_original_url FROM public.planos pl WHERE pl.personal_id = p_user_id
      UNION ALL
      SELECT ca.documento_original_url FROM public.convites_alunos ca WHERE ca.personal_id = p_user_id
      UNION ALL
      SELECT ex.video_url FROM public.exercises ex WHERE ex.personal_id = p_user_id
      UNION ALL
      SELECT ex.thumbnail_url FROM public.exercises ex WHERE ex.personal_id = p_user_id
      UNION ALL
      SELECT ex.gif_url FROM public.exercises ex WHERE ex.personal_id = p_user_id
    ) s
   WHERE val IS NOT NULL AND btrim(val) <> '';

  RETURN jsonb_build_object(
    'conexao_ids_aluno', to_jsonb(v_conexoes_aluno),
    'refs', to_jsonb(v_refs)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.executar_exclusao_conta(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_conexoes_aluno    uuid[] := '{}';
  v_conexoes_todas    uuid[] := '{}';
  v_conexoes_personal uuid[] := '{}';
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id obrigatorio.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RETURN jsonb_build_object('ok', true, 'status', 'already_deleted');
  END IF;

  PERFORM set_config('request.jwt.claim.role', 'service_role', true);

  SELECT COALESCE(array_agg(DISTINCT c.id), '{}')
    INTO v_conexoes_aluno
    FROM public.conexoes c
   WHERE c.usuario_id = p_user_id;

  SELECT COALESCE(array_agg(DISTINCT c.id), '{}')
    INTO v_conexoes_personal
    FROM public.conexoes c
   WHERE c.personal_id = p_user_id
     AND c.usuario_id IS DISTINCT FROM p_user_id;

  SELECT COALESCE(array_agg(DISTINCT c.id), '{}')
    INTO v_conexoes_todas
    FROM public.conexoes c
   WHERE c.usuario_id = p_user_id OR c.personal_id = p_user_id;

  UPDATE public.termos_aceitos
     SET concedido = false,
         revogado_em = COALESCE(revogado_em, now()),
         usuario_id = NULL
   WHERE usuario_id = p_user_id;

  INSERT INTO public.termos_aceitos (
    usuario_id, versao_termos, tipo_consentimento, concedido, origem, resumo_finalidade
  ) VALUES (
    NULL, '2.0', 'exclusao_conta', false, 'edge_delete_user_account',
    'Titular solicitou exclusao definitiva da conta e dados associados.'
  );

  UPDATE public.historico_financeiro_logs
     SET personal_id = CASE WHEN personal_id = p_user_id THEN NULL ELSE personal_id END,
         aluno_id = CASE WHEN aluno_id = p_user_id THEN NULL ELSE aluno_id END
   WHERE personal_id = p_user_id OR aluno_id = p_user_id;

  UPDATE public.billing_events
     SET user_id = NULL,
         payload = jsonb_build_object(
           'anonymized', true,
           'event_type', event_type,
           'product_id', product_id
         )
   WHERE user_id = p_user_id::text;

  UPDATE public.avaliacoes
     SET usuario_id = NULL
   WHERE usuario_id = p_user_id;

  UPDATE public.planos
     SET status = 'cancelado',
         documento_original_url = NULL,
         termos_contrato = NULL,
         observacoes = NULL,
         atualizado_em = now()
   WHERE aluno_id = p_user_id OR personal_id = p_user_id;

  UPDATE public.conexoes
     SET status = 'inativo',
         notas = NULL,
         recado_evolucao = NULL,
         feedback_evolucao = NULL,
         atualizado_em = now()
   WHERE usuario_id = p_user_id OR personal_id = p_user_id;

  UPDATE public.subscriptions
     SET status = 'canceled',
         updated_at = now()
   WHERE user_id = p_user_id
     AND status NOT IN ('canceled', 'expired');

  UPDATE public.usuarios
     SET personal_id = NULL
   WHERE personal_id = p_user_id;

  UPDATE public.aluno_evolucao ae
     SET user_id = COALESCE(ae.user_id, c.usuario_id),
         conexao_id = NULL
    FROM public.conexoes c
   WHERE ae.conexao_id = c.id
     AND c.id = ANY(v_conexoes_personal)
     AND c.usuario_id IS NOT NULL;

  DELETE FROM public.personal_cref_verificacoes WHERE personal_id = p_user_id;
  DELETE FROM public.personal_publicacoes WHERE personal_id = p_user_id;
  DELETE FROM public.aluno_evolucao WHERE user_id = p_user_id OR conexao_id = ANY(v_conexoes_aluno);
  DELETE FROM public.anamneses WHERE usuario_id = p_user_id OR personal_id = p_user_id;
  DELETE FROM public.mensagens WHERE remetente_id = p_user_id OR conexao_id = ANY(v_conexoes_todas);
  DELETE FROM public.convites_alunos WHERE personal_id = p_user_id OR usado_por = p_user_id;
  DELETE FROM public.treinos_execucoes_dores WHERE aluno_id = p_user_id;
  DELETE FROM public.treinos_execucoes WHERE user_id = p_user_id OR conexao_id = ANY(v_conexoes_todas);
  DELETE FROM public.treinos_realizados WHERE user_id = p_user_id OR conexao_id = ANY(v_conexoes_todas);
  DELETE FROM public.execution_sessions WHERE student_id = p_user_id;
  DELETE FROM public.training_programs WHERE user_id = p_user_id OR student_id = p_user_id OR personal_id = p_user_id;
  DELETE FROM public.workout_sessions WHERE student_id = p_user_id;
  DELETE FROM public.workouts WHERE user_id = p_user_id OR student_id = p_user_id OR personal_id = p_user_id;
  DELETE FROM public.feedbacks_app WHERE usuario_id = p_user_id;
  DELETE FROM public.match_boosts WHERE personal_id = p_user_id;
  DELETE FROM public.admin_users WHERE user_id = p_user_id;
  DELETE FROM public.domain_events WHERE actor_id = p_user_id OR target_aluno_id = p_user_id;

  DELETE FROM public.exercises ex
   WHERE ex.personal_id = p_user_id
     AND NOT EXISTS (SELECT 1 FROM public.planned_exercises pe WHERE pe.exercise_id = ex.id)
     AND NOT EXISTS (SELECT 1 FROM public.workout_exercises we WHERE we.exercise_id = ex.id)
     AND NOT EXISTS (SELECT 1 FROM public.session_exercises se WHERE se.exercise_id = ex.id)
     AND NOT EXISTS (SELECT 1 FROM public.template_exercises te WHERE te.exercise_id = ex.id);

  UPDATE public.exercises
     SET personal_id = NULL
   WHERE personal_id = p_user_id;

  DELETE FROM public.personals WHERE id = p_user_id;
  DELETE FROM public.usuarios WHERE id = p_user_id;

  RETURN jsonb_build_object('ok', true, 'status', 'cleaned');
END;
$function$;

CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  RAISE EXCEPTION 'Exclusao direta via RPC desativada. Utilize a Edge Function delete-user-account.'
    USING ERRCODE = '42501';
END;
$function$;

REVOKE ALL ON FUNCTION public.delete_user_account() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_user_account() TO service_role;

REVOKE ALL ON FUNCTION public.coletar_arquivos_exclusao_conta(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.coletar_arquivos_exclusao_conta(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.executar_exclusao_conta(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.executar_exclusao_conta(uuid) TO service_role;
