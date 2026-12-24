DROP POLICY IF EXISTS "Personal acessa seus logs" ON public.historico_financeiro_logs;
DROP POLICY IF EXISTS "Personal le seus logs" ON public.historico_financeiro_logs;
DROP POLICY IF EXISTS "Personal registra log de aluno vinculado" ON public.historico_financeiro_logs;

CREATE POLICY "Personal le seus logs" ON public.historico_financeiro_logs
  FOR SELECT TO authenticated
  USING (personal_id = (SELECT auth.uid()));

CREATE POLICY "Personal registra log de aluno vinculado" ON public.historico_financeiro_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    personal_id = (SELECT auth.uid())
    AND (
      aluno_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.conexoes c
        WHERE c.personal_id = (SELECT auth.uid())
          AND c.usuario_id = historico_financeiro_logs.aluno_id
      )
    )
  );
