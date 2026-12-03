-- =============================================================================
-- MatchTrainer: Script SQL Completo de Monetizacao
-- Projeto: gqrctcdobltjvstpbftb
-- Data: 2026-12-03
-- Idempotente: CREATE TABLE IF NOT EXISTS, CREATE OR REPLACE FUNCTION
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. TABELA: admin_users (controle de admins reais)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text NOT NULL,
  role       text NOT NULL DEFAULT 'admin',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'admin_users' AND policyname = 'admin_users_select_own'
  ) THEN
    CREATE POLICY admin_users_select_own ON public.admin_users
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 2. TABELA: subscriptions (assinaturas RevenueCat / manual)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code           text NOT NULL,
  status              text NOT NULL DEFAULT 'active',
  current_period_end  timestamptz,
  provider            text NOT NULL DEFAULT 'revenuecat',
  provider_product_id text,
  is_trial            boolean NOT NULL DEFAULT false,
  trial_ends_at       timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'subscriptions' AND policyname = 'subscriptions_select_own'
  ) THEN
    CREATE POLICY subscriptions_select_own ON public.subscriptions
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'subscriptions' AND policyname = 'subscriptions_service_all'
  ) THEN
    CREATE POLICY subscriptions_service_all ON public.subscriptions
      FOR ALL USING (auth.role() = 'service_role');
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 3. TABELA: billing_events (log de webhooks RevenueCat)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.billing_events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id     text NOT NULL,
  provider     text NOT NULL DEFAULT 'revenuecat',
  event_type   text NOT NULL,
  user_id      text,
  product_id   text,
  payload      jsonb,
  processed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(event_id, provider)
);

ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'billing_events' AND policyname = 'billing_events_service_all'
  ) THEN
    CREATE POLICY billing_events_service_all ON public.billing_events
      FOR ALL USING (auth.role() = 'service_role');
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 4. TABELA: match_boosts (boost de destaque 7 dias)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.match_boosts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  personal_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  origem      text NOT NULL DEFAULT 'avulso',
  status      text NOT NULL DEFAULT 'active',
  expires_at  timestamptz NOT NULL,
  payment_ref text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.match_boosts ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'match_boosts' AND policyname = 'match_boosts_select_own'
  ) THEN
    CREATE POLICY match_boosts_select_own ON public.match_boosts
      FOR SELECT USING (auth.uid() = personal_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'match_boosts' AND policyname = 'match_boosts_service_all'
  ) THEN
    CREATE POLICY match_boosts_service_all ON public.match_boosts
      FOR ALL USING (auth.role() = 'service_role');
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 5. TABELA: ai_credits_ledger (ledger de creditos de IA)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_credits_ledger (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  operation     text NOT NULL,
  delta         integer NOT NULL,
  balance_after integer NOT NULL DEFAULT 0,
  request_id    text,
  metadata      jsonb,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_credits_user_created
  ON public.ai_credits_ledger(user_id, created_at DESC);

ALTER TABLE public.ai_credits_ledger ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'ai_credits_ledger' AND policyname = 'ai_credits_ledger_select_own'
  ) THEN
    CREATE POLICY ai_credits_ledger_select_own ON public.ai_credits_ledger
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'ai_credits_ledger' AND policyname = 'ai_credits_ledger_service_all'
  ) THEN
    CREATE POLICY ai_credits_ledger_service_all ON public.ai_credits_ledger
      FOR ALL USING (auth.role() = 'service_role');
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 6. TABELA: termos_aceitos (caso nao exista)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.termos_aceitos (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  versao_termos       text NOT NULL DEFAULT '1.0',
  tipo_consentimento  text DEFAULT 'termos_uso',
  concedido           boolean NOT NULL DEFAULT true,
  aceito_em           timestamptz NOT NULL DEFAULT now(),
  revogado_em         timestamptz,
  origem              text,
  resumo_finalidade   text
);

ALTER TABLE public.termos_aceitos ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'termos_aceitos' AND policyname = 'termos_aceitos_select_own'
  ) THEN
    CREATE POLICY termos_aceitos_select_own ON public.termos_aceitos
      FOR SELECT USING (auth.uid() = usuario_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'termos_aceitos' AND policyname = 'termos_aceitos_insert_own'
  ) THEN
    CREATE POLICY termos_aceitos_insert_own ON public.termos_aceitos
      FOR INSERT WITH CHECK (auth.uid() = usuario_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'termos_aceitos' AND policyname = 'termos_aceitos_update_own'
  ) THEN
    CREATE POLICY termos_aceitos_update_own ON public.termos_aceitos
      FOR UPDATE USING (auth.uid() = usuario_id);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 7. RPC: get_my_entitlements(p_role text)
