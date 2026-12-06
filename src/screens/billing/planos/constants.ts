import { PlanCode } from "../../../services/billing/billing-service";

export interface PlanoCard {
  code: PlanCode;
  nome: string;
  preco: string;
  periodo: string;
  destaque?: boolean;
  badge?: string;
  features: string[];
  /** Ciclo anual do mesmo plano (SKU próprio). Só aparece com o seletor em "Anual". */
  anual?: {
    code: PlanCode;
    preco: string;
    mensalEquivalente: string;
    desconto: string;
  };
}

export const PLANOS_PERSONAL: PlanoCard[] = [
  {
    code: "personal_free",
    nome: "Grátis",
    preco: "R$ 0",
    periodo: "",
    features: [
      "Até 3 vagas de alunos (ativos + convites)",
      "2 leads/mês no Match",
      "3 créditos IA/mês",
      "Exportação PDF: recurso do Pro",
      "Vitrine básica",
      "0% de taxa sobre mensalidades (Pix direto)",
      "Teste Limitado de 14 dias ao criar conta (12 créditos IA, até 5 alunos e 5 PDFs)",
    ],
  },
  {
    code: "personal_pro",
    nome: "Pro",
    preco: "R$ 39,90",
    periodo: "/mês",
    destaque: true,
    badge: "MAIS ESCOLHIDO",
    anual: {
      code: "personal_pro_anual",
      preco: "R$ 299,90",
      mensalEquivalente: "R$ 24,99/mês",
      desconto: "37% OFF",
    },
    features: [
      "Até 20 vagas de alunos (ativos + convites)",
      "10 leads/mês no Match",
      "80 créditos IA/mês",
      "Vitrine Pro completa",
      "Treino IA + Importar PDF + Bioimpedância IA",
      "Exportações PDF ilimitadas",
      "Elegível ao Boost (1/mês)",
      "0% de taxa sobre mensalidades (Pix direto)",
    ],
  },
  {
    code: "personal_elite",
    nome: "Elite",
    preco: "R$ 79,90",
    periodo: "/mês",
    anual: {
      code: "personal_elite_anual",
      preco: "R$ 399,90",
      mensalEquivalente: "R$ 33,32/mês",
      desconto: "58% OFF",
    },
    features: [
      "Vagas de alunos ilimitadas",
      "Leads ilimitados no Match",
      "Tudo do Pro +",
      "250 créditos IA/mês",
      "Congelar plano do aluno",
      "Até 2 Boosts/mês (1 incluso)",
      "Vídeo pitch na vitrine",
      "Alunos ganham Aluno Pro grátis",
      "0% de taxa sobre mensalidades (Pix direto)",
      "1 aluno pelo Match paga meses do plano",
    ],
  },
];

export const PLANOS_ALUNO: PlanoCard[] = [
  {
    code: "aluno_free",
    nome: "Aluno Grátis",
    preco: "R$ 0",
    periodo: "",
    features: [
      "Acesso ao Match",
      "Treinos com Personal",
      "Chat e mensagens",
      "Acompanhamento básico",
    ],
  },
  {
    code: "aluno_pro",
    nome: "Aluno Pro",
    preco: "R$ 14,90",
    periodo: "/mês",
    destaque: true,
    badge: "OU R$ 99,90/ANO (44% OFF)",
    features: [
      "Tudo do Grátis +",
      "15 créditos IA/mês",
      "Treino Livre com IA",
      "Importar Ficha PDF/Foto",
      "Bioimpedância com IA",
      "Grátis para alunos de Personal Elite",
    ],
  },
];
