-- =============================================================================
-- 20261206_antiabuso_creditos_gratuitos.sql
-- Anti-abuso do bônus gratuito (trial de 14 dias + créditos IA do plano Free).
--
-- Regras:
--   1. E-mail canônico (minúsculo, sem +sufixo; Gmail/Googlemail sem pontos) já visto
--      em outra conta -> a nova conta nasce SEM trial e com 0 créditos no Free.
--   2. Telefone (usuarios/personals) já visto em outra conta -> trial encerrado na hora
--      e 0 créditos no Free.
--   3. Aparelho (device_hash enviado pelo app via RPC registrar_dispositivo): até 2 contas
--      por aparelho recebem bônus; da 3ª em diante -> trial encerrado e 0 créditos no Free.
--   Assinatura paga (provider <> 'trial_auto' ou is_trial = false) NUNCA é tocada.
--   Admins (eh_admin) e contas legadas (isento = true) nunca são bloqueados.
--
-- LGPD: nada em claro. Guardamos só HMAC-SHA256(valor canônico, pepper do Vault).
--   SHA-256 puro de e-mail/telefone é revertível por dicionário (continua dado pessoal);
--   com pepper secreto vira pseudonimização. Base legal: legítimo interesse / prevenção
--   à fraude (LGPD art. 7º, IX). O registro não tem FK para auth.users de propósito:
--   precisa sobreviver à exclusão da conta para cumprir a finalidade (retenção sugerida:
--   24 meses, expurgo por job futuro).
--
-- Idempotente: pode rodar mais de uma vez sem efeito colateral.
-- =============================================================================

-- 0. Pepper secreto no Vault (gerado uma única vez) --------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'antiabuso_hash_pepper') THEN
    PERFORM vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'antiabuso_hash_pepper',
      'Pepper do HMAC-SHA256 anti-abuso (pseudonimização LGPD). Nunca expor ao cliente.'
    );
  END IF;
END
$$;

-- Créditos oficiais (inalterados): Personal Free 3 vagas + 3 créditos/mês, Trial 5 + 12,
-- Pro 20 + 80, Elite ilimitado + 250, Aluno Free 0, Aluno Pro 15.
-- Trial automático de 14 dias agora só para contas Personal (seção 4).
-- get_my_entitlements expõe free_grant_blocked + free_grant_motivo (seção 8).

-- 1. Tabelas ------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_free_grant_registry (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind       text NOT NULL CHECK (kind IN ('email', 'phone', 'device')),
  hash       text NOT NULL CHECK (hash ~ '^[0-9a-f]{64}$'),
  user_id    uuid NOT NULL, -- sem FK: sobrevive à exclusão da conta
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_free_grant_registry_uniq UNIQUE (kind, hash, user_id)
);

CREATE INDEX IF NOT EXISTS ai_free_grant_registry_kind_hash_idx
  ON public.ai_free_grant_registry (kind, hash, created_at);
CREATE INDEX IF NOT EXISTS ai_free_grant_registry_user_idx
  ON public.ai_free_grant_registry (user_id);

COMMENT ON TABLE public.ai_free_grant_registry IS
  'Anti-abuso: HMAC-SHA256 (pepper no Vault) de e-mail canônico, telefone e device_hash. Sem dado em claro. Retenção sugerida 24 meses.';

