import { supabase } from "../supabase";


const CONEXOES_INVALIDAS = new Set(["", "1", "null", "undefined"]);

export type EscopoAluno =
  | { tipo: "conexao"; conexaoId: string; userId: string }
  | { tipo: "autonomo"; userId: string };

export function normalizarConexaoId(conexaoId?: string | null): string | null {
  const valor = String(conexaoId ?? "").trim();
  return CONEXOES_INVALIDAS.has(valor) ? null : valor;
}

export function resolverEscopoAluno(userId: string, conexaoId?: string | null): EscopoAluno {
  const cid = normalizarConexaoId(conexaoId);
  return cid ? { tipo: "conexao", conexaoId: cid, userId } : { tipo: "autonomo", userId };
}

export function filtroProgramasDoAluno(userId: string): string {
  return `student_id.eq.${userId},and(user_id.eq.${userId},personal_id.is.null)`;
}

const SELECT_PROGRAMA_LISTA = `
  *,
  training_weeks (
    id, name, general_notes, start_date, end_date,
    workout_days (
      id, name, order_index,
      planned_exercises ( id, public_note, sets, group_code, global_exercises ( muscle_group ) )
    )
  ),
  workout_days (
    id, name, order_index,
    planned_exercises ( id, public_note, sets, group_code, global_exercises ( muscle_group ) )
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

export async function buscarProgramaAtivoDoAluno(userId: string, select?: string, opcoes: { apenasProprios?: boolean } = {}) {
  let query = supabase.from("training_programs").select(select || SELECT_PROGRAMA_LISTA);
  query = opcoes.apenasProprios
    ? query.eq("user_id", userId).is("personal_id", null).or("is_template.is.null,is_template.eq.false")
    : query.or(filtroProgramasDoAluno(userId));
  const { data, error } = await query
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
  treino_nome?: string | null;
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
