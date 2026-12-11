-- Fase 1 (Auditoria Forense 2026-12-05) · B8
-- Bug: `UPDATE ... tentativas_falhas + 1` seguido de `RAISE EXCEPTION` era desfeito pelo
-- rollback do próprio RAISE, então o bloqueio de 5 tentativas nunca era atingido.
-- Correção: nos caminhos que PRECISAM persistir escrita (tentativa errada e convite expirado),
-- a função não lança exceção: define o status HTTP 400 via GUC `response.status` do PostgREST
-- e devolve o corpo de erro no formato do PostgREST ({code, message, details, hint}).
-- A transação faz COMMIT (contador salvo) e o supabase-js continua recebendo `error.message`,
-- sem mudança nas telas. Demais erros (revogado, já utilizado etc.) seguem com RAISE.
-- Idempotente: CREATE OR REPLACE.

CREATE OR REPLACE FUNCTION public._convite_falha(p_mensagem text)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM set_config('response.status', '400', true);
  RETURN jsonb_build_object(
    'code', 'P0001',
    'message', p_mensagem,
    'details', NULL,
    'hint', NULL
  );
END;
$function$;

REVOKE ALL ON FUNCTION public._convite_falha(text) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verificar_convite_para_cadastro(p_email text, p_codigo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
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

  IF NOT FOUND OR LOWER(TRIM(v_convite.email)) <> v_email_norm THEN
    -- Proteção contra força bruta: PERSISTE (não há RAISE depois deste UPDATE)
    UPDATE public.convites_alunos
    SET tentativas_falhas = tentativas_falhas + 1
    WHERE LOWER(TRIM(email)) = v_email_norm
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

  -- Retorna apenas confirmação booleana (nunca expõe nome, preço ou personal antes do login)
  RETURN jsonb_build_object('valido', true);
END;
$function$;

-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.consumir_convite_aluno(p_codigo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_user_email text;
  v_codigo_limpo text := regexp_replace(UPPER(COALESCE(p_codigo, '')), '[^A-Z0-9]', '', 'g');
  v_hash text;
  v_convite RECORD;
  v_usuario_existente RECORD;
  v_precisa_onboarding boolean := true;
  v_conexao_existente RECORD;
  v_conexao_id uuid;
  v_plano_id uuid;
  v_modalidade_final text;
  v_frequencia_final text;
  v_termos_finais text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Faça login ou crie sua conta antes de ativar o convite.';
  END IF;

  SELECT LOWER(TRIM(email))
  INTO v_user_email
  FROM auth.users
  WHERE id = v_user_id;

  IF v_user_email IS NULL THEN
    RAISE EXCEPTION 'Não foi possível validar o e-mail da sua conta.';
  END IF;

  IF length(v_codigo_limpo) < 6 THEN
    RAISE EXCEPTION 'Código de convite inválido.';
  END IF;

  v_hash := encode(digest(v_codigo_limpo, 'sha256'), 'hex');

  SELECT *
  INTO v_convite
  FROM public.convites_alunos
  WHERE codigo_hash = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    UPDATE public.convites_alunos
    SET tentativas_falhas = tentativas_falhas + 1
    WHERE LOWER(TRIM(email)) = v_user_email
      AND status = 'pendente';

    RETURN public._convite_falha('Convite inválido, expirado ou não autorizado para este e-mail.');
  END IF;

  IF LOWER(TRIM(v_convite.email)) <> v_user_email THEN
    UPDATE public.convites_alunos
    SET tentativas_falhas = tentativas_falhas + 1
    WHERE id = v_convite.id
      AND status = 'pendente';

    RETURN public._convite_falha('Este convite não está autorizado para o e-mail da sua conta.');
  END IF;

  IF v_convite.status IN ('utilizado', 'aceito') THEN
    RAISE EXCEPTION 'Este convite já foi utilizado.';
  END IF;

  IF v_convite.status = 'revogado' THEN
    RAISE EXCEPTION 'Este convite foi revogado pelo Personal Trainer.';
  END IF;

  IF v_convite.expires_at IS NOT NULL AND v_convite.expires_at <= timezone('utc'::text, now()) THEN
    UPDATE public.convites_alunos SET status = 'expirado' WHERE id = v_convite.id;
    RETURN public._convite_falha('Este convite expirou. Solicite um novo código ao seu Personal Trainer.');
  END IF;

  IF v_convite.tentativas_falhas >= v_convite.max_tentativas THEN
    RAISE EXCEPTION 'Limite de tentativas excedido para este convite. Solicite um novo código.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.conexoes
    WHERE usuario_id = v_user_id
      AND status = 'aluno_ativo'
      AND personal_id <> v_convite.personal_id
  ) THEN
    RAISE EXCEPTION 'Sua conta já possui um vínculo ativo com outro Personal Trainer.';
  END IF;

  SELECT id, setup_completo
  INTO v_usuario_existente
  FROM public.usuarios
  WHERE id = v_user_id;

  IF NOT FOUND THEN
    INSERT INTO public.usuarios (
      id, email, nome, setup_completo, criado_pelo_personal, preferencias
    ) VALUES (
      v_user_id, v_user_email, v_convite.nome, false, true,
      jsonb_build_object('origem_cadastro', 'convite')
    );
    v_precisa_onboarding := true;
  ELSIF NOT COALESCE(v_usuario_existente.setup_completo, false) THEN
    UPDATE public.usuarios
    SET nome = COALESCE(NULLIF(TRIM(v_convite.nome), ''), nome),
        criado_pelo_personal = true,
        preferencias = COALESCE(preferencias, '{}'::jsonb) || jsonb_build_object('origem_cadastro', 'convite')
    WHERE id = v_user_id;
    v_precisa_onboarding := true;
  ELSE
    v_precisa_onboarding := false;
  END IF;

  v_modalidade_final := COALESCE(
    NULLIF(TRIM(v_convite.modalidade), ''),
    v_convite.servicos_inclusos[1],
    'Consultoria'
  );

  v_frequencia_final := CASE LOWER(TRIM(COALESCE(v_convite.frequencia_pagamento, 'mensal')))
    WHEN 'avulso' THEN 'Avulso'
    WHEN 'mensal' THEN 'Mensal'
    WHEN 'trimestral' THEN 'Trimestral'
    WHEN 'semestral' THEN 'Semestral'
    WHEN 'anual' THEN 'Anual'
    ELSE 'Mensal'
  END;

  v_termos_finais := COALESCE(
    NULLIF(TRIM(v_convite.termos_contrato), ''),
    NULLIF(TRIM(v_convite.observacoes), '')
  );

  SELECT *
  INTO v_conexao_existente
  FROM public.conexoes
  WHERE usuario_id = v_user_id
    AND personal_id = v_convite.personal_id
  FOR UPDATE;

  IF FOUND THEN
    IF v_conexao_existente.status = 'aluno_ativo' THEN
      RAISE EXCEPTION 'Você já possui um contrato ativo com este Personal Trainer.';
    END IF;

    v_conexao_id := v_conexao_existente.id;

    UPDATE public.conexoes
    SET status = 'aguardando_assinatura',
        modalidade = v_modalidade_final
    WHERE id = v_conexao_id;
  ELSE
    INSERT INTO public.conexoes (usuario_id, personal_id, status, modalidade)
    VALUES (v_user_id, v_convite.personal_id, 'aguardando_assinatura', v_modalidade_final)
    RETURNING id INTO v_conexao_id;
  END IF;

  UPDATE public.planos
  SET status = 'cancelado',
      atualizado_em = timezone('utc'::text, now())
  WHERE conexao_id = v_conexao_id
    AND status = 'aguardando_assinatura';

  INSERT INTO public.planos (
    personal_id, aluno_id, conexao_id, modalidade, servicos_inclusos, valor_mensal,
    dia_vencimento, frequencia, termos_contrato, documento_original_url, origem_contrato, status
  ) VALUES (
    v_convite.personal_id, v_user_id, v_conexao_id, v_modalidade_final, ARRAY[v_modalidade_final],
    COALESCE(v_convite.valor_mensalidade, 0), COALESCE(v_convite.dia_vencimento, 10),
    v_frequencia_final, v_termos_finais, v_convite.documento_original_url, 'convite', 'aguardando_assinatura'
  )
  RETURNING id INTO v_plano_id;

  UPDATE public.convites_alunos
  SET status = 'utilizado',
      usado_em = timezone('utc'::text, now()),
      usado_por = v_user_id
  WHERE id = v_convite.id;

  INSERT INTO public.historico_financeiro_logs (
    personal_id, aluno_id, referencia_id, tipo_evento, descricao, metadados
  ) VALUES (
    v_convite.personal_id,
    v_user_id,
    v_plano_id,
    'CONVITE_UTILIZADO',
    'Convite validado pelo aluno. Proposta (' || v_modalidade_final || ' - ' || v_frequencia_final || ') aguardando assinatura.',
    jsonb_build_object(
      'convite_id', v_convite.id,
      'valor', v_convite.valor_mensalidade,
      'frequencia', v_frequencia_final,
      'modalidade', v_modalidade_final,
      'origem', 'convite'
    )
  );

  RETURN jsonb_build_object(
    'conexao_id', v_conexao_id,
    'plano_id', v_plano_id,
    'precisa_onboarding', v_precisa_onboarding,
    'personal_id', v_convite.personal_id
  );
END;
$function$;