--    Retorna plano, trial, admin, features, creditos IA, boost, limites
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_entitlements(p_role text DEFAULT 'aluno')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  -- Detectar role real se veio vazio: checar tabela personals
  IF v_role = 'aluno' THEN
    IF EXISTS (SELECT 1 FROM personals WHERE id = v_user_id) THEN
      v_role := 'personal';
    END IF;
  END IF;

  -- Admin check
  SELECT true INTO v_is_admin
    FROM admin_users WHERE user_id = v_user_id LIMIT 1;
  v_is_admin := COALESCE(v_is_admin, false);

  -- Buscar subscription ativa
  SELECT * INTO v_sub
    FROM subscriptions
   WHERE user_id = v_user_id
     AND status IN ('active', 'grace_period')
   LIMIT 1;

  IF v_sub IS NOT NULL THEN
    v_plan_code := v_sub.plan_code;
    v_is_trial  := COALESCE(v_sub.is_trial, false);
    v_trial_ends_at := v_sub.trial_ends_at;
  ELSE
    -- Plano free por padrao
    IF v_role = 'personal' THEN
      v_plan_code := 'personal_free';
    ELSE
      v_plan_code := 'aluno_free';
    END IF;
  END IF;

  -- Plan name
  v_plan_name := CASE v_plan_code
    WHEN 'personal_free'  THEN 'Grátis'
    WHEN 'personal_pro'   THEN 'Pro'
    WHEN 'personal_elite' THEN 'Elite'
    WHEN 'aluno_free'     THEN 'Aluno Grátis'
    WHEN 'aluno_pro'      THEN 'Aluno Pro'
    ELSE 'Grátis'
  END;

  -- Limites por plano (personal)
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

    -- Contar alunos ativos
    SELECT COUNT(*)::int INTO v_alunos_ativos
      FROM conexoes
     WHERE personal_id = v_user_id
       AND status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno');

    -- Contar leads do mes atual
    SELECT COUNT(*)::int INTO v_leads_mes
      FROM conexoes
     WHERE personal_id = v_user_id
       AND status IN ('pendente', 'em_contato', 'lead', 'aguardando_personal', 'aceito_personal')
       AND criado_em >= date_trunc('month', now());

    -- Boost ativo
    SELECT true, expires_at INTO v_boost_ativo, v_boost_expires
      FROM match_boosts
     WHERE personal_id = v_user_id
       AND status = 'active'
       AND expires_at > now()
     ORDER BY expires_at DESC
     LIMIT 1;
    v_boost_ativo := COALESCE(v_boost_ativo, false);

  ELSE
    -- Aluno
    CASE v_plan_code
      WHEN 'aluno_free' THEN
        v_ai_monthly := 0;
        v_features := '{}';
      WHEN 'aluno_pro' THEN
        v_ai_monthly := 15;
        v_features := ARRAY['treino_ia','bioimpedancia_ia','smartwatch_sync'];
      ELSE
        v_ai_monthly := 0;
        v_features := '{}';
    END CASE;

    -- Verificar se o personal Elite do aluno libera Aluno Pro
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
        v_features := ARRAY['treino_ia','bioimpedancia_ia','smartwatch_sync'];
      END IF;
    END IF;
  END IF;

  -- Creditos IA restantes no mes
  SELECT GREATEST(0, v_ai_monthly + COALESCE(SUM(delta), 0))::int
    INTO v_ai_remaining
    FROM ai_credits_ledger
   WHERE user_id = v_user_id
     AND created_at >= date_trunc('month', now());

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
$$;

-- ---------------------------------------------------------------------------
-- 8. RPC: reserve_ai_credits (Edge Functions chamam via service_role)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_ai_credits(
  p_user_id    uuid,
  p_role       text,
  p_operation  text,
  p_cost       integer DEFAULT 1,
  p_request_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_monthly     integer;
  v_spent       integer;
  v_remaining   integer;
  v_daily_count integer;
  v_daily_limit integer := 20;
  v_new_balance integer;
BEGIN
  -- Calcular creditos mensais pelo plano
  SELECT CASE
    WHEN s.plan_code = 'personal_elite' THEN 350
    WHEN s.plan_code = 'personal_pro'   THEN 100
    WHEN s.plan_code = 'aluno_pro'      THEN 15
    WHEN s.plan_code = 'personal_free'  THEN 10
    ELSE 0
  END INTO v_monthly
  FROM subscriptions s
  WHERE s.user_id = p_user_id AND s.status IN ('active','grace_period')
  LIMIT 1;

  v_monthly := COALESCE(v_monthly, CASE
    WHEN p_role = 'personal' THEN 10
    ELSE 0
  END);

  -- Total gasto no mes (delta negativo)
  SELECT COALESCE(ABS(SUM(delta)), 0)::int INTO v_spent
    FROM ai_credits_ledger
   WHERE user_id = p_user_id
     AND delta < 0
     AND created_at >= date_trunc('month', now());

  v_remaining := v_monthly - v_spent;

  IF v_remaining < p_cost THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'CREDITOS_INSUFICIENTES', 'remaining', GREATEST(0, v_remaining));
  END IF;

  -- Limite diario (protecao contra abuso)
  SELECT COUNT(*)::int INTO v_daily_count
    FROM ai_credits_ledger
   WHERE user_id = p_user_id
     AND delta < 0
     AND created_at >= date_trunc('day', now());

  IF v_daily_count >= v_daily_limit THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'LIMITE_DIARIO_ATINGIDO', 'remaining', GREATEST(0, v_remaining));
  END IF;

  -- Registrar consumo
  v_new_balance := v_remaining - p_cost;

  INSERT INTO ai_credits_ledger (user_id, operation, delta, balance_after, request_id, metadata)
  VALUES (
    p_user_id,
    p_operation,
    -p_cost,
    v_new_balance,
    COALESCE(p_request_id, gen_random_uuid()::text),
    jsonb_build_object('role', p_role)
  );

  RETURN jsonb_build_object('allowed', true, 'remaining', v_new_balance);
