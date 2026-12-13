-- Fase 3 (Auditoria Forense 2026-12-05) · B7 · Créditos de IA: trial de 14 dias e estornos
-- Idempotente: CREATE OR REPLACE + REVOKE/GRANT.
--
-- Problemas corrigidos:
--  1. reserve_ai_credits ignorava trial_ends_at: trial vencido continuava com cota do plano pago.
--  2. Personal em trial recebia a cota cheia do plano (100/350); passa a ter 20 créditos no trial.
--  3. Estornos (delta > 0) eram ignorados no saldo: a IA falhava, o estorno era gravado,
--     mas o crédito continuava "gasto".
--  4. Aluno com "Elite Gift" (personal Elite) recebia 15 créditos na UI e 0 na reserva.
--  5. SEGURANÇA: reserve/refund estavam liberadas para anon/authenticated com p_user_id livre.
--     Com o estorno passando a contar no saldo, qualquer cliente poderia gerar créditos.
--     Agora só service_role (Edge Functions via _shared/ai-credits.ts) executa.
--  6. Estorno idempotente e amarrado ao consumo original (mesmo request_id): no máximo
--     1 estorno por consumo e nunca maior que o valor consumido.

-- ---------------------------------------------------------------------------
-- Fonte única da cota mensal de IA (usada por reserve_ai_credits e get_my_entitlements)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ai_cota_mensal(p_user_id uuid, p_role text)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_sub record;
BEGIN
  SELECT s.plan_code, COALESCE(s.is_trial, false) AS is_trial
    INTO v_sub
    FROM public.subscriptions s
   WHERE s.user_id = p_user_id
     AND s.status IN ('active', 'grace_period')
     -- (a) trial vencido não conta, mesmo antes de ser marcado como expirado
     AND NOT (COALESCE(s.is_trial, false) AND s.trial_ends_at IS NOT NULL AND s.trial_ends_at < now())
   ORDER BY s.updated_at DESC NULLS LAST
   LIMIT 1;

  IF FOUND THEN
    -- (b) trial de 14 dias do personal: cota fixa de 20 créditos
    IF v_sub.is_trial AND v_sub.plan_code LIKE 'personal\_%' THEN
      RETURN 20;
    END IF;

    RETURN CASE v_sub.plan_code
      WHEN 'personal_elite' THEN 350
      WHEN 'personal_pro'   THEN 100
      WHEN 'personal_free'  THEN 10
      WHEN 'aluno_pro'      THEN 15
      ELSE CASE WHEN p_role = 'personal' THEN 10 ELSE 0 END
    END;
  END IF;

  IF p_role = 'personal' THEN
    RETURN 10;
  END IF;

  -- Aluno grátis vinculado a personal Elite ativo ganha Aluno Pro (Elite Gift)
  IF EXISTS (
    SELECT 1
      FROM public.conexoes c
      JOIN public.subscriptions s ON s.user_id = c.personal_id
     WHERE c.usuario_id = p_user_id
       AND c.status = 'aluno_ativo'
       AND s.plan_code = 'personal_elite'
       AND s.status IN ('active', 'grace_period')
  ) THEN
    RETURN 15;
  END IF;

  RETURN 0;
END;
$function$;

-- ---------------------------------------------------------------------------
-- Saldo do mês = cota + consumos (delta < 0) + estornos (delta > 0).
-- LEAST(0, ...) garante que estornos nunca levem o saldo acima da cota do mês.
-- ---------------------------------------------------------------------------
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
     AND l.created_at >= date_trunc('month', now());
$function$;

