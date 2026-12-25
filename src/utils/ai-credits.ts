export type AiCreditErrorCode = "CREDITOS_INSUFICIENTES" | "LIMITE_DIARIO_ATINGIDO";

export interface AiCreditError {
  isAiCreditError: true;
  code: AiCreditErrorCode;
  remaining: number;
  message: string;
}

export function parseAiCreditError(data: any, httpStatus?: number): AiCreditError | null {
  if (httpStatus !== 402 && data?.code !== "CREDITOS_INSUFICIENTES" && data?.code !== "LIMITE_DIARIO_ATINGIDO") {
    return null;
  }

  const code = (data?.code || "CREDITOS_INSUFICIENTES") as AiCreditErrorCode;
  return {
    isAiCreditError: true,
    code,
    remaining: typeof data?.remaining === "number" ? data.remaining : 0,
    message:
      code === "LIMITE_DIARIO_ATINGIDO"
        ? "Você atingiu o limite diário de uso da IA. Tente novamente amanhã ou faça upgrade do seu plano."
        : "Seus créditos de IA acabaram este mês. Faça upgrade do plano para continuar usando.",
  };
}

export function getAiCreditFeedback(err: AiCreditError): {
  title: string;
  message: string;
  confirmText: string;
} {
  if (err.code === "LIMITE_DIARIO_ATINGIDO") {
    return {
      title: "Limite diário atingido",
      message: "Você já usou todos os créditos de IA disponíveis hoje. Tente novamente amanhã ou faça upgrade para ter mais créditos.",
      confirmText: "Ver planos",
    };
  }
  return {
    title: "Créditos de IA esgotados",
    message: "Seus créditos de IA deste mês acabaram. Faça upgrade do seu plano para continuar usando recursos com IA.",
    confirmText: "Ver planos",
  };
}
