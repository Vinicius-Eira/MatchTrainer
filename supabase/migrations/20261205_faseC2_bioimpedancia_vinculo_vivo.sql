-- =====================================================================
-- Fase C.2 (LGPD art. 11): dados de bioimpedancia em aluno_evolucao
-- Achado do QA automatizado (T9.5): o ex-personal (conexao 'inativo')
-- continuava lendo as linhas de bioimpedancia do ex-aluno. A Fase 5 ja
-- protegia os ARQUIVOS (bucket bioimpedancia-documentos); faltavam as LINHAS.
-- Regra igual a do Storage: o personal so acessa enquanto o vinculo esta vivo.
-- As policies do aluno (com e sem personal) nao mudam: ele sempre ve o proprio historico.
-- =====================================================================

DROP POLICY IF EXISTS "Personal gerencia evolucao dos seus alunos" ON public.aluno_evolucao;

CREATE POLICY "Personal gerencia evolucao dos seus alunos"
  ON public.aluno_evolucao
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conexoes c
       WHERE c.id = aluno_evolucao.conexao_id
         AND c.personal_id = auth.uid()
         AND c.status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.conexoes c
       WHERE c.id = aluno_evolucao.conexao_id
         AND c.personal_id = auth.uid()
         AND c.status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno')
    )
  );
