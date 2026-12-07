import { supabase } from "../supabase";


export type TipoExportacaoPdf = "financeiro" | "avaliacao_fisica";

export type MotivoBloqueioPdf =
  | "LIMITE_PDF_MENSAL"
  | "LIMITE_PDF_TRIAL"
  | "NAO_AUTENTICADO"
  | "TIPO_INVALIDO"
  | "ERRO_REDE";

export interface ResultadoCotaPdf {
  allowed: boolean;
  remaining: number | null;
  reason?: MotivoBloqueioPdf | string;
}

export const MENSAGEM_BLOQUEIO_PDF: Record<MotivoBloqueioPdf, string> = {
  LIMITE_PDF_MENSAL: "A exportação de PDF faz parte do plano Pro. Assine o Personal Pro para exportar extratos sem limite.",
  LIMITE_PDF_TRIAL: "Você usou as 5 exportações de PDF do seu período de teste. Assine o Pro para exportar sem limite.",
  NAO_AUTENTICADO: "Sua sessão expirou. Faça login novamente para exportar.",
  TIPO_INVALIDO: "Tipo de exportação inválido.",
  ERRO_REDE: "Não foi possível validar sua cota de exportação. Verifique a conexão e tente novamente.",
};

export async function consumirCotaExportacaoPdf(
  tipo: TipoExportacaoPdf,
  referenciaId?: string | null
): Promise<ResultadoCotaPdf> {
  try {
    const { data, error } = await supabase.rpc("registrar_exportacao_pdf", {
      p_tipo: tipo,
      p_referencia_id: referenciaId ?? null,
    });

    if (error || !data) {
      console.log("Erro ao registrar exportação de PDF:", error?.message);
      return { allowed: false, remaining: null, reason: "ERRO_REDE" };
    }

    const remaining =
      data.remaining === null || data.remaining === undefined ? null : Number(data.remaining);

    return {
      allowed: Boolean(data.allowed),
      remaining,
      ...(data.reason ? { reason: String(data.reason) } : {}),
    };
  } catch (err) {
    console.log("Erro inesperado ao registrar exportação de PDF:", err);
    return { allowed: false, remaining: null, reason: "ERRO_REDE" };
  }
}

export function mensagemBloqueioPdf(reason?: string): string {
  return MENSAGEM_BLOQUEIO_PDF[(reason as MotivoBloqueioPdf) ?? "ERRO_REDE"] ?? MENSAGEM_BLOQUEIO_PDF.ERRO_REDE;
}
