// @ts-nocheck
/* eslint-disable */
import { AIProvider, Telemetry } from "./ai-provider.ts";
import {
  callGeminiWithFallback,
  GEMINI_FALLBACK_MODELS,
  getCleanGeminiApiKey,
} from "../../_shared/gemini.ts";

export class GeminiProvider implements AIProvider {
  providerName = "GOOGLE_GEMINI";
  modelName = GEMINI_FALLBACK_MODELS[0].id;

  async generateSuggestion(systemPrompt: string, contextSnapshot: Record<string, any>) {
    const aiResult = await callGeminiWithFallback({
      tag: "ai-orchestrator-provider",
      apiKey: getCleanGeminiApiKey(),
      systemInstruction: systemPrompt,
      parts: [{ text: JSON.stringify(contextSnapshot) }],
      expectJson: true,
      maxOutputTokens: 1500,
      timeoutMs: 25000,
    });

    this.modelName = aiResult.model;

    const telemetry: Telemetry = {
      tokensInput: aiResult.tokensInput,
      tokensOutput: aiResult.tokensOutput,
      costUsd: 0,
      latencyMs: aiResult.totalDurationMs,
    };

    return {
      suggestion: aiResult.parsedJson,
      telemetry,
    };
  }
}
