// @ts-nocheck
/* eslint-disable */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const TIMEOUT_MODELO_MS = 25000;

const MODELOS_GEMINI: Array<{ id: string; thinkingLevel?: "minimal" | "low" }> = [
  { id: "gemini-3.8-flash", thinkingLevel: "minimal" },
  { id: "gemini-3.5-flash-lite" },
  { id: "gemini-3.1-flash-lite" },
];

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extrairJsonLimpo(texto: string) {
  const limpo = texto.replace(/```json/gi, "").replace(/```/g, "").trim();
  try {
    return JSON.parse(limpo);
  } catch {
    const match = limpo.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("INVALID_JSON");
    return JSON.parse(match[0]);
  }
}

function normalizeExercises(exercises: any[], dayIndex: number) {
  if (!Array.isArray(exercises)) return [];
  return exercises
    .filter((ex) => ex && typeof ex === "object")
    .map((ex, exIndex) => ({
      id: String(ex.id || `ex_${dayIndex + 1}_${exIndex + 1}`),
      exercise_name: String(ex.exercise_name || ex.name || "Exercício").trim(),
      group_code: String(ex.group_code || ex.muscle_group || "Geral").trim(),
      sets: String(ex.sets ?? "3"),
      reps_target: String(ex.reps_target || "10-12"),
      weight_target: String(ex.weight_target ?? ""),
      rest_seconds: String(ex.rest_seconds ?? "60"),
      technique: String(ex.technique || "Normal"),
      public_note: typeof ex.public_note === "string" ? ex.public_note : "",
    }));
}

function normalizeDays(days: any[]) {
  if (!Array.isArray(days)) return [];
  return days
    .filter((d) => d && typeof d === "object")
    .map((day, dIndex) => ({
      id: String(day.id || `day_${dIndex + 1}`),
      name: String(day.name || `Treino ${String.fromCharCode(65 + dIndex)}`).trim(),
      exercises: normalizeExercises(day.exercises, dIndex),
    }));
}

function normalizeWorkoutPayload(raw: any, fallbackObjective: string) {
  const programName = String(raw?.programName || "Projeto IA").trim();
  const objective = String(raw?.objective || fallbackObjective || "Hipertrofia").trim();
  const topObs = typeof raw?.generalObservation === "string" ? raw.generalObservation.trim() : "";

  let weeks: any[] = [];
  if (Array.isArray(raw?.weeks) && raw.weeks.length > 0) {
    weeks = raw.weeks
      .filter((w: any) => w && typeof w === "object")
      .map((week: any, wIndex: number) => ({
        id: String(week.id || `w${wIndex + 1}`),
        name: String(week.name || `Semana ${wIndex + 1}`).trim(),
        generalObservation: String(week.generalObservation || topObs || "").trim(),
        days: normalizeDays(week.days),
      }))
      .filter((w: any) => w.days.length > 0);
  } else if (Array.isArray(raw?.days) && raw.days.length > 0) {
    weeks = [
      {
        id: "w1",
        name: "Semana 1",
        generalObservation: topObs,
        days: normalizeDays(raw.days),
      },
    ];
  }

  if (weeks.length === 0) {
    throw new Error("EMPTY_WORKOUT");
  }

  return {
    programName,
    objective,
    generalObservation: topObs || weeks[0]?.generalObservation || "",
    weeks,
    days: weeks[0]?.days || [],
  };
}

