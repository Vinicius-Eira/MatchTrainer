import { PlanCode } from "../../../services/billing/billing-service";

export interface PlanoCard {
  code: PlanCode;
  nome: string;
  preco: string;
  periodo: string;
  destaque?: boolean;
  badge?: string;
  features: string[];
}

export const PLANOS_PERSONAL: PlanoCard[] = [
  {
    code: "personal_free",
    nome: "Grátis",
    preco: "R$ 0",
    periodo: "",
    features: [
      "Até 3 alunos ativos",
      "2 leads/mês no Match",
      "10 créditos IA/mês",
      "Vitrine básica",
      "Controle financeiro manual sem taxas",
      "14 dias de Pro grátis (Reverse Trial)",
    ],
  },
  {
    code: "personal_pro",
    nome: "Pro",
    preco: "R$ 49,90",
    periodo: "/mês",
    destaque: true,
    badge: "MAIS ESCOLHIDO",
    features: [
      "Até 25 alunos ativos",
      "10 leads/mês no Match",
      "100 créditos IA/mês",
      "Vitrine Pro completa",
      "Treino IA + Importar PDF",
      "Extrato financeiro PDF",
      "Congelar plano do aluno",
      "Elegível ao Boost",
      "0% de taxa sobre mensalidades (Pix direto na sua conta)",
    ],
  },
  {
    code: "personal_elite",
    nome: "Elite",
    preco: "R$ 99,90",
    periodo: "/mês",
    features: [
      "Alunos ilimitados",
      "Leads ilimitados no Match",
      "Tudo do Pro +",
      "350 créditos IA/mês",
      "1 Boost incluso/mês",
      "Vídeo pitch na vitrine",
      "Alunos ganham Aluno Pro grátis",
      "0% de taxa sobre mensalidades (Pix direto na sua conta)",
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
    badge: "RECOMENDADO",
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