-- ---------------------------------------------------------------------------
-- reserve_ai_credits (mesma assinatura e mesmo formato de retorno)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_ai_credits(
  p_user_id uuid,
  p_role text,
  p_operation text,
  p_cost integer DEFAULT 1,
  p_request_id text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_cost        integer := GREATEST(1, COALESCE(p_cost, 1));
  v_monthly     integer;
  v_remaining   integer;
  v_daily_count integer;
  v_daily_limit integer := 20;
  v_new_balance integer;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'CREDITOS_INSUFICIENTES', 'remaining', 0);
  END IF;

  -- Serializa reservas/estornos do mesmo usuário (evita duas chamadas simultâneas gastarem o mesmo saldo)
  PERFORM pg_advisory_xact_lock(hashtextextended('ai_credits:' || p_user_id::text, 0));

  -- (a) Trial vencido é expirado no próprio servidor
  UPDATE public.subscriptions
     SET status = 'expired', updated_at = now()
   WHERE user_id = p_user_id
     AND status = 'active'
     AND is_trial = true
     AND trial_ends_at IS NOT NULL
     AND trial_ends_at < now();

  -- (b) Cota do mês (20 no trial do personal)
  v_monthly := public.ai_cota_mensal(p_user_id, p_role);

  -- (c) Saldo considerando consumos e estornos
  v_remaining := public.ai_saldo_mensal(p_user_id, v_monthly);

  IF v_remaining < v_cost THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'CREDITOS_INSUFICIENTES', 'remaining', v_remaining);
  END IF;

  -- Limite diário conta usos líquidos (uso estornado não conta)
  SELECT GREATEST(
           0,
           COUNT(*) FILTER (WHERE delta < 0) - COUNT(*) FILTER (WHERE delta > 0)
         )::int
    INTO v_daily_count
    FROM public.ai_credits_ledger
   WHERE user_id = p_user_id
     AND created_at >= date_trunc('day', now());

  IF v_daily_count >= v_daily_limit THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'LIMITE_DIARIO_ATINGIDO', 'remaining', v_remaining);
  END IF;

  v_new_balance := v_remaining - v_cost;

  INSERT INTO public.ai_credits_ledger (user_id, operation, delta, balance_after, request_id, metadata)
  VALUES (
    p_user_id,
    p_operation,
    -v_cost,
    v_new_balance,
    COALESCE(p_request_id, gen_random_uuid()::text),
    jsonb_build_object('role', p_role, 'cota_mensal', v_monthly)
  );

  RETURN jsonb_build_object('allowed', true, 'remaining', v_new_balance, 'monthly', v_monthly);
END;
$function$;

-- ---------------------------------------------------------------------------
-- refund_ai_credits (mesma assinatura; RETURNS void mantido)
-- Só estorna um consumo real do mesmo request_id, uma única vez e no valor consumido.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refund_ai_credits(
  p_user_id uuid,
  p_operation text,
  p_cost integer DEFAULT 1,
  p_request_id text DEFAULT NULL::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_consumido integer;
  v_role      text;
  v_monthly   integer;
  v_saldo     integer;
BEGIN
  IF p_user_id IS NULL OR p_request_id IS NULL THEN
    RETURN; -- sem request_id não há como provar o consumo original
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('ai_credits:' || p_user_id::text, 0));

  SELECT ABS(delta), metadata->>'role'
    INTO v_consumido, v_role
    FROM public.ai_credits_ledger
   WHERE user_id = p_user_id
     AND request_id = p_request_id
     AND delta < 0
   ORDER BY created_at
   LIMIT 1;

  IF NOT FOUND THEN
    RETURN; -- nada consumido com esse request_id
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.ai_credits_ledger
     WHERE user_id = p_user_id
       AND request_id = p_request_id
       AND delta > 0
  ) THEN
    RETURN; -- já estornado (idempotente)
  END IF;

  v_monthly := public.ai_cota_mensal(p_user_id, COALESCE(v_role, 'aluno'));
  v_saldo := LEAST(v_monthly, public.ai_saldo_mensal(p_user_id, v_monthly) + v_consumido);

  INSERT INTO public.ai_credits_ledger (user_id, operation, delta, balance_after, request_id, metadata)
  VALUES (
    p_user_id,
    p_operation || '_refund',
    v_consumido,
    v_saldo,
    p_request_id,
    jsonb_build_object('type', 'refund')
  );
END;
$function$;

-- ---------------------------------------------------------------------------
-- Permissões: só o servidor (service_role) mexe em créditos
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.ai_cota_mensal(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_saldo_mensal(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reserve_ai_credits(uuid, text, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_ai_credits(uuid, text, integer, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.ai_cota_mensal(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_saldo_mensal(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.reserve_ai_credits(uuid, text, text, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_ai_credits(uuid, text, integer, text) TO service_role;

-- ---------------------------------------------------------------------------
-- get_my_entitlements: corpo idêntico ao da Fase 1, trocando apenas o cálculo de
-- ai_credits_monthly / ai_credits_remaining pelas funções acima (UI = servidor).
-- ---------------------------------------------------------------------------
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
   LIMIT 1;

  -- Auto-expirar trial vencido
  IF v_sub IS NOT NULL AND v_sub.is_trial = true
     AND v_sub.trial_ends_at IS NOT NULL AND v_sub.trial_ends_at < now() THEN
    UPDATE subscriptions SET status = 'expired', updated_at = now()
     WHERE id = v_sub.id AND status = 'active';
    v_sub := NULL;
  END IF;

  IF v_sub IS NOT NULL THEN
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
