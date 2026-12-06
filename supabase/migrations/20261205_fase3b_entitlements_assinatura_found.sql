-- Fase 3b (Auditoria Forense 2026-12-05) · get_my_entitlements ignorava assinaturas com colunas nulas
-- Bug pré-existente: `IF v_sub IS NOT NULL` só é verdadeiro quando TODAS as colunas do record
-- estão preenchidas. As assinaturas de trial têm provider/current_period_end nulos, então o
-- personal_pro em trial aparecia como personal_free (sem treino_ia, vitrine etc.) e o aluno_pro
-- em trial como aluno_free. A auto-expiração do trial também nunca rodava.
-- Corpo idêntico ao da Fase 3, trocando apenas a detecção da assinatura por FOUND.
-- Idempotente: CREATE OR REPLACE.

CREATE OR REPLACE FUNCTION public.get_my_entitlements(p_role text DEFAULT 'aluno'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id       uuid;
  v_role          text;
  v_plan_code     text := null;
  v_plan_name     text := null;
  v_is_trial      boolean := false;
  v_trial_ends_at timestamptz := null;
  v_is_admin      boolean := false;
  v_unlocked_elite boolean := false;
  v_alunos_ativos integer := 0;
  v_max_alunos    integer := 0;
  v_leads_mes     integer := 0;
  v_max_leads_mes integer := 0;
  v_boost_ativo   boolean := false;
  v_boost_expires timestamptz := null;
  v_ai_remaining  integer := 0;
  v_ai_monthly    integer := 0;
  v_features      text[] := '{}';
  v_sub           record;
  v_tem_sub       boolean := false;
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

  SELECT true INTO v_is_admin
    FROM admin_users WHERE user_id = v_user_id LIMIT 1;
  v_is_admin := COALESCE(v_is_admin, false);

  SELECT * INTO v_sub
    FROM subscriptions
   WHERE user_id = v_user_id
     AND status IN ('active', 'grace_period')
   ORDER BY updated_at DESC NULLS LAST
   LIMIT 1;
  -- FOUND em vez de "v_sub IS NOT NULL": em PL/pgSQL um record só é NOT NULL se TODAS
  -- as colunas estiverem preenchidas; assinaturas com provider/current_period_end nulos
  -- (todas as de trial) eram tratadas como "sem assinatura" e caíam no plano grátis.
  v_tem_sub := FOUND;

  -- Auto-expirar trial vencido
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
    IF v_role = 'personal' THEN
      v_plan_code := 'personal_free';
    ELSE
      v_plan_code := 'aluno_free';
    END IF;
  END IF;

  v_plan_name := CASE v_plan_code
    WHEN 'personal_free'  THEN 'Grátis'
    WHEN 'personal_pro'   THEN 'Pro'
    WHEN 'personal_elite' THEN 'Elite'
    WHEN 'aluno_free'     THEN 'Aluno Grátis'
    WHEN 'aluno_pro'      THEN 'Aluno Pro'
    ELSE 'Grátis'
  END;

  IF v_role = 'personal' THEN
    CASE v_plan_code
      WHEN 'personal_free' THEN
        v_max_alunos := 3; v_max_leads_mes := 2; v_ai_monthly := 10;
        v_features := ARRAY['treino_livre_manual'];
      WHEN 'personal_pro' THEN
        v_max_alunos := 25; v_max_leads_mes := 10; v_ai_monthly := 100;
        v_features := ARRAY[
          'vitrine_pro','recebimento_pdf','lembretes_automaticos',
          'treino_ia','importar_pdf_ia','treino_livre_manual','elegivel_boost'
        ];
      WHEN 'personal_elite' THEN
        v_max_alunos := 999; v_max_leads_mes := 999; v_ai_monthly := 350;
        v_features := ARRAY[
          'vitrine_pro','vitrine_video_pitch','recebimento_pdf','congelar_plano',
          'lembretes_automaticos','treino_ia','importar_pdf_ia','bioimpedancia_ia',
          'marca_propria_pdf','elegivel_boost','libera_aluno_pro','treino_livre_manual',
          'smartwatch_sync'
        ];
      ELSE
        v_max_alunos := 3; v_max_leads_mes := 2; v_ai_monthly := 10;
        v_features := ARRAY['treino_livre_manual'];
    END CASE;

    SELECT COUNT(*)::int INTO v_alunos_ativos
      FROM conexoes
     WHERE personal_id = v_user_id
       AND status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno');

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

  ELSE
    CASE v_plan_code
      WHEN 'aluno_free' THEN
        v_ai_monthly := 0;
        v_features := '{}';
      WHEN 'aluno_pro' THEN
        v_ai_monthly := 15;
        v_features := ARRAY['treino_ia','importar_pdf_ia','bioimpedancia_ia','smartwatch_sync'];
      ELSE
        v_ai_monthly := 0;
        v_features := '{}';
    END CASE;

    IF v_plan_code = 'aluno_free' THEN
      IF EXISTS (
        SELECT 1
          FROM conexoes c
          JOIN subscriptions s ON s.user_id = c.personal_id
         WHERE c.usuario_id = v_user_id
           AND c.status = 'aluno_ativo'
           AND s.plan_code = 'personal_elite'
           AND s.status IN ('active', 'grace_period')
         LIMIT 1
      ) THEN
        v_unlocked_elite := true;
        v_plan_code := 'aluno_pro';
        v_plan_name := 'Aluno Pro (Elite Gift)';
        v_ai_monthly := 15;
        v_features := ARRAY['treino_ia','importar_pdf_ia','bioimpedancia_ia','smartwatch_sync'];
      END IF;
    END IF;
  END IF;

  -- Fase 3: cota e saldo vêm da mesma fonte usada por reserve_ai_credits
  -- (20 créditos no trial do personal, estornos contabilizados, Elite Gift incluído)
  v_ai_monthly   := public.ai_cota_mensal(v_user_id, v_role);
  v_ai_remaining := public.ai_saldo_mensal(v_user_id, v_ai_monthly);

  RETURN jsonb_build_object(
    'role',                    v_role,
    'plan_code',               v_plan_code,
    'plan_name',               v_plan_name,
    'is_trial',                v_is_trial,
    'trial_ends_at',           v_trial_ends_at,
    'is_real_admin',           v_is_admin,
    'unlocked_by_personal_elite', v_unlocked_elite,
    'alunos_ativos',           v_alunos_ativos,
    'max_alunos',              v_max_alunos,
    'leads_mes',               v_leads_mes,
    'max_leads_mes',           v_max_leads_mes,
    'boost_ativo',             v_boost_ativo,
    'boost_expires_at',        v_boost_expires,
    'ai_credits_remaining',    v_ai_remaining,
    'ai_credits_monthly',      v_ai_monthly,
    'features',                to_jsonb(v_features)
  );
END;
$function$;
