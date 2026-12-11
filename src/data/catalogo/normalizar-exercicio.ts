
export function removerAcentos(texto?: string | null): string {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function normalizarBusca(texto?: string | null): string {
  return removerAcentos(texto).toLowerCase().replace(/\s+/g, " ").trim();
}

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

export function grupoMuscularCanonico(grupo?: string | null): string {
  const chave = normalizarBusca(grupo);
  if (!chave) return "Geral";
  return GRUPO_POR_CHAVE[chave] || String(grupo).trim();
}

export function mesmoGrupoMuscular(a?: string | null, b?: string | null): boolean {
  return normalizarBusca(grupoMuscularCanonico(a)) === normalizarBusca(grupoMuscularCanonico(b));
}
