ALTER TABLE public.conexoes ADD COLUMN IF NOT EXISTS encerramento_solicitado_em timestamptz;
ALTER TABLE public.conexoes ADD COLUMN IF NOT EXISTS encerramento_motivo text;

CREATE OR REPLACE FUNCTION public.trg_conexoes_blindagem()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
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

    IF v_novo IS DISTINCT FROM v_antigo AND v_novo NOT IN ('em_contato', 'recusado', 'inativo', 'cancelado') THEN
      RAISE EXCEPTION 'Para ativar o aluno, envie a proposta pelo app e aguarde a assinatura dele.'
        USING ERRCODE = '42501', HINT = 'STATUS_NAO_PERMITIDO';
    END IF;

    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Você não participa desta conexão.'
    USING ERRCODE = '42501', HINT = 'CONEXAO_NAO_AUTORIZADA';
END;
$function$;

CREATE OR REPLACE FUNCTION private.calcular_janela_encerramento(
  p_inicio timestamptz,
  p_status text,
  p_solicitado_em timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_agora timestamptz := now();
  v_inicio timestamptz := COALESCE(p_inicio, v_agora);
  v_fim_janela_inicial timestamptz := v_inicio + interval '24 hours';
  v_libera_em timestamptz := v_inicio + interval '60 days';
  v_janela text;
  v_ja_solicitado boolean := p_solicitado_em IS NOT NULL AND p_solicitado_em >= v_inicio;
BEGIN
  IF p_status IS DISTINCT FROM 'aluno_ativo' THEN
    v_janela := 'indisponivel';
  ELSIF v_agora <= v_fim_janela_inicial THEN
    v_janela := 'adaptacao_inicial';
  ELSIF v_agora < v_libera_em THEN
    v_janela := 'bloqueada';
  ELSE
    v_janela := 'liberada';
  END IF;

  RETURN jsonb_build_object(
    'janela', v_janela,
    'pode_solicitar', v_janela IN ('adaptacao_inicial', 'liberada') AND NOT v_ja_solicitado,
    'acao', CASE
      WHEN v_janela = 'adaptacao_inicial' THEN 'encerrar_imediato'
      WHEN v_janela = 'liberada' AND NOT v_ja_solicitado THEN 'solicitar'
      ELSE NULL
    END,
    'ja_solicitado', v_ja_solicitado,
    'solicitado_em', CASE WHEN v_ja_solicitado THEN p_solicitado_em ELSE NULL END,
    'inicio_parceria', v_inicio,
    'fim_janela_inicial', v_fim_janela_inicial,
    'libera_em', v_libera_em,
    'agora_servidor', v_agora
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_janela_encerramento(p_conexao_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_conexao RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado.';
  END IF;

  SELECT c.id, c.status, c.usuario_id, c.personal_id, c.encerramento_solicitado_em,
         COALESCE(c.confirmado_em, c.data_fechamento, c.criado_em) AS inicio
  INTO v_conexao
  FROM public.conexoes c
  WHERE c.id = p_conexao_id
    AND (c.usuario_id = v_uid OR c.personal_id = v_uid);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conexao nao encontrada.';
  END IF;

  RETURN private.calcular_janela_encerramento(v_conexao.inicio, v_conexao.status::text, v_conexao.encerramento_solicitado_em)
    || jsonb_build_object('conexao_id', v_conexao.id, 'status', v_conexao.status);
END;
$function$;

CREATE OR REPLACE FUNCTION public.solicitar_encerramento_parceria(
  p_conexao_id uuid,
  p_motivo text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_conexao RECORD;
  v_janela jsonb;
  v_motivo text := NULLIF(LEFT(TRIM(COALESCE(p_motivo, '')), 500), '');
  v_planos uuid[] := '{}';
  v_status_planos jsonb := '[]'::jsonb;
  v_mensalidades integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado.';
  END IF;

  SELECT c.id, c.status, c.usuario_id, c.personal_id, c.encerramento_solicitado_em,
         COALESCE(c.confirmado_em, c.data_fechamento, c.criado_em) AS inicio
  INTO v_conexao
  FROM public.conexoes c
  WHERE c.id = p_conexao_id
    AND c.usuario_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parceria nao encontrada para este aluno.';
  END IF;

  IF v_conexao.status::text = 'inativo' THEN
    RETURN jsonb_build_object('conexao_id', v_conexao.id, 'status', 'inativo', 'acao', 'encerrar_imediato', 'encerrada', true, 'nova_solicitacao', false);
  END IF;

  v_janela := private.calcular_janela_encerramento(v_conexao.inicio, v_conexao.status::text, v_conexao.encerramento_solicitado_em);

  IF (v_janela->>'ja_solicitado')::boolean THEN
    RETURN v_janela || jsonb_build_object('conexao_id', v_conexao.id, 'status', v_conexao.status, 'encerrada', false, 'nova_solicitacao', false);
  END IF;

  IF NOT (v_janela->>'pode_solicitar')::boolean THEN
    RAISE EXCEPTION 'O encerramento so pode ser solicitado nas primeiras 24h ou a partir de 60 dias de parceria.'
      USING ERRCODE = 'P0001', HINT = 'JANELA_ENCERRAMENTO_BLOQUEADA';
  END IF;

  IF v_janela->>'janela' = 'adaptacao_inicial' THEN
    SELECT
      COALESCE(array_agg(id), '{}'),
      COALESCE(jsonb_agg(jsonb_build_object('plano_id', id, 'status_anterior', status)), '[]'::jsonb)
    INTO v_planos, v_status_planos
    FROM public.planos
    WHERE conexao_id = v_conexao.id
      AND status NOT IN ('cancelado', 'recusado');

    IF array_length(v_planos, 1) IS NOT NULL THEN
      UPDATE public.planos
      SET status = 'cancelado',
          atualizado_em = timezone('utc'::text, now())
      WHERE id = ANY (v_planos);

      UPDATE public.mensalidades
      SET status = 'cancelada'
      WHERE plano_id = ANY (v_planos)
        AND status NOT IN ('pago', 'cancelada', 'isenta');
      GET DIAGNOSTICS v_mensalidades = ROW_COUNT;
    END IF;

    UPDATE public.conexoes
    SET status = 'inativo',
        encerramento_solicitado_em = now(),
        encerramento_motivo = v_motivo
    WHERE id = v_conexao.id;

    INSERT INTO public.historico_financeiro_logs (
      personal_id, aluno_id, referencia_id, tipo_evento, descricao, metadados
    ) VALUES (
      v_conexao.personal_id,
      v_conexao.usuario_id,
      v_planos[1],
      'CONTRATO_CANCELADO',
      'Parceria encerrada pelo aluno nas primeiras 24h (periodo de adaptacao).',
      jsonb_build_object(
        'acao', 'cancelamento_aluno_24h',
        'status_conexao_anterior', v_conexao.status,
        'planos', v_status_planos,
        'mensalidades_canceladas', v_mensalidades,
        'motivo', v_motivo
      )
    );

    INSERT INTO public.mensagens (conexao_id, remetente_id, tipo_remetente, conteudo)
    VALUES (
      v_conexao.id,
      v_uid,
      'aluno',
      'Aviso automático: encerrei nossa parceria dentro das primeiras 24h (período de adaptação). Obrigado pela atenção!' || CASE WHEN v_motivo IS NOT NULL THEN ' Motivo: ' || v_motivo ELSE '' END
    );

    RETURN jsonb_build_object(
      'conexao_id', v_conexao.id,
      'status', 'inativo',
      'janela', 'adaptacao_inicial',
      'acao', 'encerrar_imediato',
      'encerrada', true,
      'nova_solicitacao', false,
      'planos_cancelados', COALESCE(array_length(v_planos, 1), 0),
      'mensalidades_canceladas', v_mensalidades
    );
  END IF;

  UPDATE public.conexoes
  SET encerramento_solicitado_em = now(),
      encerramento_motivo = v_motivo
  WHERE id = v_conexao.id;

  INSERT INTO public.mensagens (conexao_id, remetente_id, tipo_remetente, conteudo)
  VALUES (
    v_conexao.id,
    v_uid,
    'aluno',
    'Olá! Gostaria de solicitar o encerramento da nossa parceria.' || CASE WHEN v_motivo IS NOT NULL THEN ' Motivo: ' || v_motivo ELSE '' END
  );

  v_janela := private.calcular_janela_encerramento(v_conexao.inicio, v_conexao.status::text, now());

  RETURN v_janela || jsonb_build_object('conexao_id', v_conexao.id, 'status', v_conexao.status, 'encerrada', false, 'nova_solicitacao', true);
END;
$function$;

REVOKE ALL ON FUNCTION private.calcular_janela_encerramento(timestamptz, text, timestamptz) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.get_janela_encerramento(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_janela_encerramento(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.solicitar_encerramento_parceria(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.solicitar_encerramento_parceria(uuid, text) TO authenticated, service_role;
