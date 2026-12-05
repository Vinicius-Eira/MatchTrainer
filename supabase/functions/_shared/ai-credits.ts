// @ts-nocheck
/* eslint-disable */
import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export type AiCreditErrorCode = "CREDITOS_INSUFICIENTES" | "LIMITE_DIARIO_ATINGIDO";

export interface ReserveResult {
  allowed: boolean;
  reason?: AiCreditErrorCode;
  remaining?: number;
}

export interface ConsumoParams {
  userId: string;
  role: "personal" | "aluno";
  operation: string;
  cost?: number;
  requestId?: string;
}

export async function consumirCreditoIA(
  supabaseAdmin: SupabaseClient,
  params: ConsumoParams
): Promise<ReserveResult> {
  const requestId = params.requestId || crypto.randomUUID();
  const cost = params.cost ?? 1;

  const { data, error } = await supabaseAdmin.rpc("reserve_ai_credits", {
    p_user_id: params.userId,
    p_role: params.role,
    p_operation: params.operation,
    p_cost: cost,
    p_request_id: requestId,
  });

  if (error) {
    console.error(`[ai-credits] Erro ao reservar creditos (${params.operation}):`, error.message);
    throw new Error(`Falha ao verificar creditos de IA: ${error.message}`);
  }

  const result = data as ReserveResult;
  return {
    allowed: Boolean(result?.allowed),
    reason: result?.reason as AiCreditErrorCode | undefined,
    remaining: typeof result?.remaining === "number" ? result.remaining : undefined,
  };
}

export async function estornarCreditoIA(
  supabaseAdmin: SupabaseClient,
  params: ConsumoParams
): Promise<void> {
  const requestId = params.requestId || crypto.randomUUID();
  const cost = params.cost ?? 1;

  const { error } = await supabaseAdmin.rpc("refund_ai_credits", {
    p_user_id: params.userId,
    p_operation: params.operation,
    p_cost: cost,
    p_request_id: requestId,
  });

  if (error) {
    console.error(`[ai-credits] Erro ao estornar creditos (${params.operation}):`, error.message);
  }
}

export function creditoInsuficienteResponse(
  result: ReserveResult,
  corsHeaders: Record<string, string>
): Response {
  return new Response(
    JSON.stringify({
      error:
        result.reason === "LIMITE_DIARIO_ATINGIDO"
          ? "Voce atingiu o limite diario de uso da IA. Tente novamente amanha ou faca upgrade do seu plano."
          : "Seus creditos de IA acabaram este mes. Faca upgrade do plano para continuar usando.",
      code: result.reason || "CREDITOS_INSUFICIENTES",
      remaining: result.remaining ?? 0,
      retryable: false,
    }),
    {
      status: 402,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}
