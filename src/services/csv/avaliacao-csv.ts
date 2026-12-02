import {
  calcularAdipometria,
  normalizarSexoBiologico,
  parseNumeroBr,
} from "../../domain/avaliacao-fisica/calculations";
import {
  DobrasCutaneas,
  MetadataAvaliacao,
  Perimetria,
  ProtocoloAdipometria,
  SexoBiologico,
  TipoAvaliacao,
} from "../../domain/avaliacao-fisica/types";

export interface LinhaCsvAvaliacao {
  numeroLinha: number;
  valida: boolean;
  duplicadaNoBanco: boolean;
  duplicadaNoArquivo: boolean;
  idExistenteBanco?: string | null;
  erros: string[];
  avisos: string[];
  dataRegistroIso: string | null;
  dataExibicao: string;
  tipoAvaliacao: TipoAvaliacao;
  peso: number | null;
  percentualGordura: number | null;
  massaMuscularEsqueletica: number | null;
  massaMagra: number | null;
  massaDeGordura: number | null;
  aguaCorporal: number | null;
  gorduraVisceral: number | null;
  taxaMetabolicaBasal: number | null;
  dobrasCutaneas: DobrasCutaneas;
  perimetria: Perimetria;
  metadata: MetadataAvaliacao;
  observacoes: string | null;
}

export interface ResultadoParseCsv {
  separadorDetectado: ";" | ",";
  colunasReconhecidas: string[];
  colunasIgnoradas: string[];
  linhas: LinhaCsvAvaliacao[];
  totalLinhas: number;
  totalValidas: number;
  totalComErro: number;
  totalDuplicadas: number;
}

export interface AvaliacaoExistenteResumo {
  id: string;
  data_registro: string;
  tipo_avaliacao?: string | null;
}

const CABECALHOS_MODELO = [
  "data",
  "tipo",
  "peso_kg",
  "gordura_pct",
  "massa_muscular_kg",
  "massa_magra_kg",
  "massa_gorda_kg",
  "agua_l",
  "visceral",
  "tmb_kcal",
  "protocolo",
  "peitoral_mm",
  "axilar_media_mm",
  "triceps_mm",
  "subescapular_mm",
  "abdominal_mm",
  "suprailiaca_mm",
  "coxa_mm",
  "pescoco_cm",
  "ombros_cm",
  "torax_cm",
  "braco_dir_cm",
  "braco_esq_cm",
  "cintura_cm",
  "abdomen_cm",
  "quadril_cm",
  "coxa_dir_cm",
  "coxa_esq_cm",
  "panturrilha_dir_cm",
  "panturrilha_esq_cm",
  "meta_gordura_pct",
  "objetivo",
  "observacoes",
];

export function gerarConteudoCsvModelo(): string {
  const linhaExemploBio = [
    "25/09/2026",
    "bioimpedancia",
    "71,6",
    "18,2",
    "33,2",
    "58,5",
    "13,1",
    "43,0",
    "5",
    "1634",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "15,0",
    "Definicao",
    "Exemplo bioimpedancia",
  ];

  const linhaExemploAdipo = [
    "25/10/2026",
    "completa",
    "70,4",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "pollock_7",
    "11",
    "12",
    "10",
    "13",
    "18",
    "14",
    "15",
    "38",
    "115",
    "98",
    "35,5",
    "35,2",
    "80",
    "84",
    "96",
    "56",
    "55,8",
    "37",
    "37",
    "14,0",
    "Recomposicao",
    "Exemplo adipometria + perimetria",
  ];

  return `\uFEFF${CABECALHOS_MODELO.join(";")}\r\n${linhaExemploBio.join(";")}\r\n${linhaExemploAdipo.join(";")}\r\n`;
}

