-- =============================================
-- Fase 4B: Storage policies para aluno autonomo
-- Bucket bioimpedancia-documentos, pasta user_{auth.uid()}/
-- Idempotente, seguro para re-execucao
-- =============================================

DROP POLICY IF EXISTS "Autonomo envia documentos bioimpedancia" ON storage.objects;
CREATE POLICY "Autonomo envia documentos bioimpedancia"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'bioimpedancia-documentos'
    AND (storage.foldername(name))[1] = concat('user_', auth.uid()::text)
  );

DROP POLICY IF EXISTS "Autonomo le documentos bioimpedancia" ON storage.objects;
CREATE POLICY "Autonomo le documentos bioimpedancia"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'bioimpedancia-documentos'
    AND (storage.foldername(name))[1] = concat('user_', auth.uid()::text)
  );

DROP POLICY IF EXISTS "Autonomo exclui documentos bioimpedancia" ON storage.objects;
CREATE POLICY "Autonomo exclui documentos bioimpedancia"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'bioimpedancia-documentos'
    AND (storage.foldername(name))[1] = concat('user_', auth.uid()::text)
  );
