import { supabase } from "../supabase";
import { resolverRotaAlunoPosLogin } from "../../screens/onboarding/aluno-setup/aluno-onboarding-routing";

/**
 * Decide a primeira tela de um usuário autenticado (Splash e login).
 *
 * Ordem de prioridade:
 *  1. Personal (linha em `personals` OU cadastro iniciado como personal) -> fluxo do Personal.
 *     Nunca cai no onboarding do aluno, mesmo tendo linha em `usuarios`.
 *  2. Conta órfã (sem `personals` e sem `usuarios`) -> "sair": o chamador faz signOut e vai para ChoiceScreen.
 *  3. Aluno com vínculo em andamento -> proposta / mini onboarding / dashboard.
 *  4. Aluno sem vínculo -> resolverRotaAlunoPosLogin (respeita setup_completo).
 */
export type RotaInicial =
  | { tipo: "rota"; name: string; params?: Record<string, any> }
  | { tipo: "sair"; motivo: string };

const STATUS_VINCULO_ATIVO = ["aguardando_assinatura", "aguardando_aluno", "aluno_ativo", "em_contato"];

export async function resolverRotaInicial(user: { id: string; user_metadata?: Record<string, any> }): Promise<RotaInicial> {
  const meta = user.user_metadata || {};
  const tipoCadastro = String(meta.tipo || meta.role || "").toLowerCase();

  // 1. Personal: a linha em `personals` é a fonte da verdade (o metadata pode faltar ou divergir)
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

  // 2. Aluno: precisa existir em `usuarios`
  const { data: aluno, error: alunoError } = await supabase
    .from("usuarios")
    .select("nome, cidade, setup_completo, preferencias, telefone, peso, modo_uso")
    .eq("id", user.id)
    .maybeSingle();
  if (alunoError) throw alunoError;

  if (!aluno) {
    return { tipo: "sair", motivo: "conta_orfa" };
  }

  // 3. Vínculo em andamento com personal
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

  // 4. Onboarding do aluno
  const destino = resolverRotaAlunoPosLogin(aluno);
  return { tipo: "rota", name: destino.name, params: destino.params };
}

/**
 * Erro de sessão de verdade (token revogado, usuário apagado) x falha de rede.
 * Só o primeiro justifica signOut automático: sem internet, a sessão continua válida.
 */
export function isErroDeSessaoInvalida(error: any): boolean {
  if (!error) return false;
  const nome = String(error.name || "");
  if (nome === "AuthRetryableFetchError") return false; // rede
  if (nome === "AuthSessionMissingError") return true;
  const status = Number(error.status || 0);
  return status === 401 || status === 403 || status === 400 || status === 404;
}
