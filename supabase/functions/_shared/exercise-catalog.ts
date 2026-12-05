// @ts-nocheck
/* eslint-disable */
/**
 * Catálogo de exercícios para a IA (AI-Treino).
 *
 * 1. carregarCatalogoIA(): lista enxuta (código curto, nome, grupo) com os exercícios da
 *    biblioteca que o usuário enxerga: `global_exercises` (todos com mídia) + exercícios
 *    próprios do personal em `exercises`, sem duplicar nomes equivalentes.
 * 2. normalizarNomeExercicio(): chave canônica sem acento, minúscula, sem preposições,
 *    com sinônimos de equipamento e variações de gênero/plural.
 * 3. vincularAoCatalogo(): devolve o exercise_id exato a partir do código escolhido pela IA
 *    ou, como reserva, pelo nome normalizado. Sem correspondência segura, não vincula
 *    (fica como exercício livre) em vez de arriscar o exercício errado.
 *
 * Espelho no app: src/data/catalogo/normalizar-exercicio.ts (manter as duas regras iguais).
 */

const STOPWORDS = new Set([
  "de", "da", "do", "das", "dos", "na", "no", "nas", "nos", "com", "em", "a", "o", "as", "os",
  "e", "para", "pela", "pelo", "por", "ao", "aos", "um", "uma",
]);

// Variações frequentes de nome inteiro (aplicadas sobre o texto já sem acento)
const ALIASES_FRASE: Array<[RegExp, string]> = [
  [/\bpuxada alta\b/g, "puxada frontal"],
  [/\bpulley (frente|frontal)\b/g, "puxada frontal"],
  [/\bpulley\b/g, "puxada"],
  [/\bdesenvolvimento sentado\b/g, "desenvolvimento"],
  [/\brosca direta com halter(es)?\b/g, "rosca simultanea com halteres"],
  [/\bremada unilateral com halter(es)?\b/g, "remada serrote"],
  [/\bbarra fixa pronada\b/g, "barra fixa"],
  [/\bpeck ?deck\b/g, "voador"],
  [/\bstiff com barra\b/g, "levantamento terra stiff"],
  [/\bleg press 45 ?(o|graus)?\b/g, "leg press 45"],
  [/\bsupino reto\b(?! com)/g, "supino reto com barra"],
  [/\bagachamento livre\b(?! com)/g, "agachamento livre com barra"],
];

// Sinônimos por palavra (após remover acento)
const SINONIMOS_TOKEN: Record<string, string> = {
  halter: "halter", halteres: "halter", haltere: "halter", dumbbell: "halter", dumbbells: "halter",
  maquina: "maquina", aparelho: "maquina", machine: "maquina",
  cabo: "polia", crossover: "crossover", pulldown: "pulldown",
  barras: "barra",
  sentada: "sentado", inclinada: "inclinado", declinada: "declinado", alternada: "alternado",
  unilaterais: "unilateral",
};

// Equipamentos: se os dois lados citam equipamento e eles divergem, não é o mesmo exercício
const EQUIPAMENTOS = new Set(["halter", "barra", "polia", "maquina", "smith", "corda", "kettlebell", "elastico", "hack"]);

