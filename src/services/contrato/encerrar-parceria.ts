import { supabase } from "../supabase";


export interface EncerrarParceriaResultado {
  conexao_id: string;
  status: "inativo";
  ja_encerrada: boolean;
  planos_cancelados: number;
  mensalidades_canceladas: number;
}

export type EncerrarParceriaResposta =
  | { ok: true; data: EncerrarParceriaResultado }
  | { ok: false; error: string };

export async function encerrarParceria(
  conexaoId: string,
  motivo?: string | null
): Promise<EncerrarParceriaResposta> {
  if (!conexaoId) {
    return { ok: false, error: "Conexão do aluno não informada." };
  }

  const { data, error } = await supabase.rpc("encerrar_parceria", {
    p_conexao_id: conexaoId,
    p_motivo: motivo ?? null,
  });

  if (error) {
    return { ok: false, error: error.message || "Não foi possível encerrar a parceria." };
  }

  if (!data || data.status !== "inativo") {
    return { ok: false, error: "O servidor não confirmou o encerramento. Tente novamente." };
  }

  return { ok: true, data: data as EncerrarParceriaResultado };
}
