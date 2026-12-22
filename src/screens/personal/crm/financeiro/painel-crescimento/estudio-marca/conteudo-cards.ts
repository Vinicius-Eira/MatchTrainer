import { primeiroNome } from "../dados-carteira";
import type { DadosCarteira, DepoimentoReal } from "../dados-carteira";
import { normalizarInstagram } from "../indicacao";
import type { PerfilMarcaData } from "../use-painel-crescimento";

export type TipoCard = "depoimento" | "marco" | "agenda";

export const TIPOS_CARD: { id: TipoCard; label: string }[] = [
  { id: "depoimento", label: "Depoimento" },
  { id: "marco", label: "Resultados" },
  { id: "agenda", label: "Vagas" },
];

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
}

export function montarLegenda({
  tipo,
  perfil,
  carteira,
  depoimento,
  ocultarIdentidade,
  vagas,
  comAssinatura,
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

  linhas.push(chamada);
  if (comAssinatura) linhas.push("Treine comigo no MatchTrainer.");
  return linhas.join("\n");
}
