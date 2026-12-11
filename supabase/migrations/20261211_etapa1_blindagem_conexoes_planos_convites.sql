GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.status_conexao_escopo(p_escopo text)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog
AS $$
  SELECT CASE p_escopo
    WHEN 'treino' THEN ARRAY['aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno']
    WHEN 'anamnese' THEN ARRAY[
      'aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno',
      'pendente', 'em_contato', 'aguardando_personal', 'lead', 'novo', 'proposta_enviada'
    ]
    WHEN 'perfil' THEN ARRAY[
      'aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno',
      'pendente', 'em_contato', 'aguardando_personal', 'lead', 'novo', 'proposta_enviada',
      'inativo'
    ]
    ELSE ARRAY[]::text[]
  END;
$$;

CREATE OR REPLACE FUNCTION private.personal_acessa_aluno(p_aluno_id uuid, p_escopo text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.conexoes c
     WHERE c.personal_id = (SELECT auth.uid())
       AND c.usuario_id = p_aluno_id
       AND c.status::text = ANY (private.status_conexao_escopo(p_escopo))
  );
$$;

CREATE OR REPLACE FUNCTION private.personal_acessa_conexao(p_conexao_id uuid, p_escopo text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.conexoes c
     WHERE c.id = p_conexao_id
       AND c.personal_id = (SELECT auth.uid())
       AND c.status::text = ANY (private.status_conexao_escopo(p_escopo))
  );
$$;

CREATE OR REPLACE FUNCTION private.recursos_do_plano(p_role text, p_estado text)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog
AS $$
  SELECT CASE
    WHEN p_role = 'personal' AND p_estado = 'trial' THEN ARRAY[
      'treino_livre_manual', 'treino_ia', 'importar_pdf_ia', 'bioimpedancia_ia',
      'vitrine_redes_sociais', 'vitrine_fotos_extras'
    ]
    WHEN p_role = 'personal' AND p_estado = 'pro' THEN ARRAY[
      'treino_livre_manual', 'treino_ia', 'importar_pdf_ia', 'bioimpedancia_ia',
      'vitrine_pro', 'vitrine_redes_sociais', 'vitrine_fotos_extras', 'vitrine_personalizacao',
      'recebimento_pdf', 'lembretes_automaticos', 'elegivel_boost'
    ]
    WHEN p_role = 'personal' AND p_estado = 'elite' THEN ARRAY[
      'treino_livre_manual', 'treino_ia', 'importar_pdf_ia', 'bioimpedancia_ia',
      'vitrine_pro', 'vitrine_redes_sociais', 'vitrine_fotos_extras', 'vitrine_personalizacao',
      'recebimento_pdf', 'lembretes_automaticos', 'elegivel_boost',
      'congelar_plano', 'estrategista_ia', 'estudio_cards', 'match_boost',
      'video_pitch_vitrine', 'vitrine_video_pitch', 'marca_propria_pdf', 'libera_aluno_pro', 'smartwatch_sync'
    ]
    WHEN p_role = 'personal' THEN ARRAY['treino_livre_manual']
    WHEN p_estado = 'pro' THEN ARRAY['treino_ia', 'importar_pdf_ia', 'bioimpedancia_ia', 'smartwatch_sync']
    ELSE ARRAY[]::text[]
  END;
$$;

