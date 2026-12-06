-- Fase 1 (Auditoria Forense 2026-12-05) · B6
-- Novos uploads do bucket `exercise-media` passam a usar o caminho `${auth.uid()}/<uuid>.<ext>`.
-- A policy de INSERT, que antes aceitava qualquer caminho para qualquer autenticado,
-- passa a exigir a pasta do próprio usuário. Leitura continua aberta a autenticados
-- (os objetos antigos em `midias/` seguem acessíveis). UPDATE/DELETE seguem por `owner`.
-- Idempotente: DROP POLICY IF EXISTS + CREATE.

DROP POLICY IF EXISTS "Upload de mídias para usuários autenticados" ON storage.objects;
DROP POLICY IF EXISTS "Upload de midia propria em exercise-media" ON storage.objects;

CREATE POLICY "Upload de midia propria em exercise-media"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'exercise-media'
  AND (storage.foldername(name))[1] = (auth.uid())::text
);
