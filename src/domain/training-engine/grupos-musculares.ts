export type GrupoCanonico =
  | "peito"
  | "costas"
  | "ombros"
  | "biceps"
  | "triceps"
  | "antebraco"
  | "quadriceps"
  | "posterior"
  | "gluteos"
  | "panturrilha"
  | "abdomen";

export type ZonaCorpo = "shoulders" | "chest" | "arms" | "core" | "legs" | "back" | "glutes";

export const GRUPOS_CANONICOS: GrupoCanonico[] = [
  "peito",
  "costas",
  "ombros",
  "biceps",
  "triceps",
  "antebraco",
  "quadriceps",
  "posterior",
  "gluteos",
  "panturrilha",
  "abdomen",
];

export const ROTULO_GRUPO: Record<GrupoCanonico, string> = {
  peito: "Peito",
  costas: "Costas",
  ombros: "Ombros",
  biceps: "Bíceps",
  triceps: "Tríceps",
  antebraco: "Antebraço",
  quadriceps: "Quadríceps",
  posterior: "Posterior",
  gluteos: "Glúteos",
  panturrilha: "Panturrilha",
  abdomen: "Abdômen",
};

export const ZONA_DO_GRUPO: Record<GrupoCanonico, ZonaCorpo> = {
  peito: "chest",
  costas: "back",
  ombros: "shoulders",
  biceps: "arms",
  triceps: "arms",
  antebraco: "arms",
  quadriceps: "legs",
  posterior: "legs",
  gluteos: "glutes",
  panturrilha: "legs",
  abdomen: "core",
};

