DROP POLICY IF EXISTS "Aluno edita propria avaliacao" ON public.avaliacoes;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.avaliacoes FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_resumo_avaliacoes_personal(p_personal_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_media numeric(3,1);
  v_total integer;
  v_minha RECORD;
  v_tem_vinculo boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado.';
  END IF;

  SELECT COALESCE(AVG(a.nota)::numeric(3,1), 0), COUNT(*)::integer
  INTO v_media, v_total
  FROM public.avaliacoes a
  WHERE a.personal_id = p_personal_id;

  SELECT a.id, a.nota, a.comentario, a.criado_em
  INTO v_minha
  FROM public.avaliacoes a
  WHERE a.personal_id = p_personal_id
    AND a.usuario_id = v_uid
  LIMIT 1;

  SELECT EXISTS (
    SELECT 1
    FROM public.conexoes c
    WHERE c.usuario_id = v_uid
      AND c.personal_id = p_personal_id
      AND c.status IN ('aluno_ativo', 'inativo')
  )
  INTO v_tem_vinculo;

  RETURN jsonb_build_object(
    'media', v_media,
    'total', v_total,
    'pode_avaliar', (v_tem_vinculo AND v_minha.id IS NULL AND v_uid <> p_personal_id),
    'minha_avaliacao', CASE
      WHEN v_minha.id IS NULL THEN NULL
      ELSE jsonb_build_object(
        'id', v_minha.id,
        'nota', v_minha.nota,
        'comentario', v_minha.comentario,
        'criado_em', v_minha.criado_em
      )
    END
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.enviar_avaliacao_personal(
  p_personal_id uuid,
  p_nota integer,
  p_comentario text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_comentario text := NULLIF(TRIM(COALESCE(p_comentario, '')), '');
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado.';
  END IF;

  IF p_nota IS NULL OR p_nota < 1 OR p_nota > 5 THEN
    RAISE EXCEPTION 'A nota precisa ser de 1 a 5 estrelas.';
  END IF;

  IF v_comentario IS NOT NULL AND char_length(v_comentario) > 600 THEN
    RAISE EXCEPTION 'O comentario pode ter no maximo 600 caracteres.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.conexoes c
    WHERE c.usuario_id = v_uid
      AND c.personal_id = p_personal_id
      AND c.status IN ('aluno_ativo', 'inativo')
  ) THEN
    RAISE EXCEPTION 'Apenas alunos com parceria com este personal podem avaliar.';
  END IF;

  INSERT INTO public.avaliacoes (usuario_id, personal_id, nota, comentario)
  VALUES (v_uid, p_personal_id, p_nota, v_comentario)
  ON CONFLICT (usuario_id, personal_id) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Voce ja avaliou este personal.' USING ERRCODE = 'unique_violation';
  END IF;

  RETURN public.get_resumo_avaliacoes_personal(p_personal_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.get_resumo_avaliacoes_personal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_resumo_avaliacoes_personal(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.enviar_avaliacao_personal(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enviar_avaliacao_personal(uuid, integer, text) TO authenticated, service_role;
