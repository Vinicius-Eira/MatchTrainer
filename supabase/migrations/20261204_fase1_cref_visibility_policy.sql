-- Fase 1: CREF visibilidade sem bloquear Match
-- 1) Policy de SELECT em personals: trocar cref_verificado por ativo
-- 2) RPC get_match_personals: remover filtro COALESCE(p.cref_verificado, false) = true

-- ========================================
-- 1. Alterar policy de SELECT em personals
-- ========================================
DROP POLICY IF EXISTS "Leitura de personals para autenticados" ON public.personals;

CREATE POLICY "Leitura de personals para autenticados"
  ON public.personals
  FOR SELECT
  TO authenticated
  USING (
    (ativo = true)
    OR (auth.uid() = id)
    OR (EXISTS (
      SELECT 1 FROM conexoes c
      WHERE c.personal_id = personals.id AND c.usuario_id = auth.uid()
    ))
  );

-- ========================================
-- 2. Remover filtro cref_verificado da RPC
-- ========================================
-- A linha removida do WHERE da CTE BasePersonals era:
--   AND COALESCE(p.cref_verificado, false) = true
-- O filtro p.ativo = true ja existe e e suficiente.
-- A funcao completa e recriada via DO block com replace().
DO $$
DECLARE
  v_def text;
BEGIN
  SELECT pg_get_functiondef(oid) INTO v_def
  FROM pg_proc
  WHERE proname = 'get_match_personals' AND pronamespace = 'public'::regnamespace;

  v_def := replace(v_def, '      AND COALESCE(p.cref_verificado, false) = true' || chr(10), '');

  EXECUTE v_def;
END;
$$;
