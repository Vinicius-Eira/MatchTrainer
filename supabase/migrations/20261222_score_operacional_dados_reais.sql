CREATE OR REPLACE FUNCTION public.get_business_kpis(p_personal_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_personal_id uuid := auth.uid();

  v_mrr numeric := 0;
  v_mrr_anterior numeric := 0;
  v_receita_total numeric := 0;
  v_receita_recebida numeric := 0;
  v_receita_pendente numeric := 0;
  v_receita_atraso numeric := 0;
  v_alunos_ativos integer := 0;
  v_contratos_ativos integer := 0;
  v_cancelamentos_recentes integer := 0;

  v_dist_consultoria integer := 0;
  v_dist_presencial integer := 0;
  v_receita_consultoria numeric := 0;
  v_receita_presencial numeric := 0;

  v_match_leads integer := 0;
  v_match_contato integer := 0;
  v_match_propostas integer := 0;
  v_match_fechados integer := 0;
  v_propostas_valor numeric := 0;
  v_tempo_resposta_horas numeric := 0;
  v_tempo_fechamento_dias numeric := 0;

  v_convites_total integer := 0;
  v_convites_pendentes integer := 0;
  v_convites_utilizados integer := 0;
  v_convites_expirados integer := 0;
  v_convites_revogados integer := 0;

  v_score integer := 100;
  v_inadimplencia_pct numeric := 0;
  v_conversao_pct numeric := 0;
  v_motivos_score jsonb := '[]'::jsonb;

  v_personal RECORD;
  v_nota_media numeric := 0;
  v_total_avaliacoes integer := 0;
  v_score_marca integer := 0;
  v_checklist_marca jsonb := '[]'::jsonb;
  v_depoimentos jsonb := '[]'::jsonb;

  v_metas jsonb := '[]'::jsonb;
  v_conquistas jsonb := '[]'::jsonb;
  v_historico jsonb := '[]'::jsonb;
  v_alunos_risco jsonb := '[]'::jsonb;

  v_elegiveis integer := 0;
  v_sem_treinar integer := 0;
  v_sem_treino_ativo integer := 0;
  v_mais_ausente text;
  v_mais_ausente_dias integer;
  v_renovacoes_vencidas integer := 0;
BEGIN
  IF v_personal_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;

  IF p_personal_id IS NOT NULL AND p_personal_id <> v_personal_id THEN
    RAISE EXCEPTION 'Acesso negado aos dados financeiros de outro profissional.';
  END IF;

  UPDATE public.convites_alunos
  SET status = 'expirado'
  WHERE personal_id = v_personal_id
    AND status = 'pendente'
    AND expires_at IS NOT NULL
    AND expires_at <= timezone('utc'::text, now());

  SELECT
    COALESCE(SUM(valor_mensal), 0),
    COUNT(id),
    COUNT(DISTINCT aluno_id)
  INTO v_mrr, v_contratos_ativos, v_alunos_ativos
  FROM public.planos
  WHERE personal_id = v_personal_id
    AND status = 'ativo'
    AND COALESCE(LOWER(frequencia), 'mensal') <> 'avulso';

  SELECT
    COALESCE(SUM(valor_cobrado), 0),
    COALESCE(SUM(CASE WHEN status = 'pago' THEN COALESCE(valor_pago, valor_cobrado) ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN status IN ('pendente', 'proximo') THEN valor_cobrado ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN status = 'atrasado' THEN valor_cobrado ELSE 0 END), 0)
  INTO v_receita_total, v_receita_recebida, v_receita_pendente, v_receita_atraso
  FROM public.mensalidades
  WHERE personal_id = v_personal_id
    AND date_trunc('month', data_vencimento) = date_trunc('month', CURRENT_DATE);

  SELECT COALESCE(SUM(valor_cobrado), 0)
  INTO v_mrr_anterior
  FROM public.mensalidades
  WHERE personal_id = v_personal_id
    AND (tipo_receita IS NULL OR LOWER(tipo_receita) <> 'avulsa')
    AND date_trunc('month', data_vencimento) = date_trunc('month', CURRENT_DATE - INTERVAL '1 month');

  SELECT
    COUNT(*) FILTER (WHERE LOWER(COALESCE(modalidade, servicos_inclusos[1], 'Consultoria')) NOT LIKE '%presencial%'),
    COUNT(*) FILTER (WHERE LOWER(COALESCE(modalidade, servicos_inclusos[1], 'Consultoria')) LIKE '%presencial%'),
    COALESCE(SUM(valor_mensal) FILTER (WHERE LOWER(COALESCE(modalidade, servicos_inclusos[1], 'Consultoria')) NOT LIKE '%presencial%'), 0),
    COALESCE(SUM(valor_mensal) FILTER (WHERE LOWER(COALESCE(modalidade, servicos_inclusos[1], 'Consultoria')) LIKE '%presencial%'), 0)
  INTO v_dist_consultoria, v_dist_presencial, v_receita_consultoria, v_receita_presencial
  FROM public.planos
  WHERE personal_id = v_personal_id
    AND status = 'ativo';

  SELECT
    COUNT(*) FILTER (WHERE status IN ('pendente', 'aguardando_personal', 'lead', 'em_contato', 'aguardando_assinatura', 'aluno_ativo')),
    COUNT(*) FILTER (WHERE status IN ('em_contato', 'aguardando_assinatura', 'aluno_ativo')),
    COUNT(*) FILTER (WHERE status = 'aguardando_assinatura'),
    COUNT(*) FILTER (WHERE status = 'aluno_ativo')
  INTO v_match_leads, v_match_contato, v_match_propostas, v_match_fechados
  FROM public.conexoes
  WHERE personal_id = v_personal_id;

  SELECT COALESCE(SUM(valor_mensal), 0)
  INTO v_propostas_valor
  FROM public.planos
  WHERE personal_id = v_personal_id
    AND status = 'aguardando_assinatura';

  SELECT
    COALESCE(AVG(EXTRACT(EPOCH FROM (data_primeira_mensagem - criado_em)) / 3600.0) FILTER (WHERE data_primeira_mensagem IS NOT NULL AND data_primeira_mensagem >= criado_em), 0),
    COALESCE(AVG(EXTRACT(EPOCH FROM (data_fechamento - criado_em)) / 86400.0) FILTER (WHERE data_fechamento IS NOT NULL AND data_fechamento >= criado_em), 0)
  INTO v_tempo_resposta_horas, v_tempo_fechamento_dias
  FROM public.conexoes
  WHERE personal_id = v_personal_id;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'pendente'),
    COUNT(*) FILTER (WHERE status IN ('utilizado', 'aceito')),
    COUNT(*) FILTER (WHERE status = 'expirado'),
    COUNT(*) FILTER (WHERE status = 'revogado')
  INTO v_convites_total, v_convites_pendentes, v_convites_utilizados, v_convites_expirados, v_convites_revogados
  FROM public.convites_alunos
  WHERE personal_id = v_personal_id;

  SELECT COUNT(*)
  INTO v_cancelamentos_recentes
  FROM public.planos
  WHERE personal_id = v_personal_id
    AND status = 'cancelado'
    AND atualizado_em >= CURRENT_DATE - INTERVAL '30 days';

  IF v_match_leads > 0 THEN
    v_conversao_pct := (v_match_fechados::numeric / v_match_leads::numeric) * 100;
  END IF;

  IF v_match_leads >= 3 THEN
    IF v_conversao_pct < 20 THEN
      v_score := v_score - 20;
    ELSIF v_conversao_pct < 45 THEN
      v_score := v_score - 10;
    END IF;
  END IF;

  IF v_receita_total > 0 THEN
    v_inadimplencia_pct := (v_receita_atraso / v_receita_total) * 100;
  END IF;

  v_score := v_score - LEAST((v_inadimplencia_pct * 0.6)::integer, 30);
  IF v_cancelamentos_recentes > 0 THEN v_score := v_score - LEAST(v_cancelamentos_recentes * 6, 20); END IF;
  IF v_mrr_anterior > 0 AND v_mrr < v_mrr_anterior THEN v_score := v_score - 10; END IF;

  WITH base AS (
    SELECT
      c.id,
      c.usuario_id,
      COALESCE(split_part(u.nome, ' ', 1), 'Aluno') AS nome,
      COALESCE(c.confirmado_em, c.data_fechamento) AS inicio,
      (
        SELECT MAX(te.data_fim)
        FROM public.treinos_execucoes te
        WHERE te.conexao_id = c.id
      ) AS ultimo_treino,
      EXISTS (
        SELECT 1
        FROM public.training_programs tp
        WHERE tp.student_id = c.usuario_id
          AND tp.personal_id = v_personal_id
          AND tp.is_active = true
          AND COALESCE(tp.is_template, false) = false
      ) AS tem_treino
    FROM public.conexoes c
    LEFT JOIN public.usuarios u ON u.id = c.usuario_id
    WHERE c.personal_id = v_personal_id
      AND c.status = 'aluno_ativo'
  ), medidos AS (
    SELECT
      b.*,
      FLOOR(EXTRACT(EPOCH FROM (now() - COALESCE(b.ultimo_treino, b.inicio))) / 86400)::integer AS dias_ausente
    FROM base b
    WHERE COALESCE(b.ultimo_treino, b.inicio) IS NOT NULL
  )
  SELECT
    COUNT(*) FILTER (WHERE inicio <= now() - INTERVAL '10 days'),
    COUNT(*) FILTER (WHERE dias_ausente >= 10),
    COUNT(*) FILTER (WHERE NOT tem_treino AND inicio <= now() - INTERVAL '3 days'),
    (ARRAY_AGG(nome ORDER BY dias_ausente DESC) FILTER (WHERE dias_ausente >= 10))[1],
    MAX(dias_ausente) FILTER (WHERE dias_ausente >= 10)
  INTO v_elegiveis, v_sem_treinar, v_sem_treino_ativo, v_mais_ausente, v_mais_ausente_dias
  FROM medidos;

  SELECT COUNT(DISTINCT aluno_id)
  INTO v_renovacoes_vencidas
  FROM public.mensalidades
  WHERE personal_id = v_personal_id
    AND status = 'atrasado'
    AND data_vencimento < date_trunc('month', CURRENT_DATE);

  SELECT
    COALESCE(ROUND(AVG(nota)::numeric, 1), 0),
    COUNT(*)
  INTO v_nota_media, v_total_avaliacoes
  FROM public.avaliacoes
  WHERE personal_id = v_personal_id;

  IF v_elegiveis > 0 THEN
    v_score := v_score - LEAST(ROUND((v_sem_treinar::numeric / v_elegiveis::numeric) * 20)::integer, 20);
  END IF;
  v_score := v_score - LEAST(v_sem_treino_ativo * 3, 10);
  v_score := v_score - LEAST(v_renovacoes_vencidas * 2, 10);
  IF v_total_avaliacoes >= 3 AND v_nota_media < 4 THEN v_score := v_score - 10; END IF;
  IF v_alunos_ativos = 0 THEN v_score := LEAST(v_score, 65); END IF;

  v_score := GREATEST(0, LEAST(100, v_score));

  IF v_mrr >= v_mrr_anterior AND v_mrr > 0 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'positivo', 'texto', 'Receita recorrente estável ou em crescimento.');
  ELSIF v_mrr < v_mrr_anterior THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', 'Queda de receita fixa em relação ao mês anterior.');
  ELSE
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', 'Feche seu primeiro contrato ativo para iniciar sua receita fixa.');
  END IF;

  IF v_receita_total > 0 AND v_inadimplencia_pct <= 5 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'positivo', 'texto', 'Inadimplência controlada abaixo de 5%.');
  ELSIF v_inadimplencia_pct > 5 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', ROUND(v_inadimplencia_pct, 1) || '% do caixa do mês em atraso (R$ ' || ROUND(v_receita_atraso, 2) || ').');
  END IF;

  IF v_propostas_valor > 0 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', v_match_propostas || ' proposta(s) aguardando assinatura (R$ ' || ROUND(v_propostas_valor, 2) || ').');
  END IF;

  IF v_cancelamentos_recentes = 0 AND v_alunos_ativos > 0 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'positivo', 'texto', 'Zero cancelamentos nos últimos 30 dias.');
  ELSIF v_cancelamentos_recentes > 0 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', v_cancelamentos_recentes || ' cancelamento(s) recente(s) nos últimos 30 dias.');
  END IF;

  IF v_sem_treinar > 0 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', v_sem_treinar || ' aluno(s) sem treinar há 10 dias ou mais. Caso mais longo: ' || v_mais_ausente || ' (' || v_mais_ausente_dias || ' dias).');
  ELSIF v_elegiveis > 0 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'positivo', 'texto', 'Todos os alunos treinaram nos últimos 10 dias.');
  END IF;

  IF v_sem_treino_ativo > 0 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', v_sem_treino_ativo || ' aluno(s) sem treino ativo publicado.');
  END IF;

  IF v_renovacoes_vencidas > 0 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', v_renovacoes_vencidas || ' aluno(s) com renovação vencida de meses anteriores.');
  END IF;

  IF v_total_avaliacoes >= 3 AND v_nota_media < 4 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'negativo', 'texto', 'Nota média ' || v_nota_media || ' em ' || v_total_avaliacoes || ' avaliações.');
  ELSIF v_total_avaliacoes >= 1 AND v_nota_media >= 4.5 THEN
    v_motivos_score := v_motivos_score || jsonb_build_object('tipo', 'positivo', 'texto', 'Nota média ' || v_nota_media || ' em ' || v_total_avaliacoes || ' avaliação(ões).');
  END IF;

  SELECT
    p.nome,
    p.cref,
    COALESCE(p.cref_verificado, false) AS cref_verificado,
    p.foto_url,
    p.descricao,
    p.cidade,
    p.tempo_experiencia,
    p.instagram,
    p.tiktok,
    p.video_pitch,
    p.especialidades,
    p.servicos_oferecidos,
    p.status_agenda
  INTO v_personal
  FROM public.personals p
  WHERE p.id = v_personal_id;

  IF NULLIF(TRIM(COALESCE(v_personal.foto_url, '')), '') IS NOT NULL THEN
    v_score_marca := v_score_marca + 15;
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'foto', 'label', 'Foto profissional no perfil', 'concluido', true, 'pontos', 15);
  ELSE
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'foto', 'label', 'Adicionar foto profissional', 'concluido', false, 'pontos', 15);
  END IF;

  IF COALESCE(v_personal.cref_verificado, false) = true THEN
    v_score_marca := v_score_marca + 25;
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'cref', 'label', 'CREF verificado (Selo de Confiança)', 'concluido', true, 'pontos', 25);
  ELSE
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'cref', 'label', 'Validar CREF para ganhar selo oficial', 'concluido', false, 'pontos', 25);
  END IF;

  IF length(TRIM(COALESCE(v_personal.descricao, ''))) >= 40 THEN
    v_score_marca := v_score_marca + 15;
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'bio', 'label', 'Bio com proposta de valor clara', 'concluido', true, 'pontos', 15);
  ELSE
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'bio', 'label', 'Completar bio profissional (40+ caracteres)', 'concluido', false, 'pontos', 15);
  END IF;

  IF NULLIF(TRIM(COALESCE(v_personal.especialidades::text, '')), '') IS NOT NULL
     AND v_personal.especialidades::text NOT IN ('{}', '[]', '""') THEN
    v_score_marca := v_score_marca + 15;
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'especialidades', 'label', 'Especialidades definidas', 'concluido', true, 'pontos', 15);
  ELSE
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'especialidades', 'label', 'Definir especialidades de atendimento', 'concluido', false, 'pontos', 15);
  END IF;

  IF NULLIF(TRIM(COALESCE(v_personal.instagram, '')), '') IS NOT NULL
     OR NULLIF(TRIM(COALESCE(v_personal.tiktok, '')), '') IS NOT NULL THEN
    v_score_marca := v_score_marca + 10;
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'social', 'label', 'Redes sociais conectadas', 'concluido', true, 'pontos', 10);
  ELSE
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'social', 'label', 'Vincular Instagram ou TikTok no perfil', 'concluido', false, 'pontos', 10);
  END IF;

  IF v_total_avaliacoes >= 1 THEN
    v_score_marca := v_score_marca + 20;
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'avaliacoes', 'label', 'Prova social ativa (' || v_total_avaliacoes || ' avaliação)', 'concluido', true, 'pontos', 20);
  ELSE
    v_checklist_marca := v_checklist_marca || jsonb_build_object('chave', 'avaliacoes', 'label', 'Conquistar sua 1ª avaliação de aluno', 'concluido', false, 'pontos', 20);
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', dep.id,
        'nota', dep.nota,
        'comentario', dep.comentario,
        'criado_em', dep.criado_em,
        'aluno_nome', dep.aluno_nome
      )
    ),
    '[]'::jsonb
  )
  INTO v_depoimentos
  FROM (
    SELECT
      a.id,
      a.nota,
      a.comentario,
      a.criado_em,
      COALESCE(split_part(u.nome, ' ', 1), 'Aluno') AS aluno_nome
    FROM public.avaliacoes a
    LEFT JOIN public.usuarios u ON u.id = a.usuario_id
    WHERE a.personal_id = v_personal_id
      AND a.nota >= 4
      AND NULLIF(TRIM(COALESCE(a.comentario, '')), '') IS NOT NULL
    ORDER BY a.nota DESC, a.criado_em DESC
    LIMIT 5
  ) dep;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'aluno_id', r.aluno_id,
        'conexao_id', r.conexao_id,
        'nome', r.nome,
        'email', r.email,
        'valor_mensal', r.valor_mensal,
        'motivo', r.motivo,
        'prioridade', r.prioridade
      )
    ),
    '[]'::jsonb
  )
  INTO v_alunos_risco
  FROM (
    SELECT
      COALESCE(p.aluno_id, c.usuario_id) AS aluno_id,
      p.conexao_id,
      COALESCE(u.nome, 'Aluno') AS nome,
      COALESCE(u.email, '') AS email,
      COALESCE(p.valor_mensal, 0) AS valor_mensal,
      CASE
        WHEN COALESCE(p.acesso_bloqueado, false) = true THEN 'Acesso bloqueado por pendência'
        WHEN p.status = 'congelado' THEN 'Plano congelado (acompanhar retorno)'
        ELSE 'Sem feedback enviado há mais de 14 dias'
      END AS motivo,
      CASE
        WHEN COALESCE(p.acesso_bloqueado, false) = true THEN 'alta'
        WHEN p.status = 'congelado' THEN 'media'
        ELSE 'baixa'
      END AS prioridade
    FROM public.planos p
    JOIN public.conexoes c ON c.id = p.conexao_id
    LEFT JOIN public.usuarios u ON u.id = COALESCE(p.aluno_id, c.usuario_id)
    WHERE p.personal_id = v_personal_id
      AND (
        COALESCE(p.acesso_bloqueado, false) = true
        OR p.status = 'congelado'
        OR (
          p.status = 'ativo'
          AND c.status = 'aluno_ativo'
          AND (
            (
              COALESCE(c.data_recado, c.data_feedback) IS NOT NULL
              AND COALESCE(c.data_recado, c.data_feedback) < timezone('utc'::text, now()) - INTERVAL '14 days'
            )
            OR (
              COALESCE(c.data_recado, c.data_feedback) IS NULL
              AND COALESCE(c.confirmado_em, c.criado_em) < timezone('utc'::text, now()) - INTERVAL '14 days'
            )
          )
        )
      )
    ORDER BY
      CASE
        WHEN COALESCE(p.acesso_bloqueado, false) = true THEN 1
        WHEN p.status = 'congelado' THEN 2
        ELSE 3
      END,
      p.valor_mensal DESC NULLS LAST
    LIMIT 6
  ) r;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', id, 'tipo', tipo, 'alvo', alvo)), '[]'::jsonb)
  INTO v_metas
  FROM public.metas_negocio
  WHERE personal_id = v_personal_id;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo, 'icone', icone, 'descricao', descricao)), '[]'::jsonb)
  INTO v_conquistas
  FROM public.conquistas_personal
  WHERE personal_id = v_personal_id;

  WITH meses AS (
    SELECT generate_series(
      date_trunc('month', CURRENT_DATE - INTERVAL '5 months'),
      date_trunc('month', CURRENT_DATE),
      INTERVAL '1 month'
    ) AS data_mes
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'mes_ref', to_char(m.data_mes, 'YYYY-MM'),
        'mes_num', EXTRACT(MONTH FROM m.data_mes)::integer,
        'ano_num', EXTRACT(YEAR FROM m.data_mes)::integer,
        'faturamento', COALESCE((
          SELECT SUM(COALESCE(f.valor_pago, f.valor_cobrado))
          FROM public.mensalidades f
          WHERE f.personal_id = v_personal_id
            AND f.status = 'pago'
            AND date_trunc('month', COALESCE(f.data_pagamento, f.data_vencimento)) = m.data_mes
        ), 0)
      )
      ORDER BY m.data_mes ASC
    ),
    '[]'::jsonb
  )
  INTO v_historico
  FROM meses m;

  RETURN jsonb_build_object(
    'mrr', v_mrr,
    'mrr_anterior', v_mrr_anterior,
    'receita_total', v_receita_total,
    'receita_recebida', v_receita_recebida,
    'receita_pendente', v_receita_pendente,
    'receita_atraso', v_receita_atraso,
    'alunos_ativos', v_alunos_ativos,
    'contratos_ativos', v_contratos_ativos,
    'ticket_medio', CASE WHEN v_alunos_ativos > 0 THEN ROUND(v_mrr / v_alunos_ativos, 2) ELSE 0 END,
    'funil', jsonb_build_object(
      'leads', v_match_leads,
      'em_contato', v_match_contato,
      'propostas_aguardando', v_match_propostas,
      'propostas_valor', v_propostas_valor,
      'fechados', v_match_fechados,
      'tempo_resposta_horas', ROUND(v_tempo_resposta_horas, 1),
      'tempo_fechamento_dias', ROUND(v_tempo_fechamento_dias, 1)
    ),
    'funil_convites', jsonb_build_object(
      'total', v_convites_total,
      'pendentes', v_convites_pendentes,
      'utilizados', v_convites_utilizados,
      'expirados', v_convites_expirados,
      'revogados', v_convites_revogados
    ),
    'distribuicao', jsonb_build_object(
      'consultoria', v_dist_consultoria,
      'presencial', v_dist_presencial,
      'receita_consultoria', v_receita_consultoria,
      'receita_presencial', v_receita_presencial
    ),
    'score', v_score,
    'score_motivos', v_motivos_score,
    'marca', jsonb_build_object(
      'score_marca', v_score_marca,
      'nota_media', v_nota_media,
      'total_avaliacoes', v_total_avaliacoes,
      'checklist', v_checklist_marca,
      'depoimentos', v_depoimentos,
      'perfil', jsonb_build_object(
        'nome', COALESCE(v_personal.nome, 'Personal Trainer'),
        'cref', v_personal.cref,
        'cref_verificado', COALESCE(v_personal.cref_verificado, false),
        'foto_url', v_personal.foto_url,
        'cidade', v_personal.cidade,
        'tempo_experiencia', v_personal.tempo_experiencia,
        'instagram', v_personal.instagram,
        'especialidades', v_personal.especialidades,
        'servicos_oferecidos', v_personal.servicos_oferecidos
      )
    ),
    'alunos_risco', v_alunos_risco,
    'metas', v_metas,
    'conquistas', v_conquistas,
    'historico', v_historico
  );
END;
$function$;
