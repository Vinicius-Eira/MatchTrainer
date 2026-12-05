/**
 * Normalização de textos do catálogo de exercícios (lado do app).
 *
 * Espelho das regras de `supabase/functions/_shared/exercise-catalog.ts` (usado pela AI-Treino).
 * Se mudar uma regra aqui, mude lá também, para a IA e a biblioteca concordarem.
 */

export function removerAcentos(texto?: string | null): string {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Minúsculo, sem acento e sem espaços sobrando: base para comparar e buscar. */
export function normalizarBusca(texto?: string | null): string {
  return removerAcentos(texto).toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Grupos musculares aceitos pela biblioteca, com todas as grafias que existem no banco
 * (português, inglês legado, com/sem acento, maiúsculas) apontando para o rótulo exibido.
 */
const GRUPO_POR_CHAVE: Record<string, string> = {
  peito: "Peito",
  chest: "Peito",
  peitoral: "Peito",
  costas: "Costas",
  back: "Costas",
  dorsal: "Costas",
  pernas: "Pernas",
  legs: "Pernas",
  calves: "Pernas",
  quadriceps: "Pernas",
  posterior: "Pernas",
  gluteos: "Pernas",
  gluteo: "Pernas",
  panturrilha: "Pernas",
  ombros: "Ombros",
  ombro: "Ombros",
  shoulders: "Ombros",
  deltoides: "Ombros",
  biceps: "Bíceps",
  triceps: "Tríceps",
  core: "CORE",
  abdomen: "CORE",
  abdominal: "CORE",
};

/** Rótulo canônico do grupo ("CHEST", "peito", "Peitoral" -> "Peito"). Desconhecido volta como veio. */
export function grupoMuscularCanonico(grupo?: string | null): string {
  const chave = normalizarBusca(grupo);
  if (!chave) return "Geral";
  return GRUPO_POR_CHAVE[chave] || String(grupo).trim();
}

/** Compara grupos ignorando maiúsculas, acentos e idioma. */
export function mesmoGrupoMuscular(a?: string | null, b?: string | null): boolean {
  return normalizarBusca(grupoMuscularCanonico(a)) === normalizarBusca(grupoMuscularCanonico(b));
}
