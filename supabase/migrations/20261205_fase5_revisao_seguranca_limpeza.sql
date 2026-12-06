-- Fase 5 (Revisão Tripla 2026-12-05) · Segurança e integridade
-- Idempotente: DROP POLICY IF EXISTS + CREATE POLICY, CREATE TABLE IF NOT EXISTS, operações guardadas por NOT EXISTS.

-- =============================================================================
-- 1. feedbacks_app: RLS ligado SEM nenhuma policy = todo INSERT do app falha.
--    A tela "Feedback do Personal" (use-feedback-personal.ts) nunca conseguiu gravar (0 linhas na tabela).
--    Cada usuário só grava e lê o próprio feedback.
-- =============================================================================
DROP POLICY IF EXISTS "Usuario envia proprio feedback" ON public.feedbacks_app;
CREATE POLICY "Usuario envia proprio feedback"
  ON public.feedbacks_app FOR INSERT
  TO authenticated
  WITH CHECK (usuario_id = auth.uid());

DROP POLICY IF EXISTS "Usuario ve proprio feedback" ON public.feedbacks_app;
CREATE POLICY "Usuario ve proprio feedback"
  ON public.feedbacks_app FOR SELECT
  TO authenticated
  USING (usuario_id = auth.uid());

-- =============================================================================
-- 2. bioimpedancia-documentos (pasta = id da conexão): hoje QUALQUER conexão dá acesso,
--    inclusive lead pendente e parceria encerrada (inativo). Após encerrar a parceria, o
--    ex-personal continuaria lendo os exames do aluno (dado de saúde, LGPD art. 11).
--    Regra nova: o aluno da conexão sempre acessa; o personal só enquanto o vínculo está vivo.
--    As policies da pasta "user_<uid>" (aluno autônomo) não mudam.
-- =============================================================================
DROP POLICY IF EXISTS "Vinculo le documentos bioimpedancia" ON storage.objects;
CREATE POLICY "Vinculo le documentos bioimpedancia"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'bioimpedancia-documentos'
    AND EXISTS (
      SELECT 1 FROM public.conexoes c
       WHERE c.id::text = (storage.foldername(objects.name))[1]
         AND (
           c.usuario_id = auth.uid()
           OR (c.personal_id = auth.uid() AND c.status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno'))
         )
    )
  );

DROP POLICY IF EXISTS "Vinculo envia documentos bioimpedancia" ON storage.objects;
CREATE POLICY "Vinculo envia documentos bioimpedancia"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'bioimpedancia-documentos'
    AND EXISTS (
      SELECT 1 FROM public.conexoes c
       WHERE c.id::text = (storage.foldername(objects.name))[1]
         AND (
           c.usuario_id = auth.uid()
           OR (c.personal_id = auth.uid() AND c.status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno'))
         )
    )
  );

DROP POLICY IF EXISTS "Vinculo exclui documentos bioimpedancia" ON storage.objects;
CREATE POLICY "Vinculo exclui documentos bioimpedancia"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'bioimpedancia-documentos'
    AND EXISTS (
      SELECT 1 FROM public.conexoes c
       WHERE c.id::text = (storage.foldername(objects.name))[1]
         AND (
           c.usuario_id = auth.uid()
           OR (c.personal_id = auth.uid() AND c.status IN ('aluno_ativo', 'aguardando_assinatura', 'aguardando_aluno'))
         )
    )
  );

-- =============================================================================
-- 3. Bucket avatars (legado, o app não usa mais): INSERT liberado para qualquer logado em
--    qualquer caminho. Passa a exigir a pasta do próprio usuário, como os demais buckets.
-- =============================================================================
DROP POLICY IF EXISTS "Utilizadores autenticados podem enviar fotos" ON storage.objects;
CREATE POLICY "Utilizadores autenticados podem enviar fotos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- =============================================================================
-- 4. Limpeza das duplicatas órfãs em exercises
--    As 12 cópias de "Supino Inclinado na Máquina" (e outras 3 linhas) pertencem a uma conta
--    excluída (personal_id sem registro em auth.users/personals) e não são referenciadas por
--    nenhuma ficha, template, sessão ou regra. Antes de remover, cópia integral vai para
--    arquivo_exercises_orfaos (nada se perde; dá para restaurar com INSERT ... SELECT).
--    Os arquivos de mídia no Storage NÃO são apagados aqui.
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.arquivo_exercises_orfaos (
  LIKE public.exercises INCLUDING DEFAULTS
);
ALTER TABLE public.arquivo_exercises_orfaos ADD COLUMN IF NOT EXISTS arquivado_em timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.arquivo_exercises_orfaos ENABLE ROW LEVEL SECURITY; -- sem policy: só service_role/SQL

CREATE TEMP TABLE _exercises_orfaos ON COMMIT DROP AS
SELECT e.id
  FROM public.exercises e
 WHERE e.personal_id IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM public.personals p WHERE p.id = e.personal_id)
   AND NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = e.personal_id)
   AND NOT EXISTS (SELECT 1 FROM public.planned_exercises x WHERE x.exercise_id = e.id)
   AND NOT EXISTS (SELECT 1 FROM public.template_exercises x WHERE x.exercise_id = e.id)
   AND NOT EXISTS (SELECT 1 FROM public.session_exercises x WHERE x.exercise_id = e.id OR x.substituted_by_exercise_id = e.id)
   AND NOT EXISTS (SELECT 1 FROM public.workout_exercises x WHERE x.exercise_id = e.id)
   AND NOT EXISTS (SELECT 1 FROM public.autonomy_rules x WHERE x.substituted_by_exercise_id = e.id);

INSERT INTO public.arquivo_exercises_orfaos
SELECT e.*, now()
  FROM public.exercises e
 WHERE e.id IN (SELECT id FROM _exercises_orfaos)
   AND NOT EXISTS (SELECT 1 FROM public.arquivo_exercises_orfaos a WHERE a.id = e.id);

DELETE FROM public.exercises e
 WHERE e.id IN (SELECT id FROM _exercises_orfaos)
   AND EXISTS (SELECT 1 FROM public.arquivo_exercises_orfaos a WHERE a.id = e.id);
