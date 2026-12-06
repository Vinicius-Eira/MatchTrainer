-- =====================================================================
-- Blindagem de Segurança Pré-Beta (2026-12-06)
-- Corrige os avisos do Supabase Advisor registrados na Fase 3:
--   (1) funções SECURITY DEFINER / RPCs executáveis por anon ou PUBLIC
--   (2) funções com search_path mutável
--
-- Idempotente: cada função é verificada com to_regprocedure antes do
-- REVOKE/GRANT/ALTER. Rodar de novo não muda nada.
--
-- Observação Supabase: o schema public tem DEFAULT PRIVILEGES que concedem
-- EXECUTE explicitamente a anon, authenticated e service_role. Por isso o
-- REVOKE precisa citar anon (e authenticated) além de PUBLIC.
-- service_role nunca é revogado.
--
-- Triggers: o PostgreSQL não checa EXECUTE ao disparar um trigger, então
-- revogar de todos os papéis da API não afeta o funcionamento deles.
-- =====================================================================

BEGIN;

DO $$
DECLARE
  v_sig text;

  -- (A1) Precisa continuar acessível SEM login: chamada antes do signUp
  --      na ativação de conta do aluno por convite.
  publicas_anon text[] := ARRAY[
    'public.verificar_convite_para_cadastro(text,text)'
  ];

  -- (A2) RPCs usadas pelo app com usuário logado: sai anon/PUBLIC,
  --      fica authenticated (+ service_role).
  apenas_autenticado text[] := ARRAY[
    'public.aceitar_contrato_aluno(uuid,uuid)',
    'public.recusar_contrato_aluno(uuid,uuid,text)',
    'public.consumir_convite_aluno(text)',
    'public.delete_user_account()',
    'public.enviar_proposta_match(uuid,numeric,text,integer,text,text,text)',
    'public.gerar_convite_aluno(text,text,numeric,text,integer,text,text,text)',
    'public.reemitir_convite_aluno(uuid)',
    'public.revogar_convite_aluno(uuid)',
    'public.listar_convites_personal()',
    'public.get_avaliacoes_publicas_personal(uuid)',
    'public.get_business_kpis(uuid)',
    'public.get_match_personals(numeric,integer,integer)',
    'public.get_media_avaliacoes(uuid)',
    'public.get_personal_rating(uuid)',
    'public.get_nao_lidas(uuid,uuid)',
    'public.request_ai_insight(uuid)',
    'public.salvar_meta_negocio(text,numeric)',
    'public.sync_app_command(jsonb)',
    'public.verificar_disponibilidade_cref(text)'
  ];

  -- (B) Funções de trigger: nunca devem ser chamadas via /rest/v1/rpc.
  triggers text[] := ARRAY[
    'public.create_trial_subscription()',
    'public.handle_new_user()',
    'public.iniciar_jornada_personal()',
    'public.iniciar_plano_financeiro()',
    'public.proteger_cref_personal()',
    'public.trigger_event_consumer()',
    'public.enforce_vinculo_state_machine()',
    'public.enqueue_event_for_processing()',
    'public.prevent_domain_event_mutation()',
    'public.prevent_event_mutation()',
    'public.protect_immutable_fields()',
    'public.trg_preencher_datas_funil_conexoes()',
    'public.update_conversa_last_message()',
    'public.update_modified_column()'
  ];

  -- (C) Exclusivas de service_role ou chamadas só por outra função
  --     SECURITY DEFINER (que roda como dono e não depende deste GRANT).
  apenas_service_role text[] := ARRAY[
    'public.build_student_context(uuid)',                        -- Edge Functions com service_role
    'public.build_student_context(uuid,context_purpose,uuid)',   -- Edge Functions com service_role
    'public.handle_aprovar_sugestao(uuid,uuid,jsonb)',           -- chamada por sync_app_command
    'public.handle_relatar_dor(uuid,uuid,jsonb)',                -- chamada por sync_app_command
    'public.cmd_aluno_substituir_exercicio(uuid,uuid,uuid,uuid,text)', -- sem uso no app
    'public.cmd_personal_aceitar_sugestao_ia(uuid,uuid)',        -- sem uso no app
    'public.cmd_personal_assumir_sessao(uuid,uuid)',             -- sem uso no app
    'public.increment_total_alunos(uuid,integer)'                -- sem uso no app; altera personals
  ];

  -- (D) search_path fixo (19 avisos do Advisor).
  sp_public text[] := ARRAY[
    'public.build_student_context(uuid)',
    'public.build_student_context(uuid,context_purpose,uuid)',
    'public.get_personal_rating(uuid)',
    'public.trigger_event_consumer()',
    'public.cmd_personal_aceitar_sugestao_ia(uuid,uuid)',
    'public.cmd_personal_assumir_sessao(uuid,uuid)',
    'public.enforce_vinculo_state_machine()',
    'public.enqueue_event_for_processing()',
    'public.get_nao_lidas(uuid,uuid)',
    'public.handle_aprovar_sugestao(uuid,uuid,jsonb)',
    'public.handle_relatar_dor(uuid,uuid,jsonb)',
    'public.increment_total_alunos(uuid,integer)',
    'public.prevent_domain_event_mutation()',
    'public.prevent_event_mutation()',
    'public.protect_immutable_fields()',
    'public.trg_preencher_datas_funil_conexoes()',
    'public.update_conversa_last_message()',
    'public.update_modified_column()'
  ];
  -- usa uuid_generate_v4() (uuid-ossp mora no schema extensions)
  sp_public_ext text[] := ARRAY[
    'public.cmd_aluno_substituir_exercicio(uuid,uuid,uuid,uuid,text)'
  ];
BEGIN
  -- (A1)
  FOREACH v_sig IN ARRAY publicas_anon LOOP
    IF to_regprocedure(v_sig) IS NOT NULL THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC', v_sig);
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated, service_role', v_sig);
    END IF;
  END LOOP;

  -- (A2)
  FOREACH v_sig IN ARRAY apenas_autenticado LOOP
    IF to_regprocedure(v_sig) IS NOT NULL THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', v_sig);
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', v_sig);
    END IF;
  END LOOP;

  -- (B) e (C)
  FOREACH v_sig IN ARRAY triggers || apenas_service_role LOOP
    IF to_regprocedure(v_sig) IS NOT NULL THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', v_sig);
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', v_sig);
    END IF;
  END LOOP;

  -- (D)
  FOREACH v_sig IN ARRAY sp_public LOOP
    IF to_regprocedure(v_sig) IS NOT NULL THEN
      EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', v_sig);
    END IF;
  END LOOP;
  FOREACH v_sig IN ARRAY sp_public_ext LOOP
    IF to_regprocedure(v_sig) IS NOT NULL THEN
      EXECUTE format('ALTER FUNCTION %s SET search_path = public, extensions, pg_temp', v_sig);
    END IF;
  END LOOP;
END
$$;

COMMIT;

-- Fora do escopo desta migration (registrado como pendência):
--   * extensão unaccent no schema public: get_match_personals depende dela;
--     mover exige ajustar essa função e testar o Match.
--   * proteção de senha vazada (HaveIBeenPwned): liga no painel Auth.
--   * tabelas com RLS ligada e sem policy: intencional (só service_role).
