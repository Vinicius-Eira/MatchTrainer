import { primeiroNome } from "../dados-carteira";
import type { DadosCarteira, DepoimentoReal } from "../dados-carteira";
import { normalizarInstagram } from "../indicacao";
import type { PerfilMarcaData } from "../use-painel-crescimento";

export type TipoCard = "depoimento" | "marco" | "agenda" | "apresentacao" | "dica" | "avaliacao";

export const TIPOS_CARD: { id: TipoCard; label: string }[] = [
  { id: "depoimento", label: "Depoimento" },
  { id: "marco", label: "Resultados" },
  { id: "agenda", label: "Vagas" },
  { id: "apresentacao", label: "Apresentação" },
  { id: "dica", label: "Dica" },
  { id: "avaliacao", label: "Avaliação" },
];

export type ModalidadeAvaliacao = "presencial" | "online" | "ambos";

export const MODALIDADES_AVALIACAO: { id: ModalidadeAvaliacao; label: string }[] = [
  { id: "presencial", label: "Presencial" },
  { id: "online", label: "Online" },
  { id: "ambos", label: "Os dois" },
];

export const DICA_MAX_CARACTERES = 160;
export const DICA_PADRAO =
  "Antes de aumentar a carga, garanta a execução perfeita. Técnica primeiro, peso depois: é assim que o resultado vem sem lesão.";

export function textoModalidadeAvaliacao(modalidade: ModalidadeAvaliacao): string {
  if (modalidade === "presencial") return "Avaliação física presencial";
  if (modalidade === "online") return "Consultoria e avaliação online";
  return "Avaliação presencial ou online";
}

export function dicaLimpa(dica: string): string {
  return dica.replace(/\s+/g, " ").trim().slice(0, DICA_MAX_CARACTERES);
}

export const VAGAS_MINIMO = 1;
export const VAGAS_MAXIMO = 20;

export function extrairEspecialidades(raw: unknown): string[] {
  const lista = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.replace(/[{}[\]"]/g, "").split(",")
      : [];
  return lista
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .slice(0, 3);
}

export function textoVagas(vagas: number): string {
  return vagas === 1 ? "1 vaga aberta" : `${vagas} vagas abertas`;
}

export function textoTreinos(total: number): string {
  return total === 1 ? "1 treino concluído" : `${total.toLocaleString("pt-BR")} treinos concluídos`;
}

export function nomeNoCard(depoimento: DepoimentoReal, ocultarIdentidade: boolean): string {
  return ocultarIdentidade ? primeiroNome(depoimento.aluno_nome) : depoimento.aluno_nome;
}

interface LegendaParams {
  tipo: TipoCard;
  perfil?: PerfilMarcaData;
  carteira: DadosCarteira | null;
  depoimento: DepoimentoReal | null;
  ocultarIdentidade: boolean;
  vagas: number;
  comAssinatura: boolean;
  dica?: string;
  modalidadeAvaliacao?: ModalidadeAvaliacao;
}

export function montarLegenda({
  tipo,
  perfil,
  carteira,
  depoimento,
  ocultarIdentidade,
  vagas,
  comAssinatura,
  dica = "",
  modalidadeAvaliacao = "ambos",
}: LegendaParams): string {
  const instagram = normalizarInstagram(perfil?.instagram);
  const chamada = instagram ? `Me chama no direct: ${instagram}` : "Me chama no direct e vamos conversar.";
  const linhas: string[] = [];

  if (tipo === "depoimento" && depoimento) {
    linhas.push(`${nomeNoCard(depoimento, ocultarIdentidade)} avaliou meu trabalho com ${depoimento.nota} estrelas.`);
    linhas.push("Quer ser o próximo resultado?");
  }
  if (tipo === "marco") {
    linhas.push(`${textoTreinos(carteira?.treinosConcluidosTotal || 0)} com meus alunos.`);
    linhas.push("Constância com acompanhamento de perto. Bora começar o seu?");
  }
  if (tipo === "agenda") {
    const especialidades = extrairEspecialidades(perfil?.especialidades);
    linhas.push(`${textoVagas(vagas)} na minha agenda${perfil?.cidade ? ` em ${perfil.cidade}` : ""}.`);
    if (especialidades.length > 0) linhas.push(`Foco em ${especialidades.join(", ")}.`);
  }

  if (tipo === "apresentacao") {
    const especialidades = extrairEspecialidades(perfil?.especialidades);
    linhas.push(`Prazer, sou ${perfil?.nome || "personal trainer"}${perfil?.cref ? `, CREF ${perfil.cref}` : ""}.`);
    if (especialidades.length > 0) linhas.push(`Trabalho com ${especialidades.join(", ")}.`);
    linhas.push("Treino planejado para o seu objetivo, com acompanhamento de perto.");
  }
  if (tipo === "dica") {
    const texto = dicaLimpa(dica);
    if (texto) linhas.push(`Dica do personal: ${texto}`);
    linhas.push("Salve este post e mande para quem treina com você.");
  }
  if (tipo === "avaliacao") {
    linhas.push(`${textoModalidadeAvaliacao(modalidadeAvaliacao)} com ${perfil?.nome || "seu personal"}.`);
    linhas.push("Diagnóstico completo do seu ponto de partida para montar um plano que funciona para você.");
  }

  linhas.push(chamada);
  if (comAssinatura) linhas.push("Treine comigo no MatchTrainer.");
  return linhas.join("\n");
}
