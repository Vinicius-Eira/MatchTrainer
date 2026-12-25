BEGIN;

CREATE TABLE public.notificacoes_personal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  personal_id uuid NOT NULL REFERENCES public.personals(id) ON DELETE CASCADE,
  conexao_id uuid NOT NULL REFERENCES public.conexoes(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('ENCERRAMENTO_SOLICITADO', 'ENCERRAMENTO_IMEDIATO_24H')),
  titulo text NOT NULL,
  mensagem text NOT NULL,
  lida_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notificacoes_personal_recentes
  ON public.notificacoes_personal (personal_id, criado_em DESC);

CREATE INDEX idx_notificacoes_personal_nao_lidas
  ON public.notificacoes_personal (personal_id)
  WHERE lida_em IS NULL;

CREATE INDEX idx_notificacoes_personal_conexao
  ON public.notificacoes_personal (conexao_id);

ALTER TABLE public.notificacoes_personal ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.notificacoes_personal FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.notificacoes_personal TO authenticated;
GRANT UPDATE (lida_em) ON public.notificacoes_personal TO authenticated;
GRANT ALL ON public.notificacoes_personal TO service_role;

CREATE POLICY notificacoes_personal_select_proprias
  ON public.notificacoes_personal
  FOR SELECT TO authenticated
  USING (personal_id = (SELECT auth.uid()));

CREATE POLICY notificacoes_personal_marcar_lida
  ON public.notificacoes_personal
  FOR UPDATE TO authenticated
  USING (personal_id = (SELECT auth.uid()))
  WITH CHECK (personal_id = (SELECT auth.uid()));

ALTER PUBLICATION supabase_realtime ADD TABLE public.notificacoes_personal;

CREATE FUNCTION private.notificar_personal_encerramento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_nome text;
BEGIN
  SELECT NULLIF(TRIM(u.nome), '')
  INTO v_nome
  FROM public.usuarios u
  WHERE u.id = NEW.usuario_id;

  v_nome := COALESCE(v_nome, 'Seu aluno');

  IF NEW.status::text = 'inativo' THEN
    INSERT INTO public.notificacoes_personal (personal_id, conexao_id, tipo, titulo, mensagem)
    VALUES (
      NEW.personal_id,
      NEW.id,
      'ENCERRAMENTO_IMEDIATO_24H',
      'Parceria encerrada nas primeiras 24h',
      v_nome || ' encerrou a parceria com você dentro das primeiras 24h. O cancelamento foi imediato.'
    );
  ELSE
    INSERT INTO public.notificacoes_personal (personal_id, conexao_id, tipo, titulo, mensagem)
    VALUES (
      NEW.personal_id,
      NEW.id,
      'ENCERRAMENTO_SOLICITADO',
      'Solicitação de encerramento',
      v_nome || ' solicitou o encerramento do ciclo com você'
    );
  END IF;

  RETURN NULL;
END;
$function$;

REVOKE ALL ON FUNCTION private.notificar_personal_encerramento() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_conexoes_notificar_encerramento
  AFTER UPDATE ON public.conexoes
  FOR EACH ROW
  WHEN (
    NEW.encerramento_solicitado_em IS NOT NULL
    AND NEW.encerramento_solicitado_em IS DISTINCT FROM OLD.encerramento_solicitado_em
  )
  EXECUTE FUNCTION private.notificar_personal_encerramento();

CREATE OR REPLACE FUNCTION private.calcular_janela_encerramento(
  p_inicio timestamptz,
  p_status text,
  p_solicitado_em timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_agora timestamptz := now();
  v_fim_janela_inicial timestamptz := p_inicio + interval '24 hours';
  v_libera_em timestamptz := p_inicio + interval '60 days';
  v_janela text;
  v_ja_solicitado boolean := COALESCE(p_solicitado_em >= p_inicio, false);
BEGIN
  IF p_status IS DISTINCT FROM 'aluno_ativo' OR p_inicio IS NULL THEN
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
    'inicio_parceria', p_inicio,
    'dias_parceria', GREATEST(0, FLOOR(EXTRACT(EPOCH FROM v_agora - p_inicio) / 86400))::integer,
    'fim_janela_inicial', v_fim_janela_inicial,
    'libera_em', v_libera_em,
    'agora_servidor', v_agora
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_janela_encerramento(p_conexao_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_conexao RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado.';
  END IF;

  SELECT c.id, c.status, c.usuario_id, c.personal_id, c.encerramento_solicitado_em,
         COALESCE(c.confirmado_em, c.data_fechamento) AS inicio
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

CREATE OR REPLACE FUNCTION public.solicitar_encerramento_parceria(p_conexao_id uuid, p_motivo text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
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
         COALESCE(c.confirmado_em, c.data_fechamento) AS inicio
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

COMMIT;
