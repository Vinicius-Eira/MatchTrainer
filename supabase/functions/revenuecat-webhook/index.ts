import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { CHAVE_SECRETA } from "../_shared/chaves.ts";

const WEBHOOK_SECRET = Deno.env.get("REVENUECAT_WEBHOOK_SECRET") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = CHAVE_SECRETA;

const PLANO_BOOST = "boost_7d";

const PLANO_POR_PRODUTO: Record<string, string> = {
  personal_pro_mensal: "personal_pro",
  personal_pro_anual: "personal_pro",
  personal_pro_anual_oferta: "personal_pro",
  personal_pro: "personal_pro",
  personal_elite_mensal: "personal_elite",
  personal_elite_anual: "personal_elite",
  personal_elite_anual_oferta: "personal_elite",
  personal_elite: "personal_elite",
  aluno_pro_mensal: "aluno_pro",
  aluno_pro_anual: "aluno_pro",
  aluno_pro_anual_oferta: "aluno_pro",
  aluno_pro: "aluno_pro",
  boost_7_dias: PLANO_BOOST,
  boost_7d: PLANO_BOOST,
};

const SUFIXO_PERIODO = /_(mensal|anual_oferta|anual|semestral|trimestral)$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Acao =
  | "registrar"
  | "ativar"
  | "trocar"
  | "cancelar"
  | "reativar"
  | "grace"
  | "expirar"
  | "revogar"
  | "boost"
  | "boost_estorno";

const EVENTOS_ATIVACAO = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "SUBSCRIPTION_EXTENDED",
  "TEMPORARY_ENTITLEMENT_GRANT",
  "REFUND_REVERSED",
]);

function normalizarPlano(productId: string): string | null {
  const exato = productId.trim().toLowerCase();
  if (!exato) return null;

  const base = exato.split(":")[0].trim();
  const candidatos = [exato, base];

  for (const id of [exato, base]) {
    const semPrefixo = id.replace(/^rc_/, "");
    candidatos.push(semPrefixo, semPrefixo.replace(SUFIXO_PERIODO, ""));
  }

  for (const candidato of candidatos) {
    const plano = PLANO_POR_PRODUTO[candidato];
    if (plano) return plano;
  }
  return null;
}

function resolverUsuario(event: Record<string, unknown>): string | null {
  const candidatos: unknown[] = [
    event.app_user_id,
    event.original_app_user_id,
    ...(Array.isArray(event.aliases) ? event.aliases : []),
  ];
  for (const candidato of candidatos) {
    if (typeof candidato === "string" && UUID_REGEX.test(candidato.trim())) {
      return candidato.trim().toLowerCase();
    }
  }
  return null;
}

function msParaIso(valor: unknown): string | null {
  const ms = typeof valor === "number" ? valor : Number(valor);
  if (!valor || !Number.isFinite(ms) || ms <= 0) return null;
  return new Date(ms).toISOString();
}

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

function decidirAcao(eventType: string, plano: string | null, cancelReason: string): Acao {
  if (!plano) return "registrar";

  if (plano === PLANO_BOOST) {
    if (eventType === "NON_RENEWING_PURCHASE") return "boost";
    if (eventType === "CANCELLATION" && cancelReason === "CUSTOMER_SUPPORT") return "boost_estorno";
    return "registrar";
  }

  if (EVENTOS_ATIVACAO.has(eventType)) return "ativar";

  switch (eventType) {
    case "PRODUCT_CHANGE":
      return "trocar";
    case "UNCANCELLATION":
      return "reativar";
    case "BILLING_ISSUE":
      return "grace";
    case "CANCELLATION":
      return cancelReason === "CUSTOMER_SUPPORT" ? "revogar" : "cancelar";
    case "EXPIRATION":
      return "expirar";
    default:
      return "registrar";
  }
}

function jsonResponse(data: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200 });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Método não permitido." }, 405);
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!WEBHOOK_SECRET || authHeader !== `Bearer ${WEBHOOK_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error("[revenuecat-webhook] Variáveis do Supabase ausentes.");
    return jsonResponse({ error: "Configuração do servidor incompleta." }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "JSON inválido." }, 400);
  }

  const event = body?.event as Record<string, unknown> | undefined;
  if (!event || typeof event !== "object") {
    return jsonResponse({ error: "Evento ausente." }, 400);
  }

  const eventId = texto(event.id);
  const eventType = texto(event.type).toUpperCase();
  if (!eventId || !eventType) {
    return jsonResponse({ error: "Evento sem id ou tipo." }, 400);
  }

  const productIdOriginal = texto(event.product_id);
  const productId =
    eventType === "PRODUCT_CHANGE" ? texto(event.new_product_id) || productIdOriginal : productIdOriginal;
  const plano = normalizarPlano(productId);
  const cancelReason = texto(event.cancel_reason).toUpperCase();
  const acao = decidirAcao(eventType, plano, cancelReason);

  const periodEnd =
    acao === "grace"
      ? msParaIso(event.grace_period_expiration_at_ms) ?? msParaIso(event.expiration_at_ms)
      : msParaIso(event.expiration_at_ms);

  const paymentRef =
    texto(event.transaction_id) || texto(event.original_transaction_id) || eventId;

  const userId = resolverUsuario(event);

  const supaAdmin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });

  const { data, error } = await supaAdmin.rpc("rc_aplicar_evento", {
    p_event_id: eventId,
    p_event_type: eventType,
    p_user_id: userId,
    p_app_user_id: texto(event.app_user_id) || null,
    p_product_id: productId || null,
    p_acao: acao,
    p_plan_code: plano === PLANO_BOOST ? null : plano,
    p_period_end: periodEnd,
    p_payment_ref: acao === "boost" || acao === "boost_estorno" ? paymentRef : null,
    p_payload: event,
  });

  if (error) {
    console.error(`[revenuecat-webhook] Falha ao processar ${eventType} (${eventId}):`, error.message);
    return jsonResponse({ error: "Falha ao processar o evento." }, 500);
  }

  const resultado = (data ?? {}) as Record<string, unknown>;
  if (resultado.status === "usuario_desconhecido") {
    console.warn(`[revenuecat-webhook] Usuário não encontrado para ${eventType} (${eventId}).`);
  }

  return jsonResponse({ event_type: eventType, acao, ...resultado });
});
