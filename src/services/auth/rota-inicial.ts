import { supabase } from "../supabase";
import { resolverRotaAlunoPosLogin } from "../../screens/onboarding/aluno-setup/aluno-onboarding-routing";
import { buscarConexaoEncerradaPendente } from "./transicao-aluno";

export type RotaInicial =
  | { tipo: "rota"; name: string; params?: Record<string, any> }
  | { tipo: "sair"; motivo: string };

const STATUS_VINCULO_ATIVO = ["aguardando_assinatura", "aguardando_aluno", "aluno_ativo", "em_contato"];

export async function resolverRotaInicial(
  user: { id: string; user_metadata?: Record<string, any> },
  opcoes: { origem?: "login" | "splash" } = {}
): Promise<RotaInicial> {
  const meta = user.user_metadata || {};
  const tipoCadastro = String(meta.tipo || meta.role || "").toLowerCase();

  const { data: personal, error: personalError } = await supabase
    .from("personals")
    .select("ativo")
    .eq("id", user.id)
    .maybeSingle();
  if (personalError) throw personalError;

  if (personal) {
    return { tipo: "rota", name: personal.ativo ? "PersonalDashboard" : "PersonalSetup" };
  }
  if (tipoCadastro === "personal") {
    return { tipo: "rota", name: "PersonalSetup" };
  }

  const { data: aluno, error: alunoError } = await supabase
    .from("usuarios")
    .select("nome, cidade, setup_completo, preferencias, telefone, peso, modo_uso")
    .eq("id", user.id)
    .maybeSingle();
  if (alunoError) throw alunoError;

  if (!aluno) {
    return { tipo: "sair", motivo: "conta_orfa" };
  }

  const { data: conexoes } = await supabase
    .from("conexoes")
    .select("id, status")
    .eq("usuario_id", user.id)
    .in("status", STATUS_VINCULO_ATIVO)
    .order("atualizado_em", { ascending: false })
    .limit(1);

  const conexao = conexoes?.[0];
  if (conexao) {
    if (conexao.status === "aguardando_assinatura" || conexao.status === "aguardando_aluno") {
      return !aluno.telefone || !aluno.peso
        ? { tipo: "rota", name: "MiniOnboarding", params: { conexaoId: conexao.id } }
        : { tipo: "rota", name: "PropostaAluno", params: { conexaoId: conexao.id } };
    }
    return { tipo: "rota", name: "AlunoDashboard", params: { conexaoId: conexao.id } };
  }

  const destino = resolverRotaAlunoPosLogin(aluno);
  if (destino.name === "AlunoSetup" && destino.params?.etapa === "basico") {
    return { tipo: "rota", name: destino.name, params: destino.params };
  }
  const encerradaId = await buscarConexaoEncerradaPendente(user.id, aluno.preferencias).catch(() => null);
  if (opcoes.origem === "login" || encerradaId) {
    return { tipo: "rota", name: "AlunoModoEscolha", params: encerradaId ? { conexaoEncerradaId: encerradaId } : {} };
  }
  return { tipo: "rota", name: destino.name, params: destino.params };
}

export function isErroDeSessaoInvalida(error: any): boolean {
  if (!error) return false;
  const nome = String(error.name || "");
  if (nome === "AuthRetryableFetchError") return false;
  if (nome === "AuthSessionMissingError") return true;
  const status = Number(error.status || 0);
  return status === 401 || status === 403 || status === 400 || status === 404;
}
