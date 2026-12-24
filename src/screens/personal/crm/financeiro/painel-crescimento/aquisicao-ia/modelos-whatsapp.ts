import type { Ionicons } from "@expo/vector-icons";

export type CenarioWhatsApp =
  | "aluno_sumido"
  | "ex_aluno"
  | "lead_preco"
  | "renovacao"
  | "pedir_avaliacao"
  | "boas_vindas";

export type TomWhatsApp = "amigavel" | "consultivo";

export const CENARIOS_WHATSAPP: { id: CenarioWhatsApp; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "aluno_sumido", label: "Aluno sumido", icon: "person-remove-outline" },
  { id: "ex_aluno", label: "Reativar ex-aluno", icon: "refresh-circle-outline" },
  { id: "lead_preco", label: "Lead pediu preço", icon: "pricetag-outline" },
  { id: "renovacao", label: "Renovação", icon: "repeat-outline" },
  { id: "pedir_avaliacao", label: "Pedir avaliação", icon: "star-outline" },
  { id: "boas_vindas", label: "Boas-vindas", icon: "hand-left-outline" },
];

export const TONS_WHATSAPP: { id: TomWhatsApp; label: string }[] = [
  { id: "amigavel", label: "Direto / Amigável" },
  { id: "consultivo", label: "Profissional / Consultivo" },
];

interface DadosModelo {
  aluno: string;
  personal: string;
}

type Gerador = (d: DadosModelo) => string;

const comNome = (nome: string) => (nome ? `, ${nome}` : "");

const MODELOS: Record<CenarioWhatsApp, Record<TomWhatsApp, Gerador>> = {
  aluno_sumido: {
    amigavel: ({ aluno, personal }) =>
      `Oi${comNome(aluno)}! Tudo certo por aí? Senti sua falta nos treinos esses dias 💪\nAconteceu alguma coisa? Se a rotina apertou, me fala que eu adapto o treino pra caber no seu tempo.\nBora voltar essa semana? ${personal}`,
    consultivo: ({ aluno, personal }) =>
      `Olá${comNome(aluno)}, tudo bem? Aqui é ${personal}.\nNotei que você não registrou treinos nos últimos dias. Pausas longas costumam reduzir os ganhos que você já conquistou, então quero te ajudar a retomar com segurança.\nPosso ajustar a frequência ou o volume para a sua rotina atual. Qual dia fica melhor para conversarmos?`,
  },
  ex_aluno: {
    amigavel: ({ aluno, personal }) =>
      `E aí${comNome(aluno)}! Quanto tempo! Aqui é ${personal} 😄\nLembrei de você e dos treinos que fizemos. Tô com horário livre e montei um plano de retomada bem tranquilo.\nBora voltar a treinar junto?`,
    consultivo: ({ aluno, personal }) =>
      `Olá${comNome(aluno)}, tudo bem? Aqui é ${personal}.\nFaz um tempo desde nosso último ciclo de treinos e abri algumas vagas para ex-alunos. Posso fazer uma reavaliação rápida e montar um plano de retomada a partir do seu momento atual.\nTem interesse em agendar uma conversa esta semana?`,
  },
  lead_preco: {
    amigavel: ({ aluno, personal }) =>
      `Oi${comNome(aluno)}! Aqui é ${personal}. Vi que você perguntou sobre valores e não quero te deixar sem resposta 🙂\nFicou alguma dúvida? Posso te explicar como funciona o acompanhamento e a gente acha o formato que cabe no seu bolso.`,
    consultivo: ({ aluno, personal }) =>
      `Olá${comNome(aluno)}, tudo bem? Aqui é ${personal}.\nRetomando nossa conversa sobre valores: além do treino personalizado, o acompanhamento inclui ajustes de carga, avaliação de evolução e suporte pelo app.\nSe fizer sentido, posso te propor um plano de acordo com seu objetivo e sua rotina. Quer que eu te envie?`,
  },
  renovacao: {
    amigavel: ({ aluno, personal }) =>
      `Oi${comNome(aluno)}! Nosso ciclo tá chegando ao fim e que evolução, hein? 🔥\nBora renovar e partir pra próxima fase? Já tenho umas ideias novas pro seu treino. ${personal}`,
    consultivo: ({ aluno, personal }) =>
      `Olá${comNome(aluno)}, tudo bem? Aqui é ${personal}.\nSeu plano atual está perto de encerrar. Analisando sua evolução, o próximo ciclo pode focar em progredir cargas e consolidar os resultados que você já teve.\nPosso renovar nas mesmas condições para você não perder o ritmo. Podemos confirmar?`,
  },
  pedir_avaliacao: {
    amigavel: ({ aluno, personal }) =>
      `Oi${comNome(aluno)}! Fechamos o primeiro ciclo e fiquei muito feliz com sua dedicação 🙌\nSe puder, deixa uma avaliação sobre meu trabalho no app MatchTrainer? Leva 1 minuto e me ajuda demais! ${personal}`,
    consultivo: ({ aluno, personal }) =>
      `Olá${comNome(aluno)}, tudo bem? Aqui é ${personal}.\nConcluímos seu primeiro ciclo de treinos. Sua opinião é importante para eu seguir melhorando o acompanhamento.\nPoderia deixar uma avaliação verificada no meu perfil do MatchTrainer? Basta abrir o app, entrar no meu perfil e ir na aba Avaliações. Obrigado!`,
  },
  boas_vindas: {
    amigavel: ({ aluno, personal }) =>
      `Seja bem-vindo(a)${comNome(aluno)}! 🎉 Aqui é ${personal}, seu personal.\nSeu treino já tá no app MatchTrainer. Qualquer dúvida na execução, me chama aqui que eu respondo rapidinho. Bora com tudo!`,
    consultivo: ({ aluno, personal }) =>
      `Olá${comNome(aluno)}, seja bem-vindo(a)! Aqui é ${personal}.\nPara começarmos bem: seu treino já está disponível no app MatchTrainer, registre as cargas a cada sessão para eu acompanhar sua evolução, e use o chat sempre que tiver dúvidas.\nNas próximas semanas vou ajustar o plano conforme sua resposta aos treinos. Vamos juntos!`,
  },
};

export function montarScriptWhatsApp(
  cenario: CenarioWhatsApp,
  tom: TomWhatsApp,
  nomeAluno: string | null,
  nomePersonal: string | null
): string {
  return MODELOS[cenario][tom]({
    aluno: nomeAluno?.trim() || "",
    personal: nomePersonal?.trim() || "seu personal",
  });
}
