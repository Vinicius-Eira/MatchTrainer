export type TipoPergunta = "texto" | "booleano" | "multipla";

export interface PerguntaAnamnese {
  id: string;
  pergunta: string;
  tipo: TipoPergunta;
  obrigatorio: boolean;
  opcoes: string[];
}

export interface TipoPerguntaInfo {
  valor: TipoPergunta;
  label: string;
  descricao: string;
  icone: "text" | "toggle-switch-outline" | "format-list-checks";
}

export const TIPOS_PERGUNTA: TipoPerguntaInfo[] = [
  { valor: "texto", label: "Texto livre", descricao: "Resposta aberta", icone: "text" },
  { valor: "booleano", label: "Sim / Não", descricao: "Escolha rápida", icone: "toggle-switch-outline" },
  { valor: "multipla", label: "Opções", descricao: "Lista de alternativas", icone: "format-list-checks" },
];

export const OPCOES_INICIAIS = ["", ""];

export const normalizarTipoPergunta = (tipo: unknown): TipoPergunta => {
  if (tipo === "sim_nao" || tipo === "booleano") return "booleano";
  if (tipo === "multipla") return "multipla";
  return "texto";
};

export const infoDoTipo = (tipo: unknown): TipoPerguntaInfo => {
  const normalizado = normalizarTipoPergunta(tipo);
  return TIPOS_PERGUNTA.find((item) => item.valor === normalizado) || TIPOS_PERGUNTA[0];
};

export const normalizarPerguntas = (raw: unknown): PerguntaAnamnese[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === "object")
    .map((item: any, idx: number) => ({
      id: String(item.id || `${Date.now()}-${idx}`),
      pergunta: String(item.pergunta || "").trim(),
      tipo: normalizarTipoPergunta(item.tipo),
      obrigatorio: item.obrigatorio !== false,
      opcoes: Array.isArray(item.opcoes)
        ? item.opcoes.map((op: unknown) => String(op || "").trim()).filter(Boolean)
        : [],
    }))
    .filter((item) => item.pergunta.length > 0);
};