function normalizarCabecalho(raw: string): string {
  return String(raw || "")
    .replace(/^\uFEFF/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const MAPA_COLUNAS: Record<string, string> = {
  data: "data",
  data_avaliacao: "data",
  data_registro: "data",
  data_exame: "data",
  date: "data",
  tipo: "tipo",
  tipo_avaliacao: "tipo",
  metodo: "tipo",
  protocolo: "protocolo",
  sexo: "sexo",
  genero: "sexo",
  idade: "idade",
  altura: "altura_cm",
  altura_cm: "altura_cm",

  peso: "peso",
  peso_kg: "peso",
  peso_corporal: "peso",
  weight: "peso",
  gordura: "percentual_gordura",
  gordura_pct: "percentual_gordura",
  percentual_gordura: "percentual_gordura",
  perc_gordura: "percentual_gordura",
  pgc: "percentual_gordura",
  bf: "percentual_gordura",
  body_fat: "percentual_gordura",
  massa_muscular: "massa_muscular_esqueletica",
  massa_muscular_kg: "massa_muscular_esqueletica",
  massa_muscular_esqueletica: "massa_muscular_esqueletica",
  mme: "massa_muscular_esqueletica",
  smm: "massa_muscular_esqueletica",
  massa_magra: "massa_magra",
  massa_magra_kg: "massa_magra",
  mlg: "massa_magra",
  ffm: "massa_magra",
  massa_gorda: "massa_de_gordura",
  massa_gorda_kg: "massa_de_gordura",
  massa_de_gordura: "massa_de_gordura",
  agua: "agua_corporal",
  agua_l: "agua_corporal",
  agua_corporal: "agua_corporal",
  visceral: "gordura_visceral",
  gordura_visceral: "gordura_visceral",
  tmb: "taxa_metabolica_basal",
  tmb_kcal: "taxa_metabolica_basal",
  taxa_metabolica_basal: "taxa_metabolica_basal",
  metabolismo: "taxa_metabolica_basal",

  peitoral: "dobra_peitoral",
  peitoral_mm: "dobra_peitoral",
  peito: "dobra_peitoral",
  toracica: "dobra_peitoral",
  axilar: "dobra_axilar_media",
  axilar_media: "dobra_axilar_media",
  axilar_media_mm: "dobra_axilar_media",
  triceps: "dobra_triceps",
  triceps_mm: "dobra_triceps",
  tricipital: "dobra_triceps",
  subescapular: "dobra_subescapular",
  subescapular_mm: "dobra_subescapular",
  abdominal: "dobra_abdominal",
  abdominal_mm: "dobra_abdominal",
  dobra_abdominal: "dobra_abdominal",
  suprailiaca: "dobra_suprailiaca",
  suprailiaca_mm: "dobra_suprailiaca",
  supra_iliaca: "dobra_suprailiaca",
  coxa: "dobra_coxa",
  coxa_mm: "dobra_coxa",
  dobra_coxa: "dobra_coxa",

  pescoco: "perim_pescoco",
  pescoco_cm: "perim_pescoco",
  ombro: "perim_ombros",
  ombros: "perim_ombros",
  ombros_cm: "perim_ombros",
  torax: "perim_torax",
  torax_cm: "perim_torax",
  braco_dir: "perim_braco_dir_relaxado",
  braco_dir_cm: "perim_braco_dir_relaxado",
  braco_direito: "perim_braco_dir_relaxado",
  braco_dir_relaxado: "perim_braco_dir_relaxado",
  braco_esq: "perim_braco_esq_relaxado",
  braco_esq_cm: "perim_braco_esq_relaxado",
  braco_esquerdo: "perim_braco_esq_relaxado",
  braco_esq_relaxado: "perim_braco_esq_relaxado",
  braco_dir_contraido: "perim_braco_dir_contraido",
  braco_esq_contraido: "perim_braco_esq_contraido",
  antebraco_dir: "perim_antebraco_dir",
  antebraco_dir_cm: "perim_antebraco_dir",
  antebraco_esq: "perim_antebraco_esq",
  antebraco_esq_cm: "perim_antebraco_esq",
  cintura: "perim_cintura",
  cintura_cm: "perim_cintura",
  abdomen: "perim_abdomen",
  abdomen_cm: "perim_abdomen",
  quadril: "perim_quadril",
  quadril_cm: "perim_quadril",
  coxa_dir: "perim_coxa_dir",
  coxa_dir_cm: "perim_coxa_dir",
  coxa_direita: "perim_coxa_dir",
  coxa_esq: "perim_coxa_esq",
  coxa_esq_cm: "perim_coxa_esq",
  coxa_esquerda: "perim_coxa_esq",
  panturrilha_dir: "perim_panturrilha_dir",
  panturrilha_dir_cm: "perim_panturrilha_dir",
  panturrilha_esq: "perim_panturrilha_esq",
  panturrilha_esq_cm: "perim_panturrilha_esq",

  meta_gordura: "meta_gordura_pct",
  meta_gordura_pct: "meta_gordura_pct",
  gordura_proposta: "meta_gordura_pct",
  objetivo: "objetivo",
  observacoes: "observacoes",
  obs: "observacoes",
  notas: "observacoes",
};

function dividirLinhaCsv(linha: string, separador: ";" | ","): string[] {
  const resultado: string[] = [];
  let atual = "";
  let emAspas = false;

  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (ch === '"') {
      if (emAspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else {
        emAspas = !emAspas;
      }
    } else if (ch === separador && !emAspas) {
      resultado.push(atual.trim());
      atual = "";
    } else {
      atual += ch;
    }
  }
  resultado.push(atual.trim());
  return resultado;
}

function parseDataCsv(raw: string): { iso: string | null; br: string } {
  const limpo = String(raw || "").trim();
  if (!limpo) return { iso: null, br: "--" };

  const br = limpo.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (br) {
    const dia = Number(br[1]);
    const mes = Number(br[2]);
    const ano = Number(br[3]);
    const d = new Date(ano, mes - 1, dia);
    if (ano >= 2010 && ano <= 2035 && d.getDate() === dia && d.getMonth() === mes - 1 && d.getFullYear() === ano) {
      const dd = String(dia).padStart(2, "0");
      const mm = String(mes).padStart(2, "0");
      return { iso: `${ano}-${mm}-${dd}`, br: `${dd}/${mm}/${ano}` };
    }
    return { iso: null, br: limpo };
  }

  const iso = limpo.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (iso) {
    const ano = Number(iso[1]);
    const mes = Number(iso[2]);
    const dia = Number(iso[3]);
    const d = new Date(ano, mes - 1, dia);
    if (ano >= 2010 && ano <= 2035 && d.getDate() === dia && d.getMonth() === mes - 1 && d.getFullYear() === ano) {
      const dd = String(dia).padStart(2, "0");
      const mm = String(mes).padStart(2, "0");
      return { iso: `${ano}-${mm}-${dd}`, br: `${dd}/${mm}/${ano}` };
    }
    return { iso: null, br: limpo };
  }

  return { iso: null, br: limpo };
}

function limparNumeroCampo(
  valorRaw: string | undefined,
  nomeCampo: string,
  min: number,
  max: number,
  erros: string[]
): number | null {
  if (!valorRaw || !valorRaw.trim()) return null;
  const semUnidade = valorRaw
    .trim()
    .replace(/\s*(kg|cm|mm|kcal|l|%|lvl)\s*$/i, "")
    .trim();
  const num = parseNumeroBr(semUnidade);
  if (num === null) {
    erros.push(`${nomeCampo} inválido ("${valorRaw}")`);
    return null;
  }
  if (num < min || num > max) {
    erros.push(`${nomeCampo} fora da faixa (${min} a ${max})`);
    return null;
  }
  return Number(num.toFixed(2));
}

export function parseCsvAvaliacoes(params: {
  conteudo: string;
  existentesNoBanco: AvaliacaoExistenteResumo[];
  sexoAlunoPadrao?: SexoBiologico | null;
  idadeAlunoPadrao?: number | null;
  alturaAlunoPadrao?: number | null;
}): ResultadoParseCsv {
  const { conteudo, existentesNoBanco, sexoAlunoPadrao, idadeAlunoPadrao, alturaAlunoPadrao } = params;

  const textoLimpo = String(conteudo || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const linhasBrutas = textoLimpo
    .split("\n")
    .map((l, idx) => ({ texto: l.trim(), numeroLinha: idx + 1 }))
    .filter((l) => l.texto.length > 0);

  if (linhasBrutas.length < 2) {
    throw new Error("O arquivo CSV precisa ter um cabeçalho e pelo menos uma linha de avaliação.");
  }

  const headerRaw = linhasBrutas[0].texto;
  const qtdPontoVirgula = (headerRaw.match(/;/g) || []).length;
  const qtdVirgula = (headerRaw.match(/,/g) || []).length;
  const separador: ";" | "," = qtdPontoVirgula >= qtdVirgula ? ";" : ",";

  const cabecalhosOriginais = dividirLinhaCsv(headerRaw, separador);
  const mapeamentoIndices: Array<string | null> = [];
  const colunasReconhecidas: string[] = [];
  const colunasIgnoradas: string[] = [];

  cabecalhosOriginais.forEach((col) => {
    const norm = normalizarCabecalho(col);
    const destino = MAPA_COLUNAS[norm] || null;
    mapeamentoIndices.push(destino);
    if (destino) {
      if (!colunasReconhecidas.includes(destino)) colunasReconhecidas.push(destino);
    } else if (col.trim()) {
      colunasIgnoradas.push(col.trim());
    }
  });

  if (!colunasReconhecidas.includes("data") || !colunasReconhecidas.includes("peso")) {
    throw new Error(
      'Cabeçalhos obrigatórios não encontrados. O CSV precisa conter pelo menos as colunas "data" e "peso" (ou baixe o modelo padrão).'
    );
  }

 const mapaBanco = new Map<string, string>();
  existentesNoBanco.forEach((e) => {
    const dataIso = String(e.data_registro || "").slice(0, 10);
    const tipo = String(e.tipo_avaliacao || "bioimpedancia").toLowerCase();
    mapaBanco.set(`${dataIso}|${tipo}`, e.id);
  });

  const chavesNoArquivo = new Set<string>();
  const linhasProcessadas: LinhaCsvAvaliacao[] = [];

  for (let i = 1; i < linhasBrutas.length; i++) {
    const { texto, numeroLinha } = linhasBrutas[i];
    const celulas = dividirLinhaCsv(texto, separador);
    const row: Record<string, string> = {};

    mapeamentoIndices.forEach((campo, colIdx) => {
      if (campo && celulas[colIdx] !== undefined) {
        row[campo] = celulas[colIdx];
      }
    });

    const erros: string[] = [];
    const avisos: string[] = [];

    const dataParsed = parseDataCsv(row.data || "");
    if (!dataParsed.iso) {
      erros.push(`Data inválida ("${row.data || "vazia"}") — use DD/MM/AAAA`);
    }

    const peso = limparNumeroCampo(row.peso, "Peso", 20, 350, erros);
    if (peso === null && !row.peso?.trim()) {
      erros.push("Peso obrigatório");
    }

    let percentualGordura = limparNumeroCampo(row.percentual_gordura, "% Gordura", 2, 75, erros);
    const massaMuscularEsqueletica = limparNumeroCampo(row.massa_muscular_esqueletica, "Massa Muscular", 5, 120, erros);
    let massaMagra = limparNumeroCampo(row.massa_magra, "Massa Magra", 15, 200, erros);
    let massaDeGordura = limparNumeroCampo(row.massa_de_gordura, "Massa Gorda", 1, 200, erros);
    const aguaCorporal = limparNumeroCampo(row.agua_corporal, "Água Corporal", 10, 120, erros);
    const gorduraVisceral = limparNumeroCampo(row.gordura_visceral, "Gordura Visceral", 1, 60, erros);
    const taxaMetabolicaBasal = limparNumeroCampo(row.taxa_metabolica_basal, "TMB", 500, 6000, erros);
    const metaGorduraPct = limparNumeroCampo(row.meta_gordura_pct, "Meta % Gordura", 4, 45, erros);
    const alturaRow = limparNumeroCampo(row.altura_cm, "Altura", 100, 240, erros);

    const dobras: DobrasCutaneas = {
      peitoral: limparNumeroCampo(row.dobra_peitoral, "Dobra Peitoral", 1, 100, erros),
      axilar_media: limparNumeroCampo(row.dobra_axilar_media, "Dobra Axilar Média", 1, 100, erros),
      triceps: limparNumeroCampo(row.dobra_triceps, "Dobra Tríceps", 1, 100, erros),
      subescapular: limparNumeroCampo(row.dobra_subescapular, "Dobra Subescapular", 1, 100, erros),
      abdominal: limparNumeroCampo(row.dobra_abdominal, "Dobra Abdominal", 1, 100, erros),
      suprailiaca: limparNumeroCampo(row.dobra_suprailiaca, "Dobra Suprailíaca", 1, 100, erros),
      coxa: limparNumeroCampo(row.dobra_coxa, "Dobra Coxa", 1, 100, erros),
    };

    const perimetria: Perimetria = {
      pescoco: limparNumeroCampo(row.perim_pescoco, "Pescoço", 20, 70, erros),
      ombros: limparNumeroCampo(row.perim_ombros, "Ombros", 60, 180, erros),
      torax: limparNumeroCampo(row.perim_torax, "Tórax", 50, 180, erros),
      braco_dir_relaxado: limparNumeroCampo(row.perim_braco_dir_relaxado, "Braço Dir.", 15, 70, erros),
      braco_esq_relaxado: limparNumeroCampo(row.perim_braco_esq_relaxado, "Braço Esq.", 15, 70, erros),
      braco_dir_contraido: limparNumeroCampo(row.perim_braco_dir_contraido, "Braço Dir. Contr.", 15, 75, erros),
      braco_esq_contraido: limparNumeroCampo(row.perim_braco_esq_contraido, "Braço Esq. Contr.", 15, 75, erros),
      antebraco_dir: limparNumeroCampo(row.perim_antebraco_dir, "Antebraço Dir.", 15, 55, erros),
      antebraco_esq: limparNumeroCampo(row.perim_antebraco_esq, "Antebraço Esq.", 15, 55, erros),
      cintura: limparNumeroCampo(row.perim_cintura, "Cintura", 40, 180, erros),
      abdomen: limparNumeroCampo(row.perim_abdomen, "Abdômen", 40, 190, erros),
      quadril: limparNumeroCampo(row.perim_quadril, "Quadril", 50, 190, erros),
      coxa_dir: limparNumeroCampo(row.perim_coxa_dir, "Coxa Dir.", 25, 110, erros),
      coxa_esq: limparNumeroCampo(row.perim_coxa_esq, "Coxa Esq.", 25, 110, erros),
      panturrilha_dir: limparNumeroCampo(row.perim_panturrilha_dir, "Panturrilha Dir.", 20, 70, erros),
      panturrilha_esq: limparNumeroCampo(row.perim_panturrilha_esq, "Panturrilha Esq.", 20, 70, erros),
    };

    const temDobras = Object.values(dobras).some((v) => v !== null && v !== undefined);
    const temPerimetria = Object.values(perimetria).some((v) => v !== null && v !== undefined);

    const tipoRaw = normalizarCabecalho(row.tipo || "");
    let tipoAvaliacao: TipoAvaliacao = "bioimpedancia";
    if (tipoRaw.includes("comp")) tipoAvaliacao = "completa";
    else if (tipoRaw.includes("adipo") || tipoRaw.includes("dobra")) tipoAvaliacao = "adipometria";
    else if (tipoRaw.includes("perim") || tipoRaw.includes("medida")) tipoAvaliacao = "perimetria";
    else if (tipoRaw.includes("bio")) tipoAvaliacao = "bioimpedancia";
    else if (temDobras && temPerimetria) tipoAvaliacao = "completa";
    else if (temDobras) tipoAvaliacao = "adipometria";
    else if (temPerimetria && percentualGordura === null) tipoAvaliacao = "perimetria";

    const metadata: MetadataAvaliacao = {
      separacao_mme_v2: true,
      altura_cm: alturaRow ?? alturaAlunoPadrao ?? null,
      meta_gordura_pct: metaGorduraPct,
      objetivo_avaliacao: row.objetivo?.trim() || null,
    };

    if (temDobras && percentualGordura === null && peso !== null) {
      const protoRaw = normalizarCabecalho(row.protocolo || "");
      const protocolo: ProtocoloAdipometria = protoRaw.includes("3") ? "pollock_3" : "pollock_7";
      const sexoLinha = normalizarSexoBiologico(row.sexo) || sexoAlunoPadrao || null;
      const idadeLinha = parseNumeroBr(row.idade) ?? idadeAlunoPadrao ?? null;

      if (sexoLinha && idadeLinha) {
        const calc = calcularAdipometria({
          protocolo,
          sexo: sexoLinha,
          idade: Math.round(idadeLinha),
          pesoKg: peso,
          dobras,
          metaGorduraPct,
        });
        if (calc.valido) {
          percentualGordura = calc.percentualGordura;
          massaDeGordura = massaDeGordura ?? calc.massaGordaKg;
          massaMagra = massaMagra ?? calc.massaMagraKg;
          metadata.protocolo_adipometria = protocolo;
          metadata.equacao_gordura = "siri";
          metadata.sexo_calculo = sexoLinha;
          metadata.idade_calculo = Math.round(idadeLinha);
          metadata.soma_dobras_mm = calc.somaDobrasMm;
          metadata.densidade_corporal = calc.densidadeCorporal;
          metadata.peso_proposto_kg = calc.pesoPropostoKg;
          metadata.ajuste_peso_kg = calc.ajustePesoKg;
          avisos.push(`% Gordura (${calc.percentualGordura}%) calculado via ${protocolo === "pollock_7" ? "Pollock 7" : "Pollock 3"}`);
        } else if (calc.erro) {
          avisos.push(`Dobras salvas sem cálculo automático: ${calc.erro}`);
        }
      } else {
        avisos.push("Dobras salvas sem cálculo automático (sexo/idade ausentes no cadastro).");
      }
    }

    const chaveUnica = dataParsed.iso ? `${dataParsed.iso}|${tipoAvaliacao}` : "";
    const idExistenteBanco = chaveUnica ? mapaBanco.get(chaveUnica) || null : null;
    const duplicadaNoBanco = Boolean(idExistenteBanco);
    const duplicadaNoArquivo = Boolean(chaveUnica && chavesNoArquivo.has(chaveUnica));

    if (chaveUnica) chavesNoArquivo.add(chaveUnica);
    if (duplicadaNoArquivo) {
      erros.push("Linha duplicada dentro do próprio CSV (mesma data e método)");
    }

    linhasProcessadas.push({
      numeroLinha,
      valida: erros.length === 0,
      duplicadaNoBanco,
      duplicadaNoArquivo,
      idExistenteBanco,
      erros,
      avisos,
      dataRegistroIso: dataParsed.iso,
      dataExibicao: dataParsed.br,
      tipoAvaliacao,
      peso,
      percentualGordura,
      massaMuscularEsqueletica,
      massaMagra,
      massaDeGordura,
      aguaCorporal,
      gorduraVisceral,
      taxaMetabolicaBasal,
      dobrasCutaneas: temDobras ? dobras : {},
      perimetria: temPerimetria ? perimetria : {},
      metadata,
      observacoes: row.observacoes?.trim() || null,
    });
  }

  const totalValidas = linhasProcessadas.filter((l) => l.valida).length;
  const totalComErro = linhasProcessadas.filter((l) => !l.valida).length;
  const totalDuplicadas = linhasProcessadas.filter((l) => l.valida && l.duplicadaNoBanco).length;

  return {
    separadorDetectado: separador,
    colunasReconhecidas,
    colunasIgnoradas,
    linhas: linhasProcessadas,
    totalLinhas: linhasProcessadas.length,
    totalValidas,
    totalComErro,
    totalDuplicadas,
  };
}