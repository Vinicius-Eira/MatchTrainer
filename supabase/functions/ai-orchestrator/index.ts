// @ts-nocheck
/* eslint-disable */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  callGeminiWithFallback,
  GeminiCallError,
  getCleanGeminiApiKey,
} from "../_shared/gemini.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!SUPABASE_SERVICE_ROLE_KEY || authHeader !== `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const supabaseAdmin = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const { data: jobs, error: reserveError } = await supabaseAdmin.rpc('rpc_reserve_next_ai_job');
    if (reserveError || !jobs || jobs.length === 0) {
      return new Response(JSON.stringify({ message: "No pending jobs" }), { status: 200 });
    }

    const job = jobs[0];

    try {
      const { data: contextData, error: contextError } = await supabaseAdmin.rpc('build_student_context', {
        p_insight_id: job.insight_id
      });
      if (contextError || !contextData) throw new Error("Falha ao construir contexto.");

      const promptText = `
        Analise o seguinte contexto de treino e forneça uma adaptação segura.
        Contexto: ${JSON.stringify(contextData.current_event)}
        Diretriz: ${contextData.system_directive}
        
        RETORNE EXATAMENTE UM JSON COM AS SEGUINTES CHAVES:
        "suggested_exercise_name" (string),
        "reasoning" (string),
        "confidence" (string: ALTA, MEDIA ou BAIXA),
        "recommended_action" (string)
      `;

      const aiResult = await callGeminiWithFallback({
        tag: "ai-orchestrator",
        apiKey: getCleanGeminiApiKey(),
        parts: [{ text: promptText }],
        expectJson: true,
        maxOutputTokens: 1500,
        timeoutMs: 25000,
      });

      const structuredResult: any = aiResult.parsedJson;

      if (!structuredResult?.suggested_exercise_name || !structuredResult?.reasoning) {
        throw new Error("JSON retornado pela IA está incompleto.");
      }

      await supabaseAdmin.from('ai_suggestions').insert({
        job_id: job.id,
        insight_id: job.insight_id,
        context_snapshot: contextData,
        suggested_exercise_name: structuredResult.suggested_exercise_name,
        reasoning: structuredResult.reasoning,
        confidence: structuredResult.confidence
      });

      await supabaseAdmin.from('ai_jobs').update({ status: 'COMPLETED', completed_at: new Date().toISOString() }).eq('id', job.id);

      return new Response(JSON.stringify({ success: true, job_id: job.id }), { status: 200 });

    } catch (processError) {
      await supabaseAdmin.from('ai_jobs').update({ 
        status: 'FAILED', 
        last_error: processError.message 
      }).eq('id', job.id);
      throw processError;
    }

  } catch (error: any) {
    if (error instanceof GeminiCallError) {
      return new Response(
        JSON.stringify({
          error: error.userMessage,
          code: error.code,
          retryable: error.retryable,
        }),
        { status: error.status, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(
      JSON.stringify({
        error: error?.message || "Erro interno no ai-orchestrator.",
        code: "INTERNAL_ERROR",
        retryable: true,
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});