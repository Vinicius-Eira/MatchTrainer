-- Fase A (2026-12-05): segurança do banco, bucket media, planos, avaliações e limite de alunos.
-- Idempotente: DROP POLICY IF EXISTS + CREATE POLICY, CREATE OR REPLACE FUNCTION, UPDATE de bucket por id.
-- Não apaga dados.

-- =====================================================================
-- 1. Bucket media: faltava SELECT. O Storage grava com INSERT ... RETURNING,
--    e sem policy de SELECT o Postgres recusa a linha devolvida
--    ("new row violates row-level security policy for table objects").
--    Quebrava: foto do aluno (AlunoSetup, MiniOnboarding, Editar perfil) e
--    foto/capa/resultados da vitrine do personal.
--    Leitura via RLS só da própria pasta (impede listar arquivos alheios);
--    exibição pública continua pela URL pública (bucket public = true).
-- =====================================================================
DROP POLICY IF EXISTS "Leitura propria media" ON storage.objects;
CREATE POLICY "Leitura propria media"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

-- Escrita e exclusão seguem presas à pasta do usuário; o UPDATE ganha WITH CHECK explícito
-- (upsert não pode mover o arquivo para a pasta de outra pessoa).
DROP POLICY IF EXISTS "Update proprio media" ON storage.objects;
CREATE POLICY "Update proprio media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (auth.uid())::text)
  WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = (auth.uid())::text);

-- =====================================================================
-- 2. Bucket exercise-media: 30 MB -> 50 MB (vídeos comprimidos de até 15 s com margem).
-- =====================================================================
UPDATE storage.buckets SET file_size_limit = 52428800 WHERE id = 'exercise-media';

-- =====================================================================
-- 3. Avaliações: só avalia quem tem (ou teve) vínculo com o personal.
--    INSERT exige conexão aluno_ativo ou inativo; UPDATE só da própria avaliação
--    (sem trocar de personal); sem DELETE pelo aluno (a avaliação é única por par
--    aluno/personal, UNIQUE (usuario_id, personal_id)).
-- =====================================================================
DROP POLICY IF EXISTS "Usuario cria/edita propria avaliacao" ON public.avaliacoes;
DROP POLICY IF EXISTS "Aluno com vinculo cria avaliacao" ON public.avaliacoes;
DROP POLICY IF EXISTS "Aluno edita propria avaliacao" ON public.avaliacoes;

CREATE POLICY "Aluno com vinculo cria avaliacao"
  ON public.avaliacoes FOR INSERT TO authenticated
  WITH CHECK (
    usuario_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conexoes c
       WHERE c.usuario_id = auth.uid()
         AND c.personal_id = avaliacoes.personal_id
         AND c.status IN ('aluno_ativo', 'inativo')
    )
  );

CREATE POLICY "Aluno edita propria avaliacao"
  ON public.avaliacoes FOR UPDATE TO authenticated
  USING (usuario_id = auth.uid())
  WITH CHECK (
    usuario_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conexoes c
       WHERE c.usuario_id = auth.uid()
         AND c.personal_id = avaliacoes.personal_id
         AND c.status IN ('aluno_ativo', 'inativo')
    )
  );
-- SELECT "Permitir leitura publica de avaliacoes" (autenticados) permanece.

-- =====================================================================
-- 4. Limite de alunos: convites pendentes (não expirados) passam a ocupar vaga.
--    Exceção: o convite com o e-mail do usuário logado. Na ativação
--    (consumir_convite_aluno) a conexão é criada ANTES de o convite virar
--    'utilizado'; sem essa exceção o próprio convite contaria em dobro e
--    bloquearia o aluno convidado com o personal no limite.
--    Reflete também em get_my_entitlements.alunos_ativos (UI = servidor).
-- =====================================================================
CREATE OR REPLACE FUNCTION public.personal_vagas_ocupadas(p_personal_id uuid, p_ignorar_conexao uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    (SELECT COUNT(*)::int
       FROM public.conexoes
      WHERE personal_id = p_personal_id
        AND status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno')
        AND (p_ignorar_conexao IS NULL OR id <> p_ignorar_conexao))
    +
    (SELECT COUNT(*)::int
       FROM public.convites_alunos ca
      WHERE ca.personal_id = p_personal_id
        AND ca.status = 'pendente'
        AND (ca.expires_at IS NULL OR ca.expires_at > now())
        AND LOWER(TRIM(COALESCE(ca.email, ''))) IS DISTINCT FROM
            (SELECT LOWER(TRIM(u.email)) FROM auth.users u WHERE u.id = auth.uid()));
$function$;

-- =====================================================================
-- 5. PDF: personal Grátis = 0 por mês (Pro imediato). Trial 5, Pro/Elite/admin ilimitado.
-- =====================================================================
CREATE OR REPLACE FUNCTION public.pdf_cota(p_user_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF public.eh_admin(p_user_id) OR NOT EXISTS (SELECT 1 FROM public.personals WHERE id = p_user_id) THEN
    RETURN NULL;
  END IF;

  RETURN CASE public.plano_estado(p_user_id, 'personal')
    WHEN 'trial' THEN 5
    WHEN 'free'  THEN 0
    ELSE NULL
  END;
END;
$function$;

-- =====================================================================
-- 6. get_my_entitlements: novo campo trial_expired.
--    true = sem assinatura vigente, plano free e existe trial (is_trial) com status 'expired'.
--    Resto da função idêntico à versão da Fase 4.
-- =====================================================================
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

  IF NOT v_tem_sub AND NOT v_is_admin AND v_plan_state = 'free' THEN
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
    'features',                   to_jsonb(v_features)
  );
END;
$function$;

-- =====================================================================
-- 7. Boost: activate_boost já bloqueava Grátis (sem plano efetivo) e Trial.
--    Ajuste: admin passa a ser tratado como Elite (antes era recusado por não ter assinatura).
--    Resto idêntico.
-- =====================================================================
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

  IF public.eh_admin(v_user_id) THEN
    v_plan_code := 'personal_elite';
    v_is_trial := false;
  ELSE
    SELECT pe.plan_code, pe.is_trial INTO v_plan_code, v_is_trial FROM public.plano_efetivo(v_user_id) pe;
  END IF;

  IF COALESCE(v_is_trial, false) THEN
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

-- =====================================================================
-- 8. RPCs internas da fila de IA expostas para anon/authenticated:
--    rpc_reserve_next_ai_job (qualquer pessoa conseguia "pegar" jobs da fila) e
--    build_student_context (devolvia dados de dor de qualquer insight pelo id, sem checar dono).
--    Só são chamadas pelas Edges ai-orchestrator e llm-orchestrator com a service_role.
-- =====================================================================
REVOKE EXECUTE ON FUNCTION public.rpc_reserve_next_ai_job() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.build_student_context(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_reserve_next_ai_job() TO service_role;
GRANT EXECUTE ON FUNCTION public.build_student_context(uuid) TO service_role;
