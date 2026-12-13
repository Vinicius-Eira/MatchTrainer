export interface ProgressoAnamnese {
  perguntasAtivas: any[];
  total: number;
  respondidas: number;
  progresso: number;
  completo: boolean;
}

export const filtrarPerguntasAtivas = (perguntas: unknown): any[] => {
  if (!Array.isArray(perguntas)) return [];
  return perguntas.filter((item) => {
    if (!item || typeof item !== "object") return false;
    if (item.ativa === false || item.ativo === false) return false;
    const enunciado = String(item.pergunta ?? "").trim();
    return enunciado.length > 0;
  });
};

export const obterChavePergunta = (pergunta: any, index: number): string => {
  if (pergunta && pergunta.id !== undefined && pergunta.id !== null && String(pergunta.id).trim() !== "") {
    return String(pergunta.id);
  }
  return String(index);
};

export const obterRespostaPergunta = (
  respostas: Record<string, any> | null | undefined,
  pergunta: any,
  index: number
): any => {
  if (!respostas || typeof respostas !== "object") return undefined;
  const chaveStr = obterChavePergunta(pergunta, index);
  if (chaveStr in respostas) return respostas[chaveStr];
  if (pergunta && pergunta.id !== undefined && pergunta.id !== null && pergunta.id in respostas) {
    return respostas[pergunta.id];
  }
  const chaveIdx = String(index);
  if (chaveIdx in respostas) return respostas[chaveIdx];
  return undefined;
};

export const temRespostaValida = (valor: unknown): boolean => {
  if (valor === undefined || valor === null) return false;
  if (typeof valor === "boolean") return true;
  if (typeof valor === "number") return Number.isFinite(valor);
  if (Array.isArray(valor)) {
    return valor.some((item) => String(item ?? "").trim().length > 0);
  }
  return String(valor).trim().length > 0;
};

export const calcularProgressoAnamnese = (
  perguntas: unknown,
  respostas: Record<string, any> | null | undefined
): ProgressoAnamnese => {
  const perguntasAtivas = filtrarPerguntasAtivas(perguntas);
  const total = perguntasAtivas.length;
  if (total === 0) {
    return { perguntasAtivas, total: 0, respondidas: 0, progresso: 0, completo: false };
  }
  const respondidas = perguntasAtivas.filter((pergunta, index) =>
    temRespostaValida(obterRespostaPergunta(respostas, pergunta, index))
  ).length;
  const completo = respondidas >= total;
  const progresso = completo ? 100 : Math.min(99, Math.round((respondidas / total) * 100));
  return { perguntasAtivas, total, respondidas, progresso, completo };
};
