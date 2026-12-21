import { supabase } from "../supabase";

export type JanelaEncerramentoTipo = "adaptacao_inicial" | "bloqueada" | "liberada" | "indisponivel";
export type AcaoEncerramento = "encerrar_imediato" | "solicitar" | null;

export interface JanelaEncerramento {
  conexaoId: string;
  janela: JanelaEncerramentoTipo;
  podeSolicitar: boolean;
  acao: AcaoEncerramento;
  jaSolicitado: boolean;
  solicitadoEm: string | null;
  inicioParceria: string;
  diasParceria: number | null;
  fimJanelaInicial: string;
  liberaEm: string;
  agoraServidor: string;
}

function normalizar(data: any): JanelaEncerramento {
  return {
    conexaoId: String(data?.conexao_id || ""),
    janela: (data?.janela || "indisponivel") as JanelaEncerramentoTipo,
    podeSolicitar: Boolean(data?.pode_solicitar),
    acao: (data?.acao ?? null) as AcaoEncerramento,
    jaSolicitado: Boolean(data?.ja_solicitado),
    solicitadoEm: data?.solicitado_em ?? null,
    inicioParceria: String(data?.inicio_parceria || ""),
    diasParceria: typeof data?.dias_parceria === "number" ? data.dias_parceria : null,
    fimJanelaInicial: String(data?.fim_janela_inicial || ""),
    liberaEm: String(data?.libera_em || ""),
    agoraServidor: String(data?.agora_servidor || ""),
  };
}

export async function buscarJanelaEncerramento(conexaoId: string): Promise<JanelaEncerramento | null> {
  if (!conexaoId) return null;
  const { data, error } = await supabase.rpc("get_janela_encerramento", { p_conexao_id: conexaoId });
  if (error || !data) return null;
  return normalizar(data);
}

export type SolicitarEncerramentoResposta =
  | { ok: true; janela: JanelaEncerramento; encerrada: boolean; novaSolicitacao: boolean }
  | { ok: false; error: string; foraDaJanela: boolean };

export async function solicitarEncerramentoParceria(
  conexaoId: string,
  motivo?: string | null
): Promise<SolicitarEncerramentoResposta> {
  if (!conexaoId) {
    return { ok: false, error: "Parceria não encontrada.", foraDaJanela: false };
  }

  const { data, error } = await supabase.rpc("solicitar_encerramento_parceria", {
    p_conexao_id: conexaoId,
    p_motivo: motivo?.trim() || null,
  });

  if (error) {
    const foraDaJanela = error.hint === "JANELA_ENCERRAMENTO_BLOQUEADA";
    return {
      ok: false,
      foraDaJanela,
      error: foraDaJanela
        ? "O encerramento só pode ser solicitado nas primeiras 24h ou a partir de 60 dias de parceria."
        : error.message || "Não foi possível enviar a solicitação. Tente novamente.",
    };
  }

  return {
    ok: true,
    janela: normalizar(data),
    encerrada: Boolean(data?.encerrada) || data?.status === "inativo",
    novaSolicitacao: Boolean(data?.nova_solicitacao),
  };
}
