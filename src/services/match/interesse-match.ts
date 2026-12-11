import { supabase } from "../supabase";


type Resultado = { ok: true } | { ok: false; error: string };

export interface DadosInteresseMatch {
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

  if (dados.cidade) atualizacao.cidade = dados.cidade;
  if (typeof dados.latitude === "number") atualizacao.latitude = dados.latitude;
  if (typeof dados.longitude === "number") atualizacao.longitude = dados.longitude;

  const { error } = await supabase.from("usuarios").update(atualizacao).eq("id", userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function limparInteresseFuturoMatch(novoModo?: "match" | "autonomo"): Promise<Resultado> {
  const userId = await usuarioAtualId();
  if (!userId) return { ok: false, error: "Sessão expirada. Faça login novamente." };

  const atualizacao: Record<string, unknown> = { aguardando_match: false };
  if (novoModo) atualizacao.modo_uso = novoModo;

  const { error } = await supabase.from("usuarios").update(atualizacao).eq("id", userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
