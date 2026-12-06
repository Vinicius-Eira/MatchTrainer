// @ts-nocheck
/* eslint-disable */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { JobService } from "./services/job-service.ts";
import { GeminiProvider } from "./providers/gemini-provider.ts";
import { GeminiCallError } from "../_shared/gemini.ts";

const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!SUPABASE_SERVICE_ROLE_KEY || authHeader !== `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const jobService = new JobService();
    const aiProvider = new GeminiProvider();

    const job = await jobService.claimNextJob();
    if (!job) {
      return new Response(JSON.stringify({ message: "Nenhum job pendente no momento." }), { status: 200 });
    }

    try {
      const context = await jobService.getJobContext(job.insight_id);

      const aiResult = await aiProvider.generateSuggestion(context);

       await jobService.completeJob(job, aiResult, context);

      return new Response(JSON.stringify({ success: true, job_id: job.id }), { status: 200 });

    } catch (processError: any) {
      await jobService.failJob(job, processError.message);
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
        error: error?.message || "Erro interno no llm-orchestrator.",
        code: "INTERNAL_ERROR",
        retryable: true,
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});