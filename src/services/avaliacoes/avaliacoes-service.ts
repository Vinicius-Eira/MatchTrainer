import { supabase } from "../supabase";
import { useAvaliacoesStore } from "../../store/use-avaliacoes-store";

export interface MinhaAvaliacao {
  id: string;
  nota: number;
  comentario: string | null;
  criado_em: string;
}

export interface ResumoAvaliacoes {
  media: number;
  total: number;
  podeAvaliar: boolean;
  minhaAvaliacao: MinhaAvaliacao | null;
}

function normalizarResumo(data: any): ResumoAvaliacoes {
  const minha = data?.minha_avaliacao;
  return {
    media: Number(data?.media || 0),
    total: Number(data?.total || 0),
    podeAvaliar: Boolean(data?.pode_avaliar),
    minhaAvaliacao: minha
      ? {
          id: String(minha.id),
          nota: Number(minha.nota || 0),
          comentario: minha.comentario ?? null,
          criado_em: String(minha.criado_em || ""),
        }
      : null,
  };
}

export async function buscarResumoAvaliacoes(personalId: string): Promise<ResumoAvaliacoes | null> {
  if (!personalId) return null;
  const { data, error } = await supabase.rpc("get_resumo_avaliacoes_personal", { p_personal_id: personalId });
  if (error || !data) return null;
  const resumo = normalizarResumo(data);
  useAvaliacoesStore.getState().setResumo(personalId, resumo.media, resumo.total);
  return resumo;
}

export type EnviarAvaliacaoResposta =
  | { ok: true; resumo: ResumoAvaliacoes }
  | { ok: false; jaAvaliou: boolean; error: string };

function mensagemDeErro(mensagem?: string): string {
  if (!mensagem) return "Não foi possível enviar a avaliação.";
  if (/network|fetch/i.test(mensagem)) return "Sem conexão. Verifique sua internet e tente novamente.";
  return mensagem;
}

export async function enviarAvaliacaoPersonal(
  personalId: string,
  nota: number,
  comentario?: string | null
): Promise<EnviarAvaliacaoResposta> {
  const { data, error } = await supabase.rpc("enviar_avaliacao_personal", {
    p_personal_id: personalId,
    p_nota: nota,
    p_comentario: comentario?.trim() || null,
  });

  if (error) {
    const jaAvaliou = error.code === "23505";
    return {
      ok: false,
      jaAvaliou,
      error: jaAvaliou ? "Você já avaliou este personal." : mensagemDeErro(error.message),
    };
  }

  const resumo = normalizarResumo(data);
  useAvaliacoesStore.getState().setResumo(personalId, resumo.media, resumo.total);
  return { ok: true, resumo };
}