CREATE TABLE IF NOT EXISTS public.ai_free_grant_status (
  user_id     uuid PRIMARY KEY,
  bloqueado   boolean NOT NULL DEFAULT false,
  isento      boolean NOT NULL DEFAULT false, -- contas legadas e contas de teste liberadas manualmente
  motivo      text CHECK (motivo IN ('email_reutilizado', 'telefone_reutilizado', 'limite_dispositivo')),
  decidido_em timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.ai_free_grant_status IS
  'Anti-abuso: decisão por conta. bloqueado = sem trial automático e 0 créditos IA no Free.';

ALTER TABLE public.ai_free_grant_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_free_grant_status   ENABLE ROW LEVEL SECURITY;
-- Sem policies: só funções SECURITY DEFINER e service_role leem/escrevem.
REVOKE ALL ON TABLE public.ai_free_grant_registry FROM anon, authenticated;
REVOKE ALL ON TABLE public.ai_free_grant_status   FROM anon, authenticated;

-- 2. Canonicalização e hash ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.antiabuso_email_canonico(p_email text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v       text := lower(btrim(COALESCE(p_email, '')));
  v_local text;
  v_dom   text;
BEGIN
  v_dom   := substring(v FROM '@([^@]+)$');
  v_local := substring(v FROM '^(.*)@[^@]+$');
  IF v_dom IS NULL OR v_local IS NULL OR v_local = '' THEN
    RETURN NULL;
  END IF;

  IF v_dom = 'googlemail.com' THEN
    v_dom := 'gmail.com';
  END IF;

  v_local := split_part(v_local, '+', 1);           -- alias +sufixo (Gmail, Outlook, iCloud...)
  IF v_dom = 'gmail.com' THEN
    v_local := replace(v_local, '.', '');           -- Gmail ignora pontos
  END IF;

  IF v_local = '' THEN
    RETURN NULL;
  END IF;
  RETURN v_local || '@' || v_dom;
END;
$$;

CREATE OR REPLACE FUNCTION public.antiabuso_telefone_canonico(p_telefone text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
           WHEN d IS NULL OR length(d) < 10 THEN NULL
           WHEN length(d) IN (10, 11)       THEN '55' || d   -- BR sem DDI
           ELSE d
         END
    FROM (SELECT NULLIF(ltrim(regexp_replace(COALESCE(p_telefone, ''), '\D', '', 'g'), '0'), '') AS d) s;
$$;

CREATE OR REPLACE FUNCTION public.antiabuso_hash(p_valor text)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pepper text;
BEGIN
  IF p_valor IS NULL OR btrim(p_valor) = '' THEN
    RETURN NULL;
  END IF;

  SELECT ds.decrypted_secret INTO v_pepper
    FROM vault.decrypted_secrets ds
   WHERE ds.name = 'antiabuso_hash_pepper'
   LIMIT 1;

  IF v_pepper IS NULL THEN
    RAISE EXCEPTION 'antiabuso: pepper ausente no Vault';
  END IF;

  RETURN encode(extensions.hmac(p_valor, v_pepper, 'sha256'), 'hex');
END;
$$;

-- 3. Núcleo: registrar sinal e bloquear bônus ---------------------------------------
-- Retorna quantas OUTRAS contas registraram o mesmo sinal ANTES desta conta.
-- Comparar com o próprio created_at deixa a chamada idempotente (a 1ª conta nunca
-- "vira" 3ª quando o app chama de novo).
CREATE OR REPLACE FUNCTION public.antiabuso_registrar(p_user_id uuid, p_kind text, p_hash text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_meu        timestamptz;
  v_anteriores integer := 0;
BEGIN
  IF p_user_id IS NULL OR p_hash IS NULL THEN
    RETURN 0;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('antiabuso:' || p_kind || ':' || p_hash, 0));

  INSERT INTO public.ai_free_grant_registry (kind, hash, user_id)
  VALUES (p_kind, p_hash, p_user_id)
  ON CONFLICT ON CONSTRAINT ai_free_grant_registry_uniq DO NOTHING;

  SELECT min(r.created_at) INTO v_meu
    FROM public.ai_free_grant_registry r
   WHERE r.kind = p_kind AND r.hash = p_hash AND r.user_id = p_user_id;

  SELECT count(DISTINCT r.user_id)::int INTO v_anteriores
    FROM public.ai_free_grant_registry r
   WHERE r.kind = p_kind
     AND r.hash = p_hash
     AND r.user_id <> p_user_id
     AND r.created_at < v_meu;

  RETURN v_anteriores;
END;
$$;

CREATE OR REPLACE FUNCTION public.antiabuso_bloquear_bonus(p_user_id uuid, p_motivo text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF p_user_id IS NULL OR public.eh_admin(p_user_id) THEN
    RETURN false;
  END IF;

  IF EXISTS (SELECT 1 FROM public.ai_free_grant_status s WHERE s.user_id = p_user_id AND s.isento) THEN
    RETURN false;
  END IF;

  INSERT INTO public.ai_free_grant_status AS s (user_id, bloqueado, motivo)
  VALUES (p_user_id, true, p_motivo)
  ON CONFLICT (user_id) DO UPDATE
     SET bloqueado   = true,
         motivo      = COALESCE(s.motivo, EXCLUDED.motivo),
         decidido_em = now();

  -- Encerra apenas o trial automático. Assinatura paga nunca é tocada.
  UPDATE public.subscriptions
     SET status             = 'expired',
         trial_ends_at      = now(),
         current_period_end = now(),
         updated_at         = now()
   WHERE user_id = p_user_id
     AND is_trial = true
     AND provider = 'trial_auto'
     AND status IN ('active', 'grace_period');

  RETURN true;
END;
$$;

-- 4. Concessão do trial no cadastro (substitui a versão atual) ----------------------
CREATE OR REPLACE FUNCTION public.create_trial_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_tipo   text;
  v_plan   text;
  v_motivo text := NULL;
BEGIN
  v_tipo := LOWER(COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'tipo'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'role'), ''),
    ''
  ));
  v_plan := 'personal_pro';

  -- Anti-abuso por e-mail canônico (todas as contas entram no registro).
  -- Fail-open: falha aqui nunca impede o cadastro.
  BEGIN
    IF public.antiabuso_registrar(
         NEW.id, 'email',
         public.antiabuso_hash(public.antiabuso_email_canonico(NEW.email))
       ) > 0 THEN
      v_motivo := 'email_reutilizado';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'antiabuso (cadastro %): %', NEW.id, SQLERRM;
    v_motivo := NULL;
  END;

  IF v_motivo IS NOT NULL THEN
    INSERT INTO public.ai_free_grant_status (user_id, bloqueado, motivo)
    VALUES (NEW.id, true, v_motivo)
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW; -- sem trial: conta nasce no Free com 0 créditos
  END IF;

  -- Trial automático de 14 dias SOMENTE para Personal. Aluno nasce no Aluno Free
  -- (0 créditos) e conhece o Aluno Pro pelo paywall do modo autônomo.
  IF v_tipo <> 'personal' THEN
    RETURN NEW;
  END IF;

  BEGIN
    INSERT INTO public.subscriptions (user_id, plan_code, status, is_trial, trial_ends_at, current_period_end, provider)
    VALUES (NEW.id, v_plan, 'active', true, now() + interval '14 days', now() + interval '14 days', 'trial_auto')
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  RETURN NEW;
END;
$$;

-- 5. Telefone (usuarios e personals) -------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_antiabuso_telefone()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_hash text;
BEGIN
  IF NEW.telefone IS NULL
     OR (TG_OP = 'UPDATE' AND NEW.telefone IS NOT DISTINCT FROM OLD.telefone) THEN
    RETURN NEW;
  END IF;

  BEGIN
    v_hash := public.antiabuso_hash(public.antiabuso_telefone_canonico(NEW.telefone));
    IF v_hash IS NOT NULL AND public.antiabuso_registrar(NEW.id, 'phone', v_hash) > 0 THEN
      PERFORM public.antiabuso_bloquear_bonus(NEW.id, 'telefone_reutilizado');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'antiabuso (telefone %): %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_antiabuso_telefone ON public.usuarios;
CREATE TRIGGER trg_antiabuso_telefone
  AFTER INSERT OR UPDATE OF telefone ON public.usuarios
  FOR EACH ROW EXECUTE FUNCTION public.trg_antiabuso_telefone();

DROP TRIGGER IF EXISTS trg_antiabuso_telefone ON public.personals;
CREATE TRIGGER trg_antiabuso_telefone
  AFTER INSERT OR UPDATE OF telefone ON public.personals
  FOR EACH ROW EXECUTE FUNCTION public.trg_antiabuso_telefone();

-- 6. Aparelho: RPC chamada pelo app logo após login/splash ---------------------------
-- p_device_hash = SHA-256 (hex) calculado no app a partir de androidId / idForVendor /
-- UUID persistido no SecureStore. O servidor ainda aplica HMAC com pepper antes de gravar.
CREATE OR REPLACE FUNCTION public.registrar_dispositivo(p_device_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_uid        uuid := auth.uid();
  v_dev        text := lower(btrim(COALESCE(p_device_hash, '')));
  v_anteriores integer;
  v_bloqueado  boolean;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'not_authenticated');
  END IF;
  IF v_dev !~ '^[0-9a-f]{64}$' THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'device_hash_invalido');
  END IF;

  v_anteriores := public.antiabuso_registrar(v_uid, 'device', public.antiabuso_hash(v_dev));

  IF v_anteriores >= 2 THEN -- 3ª conta em diante neste aparelho
    PERFORM public.antiabuso_bloquear_bonus(v_uid, 'limite_dispositivo');
  END IF;

  SELECT s.bloqueado AND NOT s.isento INTO v_bloqueado
    FROM public.ai_free_grant_status s
   WHERE s.user_id = v_uid;

  RETURN jsonb_build_object('ok', true, 'bonus_gratuito_bloqueado', COALESCE(v_bloqueado, false));
