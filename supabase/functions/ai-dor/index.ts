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
          erro: "Informe o relato de dor para analise.",
          error: "Informe o relato de dor para analise.",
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
      userId: user.id, role, operation: "ai-dor", cost: 1, requestId,
    });
    if (!creditCheck.allowed) {
      return creditoInsuficienteResponse(creditCheck, corsHeaders);
    }

    const apiKey = getCleanGeminiApiKey();
    let aiResult;
    try {
      aiResult = await callGeminiWithFallback({
        tag: "ai-dor",
        apiKey,
        systemInstruction:
          "Você é um fisioterapeuta especialista em biomecânica e musculação. Sua missão é analisar o relato de dor do aluno e responder em tópicos curtos e diretos para o Personal Trainer ler com: Causa provável, Dica de ajuste técnico, e 2 exercícios substitutos seguros.",
        parts: [{ text: prompt }],
        expectJson: false,
        maxOutputTokens: 1200,
        timeoutMs: 25000,
      });
    } catch (geminiErr) {
      await estornarCreditoIA(supabaseAdmin, {
        userId: user.id, role, operation: "ai-dor", cost: 1, requestId,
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
      console.error("[ai-dor] Falha na fila Gemini:", error.code, error.message);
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
        erro: error?.message || "Erro interno na analise de dor.",
        error: error?.message || "Erro interno na analise de dor.",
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
