// @ts-nocheck
/* eslint-disable */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  consumirCreditoIA,
  estornarCreditoIA,
  creditoInsuficienteResponse,
} from "../_shared/ai-credits.ts";
import {
  carregarCatalogoIA,
  catalogoParaPrompt,
  vincularAoCatalogo,
} from "../_shared/exercise-catalog.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const TIMEOUT_MODELO_MS = 32000;
const MAX_CSV_CHARS = 60000;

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

function detectarSemanasNoTexto(texto: string): number | null {
  const match = texto.match(/\b([1-8])\s*semanas?\b/i);
  if (!match) return null;
  const parsed = Number(match[1]);
  return parsed >= 1 && parsed <= 8 ? parsed : null;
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
      // Vínculo com a biblioteca (resolvido depois por vincularAoCatalogo)
      catalog_ref: typeof ex.catalog_ref === "string" ? ex.catalog_ref : null,
      exercise_id: typeof ex.exercise_id === "string" ? ex.exercise_id : null,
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

function normalizeWorkoutPayload(raw: any, fallbackObjective: string, maxWeeks?: number) {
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

  if (maxWeeks && maxWeeks >= 1 && weeks.length > maxWeeks) {
    weeks = weeks.slice(0, maxWeeks);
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
      maxOutputTokens: 16384,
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
  // Estado do crédito, para estornar em QUALQUER falha depois do consumo
  let creditoConsumido: null | { supabaseAdmin: any; userId: string; role: string; requestId: string } = null;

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

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    const { data: perfilPersonal } = await supabaseAdmin
      .from("personals")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();
    const role = perfilPersonal ? "personal" : "aluno";

    // Corpo lido ANTES de cobrar: JSON inválido ou payload vazio não consome crédito
    let body: any = null;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({
        success: false,
        error: "Requisição inválida. Atualize o app e tente novamente.",
        code: "INVALID_PAYLOAD",
        retryable: false,
      }, 400);
    }
    const {
      isImport = false,
      base64Image,
      imageMimeType,
      pdfBase64,
      csvContent,
      csvName,
      rawText,
      nivel = "Iniciante",
      objetivo = "Hipertrofia",
      frequencia = 3,
      semanas = 1,
      restricoes = "",
    } = body || {};

    const freqNum = Math.min(7, Math.max(1, Number(frequencia) || 3));
    const instrucoesPersonal = String(restricoes || "").trim();
    const semanasDoFiltro = Math.min(8, Math.max(1, Number(semanas) || 1));
    const semanasDoTexto = detectarSemanasNoTexto(instrucoesPersonal);
    const semanasAlvo = semanasDoTexto ?? semanasDoFiltro;

    const csvLimpo = String(csvContent || "")
      .replace(/^\uFEFF/, "")
      .trim()
      .slice(0, MAX_CSV_CHARS);
    const textoBruto = String(rawText || "").trim();

    if (isImport && !base64Image && !pdfBase64 && !csvLimpo && !textoBruto) {
      return jsonResponse({
        success: false,
        error: "Envie uma foto, PDF, planilha CSV ou texto da ficha para a IA extrair.",
        code: "INVALID_PAYLOAD",
        retryable: false,
      });
    }

    const requestId = crypto.randomUUID();
    const creditCheck = await consumirCreditoIA(supabaseAdmin, {
      userId: user.id, role, operation: "AI-Treino", cost: 1, requestId,
    });
    if (!creditCheck.allowed) {
      return creditoInsuficienteResponse(creditCheck, corsHeaders);
    }
    creditoConsumido = { supabaseAdmin, userId: user.id, role, requestId };

    // Catálogo da biblioteca (global + exercícios próprios). Falha aqui não bloqueia a IA.
    let catalogo: Awaited<ReturnType<typeof carregarCatalogoIA>> = [];
    try {
      catalogo = await carregarCatalogoIA(supabaseAdmin, user.id);
    } catch (catErr: any) {
      console.warn("[AI-Treino] Catálogo indisponível, seguindo sem vínculo:", catErr?.message);
    }

    const blocoCatalogo = catalogo.length
      ? `

CATÁLOGO DE EXERCÍCIOS DO APP (formato: CODIGO|Nome|Grupo muscular):
${catalogoParaPrompt(catalogo)}

REGRAS DO CATÁLOGO (OBRIGATÓRIO):
- Para CADA exercício, PRIORIZE um exercício existente no catálogo acima e preencha "catalog_ref" com o CODIGO exato (ex.: "G12" ou "P3").
- Quando usar um item do catálogo, escreva "exercise_name" exatamente igual ao nome do catálogo.
- Variações de escrita do mesmo exercício (acentos, preposições, "halter"/"halteres", "sentado", "na polia", "puxada alta" = "Puxada Frontal") DEVEM usar o item do catálogo.
- Códigos iniciados por "P" são exercícios do próprio personal: prefira-os quando equivalentes.
- Só use um exercício fora do catálogo se nenhum item servir (ex.: restrição ou pedido específico); nesse caso "catalog_ref": null.
- NUNCA invente códigos que não estejam na lista.`
      : "";

    let systemPrompt = "";
    const userParts: Array<Record<string, unknown>> = [];

    if (isImport) {
      systemPrompt = `Você é um Personal Trainer de Elite e um Extrator Avançado de Dados.
Sua missão é analisar a ficha de treino fornecida (imagem, PDF, planilha CSV ou texto) e estruturar EXATAMENTE no formato JSON exigido pelo aplicativo MatchTrainer.

REGRAS DE EXTRAÇÃO:
1. Se a ficha/planilha tiver várias semanas, crie cada semana dentro de "weeks". Se tiver apenas 1 ciclo/semana, crie 1 semana ("Semana 1") com todos os dias identificados.
2. Em arquivos CSV/planilhas, reconheça separadores por vírgula (,), ponto e vírgula (;) ou tabulação, identificando colunas de semana, dia/treino, exercício, grupo muscular, séries, repetições, carga, descanso, técnica e observações mesmo que os nomes das colunas variem.
3. Identifique os dias de treino (ex: "Treino A", "Treino B", "Costas") e agrupe os exercícios dentro de seus respectivos dias na ordem original.
4. Para cada exercício, extraia: exercise_name, group_code (grupo muscular), sets, reps_target, weight_target (string vazia se ausente), rest_seconds ("60" se ausente), technique ("Normal" se ausente) e public_note (observação específica do exercício, se houver).
5. Se listar repetições como "10-12", mantenha "10-12". Se for "Fadiga" ou "Falha", escreva "Falha".
6. Agrupe orientações extras no campo "generalObservation".
7. Se o personal enviou instruções/restrições extras junto com o arquivo, obedeça rigorosamente a essas instruções (incluindo substituições de exercícios proibidos ou ajuste de semanas).
8. Retorne APENAS JSON válido, sem crases e sem markdown.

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
              "catalog_ref": "G1",
              "exercise_name": "Supino Reto com Barra",
              "group_code": "Peito",
              "sets": "4",
              "reps_target": "10-12",
              "weight_target": "",
              "rest_seconds": "90",
              "technique": "Normal",
              "public_note": ""
            }
          ]
        }
      ]
    }
  ]
}`;

      const complementoTexto = textoBruto
        ? `\n\nINSTRUÇÕES E RESTRIÇÕES EXTRAS DO PERSONAL (OBRIGATÓRIO SEGUIR):\n${textoBruto}`
        : "";

      if (csvLimpo) {
        userParts.push({
          text: `Analise o arquivo CSV/planilha (${csvName || "treino.csv"}) abaixo e converta toda a ficha para o JSON obrigatório, preservando semanas, treinos, ordem dos exercícios, séries, reps, cargas, descansos e notas:${complementoTexto}\n\n--- INÍCIO DO CSV ---\n${csvLimpo}\n--- FIM DO CSV ---`,
        });
      } else if (pdfBase64) {
        userParts.push({
          text: `Analise o PDF da ficha de treinamento em anexo e extraia toda a estrutura de treino para o JSON obrigatório.${complementoTexto}`,
        });
        userParts.push({
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64,
          },
        });
      } else if (base64Image) {
        userParts.push({
          text: `Analise a imagem da ficha de treinamento em anexo e extraia toda a estrutura de treino para o JSON obrigatório.${complementoTexto}`,
        });
        userParts.push({
          inline_data: {
            mime_type: imageMimeType || "image/jpeg",
            data: base64Image,
          },
        });
      } else {
        userParts.push({
          text: `Aqui está o texto bruto da ficha que o personal colou:\n\n${textoBruto}\n\nAnalise e converta para o JSON obrigatório.`,
        });
      }
    } else {
      systemPrompt = `Você é um Personal Trainer de Elite (PhD em Biomecânica e Fisiologia) criando uma prescrição personalizada para o aplicativo MatchTrainer.

REGRAS OBRIGATÓRIAS E INEGOCIÁVEIS:

1. QUANTIDADE EXATA DE SEMANAS:
   - O array "weeks" DEVE conter EXATAMENTE ${semanasAlvo} ${semanasAlvo === 1 ? "item" : "itens"} (Semana 1${semanasAlvo > 1 ? ` até Semana ${semanasAlvo}` : ""}).
   - NUNCA crie mais nem menos semanas do que ${semanasAlvo}. Se ${semanasAlvo} for 1, retorne apenas 1 semana. Se for 2, retorne apenas 2 semanas.

2. OBEDIÊNCIA ABSOLUTA ÀS OBSERVAÇÕES E RESTRIÇÕES DO PERSONAL:
   - Tudo que estiver no bloco "OBSERVAÇÕES E RESTRIÇÕES DO PERSONAL" tem PRIORIDADE MÁXIMA sobre os parâmetros base.
   - RESTRIÇÕES E LESÕES: NUNCA inclua exercícios proibidos pelo personal ou contraindicados para dores/lesões citadas (ex.: joelho, lombar, hérnia, ombro). Substitua por variações seguras e registre o cuidado em "generalObservation" e em "public_note" dos exercícios adaptados.
   - TEMPO DE SESSÃO: Se o personal definir duração máxima (ex.: "no máximo 40 min"), ajuste quantidade de exercícios (ex.: 4 a 5), séries (ex.: 3 séries) e descansos ("45" a "60" s) para o treino realmente caber no tempo pedido.
   - DIVISÃO, FOCO, EQUIPAMENTOS E TÉCNICAS: Se o personal pedir divisão específica (ex.: AB, Upper/Lower, Full Body), foco muscular, equipamentos específicos (só halteres, casa, máquinas) ou técnicas (bi-set, drop-set, rest-pause, RIR/RPE), aplique exatamente o pedido.

3. PARÂMETROS BASE (use quando não forem sobrescritos pelas observações):
   - Nível: ${nivel}
   - Objetivo: ${objetivo}
   - Treinos por semana: ${freqNum} dias (Treino A, Treino B...)
   - Exercícios por treino: 5 a 7 (ou menos se houver limite de tempo nas observações).

4. FORMATO DE SAÍDA:
   - Retorne APENAS JSON válido, sem crases e sem markdown.
   - Em "generalObservation", resuma brevemente como as observações/restrições do personal foram atendidas.

ESTRUTURA JSON OBRIGATÓRIA:
{
  "programName": "Nome do Projeto",
  "objective": "${objetivo}",
  "generalObservation": "Resumo da estratégia e adaptações aplicadas",
  "weeks": [
    {
      "id": "w1",
      "name": "Semana 1",
      "generalObservation": "Foco da semana",
      "days": [
        {
          "id": "d1",
          "name": "Treino A",
          "exercises": [
            {
              "id": "ex_1",
              "catalog_ref": "G1",
              "exercise_name": "Supino Reto com Barra",
              "group_code": "Peito",
              "sets": "3",
              "reps_target": "10-12",
              "weight_target": "",
              "rest_seconds": "60",
              "technique": "Normal",
              "public_note": ""
            }
          ]
        }
      ]
    }
  ]
}`;

      userParts.push({
        text: [
          "MONTE A FICHA DE TREINO SEGUINDO RIGOROSAMENTE ESTES DADOS:",
          `- Quantidade exata de semanas: ${semanasAlvo}`,
          `- Nível do aluno: ${nivel}`,
          `- Objetivo principal: ${objetivo}`,
          `- Frequência semanal padrão: ${freqNum} dias/semana`,
          "",
          "OBSERVAÇÕES E RESTRIÇÕES DO PERSONAL (PRIORIDADE MÁXIMA — OBEDEÇA A CADA ITEM):",
          instrucoesPersonal || "Nenhuma observação adicional. Siga os parâmetros base acima.",
        ].join("\n"),
      });
    }

    systemPrompt += blocoCatalogo;

    // Falhas do modelo ou do JSON caem no catch externo, que estorna o crédito
    const aiResult = await chamarGeminiComFallback(geminiKey, systemPrompt, userParts);
    const normalizedData = normalizeWorkoutPayload(
      aiResult.parsedJson,
      objetivo,
      isImport ? undefined : semanasAlvo
    );

    const vinculo = vincularAoCatalogo(normalizedData, catalogo);

    console.log(
      `[AI-Treino] Concluído em ${Date.now() - inicioTotal}ms | modelo=${aiResult.model} | modo=${isImport ? (csvLimpo ? "import-csv" : "import") : "manual"} | semanasAlvo=${semanasAlvo} | semanasRetornadas=${normalizedData.weeks.length} | catalogo=${catalogo.length} | vinculo=${JSON.stringify(vinculo)}`
    );

    creditoConsumido = null; // sucesso: crédito fica consumido
    return jsonResponse({
      success: true,
      data: normalizedData,
      remaining: typeof creditCheck.remaining === "number" ? creditCheck.remaining : null,
      catalogo: vinculo,
      telemetry: {
        model: aiResult.model,
        tokensInput: aiResult.tokensInput,
        tokensOutput: aiResult.tokensOutput,
        costUsd: 0,
        latencyMs: aiResult.duracaoMs,
        semanasSolicitadas: isImport ? null : semanasAlvo,
        semanasRetornadas: normalizedData.weeks.length,
      },
    });
  } catch (error: any) {
    const status = error?.httpStatus || 500;
    console.error(`[AI-Treino] Erro (${status}, ${Date.now() - inicioTotal}ms):`, error?.message || error);

    // Qualquer falha depois do consumo (modelo, JSON inválido, ficha vazia) devolve o crédito
    if (creditoConsumido) {
      const { supabaseAdmin, userId, role, requestId } = creditoConsumido;
      creditoConsumido = null;
      await estornarCreditoIA(supabaseAdmin, {
        userId, role, operation: "AI-Treino", cost: 1, requestId,
      });
    }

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