import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const WEBHOOK_SECRET = Deno.env.get("REVENUECAT_WEBHOOK_SECRET") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const RC_TO_PLAN: Record<string, string> = {
  rc_personal_pro_mensal: "personal_pro",
  rc_personal_elite_mensal: "personal_elite",
  rc_aluno_pro_mensal: "aluno_pro",
  // Anuais: mesmo plano, ciclo anual. Produto fora desta lista não altera
  // assinatura nenhuma (planCode null): sem fallback para outro plano.
  rc_personal_pro_anual: "personal_pro",
  rc_personal_pro_anual_oferta: "personal_pro",
  rc_personal_elite_anual: "personal_elite",
  rc_personal_elite_anual_oferta: "personal_elite",
  rc_aluno_pro_anual: "aluno_pro",
  rc_aluno_pro_anual_oferta: "aluno_pro",
  rc_boost_7_dias: "boost_7d",
};

const SUBSCRIPTION_EVENTS = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "UNCANCELLATION",
  "PRODUCT_CHANGE",
]);

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!WEBHOOK_SECRET || authHeader !== `Bearer ${WEBHOOK_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supaAdmin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });

  try {
    const body = await req.json();
    const event = body.event;
    if (!event) {
      return new Response("Missing event", { status: 400 });
    }

    const eventId: string = event.id ?? `${event.type}_${Date.now()}`;
    const eventType: string = event.type ?? "";
    const appUserId: string = event.app_user_id ?? "";
    const productId: string = event.product_id ?? "";
    const expirationMs: number | null = event.expiration_at_ms ?? null;

    const planCode = RC_TO_PLAN[productId] ?? null;

    const { data: existing } = await supaAdmin
      .from("billing_events")
      .select("id")
      .eq("event_id", eventId)
      .eq("provider", "revenuecat")
      .maybeSingle();

    if (existing) {
      return jsonResponse({ status: "already_processed" });
    }

    if (planCode === "boost_7d" && eventType === "NON_RENEWING_PURCHASE") {
      await supaAdmin.from("match_boosts").insert({
        personal_id: appUserId,
        origem: "avulso",
        status: "active",
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        payment_ref: eventId,
      });
    } else if (planCode && planCode !== "boost_7d") {
      let status = "active";
      if (SUBSCRIPTION_EVENTS.has(eventType)) {
        status = "active";
      } else if (eventType === "BILLING_ISSUE") {
        status = "grace_period";
      } else if (eventType === "CANCELLATION") {
        status = "canceled";
      } else if (eventType === "EXPIRATION") {
        status = "expired";
      }

      const periodEnd = expirationMs
        ? new Date(expirationMs).toISOString()
        : null;

      await supaAdmin.from("subscriptions").upsert(
        {
          user_id: appUserId,
          plan_code: planCode,
          status,
          current_period_end: periodEnd,
          provider: "revenuecat",
          provider_product_id: productId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    }

    await supaAdmin.from("billing_events").insert({
      event_id: eventId,
      provider: "revenuecat",
      event_type: eventType,
      user_id: appUserId,
      product_id: productId,
      payload: event,
      processed_at: new Date().toISOString(),
    });

    return jsonResponse({ status: "processed", event_type: eventType });
  } catch (error: any) {
    console.error("[revenuecat-webhook] Erro:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
});

function jsonResponse(data: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
