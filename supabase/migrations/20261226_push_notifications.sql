CREATE TABLE IF NOT EXISTS public.user_push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE CHECK (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'),
  plataforma text NOT NULL CHECK (plataforma IN ('android', 'ios')),
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_push_tokens_user_ativo ON public.user_push_tokens (user_id) WHERE ativo;

ALTER TABLE public.user_push_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuario ve seus tokens" ON public.user_push_tokens;
CREATE POLICY "Usuario ve seus tokens" ON public.user_push_tokens
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuario cadastra seus tokens" ON public.user_push_tokens;
CREATE POLICY "Usuario cadastra seus tokens" ON public.user_push_tokens
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuario atualiza seus tokens" ON public.user_push_tokens;
CREATE POLICY "Usuario atualiza seus tokens" ON public.user_push_tokens
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuario remove seus tokens" ON public.user_push_tokens;
CREATE POLICY "Usuario remove seus tokens" ON public.user_push_tokens
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

REVOKE ALL ON public.user_push_tokens FROM anon;

CREATE OR REPLACE FUNCTION public.registrar_push_token(p_token text, p_plataforma text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario nao autenticado.';
  END IF;
  IF p_token IS NULL OR p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$' THEN
    RAISE EXCEPTION 'Token de push invalido.';
  END IF;
  IF p_plataforma NOT IN ('android', 'ios') THEN
    RAISE EXCEPTION 'Plataforma invalida.';
  END IF;
  INSERT INTO public.user_push_tokens (user_id, token, plataforma, ativo, atualizado_em)
  VALUES (v_uid, p_token, p_plataforma, true, now())
  ON CONFLICT (token) DO UPDATE
    SET user_id = EXCLUDED.user_id,
        plataforma = EXCLUDED.plataforma,
        ativo = true,
        atualizado_em = now();
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_push_token(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_push_token(text, text) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'push_segredo_interno') THEN
    PERFORM vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'push_segredo_interno',
      'Autentica os gatilhos do banco na Edge Function enviar-push'
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.push_validar_segredo(p_segredo text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p_segredo IS NOT NULL AND EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'push_segredo_interno' AND decrypted_secret = p_segredo
  );
$$;

REVOKE ALL ON FUNCTION public.push_validar_segredo(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.push_validar_segredo(text) TO service_role;

CREATE OR REPLACE FUNCTION public.push_disparar(p_tipo text, p_destinatario uuid, p_ref jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_segredo text;
BEGIN
  IF p_destinatario IS NULL OR p_destinatario IS NOT DISTINCT FROM auth.uid() THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_push_tokens WHERE user_id = p_destinatario AND ativo) THEN
    RETURN;
  END IF;
  SELECT decrypted_secret INTO v_segredo FROM vault.decrypted_secrets WHERE name = 'push_segredo_interno' LIMIT 1;
  IF v_segredo IS NULL THEN
    RETURN;
  END IF;
  PERFORM net.http_post(
    url := 'https://gqrctcdobltjvstpbftb.supabase.co/functions/v1/enviar-push',
    body := jsonb_build_object(
      'tipo', p_tipo,
      'destinatario_id', p_destinatario,
      'remetente_id', auth.uid(),
      'ref', COALESCE(p_ref, '{}'::jsonb)
    ),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-segredo', v_segredo)
  );
EXCEPTION WHEN OTHERS THEN
  RETURN;
END;
$$;

REVOKE ALL ON FUNCTION public.push_disparar(text, uuid, jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_push_conexoes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.usuario_id IS NOT NULL AND auth.uid() IS NOT DISTINCT FROM NEW.usuario_id THEN
      PERFORM public.push_disparar('novo_match', NEW.personal_id, jsonb_build_object('conexao_id', NEW.id));
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'aluno_ativo' THEN
      PERFORM public.push_disparar('match_confirmado', NEW.personal_id, jsonb_build_object('conexao_id', NEW.id));
    ELSIF NEW.status = 'inativo' AND auth.uid() IS DISTINCT FROM NEW.usuario_id THEN
      PERFORM public.push_disparar('convite_avaliacao', NEW.usuario_id, jsonb_build_object('conexao_id', NEW.id));
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_conexoes ON public.conexoes;
CREATE TRIGGER trg_push_conexoes
  AFTER INSERT OR UPDATE OF status ON public.conexoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_conexoes();

CREATE OR REPLACE FUNCTION public.trg_push_planos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'aguardando_assinatura' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    PERFORM public.push_disparar(
      'proposta_recebida',
      NEW.aluno_id,
      jsonb_build_object('conexao_id', NEW.conexao_id, 'personal_id', NEW.personal_id)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_planos ON public.planos;
CREATE TRIGGER trg_push_planos
  AFTER INSERT OR UPDATE OF status ON public.planos
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_planos();

CREATE OR REPLACE FUNCTION public.trg_push_mensagens()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conexao record;
BEGIN
  SELECT usuario_id, personal_id INTO v_conexao FROM public.conexoes WHERE id = NEW.conexao_id;
  IF FOUND THEN
    PERFORM public.push_disparar(
      'nova_mensagem',
      CASE WHEN NEW.remetente_id = v_conexao.personal_id THEN v_conexao.usuario_id ELSE v_conexao.personal_id END,
      jsonb_build_object('conexao_id', NEW.conexao_id, 'mensagem_id', NEW.id)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_mensagens ON public.mensagens;
CREATE TRIGGER trg_push_mensagens
  AFTER INSERT ON public.mensagens
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_mensagens();

CREATE OR REPLACE FUNCTION public.trg_push_training_programs()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.student_id IS NOT NULL AND NOT COALESCE(NEW.is_template, false) AND COALESCE(NEW.is_active, true) THEN
    PERFORM public.push_disparar(
      'novo_treino',
      NEW.student_id,
      jsonb_build_object('program_id', NEW.id, 'personal_id', NEW.personal_id)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_training_programs ON public.training_programs;
CREATE TRIGGER trg_push_training_programs
  AFTER INSERT ON public.training_programs
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_training_programs();

CREATE OR REPLACE FUNCTION public.trg_push_treinos_execucoes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_personal uuid;
BEGIN
  IF NEW.conexao_id IS NOT NULL THEN
    SELECT personal_id INTO v_personal FROM public.conexoes WHERE id = NEW.conexao_id;
    PERFORM public.push_disparar(
      'treino_concluido',
      v_personal,
      jsonb_build_object('conexao_id', NEW.conexao_id, 'execucao_id', NEW.id)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_treinos_execucoes ON public.treinos_execucoes;
CREATE TRIGGER trg_push_treinos_execucoes
  AFTER INSERT ON public.treinos_execucoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_treinos_execucoes();

CREATE OR REPLACE FUNCTION public.trg_push_avaliacoes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.push_disparar('nova_avaliacao', NEW.personal_id, jsonb_build_object('avaliacao_id', NEW.id));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_avaliacoes ON public.avaliacoes;
CREATE TRIGGER trg_push_avaliacoes
  AFTER INSERT ON public.avaliacoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_avaliacoes();

CREATE OR REPLACE FUNCTION public.trg_push_notificacoes_personal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.push_disparar('aviso_encerramento', NEW.personal_id, jsonb_build_object('notificacao_id', NEW.id));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_notificacoes_personal ON public.notificacoes_personal;
CREATE TRIGGER trg_push_notificacoes_personal
  AFTER INSERT ON public.notificacoes_personal
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_notificacoes_personal();

REVOKE ALL ON FUNCTION public.trg_push_conexoes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_planos() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_mensagens() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_training_programs() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_treinos_execucoes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_avaliacoes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_notificacoes_personal() FROM PUBLIC, anon, authenticated;
