export interface AlunoOnboardingSnapshot {
  nome?: string | null;
  cidade?: string | null;
  telefone?: string | null;
  modo_uso?: string | null;
  setup_completo?: boolean | null;
  preferencias?: Record<string, any> | string | null;
}

export interface RotaAlunoDestino {
  name: "AlunoSetup" | "AlunoModoEscolha" | "AlunoDashboard" | "UsuarioTabs";
  params?: Record<string, any>;
}

export function parsePreferenciasAluno(raw: unknown): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" ? (raw as Record<string, any>) : {};
}

export function hasDadosBasicosAluno(user?: AlunoOnboardingSnapshot | null): boolean {
  if (!user) return false;
  return Boolean(user.nome?.trim() && user.cidade?.trim() && user.telefone?.trim());
}

export function hasPreferenciasMatchAluno(user?: AlunoOnboardingSnapshot | null): boolean {
  if (!user) return false;
  const prefs = parsePreferenciasAluno(user.preferencias);
  if (user.setup_completo === true || prefs.setup_completo === true) return true;
  return Boolean(
    prefs.servico_buscado &&
      Array.isArray(prefs.objetivos) &&
      prefs.objetivos.length > 0 &&
      prefs.estilo_comunicacao
  );
}

export function resolverRotaAlunoPosLogin(user?: AlunoOnboardingSnapshot | null): RotaAlunoDestino {
  const prefs = parsePreferenciasAluno(user?.preferencias);
  const setupConcluido = user?.setup_completo === true || prefs.setup_completo === true;

  // Quem já concluiu o cadastro nunca volta para a Etapa 1, mesmo com algum campo básico vazio
  if (!setupConcluido && !hasDadosBasicosAluno(user)) {
    return { name: "AlunoSetup", params: { etapa: "basico" } };
  }

  const modoUso = user?.modo_uso || "indefinido";

  if (modoUso === "indefinido") {
    return { name: "AlunoModoEscolha" };
  }

  if (modoUso === "autonomo") {
    return { name: "AlunoDashboard", params: { modoAutonomo: true } };
  }

  if (hasPreferenciasMatchAluno(user)) {
    return { name: "UsuarioTabs" };
  }

  return { name: "AlunoSetup", params: { etapa: "match" } };
}
