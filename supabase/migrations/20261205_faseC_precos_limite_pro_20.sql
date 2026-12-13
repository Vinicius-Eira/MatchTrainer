-- =====================================================================
-- Fase C: Personal Pro passa de 15 para 20 vagas de alunos
-- Vagas = conexoes ativas + convites pendentes (personal_vagas_ocupadas).
-- Matriz final: Trial 5 | Gratis 3 | Pro 20 | Elite e admin ilimitado (NULL).
-- Os gatilhos trg_conexoes_limite_alunos e trg_convites_limite_alunos e o
-- get_my_entitlements (max_alunos) leem esta funcao: nada mais muda.
-- Precos nao vivem no banco (so no app e nas lojas).
-- =====================================================================

CREATE OR REPLACE FUNCTION public.limite_alunos_personal(p_personal_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF public.eh_admin(p_personal_id) THEN
    RETURN NULL;
  END IF;

  RETURN CASE public.plano_estado(p_personal_id, 'personal')
    WHEN 'trial' THEN 5
    WHEN 'free'  THEN 3
    WHEN 'pro'   THEN 20
    ELSE NULL
  END;
END;
$function$;

-- Mesmo corpo da versao em producao; muda SO o texto da mensagem do personal,
-- alinhado ao app: o limite conta vagas (ativos + convites pendentes).
CREATE OR REPLACE FUNCTION public.garantir_vaga_aluno(p_personal_id uuid, p_ignorar_conexao uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_max    integer;
  v_estado text;
  v_nome   text;
BEGIN
  v_max := public.limite_alunos_personal(p_personal_id);
  IF v_max IS NULL THEN
    RETURN;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('vagas_alunos:' || p_personal_id::text, 0));

  IF public.personal_vagas_ocupadas(p_personal_id, p_ignorar_conexao) >= v_max THEN
    v_estado := public.plano_estado(p_personal_id, 'personal');
    v_nome := CASE v_estado WHEN 'trial' THEN 'Trial' WHEN 'pro' THEN 'Pro' ELSE 'Grátis' END;

    IF auth.uid() = p_personal_id THEN
      RAISE EXCEPTION USING
        MESSAGE = format('Seu plano %s permite até %s vagas de alunos (ativos + convites pendentes). Faça upgrade para adicionar novos alunos.', v_nome, v_max),
        HINT = 'LIMITE_ALUNOS',
        ERRCODE = 'P0001';
    ELSE
      RAISE EXCEPTION USING
        MESSAGE = 'Este Personal Trainer atingiu o limite de alunos do plano atual e não pode aceitar novos alunos agora.',
        HINT = 'LIMITE_ALUNOS',
        ERRCODE = 'P0001';
    END IF;
  END IF;
END;
$function$;
