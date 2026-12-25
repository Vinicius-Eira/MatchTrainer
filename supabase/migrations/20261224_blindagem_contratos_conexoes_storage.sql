CREATE OR REPLACE FUNCTION public.trg_conexoes_blindagem()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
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
    NEW.encerramento_solicitado_em := NULL;
    NEW.encerramento_motivo := NULL;
    RETURN NEW;
  END IF;

  IF NEW.usuario_id IS DISTINCT FROM OLD.usuario_id OR NEW.personal_id IS DISTINCT FROM OLD.personal_id THEN
    RAISE EXCEPTION 'Não é permitido transferir uma conexão para outro aluno ou personal.'
      USING ERRCODE = '42501', HINT = 'CONEXAO_NAO_AUTORIZADA';
  END IF;

  NEW.encerramento_solicitado_em := OLD.encerramento_solicitado_em;
  NEW.encerramento_motivo := OLD.encerramento_motivo;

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

    IF v_novo IS DISTINCT FROM v_antigo AND NOT (
      (v_novo = 'em_contato' AND v_antigo IN ('pendente', 'aguardando_personal', 'lead', 'novo'))
      OR (v_novo = 'recusado' AND v_antigo IN ('pendente', 'aguardando_personal'))
    ) THEN
      IF v_novo IN ('inativo', 'cancelado') THEN
        RAISE EXCEPTION 'Para encerrar a parceria, use a opção Encerrar parceria no perfil do aluno.'
          USING ERRCODE = '42501', HINT = 'USE_ENCERRAR_PARCERIA';
      END IF;
      RAISE EXCEPTION 'Para ativar o aluno, envie a proposta pelo app e aguarde a assinatura dele.'
        USING ERRCODE = '42501', HINT = 'STATUS_NAO_PERMITIDO';
    END IF;

    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Você não participa desta conexão.'
    USING ERRCODE = '42501', HINT = 'CONEXAO_NAO_AUTORIZADA';
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_conexoes_bloquear_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    RAISE EXCEPTION 'Conexões não podem ser apagadas. Para encerrar, use a opção Encerrar parceria.'
      USING ERRCODE = '42501', HINT = 'CONEXAO_NAO_AUTORIZADA';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_conexoes_bloquear_delete ON public.conexoes;
CREATE TRIGGER trg_conexoes_bloquear_delete
  BEFORE DELETE ON public.conexoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_conexoes_bloquear_delete();

DROP POLICY IF EXISTS "Personal gerencia seus leads" ON public.conexoes;
DROP POLICY IF EXISTS "Personal ve seus leads" ON public.conexoes;
DROP POLICY IF EXISTS "Personal atualiza seus leads" ON public.conexoes;

CREATE POLICY "Personal ve seus leads" ON public.conexoes
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = personal_id);

CREATE POLICY "Personal atualiza seus leads" ON public.conexoes
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = personal_id)
  WITH CHECK ((SELECT auth.uid()) = personal_id);

CREATE OR REPLACE FUNCTION public.trg_planos_blindagem()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'Contratos só podem ser criados pela proposta ou pelo convite do app.'
      USING ERRCODE = '42501', HINT = 'PLANO_NAO_AUTORIZADO';
  END IF;

  IF NEW.personal_id IS DISTINCT FROM OLD.personal_id
     OR NEW.aluno_id IS DISTINCT FROM OLD.aluno_id
     OR NEW.conexao_id IS DISTINCT FROM OLD.conexao_id
     OR NEW.origem_contrato IS DISTINCT FROM OLD.origem_contrato
     OR NEW.aceito_em IS DISTINCT FROM OLD.aceito_em
     OR NEW.data_inicio IS DISTINCT FROM OLD.data_inicio
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Não é permitido transferir ou reescrever a origem deste contrato.'
      USING ERRCODE = '42501', HINT = 'PLANO_NAO_AUTORIZADO';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
    (OLD.status = 'ativo' AND NEW.status = 'congelado')
    OR (OLD.status = 'congelado' AND NEW.status = 'ativo')
  ) THEN
    RAISE EXCEPTION 'Essa mudança de status do contrato só acontece pela assinatura do aluno ou pelo encerramento da parceria.'
      USING ERRCODE = '42501', HINT = 'STATUS_NAO_PERMITIDO';
  END IF;

  IF OLD.status IS DISTINCT FROM 'aguardando_assinatura' AND (
    NEW.valor_mensal IS DISTINCT FROM OLD.valor_mensal
    OR NEW.frequencia IS DISTINCT FROM OLD.frequencia
    OR NEW.dia_vencimento IS DISTINCT FROM OLD.dia_vencimento
    OR NEW.termos_contrato IS DISTINCT FROM OLD.termos_contrato
    OR NEW.documento_original_url IS DISTINCT FROM OLD.documento_original_url
    OR NEW.modalidade IS DISTINCT FROM OLD.modalidade
    OR NEW.servicos_inclusos IS DISTINCT FROM OLD.servicos_inclusos
  ) THEN
    RAISE EXCEPTION 'Depois que o aluno assina, valor, ciclo, vencimento e termos não mudam. Para mudar, encerre a parceria e envie uma nova proposta.'
      USING ERRCODE = '42501', HINT = 'CONTRATO_ASSINADO';
  END IF;

  IF NEW.documento_original_url IS DISTINCT FROM OLD.documento_original_url
     AND NEW.documento_original_url IS NOT NULL
     AND (NEW.documento_original_url LIKE '%..%'
          OR left(NEW.documento_original_url, length(NEW.personal_id::text) + 1) <> NEW.personal_id::text || '/') THEN
    RAISE EXCEPTION 'Caminho de documento inválido ou não autorizado.'
      USING ERRCODE = '42501', HINT = 'PLANO_NAO_AUTORIZADO';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_planos_blindagem ON public.planos;
