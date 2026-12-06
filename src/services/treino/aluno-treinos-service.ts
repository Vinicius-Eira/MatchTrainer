import { supabase } from "../supabase";

/**
 * Acesso a dados do ciclo de treino do ALUNO, com ou sem personal.
 *
 * Regra única de escopo (espelha a RLS do banco):
 * - Aluno com personal: execuções por `conexao_id`; fichas por `student_id`.
 * - Aluno autônomo: execuções por `user_id` com `conexao_id IS NULL`;
 *   fichas por `user_id` com `personal_id IS NULL`.
 *
 * As telas não devem mais montar esses filtros na mão (era o que escondia os
 * registros do autônomo e bloqueava a conclusão do treino por "vínculo ausente").
 */

/** IDs de conexão "falsos" usados pelas telas como placeholder. */
const CONEXOES_INVALIDAS = new Set(["", "1", "null", "undefined"]);

export type EscopoAluno =
  | { tipo: "conexao"; conexaoId: string; userId: string }
  | { tipo: "autonomo"; userId: string };

export function normalizarConexaoId(conexaoId?: string | null): string | null {
  const valor = String(conexaoId ?? "").trim();
  return CONEXOES_INVALIDAS.has(valor) ? null : valor;
}

/** Decide o escopo: com conexão válida usa a conexão; sem ela, cai no modo autônomo. */
export function resolverEscopoAluno(userId: string, conexaoId?: string | null): EscopoAluno {
  const cid = normalizarConexaoId(conexaoId);
  return cid ? { tipo: "conexao", conexaoId: cid, userId } : { tipo: "autonomo", userId };
}

/** Filtro PostgREST: fichas recebidas do personal OU criadas pelo próprio aluno autônomo. */
export function filtroProgramasDoAluno(userId: string): string {
  return `student_id.eq.${userId},and(user_id.eq.${userId},personal_id.is.null)`;
}

const SELECT_PROGRAMA_LISTA = `
  *,
  training_weeks (
    id, name, general_notes, start_date, end_date,
    workout_days ( id, name, order_index, planned_exercises ( id, public_note ) )
  ),
  workout_days (
    id, name, order_index,
    planned_exercises ( id, public_note )
  )
`;

export async function listarProgramasDoAluno(
  userId: string,
  opcoes: { apenasAtivos?: boolean; select?: string } = {}
) {
  let query = supabase
    .from("training_programs")
    .select(opcoes.select || SELECT_PROGRAMA_LISTA)
    .or(filtroProgramasDoAluno(userId))
    .order("created_at", { ascending: false });

  if (opcoes.apenasAtivos) query = query.eq("is_active", true);

  const { data, error } = await query;
  return { data: (data as any[]) || [], error };
}

export async function buscarProgramaAtivoDoAluno(userId: string, select?: string) {
  const { data, error } = await supabase
    .from("training_programs")
    .select(select || SELECT_PROGRAMA_LISTA)
    .or(filtroProgramasDoAluno(userId))
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return { data: (data as any) || null, error };
}

export async function listarExecucoesDoAluno(
  escopo: EscopoAluno,
  opcoes: { select?: string; limit?: number; treinoId?: string | null; desde?: string | null } = {}
) {
  let query = supabase
    .from("treinos_execucoes")
    .select(opcoes.select || "*")
    .order("data_inicio", { ascending: false });

  query =
    escopo.tipo === "conexao"
      ? query.eq("conexao_id", escopo.conexaoId)
      : query.eq("user_id", escopo.userId).is("conexao_id", null);

  if (opcoes.treinoId) query = query.eq("treino_id", opcoes.treinoId);
  if (opcoes.desde) query = query.gte("data_inicio", opcoes.desde);
  if (opcoes.limit) query = query.limit(opcoes.limit);

  const { data, error } = await query;
  return { data: (data as any[]) || [], error };
}

export interface ExecucaoTreinoPayload {
  treino_id?: string | null;
  origem?: string;
  data_inicio?: string;
  data_fim?: string | null;
  tempo_total_segundos?: number | null;
  volume_total_kg?: number | null;
  esforco_rpe?: number | null;
  sentiu_dor?: boolean;
  observacao_geral?: string | null;
  dados_execucao?: unknown;
}

/**
 * Grava a execução no escopo certo. Nunca falha por "vínculo ausente":
 * sem conexão válida, grava como autônomo (`user_id`, `conexao_id` nulo), que é o
 * formato exigido pela policy "Aluno autonomo insere propria execucao".
 */
export async function salvarExecucaoTreino(escopo: EscopoAluno, payload: ExecucaoTreinoPayload) {
  const linha: Record<string, any> = {
    origem: "app",
    data_inicio: new Date().toISOString(),
    ...payload,
  };

  if (escopo.tipo === "conexao") {
    linha.conexao_id = escopo.conexaoId;
  } else {
    linha.user_id = escopo.userId;
    linha.conexao_id = null;
  }

  const { data, error } = await supabase.from("treinos_execucoes").insert([linha]).select("id").single();
  if (error) return { ok: false as const, error: error.message || "Não foi possível salvar o treino." };
  return { ok: true as const, id: (data as any)?.id as string };
}