CREATE OR REPLACE FUNCTION private.tem_feature(p_user_id uuid, p_role text, p_feature text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p_user_id IS NOT NULL AND (
    public.eh_admin(p_user_id)
    OR p_feature = ANY (
      private.recursos_do_plano(
        CASE WHEN p_role = 'personal' THEN 'personal' ELSE 'aluno' END,
        public.plano_estado(p_user_id, CASE WHEN p_role = 'personal' THEN 'personal' ELSE 'aluno' END)
      )
    )
  );
$$;

CREATE OR REPLACE FUNCTION private.valor_pago_alterado(p_novo text, p_antigo text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog
AS $$
  SELECT NULLIF(btrim(COALESCE(p_novo, '')), '') IS NOT NULL
     AND NULLIF(btrim(COALESCE(p_novo, '')), '') IS DISTINCT FROM NULLIF(btrim(COALESCE(p_antigo, '')), '');
$$;

REVOKE ALL ON FUNCTION private.status_conexao_escopo(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.personal_acessa_aluno(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.personal_acessa_conexao(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.recursos_do_plano(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.tem_feature(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.valor_pago_alterado(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.status_conexao_escopo(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.personal_acessa_aluno(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.personal_acessa_conexao(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.recursos_do_plano(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.tem_feature(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.valor_pago_alterado(text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.tem_recurso_plano(p_user_id uuid, p_role text, p_feature text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT private.tem_feature(p_user_id, p_role, p_feature);
$$;

REVOKE ALL ON FUNCTION public.tem_recurso_plano(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tem_recurso_plano(uuid, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.trg_conexoes_blindagem()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_novo text := NEW.status::text;
  v_antigo text;
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sua sessão expirou. Entre novamente para continuar.'
      USING ERRCODE = '42501', HINT = 'CONEXAO_NAO_AUTORIZADA';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.usuario_id IS DISTINCT FROM v_uid OR NEW.personal_id IS NULL OR NEW.personal_id = v_uid THEN
      RAISE EXCEPTION 'Somente o próprio aluno pode iniciar o contato com um personal.'
        USING ERRCODE = '42501', HINT = 'CONEXAO_NAO_AUTORIZADA';
    END IF;

    IF v_novo NOT IN ('pendente', 'em_contato') THEN
      RAISE EXCEPTION 'Status inicial de conexão não permitido.'
        USING ERRCODE = '42501', HINT = 'STATUS_NAO_PERMITIDO';
    END IF;

    NEW.confirmado_em := NULL;
    NEW.data_fechamento := NULL;
    NEW.recado_evolucao := NULL;
    NEW.data_recado := NULL;
    NEW.notas := NULL;
    RETURN NEW;
  END IF;

  IF NEW.usuario_id IS DISTINCT FROM OLD.usuario_id OR NEW.personal_id IS DISTINCT FROM OLD.personal_id THEN
    RAISE EXCEPTION 'Não é permitido transferir uma conexão para outro aluno ou personal.'
      USING ERRCODE = '42501', HINT = 'CONEXAO_NAO_AUTORIZADA';
  END IF;

  v_antigo := OLD.status::text;

  IF v_uid = OLD.usuario_id AND v_uid IS DISTINCT FROM OLD.personal_id THEN
    NEW.notas := OLD.notas;
    NEW.recado_evolucao := OLD.recado_evolucao;
    NEW.data_recado := OLD.data_recado;
    NEW.modalidade := OLD.modalidade;
    NEW.confirmado_em := OLD.confirmado_em;
    NEW.data_fechamento := OLD.data_fechamento;
    NEW.data_primeira_mensagem := OLD.data_primeira_mensagem;

    IF v_novo IS DISTINCT FROM v_antigo AND NOT (
      (v_antigo IN ('inativo', 'recusado', 'cancelado') AND v_novo IN ('pendente', 'em_contato'))
      OR (v_antigo IN ('pendente', 'em_contato', 'lead', 'novo') AND v_novo IN ('pendente', 'em_contato', 'aguardando_personal'))
    ) THEN
      RAISE EXCEPTION 'Essa mudança de status só acontece pela proposta do personal e pela sua assinatura do contrato.'
        USING ERRCODE = '42501', HINT = 'STATUS_NAO_PERMITIDO';
    END IF;

    RETURN NEW;
  END IF;

  IF v_uid = OLD.personal_id THEN
    NEW.feedback_evolucao := OLD.feedback_evolucao;
    NEW.data_feedback := OLD.data_feedback;

    IF v_novo IS DISTINCT FROM v_antigo AND v_novo NOT IN ('em_contato', 'recusado', 'inativo', 'cancelado') THEN
      RAISE EXCEPTION 'Para ativar o aluno, envie a proposta pelo app e aguarde a assinatura dele.'
        USING ERRCODE = '42501', HINT = 'STATUS_NAO_PERMITIDO';
    END IF;

    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Você não participa desta conexão.'
    USING ERRCODE = '42501', HINT = 'CONEXAO_NAO_AUTORIZADA';
END;
$$;

REVOKE ALL ON FUNCTION public.trg_conexoes_blindagem() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_conexoes_blindagem ON public.conexoes;
CREATE TRIGGER trg_conexoes_blindagem
  BEFORE INSERT OR UPDATE ON public.conexoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_conexoes_blindagem();

DROP POLICY IF EXISTS "Personal visualiza execution_sessions dos alunos" ON public.execution_sessions;
CREATE POLICY "Personal visualiza execution_sessions dos alunos" ON public.execution_sessions
  FOR SELECT TO authenticated
  USING (private.personal_acessa_aluno(student_id, 'treino'));

DROP POLICY IF EXISTS "Personal visualiza execution_sets dos alunos" ON public.execution_sets;
CREATE POLICY "Personal visualiza execution_sets dos alunos" ON public.execution_sets
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1
      FROM public.execution_sessions es
     WHERE es.id = execution_sets.session_id
       AND private.personal_acessa_aluno(es.student_id, 'treino')
  ));

DROP POLICY IF EXISTS "Personal visualiza relatos de dor dos seus alunos" ON public.treinos_execucoes_dores;
CREATE POLICY "Personal visualiza relatos de dor dos seus alunos" ON public.treinos_execucoes_dores
  FOR SELECT TO authenticated
  USING (private.personal_acessa_aluno(aluno_id, 'treino'));

DROP POLICY IF EXISTS "Personal visualiza workout_logs dos alunos" ON public.workout_logs;
CREATE POLICY "Personal visualiza workout_logs dos alunos" ON public.workout_logs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
        FROM public.execution_sessions es
       WHERE es.id = workout_logs.session_id
         AND private.personal_acessa_aluno(es.student_id, 'treino')
    )
    OR EXISTS (
      SELECT 1
        FROM public.training_sessions ts
       WHERE ts.id = workout_logs.session_id
         AND ts.personal_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1
        FROM public.treinos_execucoes te
       WHERE te.id = workout_logs.session_id
         AND private.personal_acessa_conexao(te.conexao_id, 'treino')
    )
  );

DROP POLICY IF EXISTS "Personal ve apenas alunos com conexao" ON public.usuarios;
CREATE POLICY "Personal ve apenas alunos com conexao" ON public.usuarios
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id OR private.personal_acessa_aluno(id, 'perfil'));

DROP POLICY IF EXISTS "Personais podem ver anamneses de seus alunos" ON public.anamneses;
CREATE POLICY "Personais podem ver anamneses de seus alunos" ON public.anamneses
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = personal_id AND private.personal_acessa_aluno(usuario_id, 'anamnese'));

CREATE OR REPLACE FUNCTION public.verificar_convite_para_cadastro(p_email text, p_codigo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_email_norm text := LOWER(TRIM(COALESCE(p_email, '')));
  v_codigo_limpo text := regexp_replace(UPPER(COALESCE(p_codigo, '')), '[^A-Z0-9]', '', 'g');
  v_msg_generica constant text := 'Convite inválido, expirado ou não autorizado para este e-mail.';
  v_hash text;
  v_convite RECORD;
BEGIN
  IF v_email_norm = '' OR length(v_codigo_limpo) < 6 THEN
    RAISE EXCEPTION '%', v_msg_generica;
  END IF;

  v_hash := encode(digest(v_codigo_limpo, 'sha256'), 'hex');

  SELECT *
  INTO v_convite
  FROM public.convites_alunos
  WHERE codigo_hash = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN public._convite_falha(v_msg_generica);
  END IF;

  IF LOWER(TRIM(v_convite.email)) <> v_email_norm THEN
    UPDATE public.convites_alunos
    SET tentativas_falhas = tentativas_falhas + 1
    WHERE id = v_convite.id
      AND status = 'pendente';

    RETURN public._convite_falha(v_msg_generica);
  END IF;

  IF v_convite.status IN ('revogado', 'utilizado', 'aceito') THEN
    RAISE EXCEPTION '%', v_msg_generica;
  END IF;

  IF v_convite.expires_at IS NOT NULL AND v_convite.expires_at <= timezone('utc'::text, now()) THEN
    UPDATE public.convites_alunos SET status = 'expirado' WHERE id = v_convite.id;
    RETURN public._convite_falha(v_msg_generica);
  END IF;

  IF v_convite.tentativas_falhas >= v_convite.max_tentativas THEN
    RAISE EXCEPTION 'Limite de tentativas excedido. Solicite um novo convite ao seu treinador.';
  END IF;

  RETURN jsonb_build_object('valido', true);
END;
$$;

REVOKE ALL ON FUNCTION public.verificar_convite_para_cadastro(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verificar_convite_para_cadastro(text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_planos_congelar_plano()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF NEW.status::text = 'congelado'
     AND (TG_OP = 'INSERT' OR OLD.status::text IS DISTINCT FROM 'congelado')
     AND NOT private.tem_feature((SELECT auth.uid()), 'personal', 'congelar_plano') THEN
    RAISE EXCEPTION 'O congelamento de plano é exclusivo do Personal Elite.'
      USING ERRCODE = 'P0001', HINT = 'PLANO_SEM_RECURSO';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.trg_planos_congelar_plano() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_planos_congelar_plano ON public.planos;
CREATE TRIGGER trg_planos_congelar_plano
  BEFORE INSERT OR UPDATE ON public.planos
  FOR EACH ROW EXECUTE FUNCTION public.trg_planos_congelar_plano();

CREATE OR REPLACE FUNCTION public.trg_personals_recursos_plano()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_capa text;
  v_instagram text;
  v_tiktok text;
  v_video text;
  v_cor text;
  v_cor_nova text := NULLIF(LOWER(btrim(COALESCE(NEW.vitrine_config->>'cor_destaque', ''))), '');
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_capa := OLD.capa_url;
    v_instagram := OLD.instagram;
    v_tiktok := OLD.tiktok;
    v_video := OLD.video_pitch;
    v_cor := OLD.vitrine_config->>'cor_destaque';
  ELSE
    SELECT p.capa_url, p.instagram, p.tiktok, p.video_pitch, p.vitrine_config->>'cor_destaque'
      INTO v_capa, v_instagram, v_tiktok, v_video, v_cor
      FROM public.personals p
     WHERE p.id = NEW.id;
  END IF;

  v_cor := NULLIF(LOWER(btrim(COALESCE(v_cor, ''))), '');

  IF (
       private.valor_pago_alterado(NEW.capa_url, v_capa)
       OR (v_cor_nova IS NOT NULL AND v_cor_nova <> '#ff6b00' AND v_cor_nova IS DISTINCT FROM v_cor)
     )
     AND NOT private.tem_feature(NEW.id, 'personal', 'vitrine_personalizacao') THEN
    RAISE EXCEPTION 'Foto de capa e cor personalizada da vitrine fazem parte do plano Personal Pro.'
      USING ERRCODE = 'P0001', HINT = 'PLANO_SEM_RECURSO';
  END IF;

  IF (
       private.valor_pago_alterado(NEW.instagram, v_instagram)
       OR private.valor_pago_alterado(NEW.tiktok, v_tiktok)
     )
     AND NOT private.tem_feature(NEW.id, 'personal', 'vitrine_redes_sociais') THEN
    RAISE EXCEPTION 'Instagram e TikTok na vitrine fazem parte do período de teste e dos planos pagos.'
      USING ERRCODE = 'P0001', HINT = 'PLANO_SEM_RECURSO';
  END IF;

  IF private.valor_pago_alterado(NEW.video_pitch, v_video)
     AND NOT private.tem_feature(NEW.id, 'personal', 'video_pitch_vitrine') THEN
    RAISE EXCEPTION 'O Vídeo Pitch na vitrine é exclusivo do Personal Elite.'
      USING ERRCODE = 'P0001', HINT = 'PLANO_SEM_RECURSO';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.trg_personals_recursos_plano() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_personals_recursos_plano ON public.personals;
CREATE TRIGGER trg_personals_recursos_plano
  BEFORE INSERT OR UPDATE ON public.personals
  FOR EACH ROW EXECUTE FUNCTION public.trg_personals_recursos_plano();

CREATE OR REPLACE FUNCTION public.trg_publicacoes_limite_plano()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF private.tem_feature(NEW.personal_id, 'personal', 'vitrine_fotos_extras') THEN
    RETURN NEW;
  END IF;

  IF EXISTS (SELECT 1 FROM public.personal_publicacoes WHERE personal_id = NEW.personal_id) THEN
    RAISE EXCEPTION 'Seu plano atual permite 1 publicação na vitrine. Faça upgrade para publicar mais resultados.'
      USING ERRCODE = 'P0001', HINT = 'PLANO_SEM_RECURSO';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.trg_publicacoes_limite_plano() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_publicacoes_limite_plano ON public.personal_publicacoes;
CREATE TRIGGER trg_publicacoes_limite_plano
  BEFORE INSERT ON public.personal_publicacoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_publicacoes_limite_plano();

CREATE OR REPLACE FUNCTION private.publicacao_visivel(p_publicacao_id uuid, p_personal_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT private.tem_feature(p_personal_id, 'personal', 'vitrine_fotos_extras')
      OR p_publicacao_id = (
        SELECT pp.id
          FROM public.personal_publicacoes pp
         WHERE pp.personal_id = p_personal_id
         ORDER BY pp.fixado DESC NULLS LAST, pp.criado_em ASC, pp.id ASC
         LIMIT 1
      );
$$;

REVOKE ALL ON FUNCTION private.publicacao_visivel(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.publicacao_visivel(uuid, uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Publicacoes visiveis para usuarios autenticados" ON public.personal_publicacoes;
CREATE POLICY "Publicacoes visiveis para usuarios autenticados" ON public.personal_publicacoes
  FOR SELECT TO authenticated
  USING (personal_id = (SELECT auth.uid()) OR private.publicacao_visivel(id, personal_id));

CREATE OR REPLACE FUNCTION public.get_vitrine_recursos(p_personal_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'personalizacao', private.tem_feature(p_personal_id, 'personal', 'vitrine_personalizacao'),
    'redes_sociais', private.tem_feature(p_personal_id, 'personal', 'vitrine_redes_sociais'),
    'fotos_extras', private.tem_feature(p_personal_id, 'personal', 'vitrine_fotos_extras'),
    'video_pitch', private.tem_feature(p_personal_id, 'personal', 'video_pitch_vitrine')
  )
  WHERE (SELECT auth.uid()) IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.get_vitrine_recursos(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_vitrine_recursos(uuid) TO authenticated;

DO $$
BEGIN
  IF to_regprocedure('private.get_match_personals_base(numeric, integer, integer)') IS NULL THEN
    ALTER FUNCTION public.get_match_personals(numeric, integer, integer) RENAME TO get_match_personals_base;
    ALTER FUNCTION public.get_match_personals_base(numeric, integer, integer) SET SCHEMA private;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION private.get_match_personals_base(numeric, integer, integer) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_match_personals(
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
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    b.personal_id, b.nome, b.foto_url,
    CASE WHEN private.tem_feature(b.personal_id, 'personal', 'vitrine_personalizacao') THEN b.capa_url END,
    b.headline, b.descricao, b.cidade, b.bairro, b.cref, b.cref_verificado, b.tempo_experiencia,
    b.status_agenda, b.servicos_oferecidos, b.preco_consultoria, b.preco_presencial,
    b.preco_medio, b.preco_relevante, b.label_preco, b.modo_atendimento,
    CASE WHEN private.tem_feature(b.personal_id, 'personal', 'vitrine_personalizacao') THEN b.cor_destaque ELSE '#FF6B00' END,
    b.objetivos_personal, b.nota_media, b.total_avaliacoes,
    b.distancia_km, b.score_compatibilidade, b.detalhes_pontuacao, b.is_destaque
  FROM private.get_match_personals_base(p_max_distancia_km, p_score_minimo, p_limite) WITH ORDINALITY AS b
  ORDER BY b.ordinality;
$$;

REVOKE ALL ON FUNCTION public.get_match_personals(numeric, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_match_personals(numeric, integer, integer) TO authenticated;
