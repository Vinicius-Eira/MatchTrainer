import { Linking } from "react-native";
import { AlunoCarteira, primeiroNome } from "./dados-carteira";

export type OfertaId = "desconto" | "bonus" | "vip";

export interface OfertaIndicacao {
  id: OfertaId;
  titulo: string;
  resumo: string;
  icone: "pricetag-outline" | "gift-outline" | "ticket-outline";
  opcoes: { id: string; label: string; beneficioAluno: string; beneficioAmigo: string }[];
}

export interface ContatoPersonal {
  nome: string;
  telefone: string | null;
  instagram: string | null;
}

export const OFERTAS_INDICACAO: OfertaIndicacao[] = [
  {
    id: "desconto",
    titulo: "Desconto na mensalidade",
    resumo: "Quem indica paga menos no mês seguinte.",
    icone: "pricetag-outline",
    opcoes: [10, 15, 20].map((percentual) => ({
      id: String(percentual),
      label: `${percentual}%`,
      beneficioAluno: `${percentual}% de desconto na sua próxima mensalidade`,
      beneficioAmigo: `${percentual}% de desconto na primeira mensalidade`,
    })),
  },
  {
    id: "bonus",
    titulo: "Bônus de serviço",
    resumo: "Um serviço extra como agradecimento.",
    icone: "gift-outline",
    opcoes: [
      {
        id: "avaliacao",
        label: "Avaliação física",
        beneficioAluno: "uma avaliação física extra por minha conta",
        beneficioAmigo: "uma avaliação física inicial por conta da casa",
      },
      {
        id: "bioimpedancia",
        label: "Bioimpedância",
        beneficioAluno: "uma bioimpedância extra por minha conta",
        beneficioAmigo: "uma bioimpedância inicial por conta da casa",
      },
    ],
  },
  {
    id: "vip",
    titulo: "Convite VIP",
    resumo: "O amigo experimenta antes de fechar.",
    icone: "ticket-outline",
    opcoes: [
      {
        id: "experimental",
        label: "Treino experimental",
        beneficioAluno: "um convite VIP para um amigo fazer um treino experimental comigo, sem custo",
        beneficioAmigo: "um treino experimental sem custo",
      },
      {
        id: "semana",
        label: "Semana teste",
        beneficioAluno: "um convite VIP para um amigo treinar uma semana comigo, sem custo",
        beneficioAmigo: "uma semana teste sem custo",
      },
    ],
  },
];

export function normalizarTelefone(telefone?: string | null): string | null {
  const digitos = String(telefone || "").replace(/\D/g, "").replace(/^0+/, "");
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) return digitos;
  return null;
}

export function normalizarInstagram(instagram?: string | null): string | null {
  const usuario = String(instagram || "")
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  return usuario ? `@${usuario}` : null;
}

function buscarOpcao(ofertaId: OfertaId, opcaoId: string) {
  const oferta = OFERTAS_INDICACAO.find((item) => item.id === ofertaId) || OFERTAS_INDICACAO[0];
  return oferta.opcoes.find((item) => item.id === opcaoId) || oferta.opcoes[0];
}

function motivoReconhecimento(aluno: AlunoCarteira): string {
  if (aluno.nota === 5) return "Valeu demais pela avaliação 5 estrelas, ela me ajuda muito.";
  if (aluno.treinosRecentes >= 8) {
    return `Você fechou ${aluno.treinosRecentes} treinos nos últimos 30 dias, que constância!`;
  }
  return "Já completamos mais de 60 dias de treino juntos e sua dedicação faz diferença.";
}

export function montarMensagemAluno(
  aluno: AlunoCarteira,
  ofertaId: OfertaId,
  opcaoId: string,
  contato: ContatoPersonal
): string {
  const opcao = buscarOpcao(ofertaId, opcaoId);
  const oferta =
    ofertaId === "vip"
      ? `Por isso separei para você ${opcao.beneficioAluno}.`
      : `Se um amigo seu começar a treinar comigo, você ganha ${opcao.beneficioAluno}.`;
  return `Oi, ${primeiroNome(aluno.nome)}! ${motivoReconhecimento(aluno)}\n\n${oferta}\n\nVou te mandar em seguida uma mensagem pronta. É só encaminhar para quem você quer ver treinando também.\n\n${primeiroNome(contato.nome)}`;
}

export function montarMensagemAmigo(
  aluno: AlunoCarteira,
  ofertaId: OfertaId,
  opcaoId: string,
  contato: ContatoPersonal
): string {
  const opcao = buscarOpcao(ofertaId, opcaoId);
  const telefone = normalizarTelefone(contato.telefone);
  const instagram = normalizarInstagram(contato.instagram);
  const indicante = primeiroNome(aluno.nome);
  const linhas = [
    `Oi! Eu treino com ${contato.nome} e lembrei de você.`,
    `Quem chega por indicação minha ganha ${opcao.beneficioAmigo}.`,
  ];
  const contatos: string[] = [];
  if (telefone) {
    const texto = encodeURIComponent(`Oi! Vim por indicação de ${indicante} e quero saber como funciona.`);
    contatos.push(`Chama no WhatsApp: https://wa.me/${telefone}?text=${texto}`);
  }
  if (instagram) contatos.push(`Instagram: ${instagram}`);
  linhas.push(contatos.length > 0 ? contatos.join("\n") : "Me responde aqui que eu te passo o contato.");
  return linhas.join("\n\n");
}

export async function abrirWhatsAppComTexto(texto: string, telefone?: string | null): Promise<void> {
  const numero = normalizarTelefone(telefone);
  const mensagem = encodeURIComponent(texto);
  await Linking.openURL(numero ? `https://wa.me/${numero}?text=${mensagem}` : `https://wa.me/?text=${mensagem}`);
}
