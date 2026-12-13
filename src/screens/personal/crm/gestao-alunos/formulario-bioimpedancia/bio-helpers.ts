import { NivelConfiancaCampo, OrigemLeitura } from "../../../../../domain/avaliacao-fisica/types";

export function parseNumeroOpcional(valor: string, nomeCampo: string): number | null {
  const limpo = valor.trim().replace(",", ".");
  if (!limpo) return null;
  const numero = Number(limpo);
  if (Number.isNaN(numero) || numero < 0) {
    throw new Error(`Valor inválido no campo "${nomeCampo}". Use apenas números.`);
  }
  return numero;
}

export function numParaInput(val?: number | null): string {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "";
  return String(val).replace(".", ",");
}

export function formatarValorBR(val?: number | null, casas = 1): string {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "--";
  return Number(val).toFixed(casas).replace(".", ",");
}

export function hojeFormatadoBR(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

export function isoParaBR(iso?: string | null): string {
  if (!iso) return hojeFormatadoBR();
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return hojeFormatadoBR();
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function formatarMascaraData(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

export function brParaIso(dataBr: string): string | null {
  const m = dataBr.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const ano = Number(m[3]);
  if (ano < 2015 || ano > 2035 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  const dt = new Date(ano, mes - 1, dia);
  if (dt.getDate() !== dia || dt.getMonth() !== mes - 1 || dt.getFullYear() !== ano) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export interface BioHistoricoItem {
  id: string;
  data_registro: string;
  origem_leitura?: string | null;
  arquivo_bioimpedancia_url?: string | null;
  peso?: number | null;
  percentual_gordura?: number | null;
  massa_muscular_esqueletica?: number | null;
  massa_magra?: number | null;
  massa_de_gordura?: number | null;
  agua_corporal?: number | null;
  gordura_visceral?: number | null;
  taxa_metabolica_basal?: number | null;
  analise_segmentar?: Record<string, number | null> | null;
  metadata_avaliacao?: Record<string, any> | null;
}

export interface RevisaoIAState {
  ativa: boolean;
  storagePath: string | null;
  mimeType: string | null;
  uriLocal: string | null;
  nomeArquivo: string | null;
  origemLeitura: OrigemLeitura;
  fabricante: string | null;
  confiancaGeral: number;
  confiancaCampos: Record<string, NivelConfiancaCampo>;
  valoresOriginais: Record<string, string | number | null>;
  avisos: string[];
  camposNaoReconhecidos: string[];
  extras: {
    imc?: number | null;
    rcq?: number | null;
    proteina_kg?: number | null;
    minerais_kg?: number | null;
    pontuacao_equipamento?: number | null;
  };
}

export const REVISAO_INICIAL: RevisaoIAState = {
  ativa: false,
  storagePath: null,
  mimeType: null,
  uriLocal: null,
  nomeArquivo: null,
  origemLeitura: "manual",
  fabricante: null,
  confiancaGeral: 0,
  confiancaCampos: {},
  valoresOriginais: {},
  avisos: [],
  camposNaoReconhecidos: [],
  extras: {},
};
