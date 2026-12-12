CREATE OR REPLACE FUNCTION public.plano_efetivo(p_user_id uuid)
RETURNS TABLE(plan_code text, is_trial boolean, trial_inicio timestamptz, trial_ends_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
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
     AND (COALESCE(s.is_trial, false) OR s.current_period_end IS NULL OR s.current_period_end > now() - interval '24 hours')
   ORDER BY s.updated_at DESC NULLS LAST
   LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.plano_estado(p_user_id uuid, p_role text)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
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

  IF EXISTS (
    SELECT 1
      FROM public.conexoes c
      JOIN public.subscriptions s ON s.user_id = c.personal_id
     WHERE c.usuario_id = p_user_id
       AND c.status = 'aluno_ativo'
       AND s.plan_code = 'personal_elite'
       AND s.status IN ('active', 'grace_period')
       AND NOT COALESCE(s.is_trial, false)
       AND (s.current_period_end IS NULL OR s.current_period_end > now() - interval '24 hours')
  ) THEN
    RETURN 'pro';
  END IF;

  RETURN 'free';
END;
$function$;

CREATE OR REPLACE FUNCTION public.boosts_inclusos_usados_mes(p_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT COUNT(*)::int
    FROM public.match_boosts mb
   WHERE mb.personal_id = p_user_id
     AND mb.origem = 'plano_elite'
     AND mb.status <> 'canceled'
     AND mb.created_at >= date_trunc('month', now());
$function$;

CREATE OR REPLACE FUNCTION public.activate_boost()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user_id       uuid := auth.uid();
  v_eh_admin      boolean := false;
  v_estado        text;
  v_has_active    boolean;
  v_boosts_usados integer;
  v_max_boosts    integer := 2;
  v_expires       timestamptz;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_AUTHENTICATED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.personals WHERE id = v_user_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_PERSONAL');
  END IF;

  v_eh_admin := public.eh_admin(v_user_id);
  v_estado := public.plano_estado(v_user_id, 'personal');

  IF NOT v_eh_admin AND v_estado <> 'elite' THEN
    RAISE EXCEPTION 'O Boost mensal incluso é exclusivo do plano Personal Elite. Para outros planos, adquira o Boost avulso de 7 dias.'
      USING ERRCODE = 'P0001', HINT = 'PLANO_SEM_RECURSO';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('activate_boost:' || v_user_id::text, 0));

  SELECT EXISTS(
    SELECT 1
      FROM public.match_boosts
     WHERE personal_id = v_user_id
       AND status = 'active'
       AND expires_at > now()
  ) INTO v_has_active;

  IF v_has_active THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'BOOST_ALREADY_ACTIVE', 'message', 'Você já tem um Boost ativo.');
  END IF;

  v_boosts_usados := public.boosts_inclusos_usados_mes(v_user_id);

  IF v_boosts_usados >= v_max_boosts THEN
    RAISE EXCEPTION 'Você já utilizou seus 2 Boosts inclusos deste mês. Adquira um Boost avulso de 7 dias se quiser destacar novamente.'
      USING ERRCODE = 'P0001', HINT = 'LIMITE_BOOST_MENSAL';
  END IF;

  v_expires := now() + interval '7 days';

  INSERT INTO public.match_boosts (personal_id, origem, status, expires_at)
  VALUES (v_user_id, 'plano_elite', 'active', v_expires);

  RETURN jsonb_build_object(
    'ok', true,
    'expires_at', v_expires,
    'boosts_inclusos_mes', v_max_boosts,
    'boosts_inclusos_usados_mes', v_boosts_usados + 1,
    'boosts_restantes', v_max_boosts - v_boosts_usados - 1
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_entitlements(p_role text DEFAULT 'aluno'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user_id               uuid;
  v_role                  text;
  v_plan_code             text := null;
  v_plan_name             text := null;
  v_plan_state            text;
  v_is_trial              boolean := false;
  v_trial_ends_at         timestamptz := null;
  v_is_admin              boolean := false;
  v_unlocked_elite        boolean := false;
  v_alunos_ativos         integer := 0;
  v_max_alunos            integer := 0;
  v_leads_mes             integer := 0;
  v_max_leads_mes         integer := 0;
  v_boost_ativo           boolean := false;
  v_boost_expires         timestamptz := null;
  v_boosts_inclusos_mes   integer := 0;
  v_boosts_inclusos_usados integer := 0;
  v_ai_remaining          integer := 0;
  v_ai_monthly            integer := 0;
  v_pdf_max               integer := null;
  v_pdf_used              integer := 0;
  v_pdf_remaining         integer := null;
  v_criado_em             timestamptz;
  v_features              text[] := '{}';
  v_sub                   record;
  v_tem_sub               boolean := false;
  v_trial_expired         boolean := false;
  v_free_blocked          boolean := false;
  v_free_motivo           text := null;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('error', 'not_authenticated');
  END IF;

  v_role := COALESCE(NULLIF(p_role, ''), 'aluno');

  IF v_role = 'aluno' THEN
    IF EXISTS (SELECT 1 FROM public.personals WHERE id = v_user_id) THEN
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
    FROM public.subscriptions
   WHERE user_id = v_user_id
     AND status IN ('active', 'grace_period')
   ORDER BY updated_at DESC NULLS LAST
   LIMIT 1;
  v_tem_sub := FOUND;

  IF v_tem_sub AND COALESCE(v_sub.is_trial, false) = true
     AND v_sub.trial_ends_at IS NOT NULL AND v_sub.trial_ends_at < now() THEN
    UPDATE public.subscriptions SET status = 'expired', updated_at = now()
     WHERE id = v_sub.id AND status = 'active';
    v_tem_sub := false;
  END IF;

  IF v_tem_sub AND NOT COALESCE(v_sub.is_trial, false)
     AND v_sub.current_period_end IS NOT NULL
     AND v_sub.current_period_end <= now() - interval '24 hours' THEN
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
      SELECT 1 FROM public.subscriptions s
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
      FROM public.conexoes
     WHERE personal_id = v_user_id
       AND status IN ('pendente', 'em_contato', 'lead', 'aguardando_personal', 'aceito_personal')
       AND criado_em >= date_trunc('month', now());

    SELECT true, expires_at INTO v_boost_ativo, v_boost_expires
      FROM public.match_boosts
     WHERE personal_id = v_user_id
       AND status = 'active'
       AND expires_at > now()
     ORDER BY expires_at DESC
     LIMIT 1;
    v_boost_ativo := COALESCE(v_boost_ativo, false);

    v_boosts_inclusos_mes := CASE WHEN v_is_admin OR v_plan_state = 'elite' THEN 2 ELSE 0 END;
    v_boosts_inclusos_usados := public.boosts_inclusos_usados_mes(v_user_id);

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
    'boosts_inclusos_mes',        v_boosts_inclusos_mes,
    'boosts_inclusos_usados_mes', v_boosts_inclusos_usados,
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

CREATE OR REPLACE FUNCTION private.get_match_personals_base(
  p_max_distancia_km numeric DEFAULT 20,
  p_score_minimo integer DEFAULT 85,
  p_limite integer DEFAULT 3
)
RETURNS TABLE(
  personal_id uuid, nome text, foto_url text, capa_url text, headline text, descricao text,
  cidade text, bairro text, cref text, cref_verificado boolean, tempo_experiencia text,
  status_agenda text, servicos_oferecidos text[], preco_consultoria numeric, preco_presencial numeric,
  preco_medio integer, preco_relevante numeric, label_preco text, modo_atendimento text,
  cor_destaque text, objetivos_personal text[], nota_media numeric, total_avaliacoes integer,
  distancia_km numeric, score_compatibilidade integer, detalhes_pontuacao jsonb, is_destaque boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_aluno RECORD;
  v_pref jsonb;

  v_max_dist double precision := LEAST(GREATEST(COALESCE(p_max_distancia_km, 20), 5), 150)::double precision;
  v_score_min integer := LEAST(GREATEST(COALESCE(p_score_minimo, 85), 60), 99);
  v_lim integer := LEAST(GREATEST(COALESCE(p_limite, 3), 1), 3);

  v_modalidade text;
  v_genero_treinador text;
  v_aluno_genero text;
  v_aluno_cidade_norm text;
  v_aluno_idade integer;
  v_aluno_faixa text;
  v_investimento text;
  v_historico_norm text;
  v_comunicacao text;
  v_cobranca text;
  v_acompanhamento text;
  v_autonomia text;

  v_objetivos_reais text[];
  v_subs_obj_reais text[];
  v_limitacoes_raw text[];
  v_limitacoes_reais text[];
  v_subs_lim_reais text[];
  v_locais_aluno text[];
  v_turnos_aluno text[];
  v_usa_dados_saude boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado.';
  END IF;

  SELECT *
  INTO v_aluno
  FROM public.usuarios
  WHERE id = v_uid;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_pref := COALESCE(v_aluno.preferencias, '{}'::jsonb);

  v_modalidade := COALESCE(NULLIF(TRIM(v_pref->>'servico_buscado'), ''), 'Indiferente');
  v_genero_treinador := LOWER(COALESCE(NULLIF(TRIM(v_pref->>'genero_treinador'), ''), 'indiferente'));
  v_aluno_genero := LOWER(COALESCE(NULLIF(TRIM(v_aluno.genero), ''), ''));
  v_aluno_cidade_norm := public.unaccent(LOWER(TRIM(COALESCE(v_aluno.cidade, ''))));
  v_investimento := LOWER(COALESCE(NULLIF(TRIM(v_pref->>'investimento'), ''), ''));

  v_historico_norm := CASE LOWER(TRIM(COALESCE(v_pref->>'historico', '')))
    WHEN 'iniciante' THEN 'iniciantes'
    WHEN 'iniciantes' THEN 'iniciantes'
    WHEN 'intermediario' THEN 'intermediarios'
    WHEN 'intermediarios' THEN 'intermediarios'
    WHEN 'avancado' THEN 'avancados'
    WHEN 'avancados' THEN 'avancados'
    ELSE ''
  END;

  v_comunicacao := LOWER(TRIM(COALESCE(v_pref->>'estilo_comunicacao', '')));
  v_cobranca := LOWER(TRIM(COALESCE(v_pref->>'cobranca', '')));
  v_acompanhamento := LOWER(TRIM(COALESCE(v_pref->>'acompanhamento', '')));
  v_autonomia := LOWER(TRIM(COALESCE(v_pref->>'autonomia', '')));

  IF v_aluno.data_nascimento IS NOT NULL THEN
    v_aluno_idade := EXTRACT(YEAR FROM age(CURRENT_DATE, v_aluno.data_nascimento))::integer;
    IF v_aluno_idade <= 25 THEN
      v_aluno_faixa := 'jovens';
    ELSIF v_aluno_idade <= 40 THEN
      v_aluno_faixa := 'adultos';
    ELSIF v_aluno_idade <= 55 THEN
      v_aluno_faixa := 'maturidade';
    ELSE
      v_aluno_faixa := 'longevidade';
    END IF;
  ELSE
    v_aluno_faixa := '';
  END IF;

  v_objetivos_reais := COALESCE(
    ARRAY(
      SELECT DISTINCT LOWER(TRIM(x))
      FROM jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(v_pref->'objetivos') = 'array' THEN v_pref->'objetivos' ELSE '[]'::jsonb END
      ) AS x
      WHERE LOWER(TRIM(x)) NOT IN ('', 'outro')
    ),
    '{}'::text[]
  );

  v_subs_obj_reais := COALESCE(
    ARRAY(
      SELECT DISTINCT public.unaccent(LOWER(TRIM(x)))
      FROM jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(v_pref->'subs_objetivos') = 'array' THEN v_pref->'subs_objetivos' ELSE '[]'::jsonb END
      ) AS x
      WHERE LOWER(TRIM(x)) NOT IN ('', 'outros')
    ),
    '{}'::text[]
  );

  v_limitacoes_raw := COALESCE(
    ARRAY(
      SELECT DISTINCT LOWER(TRIM(x))
      FROM jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(v_pref->'limitacoes') = 'array' THEN v_pref->'limitacoes' ELSE '[]'::jsonb END
      ) AS x
      WHERE TRIM(x) <> ''
    ),
    '{}'::text[]
  );

  v_usa_dados_saude :=
    NOT ('nenhuma' = ANY(v_limitacoes_raw))
    AND NOT ('nao_informar' = ANY(v_limitacoes_raw))
    AND COALESCE((v_pref->>'consentimento_saude')::boolean, true) = true;

  IF v_usa_dados_saude THEN
    v_limitacoes_reais := COALESCE(
      ARRAY(
        SELECT x FROM unnest(v_limitacoes_raw) AS x
        WHERE x IN ('gestante', 'lesao', 'clinica')
      ),
      '{}'::text[]
    );
    v_subs_lim_reais := COALESCE(
      ARRAY(
        SELECT DISTINCT public.unaccent(LOWER(TRIM(x)))
        FROM jsonb_array_elements_text(
          CASE WHEN jsonb_typeof(v_pref->'subs_limitacoes') = 'array' THEN v_pref->'subs_limitacoes' ELSE '[]'::jsonb END
        ) AS x
        WHERE LOWER(TRIM(x)) NOT IN ('', 'outros')
      ),
      '{}'::text[]
    );
  ELSE
    v_limitacoes_reais := '{}'::text[];
    v_subs_lim_reais := '{}'::text[];
  END IF;

  v_locais_aluno := COALESCE(
    ARRAY(
      SELECT DISTINCT public.unaccent(LOWER(TRIM(x)))
      FROM jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(v_pref->'locais_treino') = 'array' THEN v_pref->'locais_treino' ELSE '[]'::jsonb END
      ) AS x
      WHERE TRIM(x) <> ''
    ),
    '{}'::text[]
  );

  v_turnos_aluno := COALESCE(
    ARRAY(
      SELECT DISTINCT LOWER(TRIM(x))
      FROM jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(v_pref->'turnos') = 'array' THEN v_pref->'turnos' ELSE '[]'::jsonb END
      ) AS x
      WHERE TRIM(x) <> ''
    ),
    '{}'::text[]
  );

  RETURN QUERY
  WITH AvaliacoesAgg AS (
    SELECT
      a.personal_id AS av_personal_id,
      ROUND(AVG(a.nota)::numeric, 1) AS nota_media,
      COUNT(*)::integer AS total_avaliacoes
    FROM public.avaliacoes a
    GROUP BY a.personal_id
  ),
  BoostAtivo AS (
    SELECT DISTINCT mb.personal_id AS boost_personal_id
    FROM public.match_boosts mb
    WHERE mb.status = 'active'
      AND mb.expires_at > now()
  ),
  BasePersonals AS (
    SELECT
      p.id AS p_id,
      p.nome AS p_nome,
      p.foto_url AS p_foto_url,
      p.capa_url AS p_capa_url,
      p.headline AS p_headline,
      p.descricao AS p_descricao,
      p.cidade AS p_cidade,
      p.bairro AS p_bairro,
      p.cref AS p_cref,
      COALESCE(p.cref_verificado, false) AS p_cref_verificado,
      p.tempo_experiencia AS p_tempo_experiencia,
      COALESCE(p.status_agenda, 'Disponivel') AS p_status_agenda,
      COALESCE(p.servicos_oferecidos, '{}'::text[]) AS p_servicos,
      p.preco_consultoria AS p_preco_consultoria,
      p.preco_presencial AS p_preco_presencial,
      COALESCE(p.preco_medio, 0)::integer AS p_preco_medio,
      LOWER(COALESCE(p.genero, '')) AS p_genero,
      COALESCE(p.turnos_disponiveis, '{}'::text[]) AS p_turnos_raw,
      COALESCE(p.especialidades, '{}'::jsonb) AS p_esp,
      COALESCE(p.vitrine_config->>'cor_destaque', '#FF6B00') AS p_cor_destaque,
      COALESCE(av.nota_media, 0)::numeric AS p_nota_media,
      COALESCE(av.total_avaliacoes, 0)::integer AS p_total_avaliacoes,
      (ba.boost_personal_id IS NOT NULL) AS p_is_destaque,
      (public.plano_estado(p.id, 'personal') = 'elite') AS p_is_elite,

      CASE
        WHEN v_aluno.latitude IS NOT NULL AND v_aluno.longitude IS NOT NULL
         AND p.latitude IS NOT NULL AND p.longitude IS NOT NULL THEN
          6371.0 * acos(
            LEAST(1.0::double precision, GREATEST(-1.0::double precision,
              cos(radians(v_aluno.latitude)) * cos(radians(p.latitude))
              * cos(radians(p.longitude) - radians(v_aluno.longitude))
              + sin(radians(v_aluno.latitude)) * sin(radians(p.latitude))
            ))
          )
        ELSE NULL
      END AS calc_dist,

      (
        v_aluno_cidade_norm <> ''
        AND public.unaccent(LOWER(TRIM(COALESCE(p.cidade, '')))) = v_aluno_cidade_norm
      ) AS mesma_cidade,

      COALESCE(
        ARRAY(
          SELECT DISTINCT LOWER(TRIM(x))
          FROM jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(p.especialidades->'objetivos') = 'array' THEN p.especialidades->'objetivos' ELSE '[]'::jsonb END
          ) AS x
          WHERE TRIM(x) <> ''
        ),
        '{}'::text[]
      ) AS p_objetivos,

      COALESCE(
        ARRAY(
          SELECT DISTINCT LOWER(TRIM(x))
          FROM jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(p.especialidades->'limitacoes') = 'array' THEN p.especialidades->'limitacoes' ELSE '[]'::jsonb END
          ) AS x
          WHERE TRIM(x) <> ''
        ),
        '{}'::text[]
      ) AS p_limitacoes,

      COALESCE(
        ARRAY(
          SELECT DISTINCT public.unaccent(LOWER(TRIM(x)))
          FROM jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(p.especialidades->'subs') = 'array' THEN p.especialidades->'subs' ELSE '[]'::jsonb END
          ) AS x
          WHERE TRIM(x) <> ''
        ),
        '{}'::text[]
      ) AS p_subs,

      COALESCE(
        ARRAY(
          SELECT DISTINCT LOWER(TRIM(x))
          FROM jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(p.especialidades->'publico') = 'array' THEN p.especialidades->'publico' ELSE '[]'::jsonb END
          ) AS x
          WHERE TRIM(x) <> ''
        ),
        '{}'::text[]
      ) AS p_publico,

      COALESCE(
        ARRAY(
          SELECT DISTINCT LOWER(TRIM(x))
          FROM jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(p.especialidades->'faixasEtarias') = 'array' THEN p.especialidades->'faixasEtarias' ELSE '[]'::jsonb END
          ) AS x
          WHERE TRIM(x) <> ''
        ),
        '{}'::text[]
      ) AS p_faixas,

      COALESCE(
        ARRAY(
          SELECT DISTINCT public.unaccent(LOWER(TRIM(x)))
          FROM jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(p.especialidades->'locais') = 'array' THEN p.especialidades->'locais' ELSE '[]'::jsonb END
          ) AS x
          WHERE TRIM(x) <> ''
        ),
        '{}'::text[]
      ) AS p_locais,

      CASE LOWER(TRIM(COALESCE(p.especialidades->>'generoAtendido', 'indiferente')))
        WHEN 'ambos' THEN 'indiferente'
        WHEN '' THEN 'indiferente'
        ELSE LOWER(TRIM(p.especialidades->>'generoAtendido'))
      END AS p_genero_atendido,

      LOWER(TRIM(COALESCE(p.especialidades->>'estiloComunicacao', ''))) AS p_comunicacao,
      LOWER(TRIM(COALESCE(p.especialidades->>'cobranca', ''))) AS p_cobranca,
      LOWER(TRIM(COALESCE(p.especialidades->>'acompanhamento', ''))) AS p_acompanhamento,
      LOWER(TRIM(COALESCE(p.especialidades->>'autonomia', ''))) AS p_autonomia
    FROM public.personals p
    LEFT JOIN AvaliacoesAgg av ON av.av_personal_id = p.id
    LEFT JOIN BoostAtivo ba ON ba.boost_personal_id = p.id
    WHERE p.ativo = true
      AND p.id <> v_uid
      AND cardinality(COALESCE(p.servicos_oferecidos, '{}'::text[])) > 0
  ),
  Elegiveis AS (
    SELECT
      bp.*,
      CASE
        WHEN v_modalidade = 'Consultoria' THEN 'Consultoria'
        WHEN v_modalidade = 'Presencial' THEN 'Presencial'
        WHEN 'Presencial' = ANY(bp.p_servicos)
         AND bp.p_status_agenda <> 'Lotada'
         AND (
           (bp.calc_dist IS NOT NULL AND bp.calc_dist <= v_max_dist)
           OR (bp.calc_dist IS NULL AND bp.mesma_cidade)
         ) THEN 'Presencial'
        ELSE 'Consultoria'
      END AS modo_efetivo
    FROM BasePersonals bp
    WHERE
      cardinality(bp.p_objetivos) > 0
      AND (
        (v_modalidade = 'Consultoria' AND 'Consultoria' = ANY(bp.p_servicos))
        OR (
          v_modalidade = 'Presencial'
          AND 'Presencial' = ANY(bp.p_servicos)
          AND bp.p_status_agenda <> 'Lotada'
          AND (
            (bp.calc_dist IS NOT NULL AND bp.calc_dist <= v_max_dist)
            OR (bp.calc_dist IS NULL AND bp.mesma_cidade)
          )
        )
        OR (
          v_modalidade = 'Indiferente'
          AND (
            'Consultoria' = ANY(bp.p_servicos)
            OR (
              'Presencial' = ANY(bp.p_servicos)
              AND bp.p_status_agenda <> 'Lotada'
              AND (
                (bp.calc_dist IS NOT NULL AND bp.calc_dist <= v_max_dist)
                OR (bp.calc_dist IS NULL AND bp.mesma_cidade)
              )
            )
          )
        )
      )
      AND (
        v_genero_treinador NOT IN ('homem', 'mulher')
        OR bp.p_genero = v_genero_treinador
      )
      AND (
        bp.p_genero_atendido NOT IN ('homem', 'mulher')
        OR v_aluno_genero NOT IN ('homem', 'mulher')
        OR bp.p_genero_atendido = v_aluno_genero
      )
      AND (
        v_modalidade <> 'Presencial'
        OR cardinality(v_turnos_aluno) = 0
        OR 'variado' = ANY(v_turnos_aluno)
        OR 'variado' = ANY(bp.p_turnos_raw)
        OR (bp.p_turnos_raw && v_turnos_aluno)
      )
      AND (
        cardinality(v_objetivos_reais) = 0
        OR (bp.p_objetivos && v_objetivos_reais)
      )
      AND (
        cardinality(v_limitacoes_reais) = 0
        OR (bp.p_limitacoes @> v_limitacoes_reais)
      )
      AND (
        cardinality(v_subs_lim_reais) = 0
        OR (bp.p_subs && v_subs_lim_reais)
      )
  ),
  Pontuados AS (
    SELECT
      e.*,

      CASE
        WHEN e.modo_efetivo = 'Consultoria' THEN COALESCE(e.p_preco_consultoria, NULLIF(e.p_preco_medio, 0)::numeric)
        ELSE COALESCE(e.p_preco_presencial, NULLIF(e.p_preco_medio, 0)::numeric)
      END AS preco_calc,

      CASE WHEN cardinality(v_objetivos_reais) > 0 THEN 24 ELSE 0 END AS max_obj,
      CASE
        WHEN cardinality(v_objetivos_reais) = 0 THEN 0
        WHEN cardinality(v_subs_obj_reais) = 0 THEN
          ROUND(16 + 8 * ((SELECT COUNT(*)::numeric FROM unnest(v_objetivos_reais) x WHERE x = ANY(e.p_objetivos)) / cardinality(v_objetivos_reais)::numeric))::integer
        ELSE
          ROUND(14 + 4 * ((SELECT COUNT(*)::numeric FROM unnest(v_objetivos_reais) x WHERE x = ANY(e.p_objetivos)) / cardinality(v_objetivos_reais)::numeric))::integer
          + ROUND(6 * ((SELECT COUNT(*)::numeric FROM unnest(v_subs_obj_reais) x WHERE x = ANY(e.p_subs)) / cardinality(v_subs_obj_reais)::numeric))::integer
      END AS pts_obj,

      CASE WHEN cardinality(v_limitacoes_reais) > 0 THEN 16 ELSE 0 END AS max_saude,
      CASE
        WHEN cardinality(v_limitacoes_reais) = 0 THEN 0
        WHEN cardinality(v_subs_lim_reais) = 0 THEN 16
        ELSE
          10 + ROUND(6 * ((SELECT COUNT(*)::numeric FROM unnest(v_subs_lim_reais) x WHERE x = ANY(e.p_subs)) / cardinality(v_subs_lim_reais)::numeric))::integer
      END AS pts_saude,
      (cardinality(v_subs_lim_reais) > 0 AND (e.p_subs && v_subs_lim_reais)) AS match_sub_saude_exato,

      CASE WHEN v_historico_norm <> '' THEN 10 ELSE 0 END AS max_exp,
      CASE
        WHEN v_historico_norm = '' THEN 0
        WHEN v_historico_norm = ANY(e.p_publico) THEN 10
        WHEN v_historico_norm IN ('iniciantes', 'avancados') AND 'intermediarios' = ANY(e.p_publico) THEN 6
        WHEN v_historico_norm = 'intermediarios' AND ('iniciantes' = ANY(e.p_publico) OR 'avancados' = ANY(e.p_publico)) THEN 6
        ELSE 0
      END AS pts_exp,

      CASE WHEN v_aluno_faixa <> '' THEN 8 ELSE 0 END AS max_faixa,
      CASE
        WHEN v_aluno_faixa = '' THEN 0
        WHEN v_aluno_faixa = ANY(e.p_faixas) OR 'todas' = ANY(e.p_faixas) THEN 8
        ELSE 0
      END AS pts_faixa,

      CASE WHEN v_comunicacao <> '' THEN 10 ELSE 0 END AS max_com,
      CASE
        WHEN v_comunicacao = '' THEN 0
        WHEN v_comunicacao = e.p_comunicacao THEN 10
        WHEN (v_comunicacao IN ('motivador', 'empatico') AND e.p_comunicacao IN ('motivador', 'empatico'))
          OR (v_comunicacao IN ('tecnico', 'militar') AND e.p_comunicacao IN ('tecnico', 'militar')) THEN 6
        ELSE 0
      END AS pts_com,

      CASE WHEN v_cobranca <> '' THEN 7 ELSE 0 END AS max_cob,
      CASE
        WHEN v_cobranca = '' THEN 0
        WHEN v_cobranca = e.p_cobranca THEN 7
        WHEN (v_cobranca = 'moderada' AND e.p_cobranca IN ('leve', 'rigorosa'))
          OR (e.p_cobranca = 'moderada' AND v_cobranca IN ('leve', 'rigorosa')) THEN 5
        ELSE 0
      END AS pts_cob,

      CASE WHEN v_acompanhamento <> '' THEN 5 ELSE 0 END AS max_acomp,
      CASE
        WHEN v_acompanhamento = '' THEN 0
        WHEN v_acompanhamento = e.p_acompanhamento THEN 5
        WHEN (v_acompanhamento = 'frequente' AND e.p_acompanhamento IN ('pontual', 'proximo'))
          OR (e.p_acompanhamento = 'frequente' AND v_acompanhamento IN ('pontual', 'proximo')) THEN 3
        ELSE 0
      END AS pts_acomp,

      CASE WHEN v_autonomia <> '' THEN 5 ELSE 0 END AS max_aut,
      CASE
        WHEN v_autonomia = '' THEN 0
        WHEN v_autonomia = e.p_autonomia THEN 5
        WHEN (v_autonomia = 'media' AND e.p_autonomia IN ('baixa', 'alta'))
          OR (e.p_autonomia = 'media' AND v_autonomia IN ('baixa', 'alta')) THEN 3
        ELSE 0
      END AS pts_aut,

      CASE WHEN v_investimento <> '' THEN 8 ELSE 0 END AS max_preco,
      CASE
        WHEN v_investimento = '' THEN 0
        WHEN e.modo_efetivo = 'Consultoria' THEN
          CASE
            WHEN COALESCE(e.p_preco_consultoria, NULLIF(e.p_preco_medio, 0)::numeric) IS NULL THEN 6
            WHEN v_investimento = 'economico' AND COALESCE(e.p_preco_consultoria, e.p_preco_medio) <= 160 THEN 8
            WHEN v_investimento = 'economico' AND COALESCE(e.p_preco_consultoria, e.p_preco_medio) <= 220 THEN 5
            WHEN v_investimento = 'medio' AND COALESCE(e.p_preco_consultoria, e.p_preco_medio) BETWEEN 120 AND 340 THEN 8
            WHEN v_investimento = 'medio' AND COALESCE(e.p_preco_consultoria, e.p_preco_medio) <= 420 THEN 6
            WHEN v_investimento = 'premium' AND COALESCE(e.p_preco_consultoria, e.p_preco_medio) >= 220 THEN 8
            WHEN v_investimento = 'premium' AND COALESCE(e.p_preco_consultoria, e.p_preco_medio) >= 140 THEN 7
            WHEN v_investimento = 'premium' THEN 5
            ELSE 0
          END
        ELSE
          CASE
            WHEN COALESCE(e.p_preco_presencial, NULLIF(e.p_preco_medio, 0)::numeric) IS NULL THEN 6
            WHEN v_investimento = 'economico' AND COALESCE(e.p_preco_presencial, e.p_preco_medio) <= 100 THEN 8
            WHEN v_investimento = 'economico' AND COALESCE(e.p_preco_presencial, e.p_preco_medio) <= 130 THEN 5
            WHEN v_investimento = 'medio' AND COALESCE(e.p_preco_presencial, e.p_preco_medio) BETWEEN 80 AND 180 THEN 8
            WHEN v_investimento = 'medio' AND COALESCE(e.p_preco_presencial, e.p_preco_medio) <= 230 THEN 6
            WHEN v_investimento = 'premium' AND COALESCE(e.p_preco_presencial, e.p_preco_medio) >= 130 THEN 8
            WHEN v_investimento = 'premium' AND COALESCE(e.p_preco_presencial, e.p_preco_medio) >= 90 THEN 7
            WHEN v_investimento = 'premium' THEN 5
            ELSE 0
          END
      END AS pts_preco,

      CASE WHEN e.modo_efetivo = 'Presencial' THEN 10 ELSE 0 END AS max_dist,
      CASE
        WHEN e.modo_efetivo <> 'Presencial' THEN 0
        WHEN e.calc_dist IS NOT NULL AND e.calc_dist <= 10 THEN 10
        WHEN e.calc_dist IS NOT NULL AND e.calc_dist <= 20 THEN 8
        WHEN e.calc_dist IS NOT NULL AND e.calc_dist <= 35 THEN 6
        WHEN e.calc_dist IS NOT NULL THEN 4
        WHEN e.mesma_cidade THEN 8
        ELSE 0
      END AS pts_dist,

      CASE WHEN e.modo_efetivo = 'Presencial' AND cardinality(v_locais_aluno) > 0 THEN 4 ELSE 0 END AS max_local,
      CASE
        WHEN e.modo_efetivo <> 'Presencial' OR cardinality(v_locais_aluno) = 0 THEN 0
        WHEN (e.p_locais && v_locais_aluno) THEN 4
        ELSE 0
      END AS pts_local,

      CASE WHEN e.modo_efetivo = 'Presencial' AND cardinality(v_turnos_aluno) > 0 THEN 4 ELSE 0 END AS max_turno,
      CASE
        WHEN e.modo_efetivo <> 'Presencial' OR cardinality(v_turnos_aluno) = 0 THEN 0
        WHEN (e.p_turnos_raw && v_turnos_aluno) OR ('variado' = ANY(v_turnos_aluno) OR 'variado' = ANY(e.p_turnos_raw)) THEN 4
        ELSE 0
      END AS pts_turno
    FROM Elegiveis e
  ),
  FinalScore AS (
    SELECT
      pt.*,
      (pt.pts_obj + pt.pts_saude + pt.pts_exp + pt.pts_faixa + pt.pts_com + pt.pts_cob + pt.pts_acomp + pt.pts_aut + pt.pts_preco + pt.pts_dist + pt.pts_local + pt.pts_turno) AS soma_pts,
      (pt.max_obj + pt.max_saude + pt.max_exp + pt.max_faixa + pt.max_com + pt.max_cob + pt.max_acomp + pt.max_aut + pt.max_preco + pt.max_dist + pt.max_local + pt.max_turno) AS soma_max
    FROM Pontuados pt
  ),
  Calculado AS (
    SELECT
      fs.*,
      CASE
        WHEN fs.soma_max > 0 THEN LEAST(100, ROUND((fs.soma_pts::numeric / fs.soma_max::numeric) * 100)::integer)
        ELSE 0
      END AS score_final
    FROM FinalScore fs
  )
  SELECT
    c.p_id AS personal_id,
    c.p_nome AS nome,
    c.p_foto_url AS foto_url,
    c.p_capa_url AS capa_url,
    c.p_headline AS headline,
    c.p_descricao AS descricao,
    c.p_cidade AS cidade,
    c.p_bairro AS bairro,
    c.p_cref AS cref,
    c.p_cref_verificado AS cref_verificado,
    c.p_tempo_experiencia AS tempo_experiencia,
    c.p_status_agenda AS status_agenda,
    c.p_servicos AS servicos_oferecidos,
    c.p_preco_consultoria AS preco_consultoria,
    c.p_preco_presencial AS preco_presencial,
    c.p_preco_medio AS preco_medio,
    c.preco_calc AS preco_relevante,
    CASE WHEN c.modo_efetivo = 'Consultoria' THEN 'Consultoria/mes' ELSE 'Por aula' END AS label_preco,
    c.modo_efetivo AS modo_atendimento,
    c.p_cor_destaque AS cor_destaque,
    c.p_objetivos AS objetivos_personal,
    c.p_nota_media AS nota_media,
    c.p_total_avaliacoes AS total_avaliacoes,
    CASE WHEN c.calc_dist IS NOT NULL THEN ROUND(c.calc_dist::numeric, 1) ELSE NULL END AS distancia_km,
    c.score_final AS score_compatibilidade,
    jsonb_build_object(
      'objetivo', jsonb_build_object('pts', c.pts_obj, 'max', c.max_obj),
      'saude', jsonb_build_object('pts', c.pts_saude, 'max', c.max_saude, 'exato', c.match_sub_saude_exato),
      'experiencia', jsonb_build_object('pts', c.pts_exp, 'max', c.max_exp),
      'faixa_etaria', jsonb_build_object('pts', c.pts_faixa, 'max', c.max_faixa),
      'comunicacao', jsonb_build_object('pts', c.pts_com, 'max', c.max_com),
      'cobranca', jsonb_build_object('pts', c.pts_cob, 'max', c.max_cob),
      'acompanhamento', jsonb_build_object('pts', c.pts_acomp, 'max', c.max_acomp),
      'autonomia', jsonb_build_object('pts', c.pts_aut, 'max', c.max_aut),
      'investimento', jsonb_build_object('pts', c.pts_preco, 'max', c.max_preco),
      'distancia', jsonb_build_object('pts', c.pts_dist, 'max', c.max_dist),
      'local', jsonb_build_object('pts', c.pts_local, 'max', c.max_local),
      'turno', jsonb_build_object('pts', c.pts_turno, 'max', c.max_turno),
      'total_pts', c.soma_pts,
      'total_max', c.soma_max
    ) AS detalhes_pontuacao,
    c.p_is_destaque AS is_destaque
  FROM Calculado c
  WHERE c.score_final >= v_score_min
  ORDER BY
    c.p_is_destaque DESC,
    c.p_is_elite DESC,
    c.score_final DESC,
    c.match_sub_saude_exato DESC,
    COALESCE(c.calc_dist, 999999) ASC,
    c.p_nota_media DESC,
    c.p_cref_verificado DESC,
    c.p_id ASC
  LIMIT v_lim;
END;
$function$;

REVOKE ALL ON FUNCTION public.plano_efetivo(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.plano_efetivo(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.plano_estado(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.plano_estado(uuid, text) TO service_role;

REVOKE ALL ON FUNCTION public.boosts_inclusos_usados_mes(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.boosts_inclusos_usados_mes(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.activate_boost() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_boost() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_my_entitlements(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_entitlements(text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION private.get_match_personals_base(numeric, integer, integer) FROM PUBLIC, anon, authenticated;
