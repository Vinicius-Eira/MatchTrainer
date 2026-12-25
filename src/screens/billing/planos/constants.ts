import { PlanCode } from "../../../services/billing/billing-service";

export interface PlanoCard {
  code: PlanCode;
  nome: string;
  preco: string;
  periodo: string;
  destaque?: boolean;
  badge?: string;
  features: string[];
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
      "3 créditos IA/mês para experimentar o Treino IA",
      "Estúdio de Cards com assinatura MatchTrainer",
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
      preco: "R$ 249,90",
      mensalEquivalente: "R$ 20,82/mês",
      desconto: "48% OFF",
    },
    features: [
      "Tudo do plano Free +",
      "Até 20 vagas de alunos (ativos + convites)",
      "10 leads/mês no Match",
      "80 créditos IA/mês para usar o Treino IA na rotina",
      "Estúdio de Cards sem assinatura e com a cor da sua marca",
      "Vitrine Pro completa",
      "Importar PDF + Bioimpedância IA",
      "Relatório financeiro em PDF ilimitado",
      "Lembrete de cobrança no WhatsApp",
    ],
  },
  {
    code: "personal_elite",
    nome: "Elite",
    preco: "R$ 79,90",
    periodo: "/mês",
    anual: {
      code: "personal_elite_anual",
      preco: "R$ 359,90",
      mensalEquivalente: "R$ 29,99/mês",
      desconto: "62% OFF",
    },
    features: [
      "Tudo do Free e do Pro +",
      "Vagas de alunos ilimitadas",
      "Leads ilimitados no Match",
      "2 Boosts de 7 dias inclusos/mês (exclusivo Elite)",
      "250 créditos IA/mês",
      "Estrategista IA para planos de crescimento e vendas",
      "Congelar plano do aluno",
      "Selo e ícone exclusivos Elite",
      "Alunos ganham Aluno Pro grátis",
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
    badge: "MAIS ESCOLHIDO",
    anual: {
      code: "aluno_pro_anual",
      preco: "R$ 99,90",
      mensalEquivalente: "R$ 8,33/mês",
      desconto: "44% OFF",
    },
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