function chave(texto: unknown): string {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function contem(texto: string, termos: string[]): boolean {
  return termos.some((termo) => texto.includes(termo));
}

const TERMOS_POSTERIOR = ["stiff", "flexora", "romeno", "good morning", "nordic", "glute ham", "flexao de joelho"];
const TERMOS_GLUTEOS = ["hip thrust", "elevacao pelvica", "glute", "gluteo", "abducao", "coice", "kickback", "ponte"];
const TERMOS_PANTURRILHA = ["panturrilha", "gemeos", "calf", "soleo"];

export function subgrupoPernas(nomeExercicio: unknown): GrupoCanonico {
  const nome = chave(nomeExercicio);
  if (contem(nome, TERMOS_PANTURRILHA)) return "panturrilha";
  if (contem(nome, TERMOS_POSTERIOR)) return "posterior";
  if (contem(nome, TERMOS_GLUTEOS)) return "gluteos";
  return "quadriceps";
}

function grupoPeloNome(nome: string): GrupoCanonico | null {
  if (!nome) return null;
  if (contem(nome, TERMOS_PANTURRILHA)) return "panturrilha";
  if (contem(nome, ["abdominal", "prancha", "crunch", "russian twist", "dead bug", "hollow", "pallof", "ab wheel", "rollout"])) {
    return "abdomen";
  }
  if (contem(nome, ["rosca"])) return nome.includes("reversa") || nome.includes("zottman") ? "antebraco" : "biceps";
  if (contem(nome, ["triceps", "frances", "testa", "mergulho", "paralela", "supino fechado"])) return "triceps";
  if (contem(nome, ["supino", "crucifixo inclinado", "crucifixo com", "crucifixo na", "crossover", "peck", "voador", "chest press", "flexao de bracos", "pullover"])) {
    return "peito";
  }
  if (contem(nome, ["desenvolvimento", "elevacao lateral", "elevacao frontal", "crucifixo inverso", "remada alta", "face pull", "encolhimento"])) {
    return "ombros";
  }
  if (contem(nome, ["remada", "puxada", "pulldown", "barra fixa", "lombar"])) return "costas";
  if (contem(nome, TERMOS_POSTERIOR)) return "posterior";
  if (contem(nome, TERMOS_GLUTEOS)) return "gluteos";
  if (contem(nome, ["agachamento", "leg press", "extensora", "afundo", "avanco", "passada", "hack", "step up", "bulgaro", "sissy", "adutor", "aducao"])) {
    return "quadriceps";
  }
  if (contem(nome, ["levantamento terra"])) return "posterior";
  return null;
}

export function grupoCanonico(grupoBruto: unknown, nomeExercicio?: unknown): GrupoCanonico | null {
  const grupo = chave(grupoBruto);
  const nome = chave(nomeExercicio);
  if (grupo) {
    if (grupo.includes("peit") || grupo.includes("chest")) return "peito";
    if (grupo.includes("costa") || grupo.includes("dorsal") || grupo === "back" || grupo.includes("lombar")) return "costas";
    if (grupo.includes("ombr") || grupo.includes("shoulder") || grupo.includes("deltoid") || grupo.includes("trapez")) {
      return "ombros";
    }
    if (grupo.includes("bicep")) return "biceps";
    if (grupo.includes("tricep")) return "triceps";
    if (grupo.includes("antebrac") || grupo.includes("forearm")) return "antebraco";
    if (grupo.includes("abdom") || grupo.includes("core") || grupo === "abs") return "abdomen";
    if (grupo.includes("glut")) return "gluteos";
    if (grupo.includes("pantur") || grupo.includes("calf") || grupo.includes("calves")) return "panturrilha";
    if (grupo.includes("posterior") || grupo.includes("isquio") || grupo.includes("hamstring")) return "posterior";
    if (grupo.includes("quadr")) return "quadriceps";
    if (grupo.includes("pern") || grupo.includes("leg") || grupo.includes("coxa") || grupo.includes("inferior")) {
      return subgrupoPernas(nome);
    }
    if (grupo.includes("brac") || grupo.includes("arm")) return grupoPeloNome(nome) ?? "biceps";
  }
  return grupoPeloNome(nome);
}

const TERMOS_ISOLADOS = [
  "rosca",
  "crucifixo",
  "crossover",
  "peck",
  "voador",
  "elevacao lateral",
  "elevacao frontal",
  "extensora",
  "flexora",
  "panturrilha",
  "abdominal",
  "prancha",
  "crunch",
  "coice",
  "abducao",
  "aducao",
  "encolhimento",
  "face pull",
  "pullover",
  "triceps na polia",
  "triceps testa",
  "triceps frances",
  "triceps coice",
  "triceps unilateral",
  "triceps na maquina",
  "sissy",
];

const TERMOS_COMPOSTOS = [
  "supino",
  "agachamento",
  "levantamento terra",
  "stiff",
  "remada",
  "puxada",
  "pulldown",
  "barra fixa",
  "desenvolvimento",
  "leg press",
  "afundo",
  "avanco",
  "passada",
  "bulgaro",
  "hack",
  "hip thrust",
  "paralelas",
  "mergulho",
  "flexao de bracos",
  "chest press",
  "good morning",
  "step up",
];

export function ehExercicioComposto(nomeExercicio: unknown): boolean {
  const nome = chave(nomeExercicio);
  if (contem(nome, TERMOS_ISOLADOS)) return false;
  return contem(nome, TERMOS_COMPOSTOS);
}

export function gruposDaLista(itens: { grupo?: unknown; nome?: unknown }[]): GrupoCanonico[] {
  const vistos = new Set<GrupoCanonico>();
  itens.forEach((item) => {
    const grupo = grupoCanonico(item.grupo, item.nome);
    if (grupo) vistos.add(grupo);
  });
  return GRUPOS_CANONICOS.filter((grupo) => vistos.has(grupo));
}

export function rotuloDosGrupos(grupos: GrupoCanonico[], limite = 3): string {
  if (grupos.length === 0) return "Sem grupos definidos";
  const nomes = grupos.slice(0, limite).map((grupo) => ROTULO_GRUPO[grupo]);
  const resto = grupos.length - limite;
  return resto > 0 ? `${nomes.join(", ")} +${resto}` : nomes.join(", ");
}
