// @ts-nocheck
/* eslint-disable */
import {
  callGeminiWithFallback,
  getCleanGeminiApiKey,
} from "../../_shared/gemini.ts";

export class GeminiProvider {
  async generateSuggestion(contextData: any) {
    const promptText = `
      Atue como um Especialista em Biomecânica.
      Analise o seguinte contexto de treino e forneça uma adaptação segura.
      
      Contexto da Dor: ${JSON.stringify(contextData.current_event)}
      Diretriz: ${contextData.system_directive}
      
      Retorne EXATAMENTE UM JSON válido com as seguintes chaves (sem formatação markdown extra):
      "suggested_exercise_name", "reasoning", "confidence" (deve ser ALTA, MEDIA ou BAIXA), "recommended_action".
    `;

    const aiResult = await callGeminiWithFallback({
      tag: "llm-orchestrator",
      apiKey: getCleanGeminiApiKey(),
      parts: [{ text: promptText }],
      expectJson: true,
      maxOutputTokens: 1500,
      timeoutMs: 25000,
    });

    return {
      rawText: JSON.stringify(aiResult.parsedJson),
      modelName: aiResult.model,
      tokensInput: aiResult.tokensInput,
      tokensOutput: aiResult.tokensOutput,
    };
  }
}
