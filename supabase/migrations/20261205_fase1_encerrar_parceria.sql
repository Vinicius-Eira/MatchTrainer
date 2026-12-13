-- Fase 1 (Auditoria Forense 2026-12-05) · B2
-- RPC transacional encerrar_parceria: conexão, planos, mensalidades e log em UMA transação,
-- para nunca deixar status inconsistente entre `conexoes` e `planos`.
-- (O encerramento do aluno Bruno em 2026-11-26 foi intencional e NÃO é revertido.)
-- Idempotente: CREATE OR REPLACE.

CREATE OR REPLACE FUNCTION public.encerrar_parceria(
  p_conexao_id uuid,
  p_motivo text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_personal_id uuid := auth.uid();
  v_conexao RECORD;
  v_planos uuid[] := '{}';
  v_status_planos jsonb := '[]'::jsonb;
  v_mensalidades int := 0;
BEGIN
  IF v_personal_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;

  SELECT *
  INTO v_conexao
  FROM public.conexoes
  WHERE id = p_conexao_id
    AND personal_id = v_personal_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conexão não encontrada ou não pertence a este profissional.';
  END IF;

  -- Idempotência: já encerrada, nada a fazer
  IF v_conexao.status = 'inativo' THEN
    RETURN jsonb_build_object(
      'conexao_id', p_conexao_id,
      'status', 'inativo',
      'ja_encerrada', true,
      'planos_cancelados', 0,
      'mensalidades_canceladas', 0
    );
  END IF;

  -- Snapshot dos status anteriores (auditoria e eventual reversão)
  SELECT
    COALESCE(array_agg(id), '{}'),
    COALESCE(jsonb_agg(jsonb_build_object('plano_id', id, 'status_anterior', status)), '[]'::jsonb)
  INTO v_planos, v_status_planos
  FROM public.planos
  WHERE conexao_id = p_conexao_id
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
  SET status = 'inativo'
  WHERE id = p_conexao_id;

  INSERT INTO public.historico_financeiro_logs (
    personal_id, aluno_id, referencia_id, tipo_evento, descricao, metadados
  ) VALUES (
    v_personal_id,
    v_conexao.usuario_id,
    v_planos[1],
    'CONTRATO_CANCELADO',
    'Contrato encerrado e parceria movida para inativos.',
    jsonb_build_object(
      'acao', 'cancelamento',
      'status_conexao_anterior', v_conexao.status,
      'planos', v_status_planos,
      'mensalidades_canceladas', v_mensalidades,
      'motivo', NULLIF(TRIM(COALESCE(p_motivo, '')), '')
    )
  );

  RETURN jsonb_build_object(
    'conexao_id', p_conexao_id,
    'status', 'inativo',
    'ja_encerrada', false,
    'planos_cancelados', COALESCE(array_length(v_planos, 1), 0),
    'mensalidades_canceladas', v_mensalidades
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.encerrar_parceria(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encerrar_parceria(uuid, text) TO authenticated;
