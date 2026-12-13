-- Fase 1 (Auditoria Forense 2026-12-05) · B1
-- `conexoes.origem` não existe. Em vez de duplicar dado numa coluna nova, criamos um
-- CAMPO COMPUTADO do PostgREST: uma função que recebe a linha de `conexoes`.
-- Assim `select("..., origem")` volta a funcionar e a fonte única continua sendo
-- `planos.origem_contrato` ('match' | 'convite').
-- Roda como INVOKER: respeita a RLS de planos/convites_alunos de quem consulta.

CREATE OR REPLACE FUNCTION public.origem(c public.conexoes)
RETURNS text
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (
      SELECT p.origem_contrato
      FROM public.planos p
      WHERE p.conexao_id = c.id
      ORDER BY (p.status IN ('ativo', 'congelado', 'aguardando_assinatura')) DESC,
               p.created_at DESC
      LIMIT 1
    ),
    (
      SELECT 'convite'
      FROM public.convites_alunos ca
      WHERE ca.personal_id = c.personal_id
        AND ca.usado_por = c.usuario_id
      LIMIT 1
    ),
    'match'
  );
$function$;

REVOKE ALL ON FUNCTION public.origem(public.conexoes) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.origem(public.conexoes) TO authenticated;

NOTIFY pgrst, 'reload schema';
