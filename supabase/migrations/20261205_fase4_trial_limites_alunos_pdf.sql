-- Fase 4 (Auditoria Forense 2026-12-05) · Travas de backend, Trial Degustação 14 dias, limites de alunos e PDF
-- Idempotente: CREATE OR REPLACE, CREATE TABLE/INDEX IF NOT EXISTS, DROP ... IF EXISTS antes de CREATE TRIGGER/POLICY.
--
-- Matriz (fonte única no banco; o PLAN_MATRIX do app espelha estes números só para a simulação do admin):
--   estado   | IA                 | alunos ativos | exportações PDF
--   trial    | 12 no trial todo   | 5             | 5 no trial todo
--   free     | 3 / mês            | 3             | 2 / mês
--   pro      | 80 / mês           | 15            | ilimitado
--   elite    | 250 / mês          | ilimitado     | ilimitado
--   admin    | 250 / mês (*)      | ilimitado     | ilimitado         (*) limite diário de 20 continua valendo
--   aluno    | Aluno Pro ou Elite Gift: 15 / mês · Aluno Grátis: 0  (sem limite de PDF)
--
-- Janela de contagem (IA e PDF): no trial, desde o início do trial; fora dele, o mês corrente,
-- mas nunca antes do fim de um trial já encerrado (quem sai do trial no meio do mês não começa no zero).
--
-- "Alunos ativos" = conexões em aluno_ativo, aguardando_assinatura ou aguardando_aluno (mesma contagem
-- que a tela já mostra em get_my_entitlements). A trava fica em triggers, e não só nas RPCs, porque a
-- policy "Personal gerencia seus leads" (ALL) deixa o app alterar conexoes direto:
--   * convites_alunos (gerar_convite_aluno / reemissão): bloqueia novo convite com as vagas cheias;
--   * conexoes (consumir_convite_aluno, enviar_proposta_match, aceitar_contrato_aluno, edição direta,
--     reativação de inativo): bloqueia toda entrada em um status que ocupa vaga.
-- Admin (admin_users) não tem limite. Chamadas sem auth.uid() (SQL de manutenção) não são travadas.

-- =============================================================================
-- 1. Plano efetivo, estado e admin
-- =============================================================================
CREATE OR REPLACE FUNCTION public.eh_admin(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = p_user_id);
$function$;

