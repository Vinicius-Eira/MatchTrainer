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

    const apiKey = getCleanGeminiApiKey();
    const aiResult = await callGeminiWithFallback({
      tag: "ia-consultoria",
      apiKey,
      parts: [{ text: prompt }],
      expectJson: false,
      maxOutputTokens: 2048,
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
