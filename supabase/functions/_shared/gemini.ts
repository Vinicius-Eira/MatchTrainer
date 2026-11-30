// @ts-nocheck
/* eslint-disable */

export interface GeminiModelConfig {
  id: string;
  thinkingLevel?: "minimal" | "low";
}

/**
 * Fila oficial ativa da familia Gemini 3.x (validada em producao na ler-bioimpedancia).
 * NUNCA incluir modelos descontinuados (gemini-1.5-* ou gemini-2.0-*).
 * NUNCA enviar temperature, topP ou topK para modelos da familia Gemini 3.x.
 */
export const GEMINI_FALLBACK_MODELS: GeminiModelConfig[] = [
  { id: "gemini-3.8-flash", thinkingLevel: "minimal" },
  { id: "gemini-3.5-flash-lite" },
  { id: "gemini-3.1-flash-lite" },
];

export const DEFAULT_TIMEOUT_MS = 25000;
export const DEFAULT_RETRY_BACKOFF_MS = 1500;
const MAX_TOTAL_ELAPSED_FOR_BACKOFF_RETRY_MS = 35000;

export type GeminiErrorCode =
  | "MISSING_API_KEY"
  | "AUTH_ERROR"
  | "MODEL_UNAVAILABLE"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "INVALID_JSON"
  | "EMPTY_RESPONSE"
  | "UPSTREAM_ERROR"
  | "NETWORK_ERROR";

export interface GeminiAttemptLog {
  model: string;
  status?: number;
  durationMs: number;
  reason: string;
}

export class GeminiCallError extends Error {
  code: GeminiErrorCode;
  status: number;
  retryable: boolean;
  userMessage: string;
  attempts: GeminiAttemptLog[];

  constructor(params: {
    message: string;
    userMessage: string;
    code: GeminiErrorCode;
    status: number;
    retryable: boolean;
    attempts: GeminiAttemptLog[];
  }) {
    super(params.message);
    this.name = "GeminiCallError";
    this.code = params.code;
    this.status = params.status;
    this.retryable = params.retryable;
    this.userMessage = params.userMessage;
    this.attempts = params.attempts;
  }
}

export interface CallGeminiOptions {
  tag: string;
  parts: Array<Record<string, unknown>>;
  systemInstruction?: string;
  expectJson?: boolean;
  maxOutputTokens?: number;
  timeoutMs?: number;
  backoffMs?: number;
  models?: GeminiModelConfig[];
  apiKey?: string;
}

export interface CallGeminiResult<T = unknown> {
  text: string;
  parsedJson?: T;
  model: string;
  durationMs: number;
  totalDurationMs: number;
  tokensInput: number;
  tokensOutput: number;
  attempts: GeminiAttemptLog[];
}

