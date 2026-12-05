// @ts-nocheck
/* eslint-disable */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  callGeminiWithFallback,
  GeminiCallError,
  getCleanGeminiApiKey,
} from "../_shared/gemini.ts";
import {
  consumirCreditoIA,
  estornarCreditoIA,
  creditoInsuficienteResponse,
} from "../_shared/ai-credits.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: "Nao autenticado.", code: "UNAUTHORIZED", retryable: false }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUser = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authErr } = await supabaseUser.auth.getUser();
    if (authErr || !user) {
      return new Response(
        JSON.stringify({ success: false, error: "Sessao invalida ou expirada.", code: "UNAUTHORIZED", retryable: false }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: personalRow } = await supabaseAdmin.from("personals").select("id").eq("id", user.id).maybeSingle();
    const role = personalRow ? "personal" : "aluno";

    const body = await req.json();
    const prompt = String(body?.prompt || "").trim();
    if (!prompt) {
      return new Response(
        JSON.stringify({
          success: false,
          erro: "Informe uma pergunta ou contexto para a consultoria IA.",
          error: "Informe uma pergunta ou contexto para a consultoria IA.",
          code: "INVALID_PAYLOAD",
          retryable: false,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        }
      );
    }

    const requestId = crypto.randomUUID();
    const creditCheck = await consumirCreditoIA(supabaseAdmin, {
      userId: user.id, role, operation: "ia-consultoria", cost: 1, requestId,
    });
    if (!creditCheck.allowed) {
      return creditoInsuficienteResponse(creditCheck, corsHeaders);
    }

    const apiKey = getCleanGeminiApiKey();
    let aiResult;
    try {
      aiResult = await callGeminiWithFallback({
        tag: "ia-consultoria",
        apiKey,
        parts: [{ text: prompt }],
        expectJson: false,
        maxOutputTokens: 2048,
        timeoutMs: 25000,
      });
    } catch (geminiErr) {
      await estornarCreditoIA(supabaseAdmin, {
        userId: user.id, role, operation: "ia-consultoria", cost: 1, requestId,
      });
      throw geminiErr;
    }

    return new Response(
      JSON.stringify({
        success: true,
        texto: aiResult.text,
        modelo: aiResult.model,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: any) {
    if (error instanceof GeminiCallError) {
      console.error("[ia-consultoria] Falha na fila Gemini:", error.code, error.message);
      return new Response(
        JSON.stringify({
          success: false,
          erro: error.userMessage,
          error: error.userMessage,
          code: error.code,
          retryable: error.retryable,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: error.status,
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: false,
        erro: error?.message || "Erro interno na consultoria IA.",
        error: error?.message || "Erro interno na consultoria IA.",
        code: "INTERNAL_ERROR",
        retryable: true,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