END;
$$;

-- ---------------------------------------------------------------------------
-- 9. RPC: refund_ai_credits (estorno de credito)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refund_ai_credits(
  p_user_id    uuid,
  p_operation  text,
  p_cost       integer DEFAULT 1,
  p_request_id text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_balance integer;
BEGIN
  SELECT COALESCE(balance_after, 0) INTO v_current_balance
    FROM ai_credits_ledger
   WHERE user_id = p_user_id
   ORDER BY created_at DESC
   LIMIT 1;

  v_current_balance := COALESCE(v_current_balance, 0);

  INSERT INTO ai_credits_ledger (user_id, operation, delta, balance_after, request_id, metadata)
  VALUES (
    p_user_id,
    p_operation || '_refund',
    p_cost,
    v_current_balance + p_cost,
    COALESCE(p_request_id, gen_random_uuid()::text),
    jsonb_build_object('type', 'refund')
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- 10. RPC: delete_user_account (exclusao/anonimizacao LGPD)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Nao autenticado';
  END IF;

  -- Anonimizar dados do aluno (tabela usuarios)
  UPDATE usuarios SET
    nome = 'Conta Excluída',
    email = 'deleted_' || v_user_id::text || '@removed.local',
    telefone = NULL,
    foto_url = NULL,
    data_nascimento = NULL,
    peso = NULL,
    altura = NULL,
    cidade = NULL,
    bairro = NULL,
    latitude = NULL,
    longitude = NULL,
    preferencias = '{}'::jsonb,
    genero = NULL
  WHERE id = v_user_id;

  -- Anonimizar dados do personal (tabela personals)
  UPDATE personals SET
    nome = 'Conta Excluída',
    email = 'deleted_' || v_user_id::text || '@removed.local',
    telefone = NULL,
    whatsapp = NULL,
    foto_url = NULL,
    capa_url = NULL,
    headline = NULL,
    descricao = NULL,
    cidade = NULL,
    bairro = NULL,
    latitude = NULL,
    longitude = NULL,
    cref = NULL,
    instagram = NULL,
    tiktok = NULL,
    youtube = NULL
  WHERE id = v_user_id;

  -- Encerrar conexoes ativas
  UPDATE conexoes SET status = 'inativo', atualizado_em = now()
  WHERE (usuario_id = v_user_id OR personal_id = v_user_id)
    AND status NOT IN ('inativo', 'cancelado');

  -- Cancelar planos ativos
  UPDATE planos SET status = 'cancelado'
  WHERE (aluno_id = v_user_id OR personal_id = v_user_id)
    AND status NOT IN ('cancelado');

  -- Cancelar subscription
  UPDATE subscriptions SET status = 'canceled', updated_at = now()
  WHERE user_id = v_user_id AND status NOT IN ('canceled', 'expired');

  -- Revogar consentimentos
  UPDATE termos_aceitos SET concedido = false, revogado_em = now()
  WHERE usuario_id = v_user_id AND concedido = true;

  -- Remover admin se for
  DELETE FROM admin_users WHERE user_id = v_user_id;

  -- Remover boosts
  DELETE FROM match_boosts WHERE personal_id = v_user_id;

  -- Registrar exclusao
  INSERT INTO termos_aceitos (usuario_id, versao_termos, tipo_consentimento, concedido, origem, resumo_finalidade)
  VALUES (v_user_id, '2.0', 'exclusao_conta', false, 'app_excluir_conta', 'Titular solicitou exclusao completa da conta via app.');
END;
$$;

-- ---------------------------------------------------------------------------
-- 11. RPC: get_media_avaliacoes (caso nao exista)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_media_avaliacoes(p_id uuid)
RETURNS numeric
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(AVG(nota)::numeric(3,1), 0)
    FROM avaliacoes
   WHERE personal_id = p_id;
$$;

-- ---------------------------------------------------------------------------
-- 12. INSERT de admin_users (contas admin)
-- ---------------------------------------------------------------------------
INSERT INTO public.admin_users (user_id, email, role)
SELECT au.id, 'vini@gmail.com', 'admin'
  FROM auth.users au
 WHERE au.email = 'vini@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.admin_users (user_id, email, role)
SELECT au.id, 'qui@gmail.com', 'admin'
  FROM auth.users au
 WHERE au.email = 'qui@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- FIM DO SCRIPT
-- ---------------------------------------------------------------------------
