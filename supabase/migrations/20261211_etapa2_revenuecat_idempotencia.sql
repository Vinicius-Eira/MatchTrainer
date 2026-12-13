ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS cancelamento_agendado_em timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS match_boosts_payment_ref_key
  ON public.match_boosts (payment_ref)
  WHERE payment_ref IS NOT NULL;

CREATE OR REPLACE FUNCTION public.rc_aplicar_evento(
  p_event_id text,
  p_event_type text,
  p_user_id uuid,
  p_app_user_id text,
  p_product_id text,
  p_acao text,
  p_plan_code text,
  p_period_end timestamptz,
  p_payment_ref text,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_evento uuid;
  v_sub public.subscriptions%ROWTYPE;
  v_tem_sub boolean;
  v_rank_atual int;
  v_rank_novo int;
BEGIN
  IF p_event_id IS NULL OR btrim(p_event_id) = '' THEN
    RAISE EXCEPTION 'Evento RevenueCat sem id.';
  END IF;

  INSERT INTO public.billing_events (event_id, provider, event_type, user_id, product_id, payload, processed_at)
  VALUES (p_event_id, 'revenuecat', COALESCE(p_event_type, ''), COALESCE(p_user_id::text, p_app_user_id), p_product_id, p_payload, now())
  ON CONFLICT (event_id, provider) DO NOTHING
  RETURNING id INTO v_evento;

  IF v_evento IS NULL THEN
    RETURN jsonb_build_object('status', 'already_processed');
  END IF;

  IF p_acao = 'registrar' THEN
    RETURN jsonb_build_object('status', 'registrado');
  END IF;

  IF p_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p_user_id) THEN
    RETURN jsonb_build_object('status', 'usuario_desconhecido');
  END IF;

  IF p_acao = 'boost' THEN
    IF p_payment_ref IS NULL OR btrim(p_payment_ref) = '' THEN
      RAISE EXCEPTION 'Compra de Boost sem referência de pagamento.';
    END IF;

    INSERT INTO public.match_boosts (personal_id, origem, status, expires_at, payment_ref)
    VALUES (p_user_id, 'avulso', 'active', now() + interval '7 days', p_payment_ref)
    ON CONFLICT (payment_ref) WHERE payment_ref IS NOT NULL DO NOTHING;

    RETURN jsonb_build_object('status', 'boost_ativado');
  END IF;

  IF p_acao = 'boost_estorno' THEN
    UPDATE public.match_boosts
       SET status = 'canceled'
     WHERE payment_ref = p_payment_ref
       AND personal_id = p_user_id;

    RETURN jsonb_build_object('status', 'boost_estornado');
  END IF;

  SELECT * INTO v_sub FROM public.subscriptions WHERE user_id = p_user_id FOR UPDATE;
  v_tem_sub := FOUND;

  IF p_acao IN ('ativar', 'trocar') THEN
    IF p_plan_code IS NULL THEN
      RAISE EXCEPTION 'Plano ausente para ativação.';
    END IF;

    IF p_period_end IS NOT NULL AND p_period_end <= now() THEN
      RETURN jsonb_build_object('status', 'evento_vencido');
    END IF;

    IF p_acao = 'trocar' AND v_tem_sub
       AND v_sub.provider = 'revenuecat'
       AND NOT COALESCE(v_sub.is_trial, false)
       AND v_sub.status IN ('active', 'grace_period')
       AND (v_sub.current_period_end IS NULL OR v_sub.current_period_end > now())
       AND split_part(v_sub.plan_code, '_', 1) = split_part(p_plan_code, '_', 1) THEN
      v_rank_atual := CASE v_sub.plan_code WHEN 'personal_elite' THEN 2 WHEN 'personal_pro' THEN 1 WHEN 'aluno_pro' THEN 1 ELSE 0 END;
      v_rank_novo := CASE p_plan_code WHEN 'personal_elite' THEN 2 WHEN 'personal_pro' THEN 1 WHEN 'aluno_pro' THEN 1 ELSE 0 END;
      IF v_rank_atual > v_rank_novo THEN
        RETURN jsonb_build_object('status', 'downgrade_agendado');
      END IF;
    END IF;

    INSERT INTO public.subscriptions (
      user_id, plan_code, status, current_period_end, provider, provider_product_id,
      is_trial, trial_ends_at, cancelamento_agendado_em, updated_at
    )
    VALUES (
      p_user_id, p_plan_code, 'active', p_period_end, 'revenuecat', p_product_id,
      false, NULL, NULL, now()
    )
    ON CONFLICT (user_id) DO UPDATE
      SET plan_code = EXCLUDED.plan_code,
          status = 'active',
          current_period_end = EXCLUDED.current_period_end,
          provider = 'revenuecat',
          provider_product_id = EXCLUDED.provider_product_id,
          is_trial = false,
          trial_ends_at = NULL,
          cancelamento_agendado_em = NULL,
          updated_at = now();

    RETURN jsonb_build_object('status', 'assinatura_ativa', 'plan_code', p_plan_code);
  END IF;

  IF NOT v_tem_sub
     OR v_sub.provider IS DISTINCT FROM 'revenuecat'
     OR (v_sub.provider_product_id IS DISTINCT FROM p_product_id AND v_sub.plan_code IS DISTINCT FROM p_plan_code) THEN
    RETURN jsonb_build_object('status', 'sem_assinatura_correspondente');
  END IF;

  IF p_acao IN ('cancelar', 'expirar')
     AND v_sub.current_period_end IS NOT NULL
     AND p_period_end IS NOT NULL
     AND p_period_end < v_sub.current_period_end THEN
    RETURN jsonb_build_object('status', 'evento_antigo');
  END IF;

  IF p_acao = 'cancelar' THEN
    UPDATE public.subscriptions
       SET cancelamento_agendado_em = now(),
           current_period_end = COALESCE(p_period_end, current_period_end),
           updated_at = now()
     WHERE id = v_sub.id;
    RETURN jsonb_build_object('status', 'cancelamento_agendado');
  END IF;

  IF p_acao = 'reativar' THEN
    UPDATE public.subscriptions
       SET cancelamento_agendado_em = NULL,
           status = CASE WHEN p_period_end IS NOT NULL AND p_period_end > now() THEN 'active' ELSE status END,
           current_period_end = COALESCE(p_period_end, current_period_end),
           updated_at = now()
     WHERE id = v_sub.id;
    RETURN jsonb_build_object('status', 'cancelamento_desfeito');
  END IF;

  IF p_acao = 'grace' THEN
    UPDATE public.subscriptions
       SET status = 'grace_period',
           current_period_end = COALESCE(p_period_end, current_period_end),
           updated_at = now()
     WHERE id = v_sub.id;
    RETURN jsonb_build_object('status', 'periodo_de_carencia');
  END IF;

  IF p_acao = 'expirar' THEN
    UPDATE public.subscriptions
       SET status = 'expired',
           updated_at = now()
     WHERE id = v_sub.id;
    RETURN jsonb_build_object('status', 'assinatura_expirada');
  END IF;

  IF p_acao = 'revogar' THEN
    UPDATE public.subscriptions
       SET status = 'expired',
           current_period_end = now(),
           updated_at = now()
     WHERE id = v_sub.id;
    RETURN jsonb_build_object('status', 'assinatura_revogada');
  END IF;

  RAISE EXCEPTION 'Ação de billing desconhecida: %', p_acao;
END;
$$;

REVOKE ALL ON FUNCTION public.rc_aplicar_evento(text, text, uuid, text, text, text, text, timestamptz, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rc_aplicar_evento(text, text, uuid, text, text, text, text, timestamptz, text, jsonb) TO service_role;