END;
$$;

-- 7. Cota mensal: Free bloqueado = 0 créditos (resto idêntico à versão atual) -------
CREATE OR REPLACE FUNCTION public.ai_cota_mensal(p_user_id uuid, p_role text)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_estado    text;
  v_bloqueado boolean := false;
BEGIN
  IF public.eh_admin(p_user_id) THEN
    RETURN 250;
  END IF;

  v_estado := public.plano_estado(p_user_id, p_role);

  IF v_estado = 'free' THEN
    SELECT (s.bloqueado AND NOT s.isento) INTO v_bloqueado
      FROM public.ai_free_grant_status s
     WHERE s.user_id = p_user_id;
    IF COALESCE(v_bloqueado, false) THEN
      RETURN 0;
    END IF;
  END IF;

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
$$;

-- 8. get_my_entitlements: + free_grant_blocked / free_grant_motivo -------------------
-- Idêntica à versão anterior, exceto pelos dois campos novos. Conta bloqueada pelo
-- anti-abuso devolve trial_expired = false, para a UI não confundir com fim de trial.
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
  v_trial_expired  boolean := false;
  v_free_blocked   boolean := false;
  v_free_motivo    text := null;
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

  IF NOT v_is_admin THEN
    SELECT true, s.motivo INTO v_free_blocked, v_free_motivo
      FROM public.ai_free_grant_status s
     WHERE s.user_id = v_user_id
       AND s.bloqueado
       AND NOT s.isento;
    v_free_blocked := COALESCE(v_free_blocked, false);
    IF NOT v_free_blocked THEN
      v_free_motivo := null;
    END IF;
  END IF;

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

  IF NOT v_tem_sub AND NOT v_is_admin AND v_plan_state = 'free' AND NOT v_free_blocked THEN
    v_trial_expired := EXISTS (
      SELECT 1 FROM subscriptions s
       WHERE s.user_id = v_user_id
         AND s.is_trial = true
         AND s.status = 'expired'
    );
  END IF;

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

    v_max_alunos := public.limite_alunos_personal(v_user_id);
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
    'trial_expired',              v_trial_expired,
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
    'free_grant_blocked',         v_free_blocked,
    'free_grant_motivo',          v_free_motivo,
    'features',                   to_jsonb(v_features)
  );
