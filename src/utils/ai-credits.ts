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
        ? "Voce atingiu o limite diario de uso da IA. Tente novamente amanha ou faca upgrade do seu plano."
        : "Seus creditos de IA acabaram este mes. Faca upgrade do plano para continuar usando.",
  };
}

export function getAiCreditFeedback(err: AiCreditError): {
  title: string;
  message: string;
  confirmText: string;
} {
  if (err.code === "LIMITE_DIARIO_ATINGIDO") {
    return {
      title: "Limite diario atingido",
      message: "Voce ja usou todos os creditos de IA disponiveis hoje. Tente novamente amanha ou faca upgrade para ter mais creditos.",
      confirmText: "Ver planos",
    };
  }
  return {
    title: "Creditos de IA esgotados",
    message: "Seus creditos de IA deste mes acabaram. Faca upgrade do seu plano para continuar usando recursos com IA.",
    confirmText: "Ver planos",
  };
}