-- Assinatura vigente (trial vencido não conta, mesmo antes de ser marcado como expired)
CREATE OR REPLACE FUNCTION public.plano_efetivo(p_user_id uuid)
RETURNS TABLE (plan_code text, is_trial boolean, trial_inicio timestamptz, trial_ends_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT s.plan_code,
         COALESCE(s.is_trial, false),
         CASE WHEN COALESCE(s.is_trial, false)
              THEN COALESCE(s.created_at, s.trial_ends_at - interval '14 days') END,
         s.trial_ends_at
    FROM public.subscriptions s
   WHERE s.user_id = p_user_id
     AND s.status IN ('active', 'grace_period')
     AND NOT (COALESCE(s.is_trial, false) AND s.trial_ends_at IS NOT NULL AND s.trial_ends_at < now())
   ORDER BY s.updated_at DESC NULLS LAST
   LIMIT 1;
$function$;

-- 'trial' | 'free' | 'pro' | 'elite' (personal) · 'free' | 'pro' (aluno)
CREATE OR REPLACE FUNCTION public.plano_estado(p_user_id uuid, p_role text)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_plan  text;
  v_trial boolean := false;
BEGIN
  SELECT pe.plan_code, pe.is_trial INTO v_plan, v_trial FROM public.plano_efetivo(p_user_id) pe;

  IF COALESCE(p_role, 'aluno') = 'personal' THEN
    IF v_plan LIKE 'personal\_%' AND v_trial THEN
      RETURN 'trial';
    END IF;
    RETURN CASE v_plan
      WHEN 'personal_elite' THEN 'elite'
      WHEN 'personal_pro'   THEN 'pro'
      ELSE 'free'
    END;
  END IF;

  IF v_plan = 'aluno_pro' THEN
    RETURN 'pro';
  END IF;

  -- Elite Gift: aluno ativo de personal Elite pagante
  IF EXISTS (
    SELECT 1
      FROM public.conexoes c
      JOIN public.subscriptions s ON s.user_id = c.personal_id
     WHERE c.usuario_id = p_user_id
       AND c.status = 'aluno_ativo'
       AND s.plan_code = 'personal_elite'
       AND s.status IN ('active', 'grace_period')
       AND NOT (COALESCE(s.is_trial, false) AND s.trial_ends_at IS NOT NULL AND s.trial_ends_at < now())
  ) THEN
    RETURN 'pro';
  END IF;

  RETURN 'free';
END;
$function$;

-- Início da janela de contagem de IA e PDF
CREATE OR REPLACE FUNCTION public.cota_janela_inicio(p_user_id uuid)
RETURNS timestamptz
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_trial        boolean := false;
  v_trial_inicio timestamptz;
  v_fim_trial    timestamptz;
BEGIN
  SELECT pe.is_trial, pe.trial_inicio INTO v_trial, v_trial_inicio FROM public.plano_efetivo(p_user_id) pe;

  IF v_trial AND v_trial_inicio IS NOT NULL THEN
    RETURN v_trial_inicio;
  END IF;

  SELECT max(s.trial_ends_at) INTO v_fim_trial
    FROM public.subscriptions s
   WHERE s.user_id = p_user_id
     AND COALESCE(s.is_trial, false)
     AND s.trial_ends_at <= now();

  RETURN GREATEST(date_trunc('month', now()), COALESCE(v_fim_trial, '-infinity'::timestamptz));
END;
$function$;

-- =============================================================================
-- 2. Créditos de IA (mesmas assinaturas da Fase 3; reserve/refund não mudam)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.ai_cota_mensal(p_user_id uuid, p_role text)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_estado text;
BEGIN
  IF public.eh_admin(p_user_id) THEN
    RETURN 250;
  END IF;

  v_estado := public.plano_estado(p_user_id, p_role);

  IF COALESCE(p_role, 'aluno') = 'personal' THEN
    RETURN CASE v_estado
      WHEN 'trial' THEN 12
      WHEN 'pro'   THEN 80
      WHEN 'elite' THEN 250
      ELSE 3
    END;
  END IF;

  RETURN CASE v_estado WHEN 'pro' THEN 15 ELSE 0 END;
END;
$function$;

-- Saldo = cota + consumos/estornos da janela (trial inteiro ou mês corrente)
CREATE OR REPLACE FUNCTION public.ai_saldo_mensal(p_user_id uuid, p_cota integer)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT GREATEST(
           0,
           p_cota + LEAST(0, COALESCE(SUM(l.delta), 0))
         )::int
    FROM public.ai_credits_ledger l
   WHERE l.user_id = p_user_id
     AND l.created_at >= public.cota_janela_inicio(p_user_id);
$function$;

-- =============================================================================
-- 3. Limite de alunos ativos
-- =============================================================================
CREATE OR REPLACE FUNCTION public.limite_alunos_personal(p_personal_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF public.eh_admin(p_personal_id) THEN
    RETURN NULL; -- ilimitado
  END IF;

  RETURN CASE public.plano_estado(p_personal_id, 'personal')
    WHEN 'trial' THEN 5
    WHEN 'free'  THEN 3
    WHEN 'pro'   THEN 15
    ELSE NULL -- elite: ilimitado
  END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.personal_vagas_ocupadas(p_personal_id uuid, p_ignorar_conexao uuid DEFAULT NULL)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COUNT(*)::int
    FROM public.conexoes
   WHERE personal_id = p_personal_id
     AND status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno')
     AND (p_ignorar_conexao IS NULL OR id <> p_ignorar_conexao);
$function$;

-- Lança LIMITE_ALUNOS (HINT) se o personal não tiver vaga
CREATE OR REPLACE FUNCTION public.garantir_vaga_aluno(p_personal_id uuid, p_ignorar_conexao uuid DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_max    integer;
  v_estado text;
  v_nome   text;
BEGIN
  v_max := public.limite_alunos_personal(p_personal_id);
  IF v_max IS NULL THEN
    RETURN;
  END IF;

  -- Serializa duas ativações simultâneas do mesmo personal
  PERFORM pg_advisory_xact_lock(hashtextextended('vagas_alunos:' || p_personal_id::text, 0));

  IF public.personal_vagas_ocupadas(p_personal_id, p_ignorar_conexao) >= v_max THEN
    v_estado := public.plano_estado(p_personal_id, 'personal');
    v_nome := CASE v_estado WHEN 'trial' THEN 'Trial' WHEN 'pro' THEN 'Pro' ELSE 'Grátis' END;

    IF auth.uid() = p_personal_id THEN
      RAISE EXCEPTION USING
        MESSAGE = format('Seu plano %s permite até %s alunos ativos. Faça upgrade para adicionar novos alunos.', v_nome, v_max),
        HINT = 'LIMITE_ALUNOS',
        ERRCODE = 'P0001';
    ELSE
      RAISE EXCEPTION USING
        MESSAGE = 'Este Personal Trainer atingiu o limite de alunos do plano atual e não pode aceitar novos alunos agora.',
        HINT = 'LIMITE_ALUNOS',
        ERRCODE = 'P0001';
    END IF;
  END IF;
END;
$function$;

-- Trava em conexoes: entrar em um status que ocupa vaga
CREATE OR REPLACE FUNCTION public.trg_conexoes_limite_alunos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NEW.personal_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno')
     AND (
       TG_OP = 'INSERT'
       OR OLD.status IS NULL
       OR OLD.status NOT IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno')
       OR OLD.personal_id IS DISTINCT FROM NEW.personal_id
     ) THEN
    PERFORM public.garantir_vaga_aluno(NEW.personal_id, NEW.id);
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_conexoes_limite_alunos ON public.conexoes;
CREATE TRIGGER trg_conexoes_limite_alunos
  BEFORE INSERT OR UPDATE OF status, personal_id ON public.conexoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_conexoes_limite_alunos();

-- Trava em convites_alunos: não gerar/reabrir convite com as vagas cheias
CREATE OR REPLACE FUNCTION public.trg_convites_limite_alunos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NEW.personal_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'pendente'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'pendente') THEN
    PERFORM public.garantir_vaga_aluno(NEW.personal_id, NULL);
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_convites_limite_alunos ON public.convites_alunos;
CREATE TRIGGER trg_convites_limite_alunos
  BEFORE INSERT OR UPDATE OF status ON public.convites_alunos
  FOR EACH ROW EXECUTE FUNCTION public.trg_convites_limite_alunos();

-- =============================================================================
-- 4. Exportações de PDF (financeiro e avaliação física)
--    Cadastro e visualização de Bioimpedância, Adipometria e Perimetria seguem livres:
--    só a geração/compartilhamento do PDF consome cota.
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.pdf_exportacoes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo          text NOT NULL CHECK (tipo IN ('financeiro', 'avaliacao_fisica')),
  referencia_id uuid,
  plano_estado  text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pdf_exportacoes_user_created_idx
  ON public.pdf_exportacoes (user_id, created_at DESC);

ALTER TABLE public.pdf_exportacoes ENABLE ROW LEVEL SECURITY;

-- Leitura do próprio histórico; escrita só pela RPC (sem policy de INSERT/UPDATE/DELETE)
DROP POLICY IF EXISTS "Usuario ve suas exportacoes de PDF" ON public.pdf_exportacoes;
CREATE POLICY "Usuario ve suas exportacoes de PDF"
  ON public.pdf_exportacoes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.pdf_exportacoes FROM anon, authenticated;

-- Cota de PDF na janela (NULL = ilimitado). Só personal tem limite.
CREATE OR REPLACE FUNCTION public.pdf_cota(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF public.eh_admin(p_user_id) OR NOT EXISTS (SELECT 1 FROM public.personals WHERE id = p_user_id) THEN
    RETURN NULL;
  END IF;

  RETURN CASE public.plano_estado(p_user_id, 'personal')
    WHEN 'trial' THEN 5
    WHEN 'free'  THEN 2
    ELSE NULL -- pro/elite: ilimitado
  END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.pdf_exportacoes_usadas(p_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COUNT(*)::int
    FROM public.pdf_exportacoes
   WHERE user_id = p_user_id
     AND created_at >= public.cota_janela_inicio(p_user_id);
$function$;

-- RPC chamada pelo app ANTES de gerar o PDF. Valida e já contabiliza.
CREATE OR REPLACE FUNCTION public.registrar_exportacao_pdf(p_tipo text, p_referencia_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid    uuid := auth.uid();
  v_tipo   text := lower(trim(COALESCE(p_tipo, '')));
  v_cota   integer;
  v_usadas integer;
  v_estado text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'remaining', 0, 'reason', 'NAO_AUTENTICADO');
  END IF;

  IF v_tipo NOT IN ('financeiro', 'avaliacao_fisica') THEN
    RETURN jsonb_build_object('allowed', false, 'remaining', NULL, 'reason', 'TIPO_INVALIDO');
  END IF;

  -- Serializa exportações simultâneas do mesmo usuário
  PERFORM pg_advisory_xact_lock(hashtextextended('pdf_export:' || v_uid::text, 0));

  -- Trial vencido é expirado no próprio servidor (mesma regra da IA)
  UPDATE public.subscriptions
     SET status = 'expired', updated_at = now()
   WHERE user_id = v_uid
     AND status = 'active'
     AND is_trial = true
     AND trial_ends_at IS NOT NULL
     AND trial_ends_at < now();

  v_estado := public.plano_estado(v_uid, 'personal');
  v_cota := public.pdf_cota(v_uid);

  IF v_cota IS NOT NULL THEN
    v_usadas := public.pdf_exportacoes_usadas(v_uid);
    IF v_usadas >= v_cota THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'remaining', 0,
        'reason', CASE WHEN v_estado = 'trial' THEN 'LIMITE_PDF_TRIAL' ELSE 'LIMITE_PDF_MENSAL' END
      );
    END IF;
  END IF;

  INSERT INTO public.pdf_exportacoes (user_id, tipo, referencia_id, plano_estado)
  VALUES (v_uid, v_tipo, p_referencia_id, CASE WHEN v_cota IS NULL AND public.eh_admin(v_uid) THEN 'admin' ELSE v_estado END);

  RETURN jsonb_build_object(
    'allowed', true,
    'remaining', CASE WHEN v_cota IS NULL THEN NULL ELSE v_cota - v_usadas - 1 END
  );
END;
$function$;

-- =============================================================================
-- 5. Boost: bloqueado no trial (recurso pago)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.activate_boost()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id    uuid;
  v_plan_code  text;
  v_is_trial   boolean := false;
  v_has_active boolean;
  v_boosts_mes integer;
  v_max_boosts integer;
  v_expires    timestamptz;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_AUTHENTICATED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM personals WHERE id = v_user_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_PERSONAL');
  END IF;

  SELECT pe.plan_code, pe.is_trial INTO v_plan_code, v_is_trial FROM public.plano_efetivo(v_user_id) pe;

  IF v_is_trial THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'PLAN_NOT_ELIGIBLE', 'message', 'O Boost é liberado após assinar o plano Pro ou Elite.');
  END IF;

  IF v_plan_code IS NULL OR v_plan_code NOT IN ('personal_pro', 'personal_elite') THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'PLAN_NOT_ELIGIBLE', 'message', 'Boost disponível para planos Pro e Elite.');
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM match_boosts
     WHERE personal_id = v_user_id AND status = 'active' AND expires_at > now()
  ) INTO v_has_active;

  IF v_has_active THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'BOOST_ALREADY_ACTIVE', 'message', 'Você já tem um Boost ativo.');
  END IF;

  SELECT COUNT(*)::int INTO v_boosts_mes
    FROM match_boosts
   WHERE personal_id = v_user_id
     AND created_at >= date_trunc('month', now());

  IF v_plan_code = 'personal_elite' THEN
    v_max_boosts := 2;
  ELSE
    v_max_boosts := 1;
  END IF;

  IF v_boosts_mes >= v_max_boosts THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'MONTHLY_LIMIT', 'message', 'Limite de Boosts atingido este mês.');
  END IF;

  v_expires := now() + interval '7 days';

  INSERT INTO match_boosts (personal_id, origem, status, expires_at)
  VALUES (v_user_id, CASE WHEN v_plan_code = 'personal_elite' THEN 'plano_elite' ELSE 'compra' END, 'active', v_expires);

  RETURN jsonb_build_object(
    'ok', true,
    'expires_at', v_expires,
    'boosts_restantes', v_max_boosts - v_boosts_mes - 1
  );
