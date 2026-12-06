import { supabase } from "../supabase";

/**
 * Interesse futuro no Match (`usuarios.aguardando_match`).
 *
 * Quando o Match volta com 0 resultados e o aluno escolhe seguir como autônomo,
 * registramos que ele ainda quer um personal. Assim ele treina sozinho agora, mas
 * pode ser avisado quando surgir um personal compatível na região.
 * Preferências, cidade e coordenadas já salvas são preservadas (merge, nunca sobrescrita cega).
 */

type Resultado = { ok: true } | { ok: false; error: string };

export interface DadosInteresseMatch {
  /** Campos extras a mesclar em `preferencias` (ex.: raio usado na busca vazia). */
  preferenciasExtras?: Record<string, unknown>;
  cidade?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

async function usuarioAtualId(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user?.id ?? null;
}

/** Aluno segue autônomo agora, mas quer ser avisado quando houver personal compatível. */
export async function registrarInteresseFuturoMatch(dados: DadosInteresseMatch = {}): Promise<Resultado> {
  const userId = await usuarioAtualId();
  if (!userId) return { ok: false, error: "Sessão expirada. Faça login novamente." };

  const atualizacao: Record<string, unknown> = {
    modo_uso: "autonomo",
    aguardando_match: true,
  };

  if (dados.preferenciasExtras && Object.keys(dados.preferenciasExtras).length > 0) {
    const { data: atual, error: errLeitura } = await supabase
      .from("usuarios")
      .select("preferencias")
      .eq("id", userId)
      .maybeSingle();
    if (errLeitura) return { ok: false, error: errLeitura.message };

    const base =
      atual?.preferencias && typeof atual.preferencias === "object" ? (atual.preferencias as object) : {};
    atualizacao.preferencias = {
      ...base,
      ...dados.preferenciasExtras,
      interesse_match_registrado_em: new Date().toISOString(),
    };
  }

  // Só grava localização se vier preenchida (nunca apaga a já salva)
  if (dados.cidade) atualizacao.cidade = dados.cidade;
  if (typeof dados.latitude === "number") atualizacao.latitude = dados.latitude;
  if (typeof dados.longitude === "number") atualizacao.longitude = dados.longitude;

  const { error } = await supabase.from("usuarios").update(atualizacao).eq("id", userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Aluno voltou ao Match (ou desistiu de ser avisado): limpa o sinalizador. */
export async function limparInteresseFuturoMatch(novoModo?: "match" | "autonomo"): Promise<Resultado> {
  const userId = await usuarioAtualId();
  if (!userId) return { ok: false, error: "Sessão expirada. Faça login novamente." };

  const atualizacao: Record<string, unknown> = { aguardando_match: false };
  if (novoModo) atualizacao.modo_uso = novoModo;

  const { error } = await supabase.from("usuarios").update(atualizacao).eq("id", userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