async function chamarGeminiComFallback(
  apiKey: string,
  systemPrompt: string,
  userParts: Array<Record<string, unknown>>
) {
  const filaTentativas = [
    ...MODELOS_GEMINI.map((m) => ({ ...m, delayAntesMs: 0 })),
    { ...MODELOS_GEMINI[1], delayAntesMs: 1500 },
  ];

  let ultimoStatus = 500;
  let ultimoDetalhe = "Falha desconhecida ao consultar o modelo de IA.";

  for (const cfg of filaTentativas) {
    if (cfg.delayAntesMs > 0) {
      await sleep(cfg.delayAntesMs);
    }

    const inicioModelo = Date.now();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.id}:generateContent`;

    const generationConfig: Record<string, unknown> = {
      responseMimeType: "application/json",
      maxOutputTokens: 8192,
    };

    if (cfg.thinkingLevel) {
      generationConfig.thinkingConfig = { thinkingLevel: cfg.thinkingLevel };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MODELO_MS);

    try {
      console.log(`[AI-Treino] Tentando ${cfg.id}...`);
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: "user",
              parts: userParts,
            },
          ],
          generationConfig,
        }),
        signal: controller.signal,
      });

      const duracao = Date.now() - inicioModelo;

      if (response.ok) {
        const json = await response.json();
        const parts = json?.candidates?.[0]?.content?.parts || [];
        const textoPart =
          parts.find((p: any) => typeof p?.text === "string" && !p?.thought) ||
          parts.find((p: any) => typeof p?.text === "string");
        const texto = textoPart?.text;

        if (!texto) {
          ultimoStatus = 502;
          ultimoDetalhe = `O modelo ${cfg.id} retornou resposta vazia (${duracao}ms).`;
          console.warn("[AI-Treino]", ultimoDetalhe);
          continue;
        }

        const parsedJson = extrairJsonLimpo(texto);
        const usage = json?.usageMetadata || {};

        console.log(`[AI-Treino] Sucesso com ${cfg.id} em ${duracao}ms`);
        return {
          parsedJson,
          model: cfg.id,
          duracaoMs: duracao,
          tokensInput: Number(usage.promptTokenCount) || 0,
          tokensOutput: Number(usage.candidatesTokenCount) || 0,
        };
      }

      ultimoStatus = response.status;
      const erroTexto = await response.text();
      ultimoDetalhe = `HTTP ${response.status} (${cfg.id} em ${duracao}ms): ${erroTexto.slice(0, 220)}`;
      console.warn("[AI-Treino] Falha:", ultimoDetalhe);

      if (response.status === 401 || response.status === 403) {
        break;
      }
    } catch (err: any) {
      const duracao = Date.now() - inicioModelo;
      if (err?.name === "AbortError") {
        ultimoStatus = 504;
        ultimoDetalhe = `Modelo ${cfg.id} excedeu ${TIMEOUT_MODELO_MS / 1000}s sem responder.`;
      } else {
        ultimoStatus = 502;
        ultimoDetalhe = `Falha no modelo ${cfg.id} (${duracao}ms): ${err?.message || "erro"}`;
      }
      console.warn("[AI-Treino]", ultimoDetalhe);
    } finally {
      clearTimeout(timer);
    }
  }

  const errFinal: any = new Error(ultimoDetalhe);
  errFinal.httpStatus = ultimoStatus;
  throw errFinal;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const inicioTotal = Date.now();

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse(
        {
          success: false,
          error: "Usuário não autenticado. Faça login novamente.",
          code: "UNAUTHORIZED",
          retryable: false,
        },
        401
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const geminiKey = Deno.env.get("GEMINI_API_KEY")?.trim() || "";

    if (!supabaseUrl || !anonKey) {
      return jsonResponse(
        {
          success: false,
          error: "Configuração do Supabase ausente no servidor.",
          code: "SERVER_CONFIG",
          retryable: false,
        },
        500
      );
    }

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await supabaseUser.auth.getUser();

    if (authErr || !user) {
      return jsonResponse(
        {
          success: false,
          error: "Sessão inválida ou expirada. Faça login novamente.",
          code: "UNAUTHORIZED",
          retryable: false,
        },
        401
      );
    }

    if (!geminiKey) {
      return jsonResponse({
        success: false,
        error: "Chave GEMINI_API_KEY não configurada no servidor.",
        code: "MISSING_API_KEY",
        retryable: false,
      });
    }

    const body = await req.json();
    const {
      isImport = false,
      base64Image,
      imageMimeType,
      pdfBase64,
      rawText,
      nivel = "Iniciante",
      objetivo = "Hipertrofia",
      frequencia = 3,
      restricoes = "",
    } = body || {};

    const freqNum = Math.min(7, Math.max(1, Number(frequencia) || 3));
    let systemPrompt = "";
    const userParts: Array<Record<string, unknown>> = [];

    if (isImport) {
      if (!base64Image && !pdfBase64 && !String(rawText || "").trim()) {
        return jsonResponse({
          success: false,
          error: "Envie uma foto, PDF ou texto da ficha para a IA extrair.",
          code: "INVALID_PAYLOAD",
          retryable: false,
        });
      }

      systemPrompt = `Você é um Personal Trainer de Elite e um Extrator Avançado de Dados.
Sua missão é analisar a ficha de treino fornecida (imagem, PDF ou texto) e estruturar EXATAMENTE no formato JSON exigido pelo aplicativo MatchTrainer.

REGRAS DE EXTRAÇÃO:
1. Se a ficha tiver várias semanas, crie cada semana dentro de "weeks". Se tiver apenas 1 ciclo/semana, crie 1 semana ("Semana 1") com todos os dias identificados.
2. Identifique os dias de treino (ex: "Treino A", "Treino B", "Costas") e agrupe os exercícios dentro de seus respectivos dias.
3. Para cada exercício, extraia: exercise_name, group_code (grupo muscular), sets, reps_target, weight_target (string vazia se ausente), rest_seconds ("60" se ausente) e technique ("Normal" se ausente).
4. Se listar repetições como "10-12", mantenha "10-12". Se for "Fadiga" ou "Falha", escreva "Falha".
5. Agrupe orientações extras no campo "generalObservation".
6. Retorne APENAS JSON válido, sem crases e sem markdown.

ESTRUTURA JSON OBRIGATÓRIA:
{
  "programName": "Nome da Ficha",
  "objective": "Objetivo (Hipertrofia, Força, Emagrecimento, etc)",
  "generalObservation": "Observações gerais do treinador",
  "weeks": [
    {
      "id": "w1",
      "name": "Semana 1",
      "generalObservation": "Observação da semana",
      "days": [
        {
          "id": "d1",
          "name": "Treino A",
          "exercises": [
            {
              "id": "ex_1",
              "exercise_name": "Supino Reto",
              "group_code": "Peito",
              "sets": "4",
              "reps_target": "10-12",
              "weight_target": "",
              "rest_seconds": "90",
              "technique": "Normal"
            }
          ]
        }
      ]
    }
  ]
}`;

      if (pdfBase64) {
        userParts.push({
          text: "Analise o PDF da ficha de treinamento em anexo e extraia toda a estrutura de treino para o JSON obrigatório.",
        });
        userParts.push({
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64,
          },
        });
      } else if (base64Image) {
        userParts.push({
          text: "Analise a imagem da ficha de treinamento em anexo e extraia toda a estrutura de treino para o JSON obrigatório.",
        });
        userParts.push({
          inline_data: {
            mime_type: imageMimeType || "image/jpeg",
            data: base64Image,
          },
        });
      } else {
        userParts.push({
          text: `Aqui está o texto bruto da ficha que o personal colou:\n\n${String(rawText).trim()}\n\nAnalise e converta para o JSON obrigatório.`,
        });
      }
    } else {
      systemPrompt = `Você é um Personal Trainer de Elite (PhD em Biomecânica e Fisiologia).
Sua missão é criar uma periodização perfeita baseada na ciência.
REGRAS:
1. Crie exatas 4 semanas de evolução (Semana 1 a Semana 4) com progressão coerente.
2. O aluno treina ${freqNum} dias por semana. Crie exatos ${freqNum} dias por semana (Treino A, Treino B, Treino C...).
3. Nível do aluno: ${nivel}. Objetivo: ${objetivo}.
4. Restrições do aluno: ${restricoes || "Nenhuma restrição"}. Respeite rigorosamente na escolha dos exercícios.
5. Adicione de 5 a 7 exercícios reais e conhecidos por treino.
6. A propriedade 'programName' deve ser algo inspirador (ex: "Projeto Elite - Hipertrofia").

Retorne APENAS o JSON válido, sem crases e sem formatação markdown:
{
  "programName": "Nome do Projeto",
  "objective": "${objetivo}",
  "weeks": [
    {
      "id": "w1",
      "name": "Semana 1",
      "generalObservation": "Adaptação e consciência",
      "days": [
        {
          "id": "d1",
          "name": "Treino A",
          "exercises": [
            {
              "id": "ex_1",
              "exercise_name": "Supino Reto",
              "group_code": "Peito",
              "sets": "3",
              "reps_target": "10-12",
              "weight_target": "",
              "rest_seconds": "60",
              "technique": "Normal"
            }
          ]
        }
      ]
    }
  ]
}`;

      userParts.push({
        text: JSON.stringify({
          nivel,
          objetivo,
          frequencia: freqNum,
          restricoes: restricoes || "Nenhuma restrição",
        }),
      });
    }

    const aiResult = await chamarGeminiComFallback(geminiKey, systemPrompt, userParts);
    const normalizedData = normalizeWorkoutPayload(aiResult.parsedJson, objetivo);

    console.log(
      `[AI-Treino] Concluído em ${Date.now() - inicioTotal}ms | modelo=${aiResult.model} | modo=${isImport ? "import" : "manual"} | semanas=${normalizedData.weeks.length}`
    );

    return jsonResponse({
      success: true,
      data: normalizedData,
      telemetry: {
        model: aiResult.model,
        tokensInput: aiResult.tokensInput,
        tokensOutput: aiResult.tokensOutput,
        costUsd: 0,
        latencyMs: aiResult.duracaoMs,
      },
    });
  } catch (error: any) {
    const status = error?.httpStatus || 500;
    console.error(`[AI-Treino] Erro (${status}, ${Date.now() - inicioTotal}ms):`, error?.message || error);

    const mensagemAmigavel =
      status === 503 || status === 429
        ? "Os servidores de IA estão com alta demanda agora. Seus dados foram mantidos; toque em Tentar Novamente."
        : status === 504
          ? "A geração demorou mais do que o esperado. Toque em Tentar Novamente."
          : "Não foi possível gerar o treino agora. Seus dados foram mantidos; toque em Tentar Novamente.";

    return jsonResponse({
      success: false,
      error: mensagemAmigavel,
      code: status === 503 ? "UNAVAILABLE" : status === 504 ? "TIMEOUT" : "AI_ERROR",
      retryable: true,
    });
  }
});