CREATE TRIGGER trg_planos_blindagem
  BEFORE INSERT OR UPDATE ON public.planos
  FOR EACH ROW EXECUTE FUNCTION public.trg_planos_blindagem();

DROP POLICY IF EXISTS "Personal gerencia seus proprios planos" ON public.planos;
DROP POLICY IF EXISTS "Personal ve seus proprios planos" ON public.planos;
DROP POLICY IF EXISTS "Personal atualiza seus proprios planos" ON public.planos;

CREATE POLICY "Personal ve seus proprios planos" ON public.planos
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = personal_id);

CREATE POLICY "Personal atualiza seus proprios planos" ON public.planos
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = personal_id)
  WITH CHECK ((SELECT auth.uid()) = personal_id);

CREATE OR REPLACE FUNCTION public.trg_mensalidades_blindagem()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF NEW.plano_id IS DISTINCT FROM OLD.plano_id
     OR NEW.personal_id IS DISTINCT FROM OLD.personal_id
     OR NEW.aluno_id IS DISTINCT FROM OLD.aluno_id
     OR NEW.mes_referencia IS DISTINCT FROM OLD.mes_referencia
     OR NEW.valor_cobrado IS DISTINCT FROM OLD.valor_cobrado
     OR NEW.data_vencimento IS DISTINCT FROM OLD.data_vencimento
     OR NEW.tipo_receita IS DISTINCT FROM OLD.tipo_receita
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Valor, vencimento e destinatário de uma cobrança não podem ser alterados.'
      USING ERRCODE = '42501', HINT = 'COBRANCA_NAO_AUTORIZADA';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_mensalidades_blindagem ON public.mensalidades;
CREATE TRIGGER trg_mensalidades_blindagem
  BEFORE UPDATE ON public.mensalidades
  FOR EACH ROW EXECUTE FUNCTION public.trg_mensalidades_blindagem();

DROP POLICY IF EXISTS "Personal gerencia mensalidades dos seus planos" ON public.mensalidades;
DROP POLICY IF EXISTS "Personal ve mensalidades dos seus planos" ON public.mensalidades;
DROP POLICY IF EXISTS "Personal registra mensalidade de plano proprio" ON public.mensalidades;
DROP POLICY IF EXISTS "Personal atualiza mensalidade de plano proprio" ON public.mensalidades;

CREATE POLICY "Personal ve mensalidades dos seus planos" ON public.mensalidades
  FOR SELECT TO authenticated
  USING (
    personal_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.planos p
      WHERE p.id = mensalidades.plano_id
        AND p.personal_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Personal registra mensalidade de plano proprio" ON public.mensalidades
  FOR INSERT TO authenticated
  WITH CHECK (
    personal_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.planos p
      WHERE p.id = mensalidades.plano_id
        AND p.personal_id = (SELECT auth.uid())
        AND p.aluno_id = mensalidades.aluno_id
        AND p.status IN ('ativo', 'congelado')
    )
  );

CREATE POLICY "Personal atualiza mensalidade de plano proprio" ON public.mensalidades
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.planos p
      WHERE p.id = mensalidades.plano_id
        AND p.personal_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    personal_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.planos p
      WHERE p.id = mensalidades.plano_id
        AND p.personal_id = (SELECT auth.uid())
        AND p.aluno_id = mensalidades.aluno_id
    )
  );

DROP POLICY IF EXISTS "Leitura de avatares de alunos" ON storage.objects;
DROP POLICY IF EXISTS "Fotos públicas" ON storage.objects;
DROP POLICY IF EXISTS "Leitura publica vitrine-personal" ON storage.objects;