export function getCleanGeminiApiKey(): string {
  const raw = Deno.env.get("GEMINI_API_KEY") || Deno.env.get("GOOGLE_API_KEY") || "";
  return raw.trim().replace(/^["']|["']$/g, "").replace(/\s+/g, "");
}

export function extractNonThoughtText(geminiJson: any): string {
  const parts = Array.isArray(geminiJson?.candidates?.[0]?.content?.parts)
    ? geminiJson.candidates[0].content.parts
    : [];

  return parts
    .filter((p: any) => typeof p?.text === "string" && p?.thought !== true)
    .map((p: any) => p.text)
    .join("\n")
    .trim();
}

export function parseJsonFromGeminiText<T = any>(rawText: string): T {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("A resposta da IA nao contem um objeto JSON valido.");
    }
    return JSON.parse(match[0]) as T;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function classifyHttpStatus(status: number, bodyText: string): {
  code: GeminiErrorCode;
  retryable: boolean;
  stopImmediately: boolean;
  userMessage: string;
} {
  const upper = bodyText.toUpperCase();
  if (status === 401 || status === 403) {
    return {
      code: "AUTH_ERROR",
      retryable: false,
      stopImmediately: true,
      userMessage: "Falha de autenticacao no servico de IA. Tente novamente em instantes.",
    };
  }
  if (status === 503 || upper.includes("UNAVAILABLE") || upper.includes("HIGH DEMAND")) {
    return {
      code: "MODEL_UNAVAILABLE",
      retryable: true,
      stopImmediately: false,
      userMessage: "A IA esta com alta demanda neste momento. Toque em Tentar Novamente em alguns segundos.",
    };
  }
  if (status === 429 || upper.includes("RESOURCE_EXHAUSTED")) {
    return {
      code: "RATE_LIMITED",
      retryable: true,
      stopImmediately: false,
      userMessage: "Muitas solicitacoes simultaneas na IA agora. Aguarde alguns segundos e tente novamente.",
    };
  }
  if (status === 404) {
    return {
      code: "MODEL_UNAVAILABLE",
      retryable: true,
      stopImmediately: false,
      userMessage: "Um dos modelos de IA estava temporariamente indisponivel. Tente novamente.",
    };
  }
  if (status >= 500) {
    return {
      code: "UPSTREAM_ERROR",
      retryable: true,
      stopImmediately: false,
      userMessage: "Instabilidade temporaria no servidor de IA. Tente novamente.",
    };
  }
  return {
    code: "UPSTREAM_ERROR",
    retryable: true,
    stopImmediately: false,
    userMessage: "Nao foi possivel concluir a geracao com a IA agora. Tente novamente.",
  };
}

export async function callGeminiWithFallback<T = any>(
  options: CallGeminiOptions
): Promise<CallGeminiResult<T>> {
  const {
    tag,
    parts,
    systemInstruction,
    expectJson = true,
    maxOutputTokens,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    backoffMs = DEFAULT_RETRY_BACKOFF_MS,
    models = GEMINI_FALLBACK_MODELS,
  } = options;

  const apiKey = (options.apiKey || getCleanGeminiApiKey()).trim();
  const attempts: GeminiAttemptLog[] = [];

  if (!apiKey) {
    throw new GeminiCallError({
      message: "GEMINI_API_KEY ausente nos secrets do servidor.",
      userMessage: "Servico de IA temporariamente indisponivel no servidor.",
      code: "MISSING_API_KEY",
      status: 500,
      retryable: false,
      attempts,
    });
  }

  const totalStart = Date.now();
  let lastCode: GeminiErrorCode = "UPSTREAM_ERROR";
  let lastUserMessage = "A IA esta temporariamente sobrecarregada. Tente novamente em instantes.";
  let lastRetryable = true;
  let lastRawError = "Falha desconhecida ao consultar o Gemini.";

  const tryModel = async (cfg: GeminiModelConfig, roundLabel: string): Promise<CallGeminiResult<T> | null> => {
    const inicio = Date.now();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.id}:generateContent`;

    // Familia Gemini 3.x: nao enviar temperature, topP ou topK.
    const generationConfig: Record<string, unknown> = {};
    if (expectJson) {
      generationConfig.responseMimeType = "application/json";
    }
    if (typeof maxOutputTokens === "number" && maxOutputTokens > 0) {
      generationConfig.maxOutputTokens = maxOutputTokens;
    }
    if (cfg.thinkingLevel) {
      generationConfig.thinkingConfig = { thinkingLevel: cfg.thinkingLevel };
    }

    const requestBody: Record<string, unknown> = {
      contents: [{ role: "user", parts }],
    };

    if (systemInstruction && systemInstruction.trim()) {
      requestBody.system_instruction = {
        parts: [{ text: systemInstruction }],
      };
    }

    if (Object.keys(generationConfig).length > 0) {
      requestBody.generationConfig = generationConfig;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      console.log(`[${tag}] Tentando ${cfg.id} (${roundLabel})...`);
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      const durationMs = Date.now() - inicio;

      if (response.ok) {
        const json = await response.json();
        const text = extractNonThoughtText(json);

        if (!text) {
          const reason = `Resposta vazia de ${cfg.id} (${durationMs}ms)`;
          attempts.push({ model: cfg.id, status: response.status, durationMs, reason });
          lastCode = "EMPTY_RESPONSE";
          lastRawError = reason;
          lastRetryable = true;
          console.warn(`[${tag}] ${reason}`);
          return null;
        }

        let parsedJson: T | undefined;
        if (expectJson) {
          try {
            parsedJson = parseJsonFromGeminiText<T>(text);
          } catch (parseErr: any) {
            const reason = `JSON invalido de ${cfg.id} (${durationMs}ms): ${parseErr?.message || "parse error"}`;
            attempts.push({ model: cfg.id, status: response.status, durationMs, reason });
            lastCode = "INVALID_JSON";
            lastUserMessage = "A IA retornou um formato inesperado. Toque em Tentar Novamente.";
            lastRawError = reason;
            lastRetryable = true;
            console.warn(`[${tag}] ${reason}`);
            return null;
          }
        }

        const tokensInput = Number(json?.usageMetadata?.promptTokenCount || 0);
        const tokensOutput = Number(json?.usageMetadata?.candidatesTokenCount || 0);
        const totalDurationMs = Date.now() - totalStart;

        console.log(
          `[${tag}] Sucesso com ${cfg.id} em ${durationMs}ms (${roundLabel}, total ${totalDurationMs}ms)`
        );

        return {
          text,
          parsedJson,
          model: cfg.id,
          durationMs,
          totalDurationMs,
          tokensInput,
          tokensOutput,
          attempts,
        };
      }

      const errBody = await response.text();
      const classified = classifyHttpStatus(response.status, errBody);
      const reason = `HTTP ${response.status} em ${cfg.id} (${durationMs}ms): ${errBody.slice(0, 220)}`;
      attempts.push({ model: cfg.id, status: response.status, durationMs, reason });
      lastCode = classified.code;
      lastUserMessage = classified.userMessage;
      lastRetryable = classified.retryable;
      lastRawError = reason;
      console.warn(`[${tag}] Falha: ${reason}`);

      if (classified.stopImmediately) {
        throw new GeminiCallError({
          message: lastRawError,
          userMessage: lastUserMessage,
          code: lastCode,
          status: response.status,
          retryable: false,
          attempts,
        });
      }

      return null;
    } catch (err: any) {
      if (err instanceof GeminiCallError) {
        throw err;
      }

      const durationMs = Date.now() - inicio;
      if (err?.name === "AbortError") {
        const reason = `Timeout de ${Math.round(timeoutMs / 1000)}s excedido no modelo ${cfg.id}`;
        attempts.push({ model: cfg.id, durationMs, reason });
        lastCode = "TIMEOUT";
        lastUserMessage = "A geracao demorou mais que o esperado. Toque em Tentar Novamente.";
        lastRetryable = true;
        lastRawError = reason;
        console.warn(`[${tag}] ${reason}`);
        return null;
      }

      const reason = `Erro de rede em ${cfg.id} (${durationMs}ms): ${err?.message || String(err)}`;
      attempts.push({ model: cfg.id, durationMs, reason });
      lastCode = "NETWORK_ERROR";
      lastUserMessage = "Falha de comunicacao com o servico de IA. Tente novamente.";
      lastRetryable = true;
      lastRawError = reason;
      console.warn(`[${tag}] ${reason}`);
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  // Rodada 1: percorre toda a fila de fallback imediatamente em caso de 503/429/timeout.
  for (let i = 0; i < models.length; i++) {
    const result = await tryModel(models[i], `fila ${i + 1}/${models.length}`);
    if (result) return result;
  }

  // Rodada de recuperacao: se toda a fila falhou rapidamente com erro transitorio (503/429/rede),
  // aplica 1 retry curto com backoff de 1.5s no modelo lite mais rapido.
  const elapsed = Date.now() - totalStart;
  const shouldDoBackoffRetry =
    lastRetryable &&
    (lastCode === "MODEL_UNAVAILABLE" || lastCode === "RATE_LIMITED" || lastCode === "NETWORK_ERROR") &&
    elapsed < MAX_TOTAL_ELAPSED_FOR_BACKOFF_RETRY_MS;

  if (shouldDoBackoffRetry) {
    const retryModel = models[1] || models[0];
    console.warn(
      `[${tag}] Toda a fila falhou (${lastCode}). Aplicando backoff de ${backoffMs}ms e 1 retry curto em ${retryModel.id}...`
    );
    await sleep(backoffMs);
    const retryResult = await tryModel(retryModel, "retry apos backoff 1.5s");
    if (retryResult) return retryResult;
  }

  const finalHttpStatus =
    lastCode === "MODEL_UNAVAILABLE" || lastCode === "RATE_LIMITED" || lastCode === "TIMEOUT"
      ? 503
      : 502;

  throw new GeminiCallError({
    message: lastRawError,
    userMessage: lastUserMessage,
    code: lastCode,
    status: finalHttpStatus,
    retryable: lastRetryable,
    attempts,
  });
}
