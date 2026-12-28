import { parsePreferenciasAluno } from "../../screens/onboarding/aluno-setup/aluno-onboarding-routing";
import { supabase } from "../supabase";

const STATUS_ENCERRADA = ["inativo", "cancelado"];
const JANELA_AVISO_MS = 30 * 24 * 60 * 60 * 1000;

export async function buscarConexaoEncerradaPendente(userId: string, preferencias: unknown): Promise<string | null> {
  const { data } = await supabase
    .from("conexoes")
    .select("id")
    .eq("usuario_id", userId)
    .in("status", STATUS_ENCERRADA)
    .gte("atualizado_em", new Date(Date.now() - JANELA_AVISO_MS).toISOString())
    .order("atualizado_em", { ascending: false })
    .limit(1);
  const id = data?.[0]?.id ? String(data[0].id) : null;
  if (!id) return null;
  return parsePreferenciasAluno(preferencias).conexao_encerrada_vista === id ? null : id;
}

export function preferenciasComConexaoVista(preferencias: unknown, conexaoId: string): Record<string, any> {
  return { ...parsePreferenciasAluno(preferencias), conexao_encerrada_vista: conexaoId };
}

export async function jaTreinouComoAutonomo(userId: string): Promise<boolean> {
  const [programas, execucoes] = await Promise.all([
    supabase.from("training_programs").select("id", { count: "exact", head: true }).eq("user_id", userId).is("personal_id", null),
    supabase
      .from("treinos_execucoes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("conexao_id", null),
  ]);
  return (programas.count || 0) > 0 || (execucoes.count || 0) > 0;
}

export async function buscarVinculoAtivo(userId: string): Promise<string | null> {
  const { data } = await supabase
    .from("conexoes")
    .select("id")
    .eq("usuario_id", userId)
    .eq("status", "aluno_ativo")
    .order("atualizado_em", { ascending: false })
    .limit(1);
  return data?.[0]?.id ? String(data[0].id) : null;
}