export function removerAcentos(texto: string): string {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function radical(token: string): string {
  // Plural e gênero simétricos (rosca/rosco, remadas/remada) sem mexer em palavras curtas
  let t = token;
  if (t.length > 4 && t.endsWith("s")) t = t.slice(0, -1);
  if (t.length > 4 && (t.endsWith("a") || t.endsWith("o"))) t = t.slice(0, -1);
  return t;
}

export function tokensExercicio(nome: string): string[] {
  let base = removerAcentos(nome).toLowerCase();
  base = base.replace(/\bc\/\s*/g, "com ").replace(/\bs\/\s*/g, "sem "); // abreviações "c/" e "s/"
  base = base.replace(/[º°]/g, "").replace(/[^a-z0-9\s-]/g, " ").replace(/-/g, " ");
  base = base.replace(/\s+/g, " ").trim();
  for (const [re, sub] of ALIASES_FRASE) base = base.replace(re, sub);

  return base
    .split(" ")
    .filter((t) => t && !STOPWORDS.has(t))
    .map((t) => SINONIMOS_TOKEN[t] || t)
    .map((t) => (EQUIPAMENTOS.has(t) ? t : radical(t)))
    .filter((t, i, arr) => arr.indexOf(t) === i); // sem palavras repetidas
}

export function normalizarNomeExercicio(nome: string): string {
  return tokensExercicio(nome).join(" ");
}

export interface ItemCatalogo {
  ref: string; // código curto enviado à IA (G12, P3)
  id: string;
  nome: string;
  grupo: string;
  origem: "global" | "personal";
  midiaUrl: string | null;
  chave: string;
  tokens: string[];
}

const GRUPO_CANONICO: Record<string, string> = {
  peito: "Peito", chest: "Peito", peitoral: "Peito",
  costas: "Costas", back: "Costas", dorsal: "Costas",
  pernas: "Pernas", legs: "Pernas", calves: "Pernas", quadriceps: "Pernas", posterior: "Pernas",
  gluteos: "Pernas", panturrilha: "Pernas",
  ombros: "Ombros", shoulders: "Ombros", deltoides: "Ombros",
  biceps: "Bíceps", triceps: "Tríceps",
  abdomen: "Abdômen", abdominal: "Abdômen", core: "Abdômen",
};

export function grupoCanonico(grupo?: string | null): string {
  const chave = removerAcentos(String(grupo || "")).toLowerCase().trim();
  return GRUPO_CANONICO[chave] || (grupo ? String(grupo).trim() : "Geral");
}

export async function carregarCatalogoIA(supabaseAdmin: any, userId: string): Promise<ItemCatalogo[]> {
  const [resGlobal, resProprios] = await Promise.all([
    supabaseAdmin.from("global_exercises").select("id, name, muscle_group, gif_url").order("name"),
    supabaseAdmin
      .from("exercises")
      .select("id, name, muscle_group, gif_url, video_url, created_at")
      .eq("personal_id", userId)
      .order("created_at", { ascending: true }),
  ]);

  if (resGlobal.error) throw new Error(`catalogo global: ${resGlobal.error.message}`);

  const porChave = new Map<string, ItemCatalogo>();
  const itens: ItemCatalogo[] = [];

  // Exercícios próprios primeiro: se o personal já tem o exercício, a IA reutiliza o dele.
  // Duplicados (mesma chave) são ignorados: fica o mais antigo.
  let p = 0;
  for (const ex of resProprios.data || []) {
    const chave = normalizarNomeExercicio(ex.name);
    if (!chave || porChave.has(chave)) continue;
    const item: ItemCatalogo = {
      ref: `P${++p}`,
      id: ex.id,
      nome: String(ex.name).trim(),
      grupo: grupoCanonico(ex.muscle_group),
      origem: "personal",
      midiaUrl: ex.video_url || ex.gif_url || null,
      chave,
      tokens: chave.split(" "),
    };
    porChave.set(chave, item);
    itens.push(item);
  }

  let g = 0;
  for (const ex of resGlobal.data || []) {
    const chave = normalizarNomeExercicio(ex.name);
    if (!chave || porChave.has(chave)) continue;
    const item: ItemCatalogo = {
      ref: `G${++g}`,
      id: ex.id,
      nome: String(ex.name).trim(),
      grupo: grupoCanonico(ex.muscle_group),
      origem: "global",
      midiaUrl: ex.gif_url || null,
      chave,
      tokens: chave.split(" "),
    };
    porChave.set(chave, item);
    itens.push(item);
  }

  return itens;
}

/** Texto compacto para o prompt: uma linha por exercício "REF|Nome|Grupo". */
export function catalogoParaPrompt(itens: ItemCatalogo[]): string {
  return itens.map((i) => `${i.ref}|${i.nome}|${i.grupo}`).join("\n");
}

function equipamentosCompativeis(a: string[], b: string[]): boolean {
  const ea = a.filter((t) => EQUIPAMENTOS.has(t));
  const eb = b.filter((t) => EQUIPAMENTOS.has(t));
  if (ea.length === 0 || eb.length === 0) return true;
  return ea.some((t) => eb.includes(t));
}

/** Correspondência por nome: exata pela chave; senão, a mais parecida com regras conservadoras. */
export function buscarPorNome(nome: string, itens: ItemCatalogo[], porChave: Map<string, ItemCatalogo>): ItemCatalogo | null {
  const tokens = tokensExercicio(nome);
  if (tokens.length === 0) return null;
  const chave = tokens.join(" ");
  const exato = porChave.get(chave);
  if (exato) return exato;

  let melhor: ItemCatalogo | null = null;
  let melhorScore = 0;
  const setEntrada = new Set(tokens);

  for (const item of itens) {
    // O movimento principal (primeira palavra) precisa ser o mesmo: "rosca" nunca vira "remada"
    if (item.tokens[0] !== tokens[0]) continue;
    if (!equipamentosCompativeis(tokens, item.tokens)) continue;

    const comuns = item.tokens.filter((t) => setEntrada.has(t)).length;
    const coberturaCatalogo = comuns / item.tokens.length;
    const coberturaEntrada = comuns / tokens.length;
    if (coberturaCatalogo < 0.66 || coberturaEntrada < 0.5) continue;

    const score = coberturaCatalogo * 0.6 + coberturaEntrada * 0.4;
    if (score > melhorScore) {
      melhorScore = score;
      melhor = item;
    }
  }
  return melhor;
}

/**
 * Preenche exercise_id em cada exercício da ficha gerada.
 * Prioridade: código do catálogo (catalog_ref) > UUID devolvido pela IA > nome normalizado.
 */
export function vincularAoCatalogo(ficha: any, itens: ItemCatalogo[]) {
  const porRef = new Map(itens.map((i) => [i.ref.toUpperCase(), i]));
  const porId = new Map(itens.map((i) => [i.id, i]));
  const porChave = new Map(itens.map((i) => [i.chave, i]));
  const stats = { total: 0, porRef: 0, porId: 0, porNome: 0, semVinculo: 0 };

  for (const week of ficha.weeks || []) {
    for (const day of week.days || []) {
      day.exercises = (day.exercises || []).map((ex: any) => {
        stats.total++;
        const refIA = String(ex.catalog_ref || "").trim().toUpperCase();
        const idIA = String(ex.exercise_id || "").trim();
        delete ex.catalog_ref;

        let item: ItemCatalogo | null = null;
        let metodo: "ref" | "id" | "nome" | null = null;

        if (refIA && porRef.has(refIA)) {
          item = porRef.get(refIA)!;
          metodo = "ref";
        } else if (idIA && porId.has(idIA)) {
          item = porId.get(idIA)!;
          metodo = "id";
        } else {
          item = buscarPorNome(ex.exercise_name, itens, porChave);
          if (item) metodo = "nome";
        }

        if (metodo === "ref") stats.porRef++;
        else if (metodo === "id") stats.porId++;
        else if (metodo === "nome") stats.porNome++;
        else stats.semVinculo++;

        if (!item) {
          return { ...ex, exercise_id: null, catalog_source: null, catalog_match: null, media_url: null };
        }

        return {
          ...ex,
          exercise_name: item.nome,
          group_code: item.grupo,
          exercise_id: item.id,
          catalog_source: item.origem, // "global" = global_exercises | "personal" = exercises
          catalog_match: metodo,
          media_url: item.midiaUrl,
        };
      });
    }
  }

  ficha.days = ficha.weeks?.[0]?.days || [];
  return stats;
}