END;
$function$;

-- =============================================================================
-- 6. get_my_entitlements: matriz nova + campos do contrato da Fase 4
--    Novos campos: plan_state, pdf_exports_max, pdf_exports_used, pdf_exports_remaining,
--    account_created_at, is_within_48h_welcome. max_alunos passa a ser NULL quando ilimitado.
-- =============================================================================
CREATE OR REPLACE FUNCTION public.get_my_entitlements(p_role text DEFAULT 'aluno'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id        uuid;
  v_role           text;
  v_plan_code      text := null;
  v_plan_name      text := null;
  v_plan_state     text;
  v_is_trial       boolean := false;
  v_trial_ends_at  timestamptz := null;
  v_is_admin       boolean := false;
  v_unlocked_elite boolean := false;
  v_alunos_ativos  integer := 0;
  v_max_alunos     integer := 0;
  v_leads_mes      integer := 0;
  v_max_leads_mes  integer := 0;
  v_boost_ativo    boolean := false;
  v_boost_expires  timestamptz := null;
  v_ai_remaining   integer := 0;
  v_ai_monthly     integer := 0;
  v_pdf_max        integer := null;
  v_pdf_used       integer := 0;
  v_pdf_remaining  integer := null;
  v_criado_em      timestamptz;
  v_features       text[] := '{}';
  v_sub            record;
  v_tem_sub        boolean := false;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('error', 'not_authenticated');
  END IF;

  v_role := COALESCE(NULLIF(p_role, ''), 'aluno');

  IF v_role = 'aluno' THEN
    IF EXISTS (SELECT 1 FROM personals WHERE id = v_user_id) THEN
      v_role := 'personal';
    END IF;
  END IF;

  v_is_admin := public.eh_admin(v_user_id);

  SELECT created_at INTO v_criado_em FROM auth.users WHERE id = v_user_id;

  SELECT * INTO v_sub
    FROM subscriptions
   WHERE user_id = v_user_id
     AND status IN ('active', 'grace_period')
   ORDER BY updated_at DESC NULLS LAST
   LIMIT 1;
  v_tem_sub := FOUND;

  IF v_tem_sub AND v_sub.is_trial = true
     AND v_sub.trial_ends_at IS NOT NULL AND v_sub.trial_ends_at < now() THEN
    UPDATE subscriptions SET status = 'expired', updated_at = now()
     WHERE id = v_sub.id AND status = 'active';
    v_tem_sub := false;
  END IF;

  IF v_tem_sub THEN
    v_plan_code := v_sub.plan_code;
    v_is_trial  := COALESCE(v_sub.is_trial, false);
    v_trial_ends_at := v_sub.trial_ends_at;
  ELSE
    v_plan_code := CASE WHEN v_role = 'personal' THEN 'personal_free' ELSE 'aluno_free' END;
  END IF;

  v_plan_name := CASE v_plan_code
    WHEN 'personal_free'  THEN 'Grátis'
    WHEN 'personal_pro'   THEN 'Pro'
    WHEN 'personal_elite' THEN 'Elite'
    WHEN 'aluno_free'     THEN 'Aluno Grátis'
    WHEN 'aluno_pro'      THEN 'Aluno Pro'
    ELSE 'Grátis'
  END;

  v_plan_state := public.plano_estado(v_user_id, v_role);

  IF v_role = 'personal' THEN
    CASE v_plan_state
      WHEN 'trial' THEN
        v_max_leads_mes := 10;
        v_features := ARRAY[
          'treino_livre_manual','treino_ia','importar_pdf_ia','bioimpedancia_ia',
          'vitrine_redes_sociais','vitrine_fotos_extras'
        ];
      WHEN 'pro' THEN
        v_max_leads_mes := 10;
        v_features := ARRAY[
          'treino_livre_manual','treino_ia','importar_pdf_ia','bioimpedancia_ia',
          'vitrine_pro','vitrine_redes_sociais','vitrine_fotos_extras','vitrine_personalizacao',
          'recebimento_pdf','lembretes_automaticos','elegivel_boost'
        ];
      WHEN 'elite' THEN
        v_max_leads_mes := 999;
        v_features := ARRAY[
          'treino_livre_manual','treino_ia','importar_pdf_ia','bioimpedancia_ia',
          'vitrine_pro','vitrine_redes_sociais','vitrine_fotos_extras','vitrine_personalizacao',
          'recebimento_pdf','lembretes_automaticos','elegivel_boost',
          'congelar_plano','estrategista_ia','estudio_cards','match_boost',
          'video_pitch_vitrine','vitrine_video_pitch','marca_propria_pdf','libera_aluno_pro','smartwatch_sync'
        ];
      ELSE
        v_max_leads_mes := 2;
        v_features := ARRAY['treino_livre_manual'];
    END CASE;

    v_max_alunos := public.limite_alunos_personal(v_user_id); -- NULL = ilimitado
    v_alunos_ativos := public.personal_vagas_ocupadas(v_user_id, NULL);

    SELECT COUNT(*)::int INTO v_leads_mes
      FROM conexoes
     WHERE personal_id = v_user_id
       AND status IN ('pendente', 'em_contato', 'lead', 'aguardando_personal', 'aceito_personal')
       AND criado_em >= date_trunc('month', now());

    SELECT true, expires_at INTO v_boost_ativo, v_boost_expires
      FROM match_boosts
     WHERE personal_id = v_user_id
       AND status = 'active'
       AND expires_at > now()
     ORDER BY expires_at DESC
     LIMIT 1;
    v_boost_ativo := COALESCE(v_boost_ativo, false);

    v_pdf_max := public.pdf_cota(v_user_id);
    v_pdf_used := public.pdf_exportacoes_usadas(v_user_id);
    v_pdf_remaining := CASE WHEN v_pdf_max IS NULL THEN NULL ELSE GREATEST(0, v_pdf_max - v_pdf_used) END;
  ELSE
    v_max_alunos := 0;
    IF v_plan_state = 'pro' THEN
      v_features := ARRAY['treino_ia','importar_pdf_ia','bioimpedancia_ia','smartwatch_sync'];
      IF v_plan_code = 'aluno_free' THEN
        v_unlocked_elite := true;
        v_plan_code := 'aluno_pro';
        v_plan_name := 'Aluno Pro (Elite Gift)';
      END IF;
    ELSE
      v_features := '{}';
    END IF;
  END IF;

  v_ai_monthly   := public.ai_cota_mensal(v_user_id, v_role);
  v_ai_remaining := public.ai_saldo_mensal(v_user_id, v_ai_monthly);

  RETURN jsonb_build_object(
    'role',                       v_role,
    'plan_code',                  v_plan_code,
    'plan_name',                  v_plan_name,
    'plan_state',                 v_plan_state,
    'is_trial',                   v_is_trial,
    'trial_ends_at',              v_trial_ends_at,
    'is_real_admin',              v_is_admin,
    'unlocked_by_personal_elite', v_unlocked_elite,
    'alunos_ativos',              v_alunos_ativos,
    'max_alunos',                 v_max_alunos,
    'leads_mes',                  v_leads_mes,
    'max_leads_mes',              v_max_leads_mes,
    'boost_ativo',                v_boost_ativo,
    'boost_expires_at',           v_boost_expires,
    'ai_credits_remaining',       v_ai_remaining,
    'ai_credits_monthly',         v_ai_monthly,
    'pdf_exports_max',            v_pdf_max,
    'pdf_exports_used',           v_pdf_used,
    'pdf_exports_remaining',      v_pdf_remaining,
    'account_created_at',         v_criado_em,
    'is_within_48h_welcome',      COALESCE(v_criado_em > now() - interval '48 hours', false),
    'features',                   to_jsonb(v_features)
  );
END;
$function$;

-- =============================================================================
-- 7. Permissões
--    Helpers recebem p_user_id livre: fora do alcance do cliente (só funções SECURITY DEFINER os usam).
-- =============================================================================
REVOKE ALL ON FUNCTION public.eh_admin(uuid)                          FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.plano_efetivo(uuid)                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.plano_estado(uuid, text)                FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cota_janela_inicio(uuid)                FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.limite_alunos_personal(uuid)            FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.personal_vagas_ocupadas(uuid, uuid)     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.garantir_vaga_aluno(uuid, uuid)         FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pdf_cota(uuid)                          FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pdf_exportacoes_usadas(uuid)            FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_conexoes_limite_alunos()            FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_convites_limite_alunos()            FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.eh_admin(uuid)                       TO service_role;
GRANT EXECUTE ON FUNCTION public.plano_efetivo(uuid)                  TO service_role;
GRANT EXECUTE ON FUNCTION public.plano_estado(uuid, text)             TO service_role;
GRANT EXECUTE ON FUNCTION public.cota_janela_inicio(uuid)             TO service_role;
GRANT EXECUTE ON FUNCTION public.limite_alunos_personal(uuid)         TO service_role;
GRANT EXECUTE ON FUNCTION public.personal_vagas_ocupadas(uuid, uuid)  TO service_role;
GRANT EXECUTE ON FUNCTION public.pdf_cota(uuid)                       TO service_role;
GRANT EXECUTE ON FUNCTION public.pdf_exportacoes_usadas(uuid)         TO service_role;

-- RPC do app: só usuário logado
REVOKE ALL ON FUNCTION public.registrar_exportacao_pdf(text, uuid)    FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_exportacao_pdf(text, uuid) TO authenticated, service_role;

-- activate_boost e get_my_entitlements dependem de auth.uid(): anon recebe NOT_AUTHENTICATED de qualquer forma,
-- mas não há motivo para expor a anon.
REVOKE ALL ON FUNCTION public.activate_boost()                        FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_boost()                     TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_my_entitlements(text)               FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_entitlements(text)            TO authenticated, service_role;