END;
$function$;

-- 9. Backfill: contas existentes ficam isentas; sinais conhecidos entram no registro --
INSERT INTO public.ai_free_grant_status (user_id, bloqueado, isento)
SELECT u.id, false, true
  FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.ai_free_grant_registry (kind, hash, user_id, created_at)
SELECT 'email', h.hash, h.id, h.created_at
  FROM (
    SELECT u.id, u.created_at, public.antiabuso_hash(public.antiabuso_email_canonico(u.email)) AS hash
      FROM auth.users u
  ) h
 WHERE h.hash IS NOT NULL
ON CONFLICT ON CONSTRAINT ai_free_grant_registry_uniq DO NOTHING;

INSERT INTO public.ai_free_grant_registry (kind, hash, user_id)
SELECT 'phone', h.hash, h.id
  FROM (
    SELECT id, public.antiabuso_hash(public.antiabuso_telefone_canonico(telefone)) AS hash FROM public.usuarios
    UNION
    SELECT id, public.antiabuso_hash(public.antiabuso_telefone_canonico(telefone)) AS hash FROM public.personals
  ) h
 WHERE h.hash IS NOT NULL
ON CONFLICT ON CONSTRAINT ai_free_grant_registry_uniq DO NOTHING;

-- 10. Permissões ------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.antiabuso_email_canonico(text)               FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.antiabuso_telefone_canonico(text)            FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.antiabuso_hash(text)                         FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.antiabuso_registrar(uuid, text, text)        FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.antiabuso_bloquear_bonus(uuid, text)         FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_antiabuso_telefone()                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.registrar_dispositivo(text)                  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_dispositivo(text)               TO authenticated;
