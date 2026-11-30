// @ts-nocheck
/* eslint-disable */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  callGeminiWithFallback,
  GeminiCallError,
  getCleanGeminiApiKey,
} from "../_shared/gemini.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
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

    const apiKey = getCleanGeminiApiKey();
    const aiResult = await callGeminiWithFallback({
      tag: "ai-dor",
      apiKey,
      systemInstruction:
        "Você é um fisioterapeuta especialista em biomecânica e musculação. Sua missão é analisar o relato de dor do aluno e responder em tópicos curtos e diretos para o Personal Trainer ler com: Causa provável, Dica de ajuste técnico, e 2 exercícios substitutos seguros.",
      parts: [{ text: prompt }],
      expectJson: false,
      maxOutputTokens: 1200,
      timeoutMs: 25000,
    });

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
