import {
  ExercicioExecucaoRaw,
  ResumoExercicioSessao,
  ResumoGrupoMuscularSessao,
  ResumoSessaoCalculado,
  SerieCalculada,
  SerieExecucaoRaw,
  SessaoTreinoRecord,
  TecnicaSerie,
  TipoCarga,
  UnidadeCarga,
} from "./types";
import { grupoCanonico, ROTULO_GRUPO } from "./grupos-musculares";

const LB_PARA_KG = 0.45359237;

export function normalizarTextoChave(texto: string): string {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const CODIGO_BISET = /^[a-z]?\d{0,2}$/i;

export function normalizarGrupoMuscular(grupo?: string | null, nomeExercicio?: string | null): string {
  const limpo = String(grupo || "").trim();
  const semGrupo = !limpo || CODIGO_BISET.test(limpo) || limpo.toLowerCase() === "geral";
  if (semGrupo) {
    const inferido = nomeExercicio ? grupoCanonico(null, nomeExercicio) : null;
    return inferido ? ROTULO_GRUPO[inferido] : "Geral";
  }
  return limpo.charAt(0).toUpperCase() + limpo.slice(1);
}

export function converterParaKg(valor: number, unidade: UnidadeCarga = "kg"): number {
  if (!Number.isFinite(valor) || valor < 0) return 0;
  return unidade === "lb" ? Number((valor * LB_PARA_KG).toFixed(2)) : Number(valor.toFixed(2));
}

export function parseCargaKg(
  raw: string | number | null | undefined,
  unidade: UnidadeCarga = "kg"
): number {
  if (raw === null || raw === undefined || raw === "") return 0;
  if (typeof raw === "number") return converterParaKg(raw, unidade);
  const str = String(raw).trim().toLowerCase();
  const isLb = unidade === "lb" || str.includes("lb");
  const bruto = str.replace(/,/g, ".").replace(/[^0-9.]/g, "");
  if (!bruto) return 0;
  const partes = bruto.split(".");
  const numLimpo = partes.length > 1 ? `${partes[0]}.${partes.slice(1).join("")}` : partes[0];
  const num = Number(numLimpo);
  if (!Number.isFinite(num) || num < 0) return 0;
  return converterParaKg(num, isLb ? "lb" : "kg");
}

export function parseRepsRealizadas(
  raw: string | number | null | undefined
): { reps: number; precisao: "exata" | "faixa_estimada" } {
  if (raw === null || raw === undefined || raw === "") {
    return { reps: 0, precisao: "exata" };
  }
  if (typeof raw === "number") {
    return { reps: Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0, precisao: "exata" };
  }

  const str = String(raw).trim();
  const matchFaixa = str.match(/^(\d+)\s*[-–aA\/]\s*(\d+)$/);
  if (matchFaixa) {
    const min = Number(matchFaixa[1]);
    const max = Number(matchFaixa[2]);
    const valido = Math.min(min, max);
    return { reps: valido > 0 ? valido : 0, precisao: "faixa_estimada" };
  }

  if (str.includes("+")) {
    const soma = str
      .split("+")
      .map((p) => Number(p.replace(/[^0-9]/g, "")))
      .filter((n) => Number.isFinite(n) && n > 0)
      .reduce((acc, n) => acc + n, 0);
    return { reps: soma, precisao: "exata" };
  }

  const unico = Number(str.replace(/[^0-9]/g, ""));
  return { reps: Number.isFinite(unico) && unico > 0 ? unico : 0, precisao: "exata" };
}

export function parseFaixaRepsAlvo(
  raw: string | number | null | undefined
): { min: number; max: number } | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number" && raw > 0) {
    const r = Math.round(raw);
    return { min: r, max: r };
  }
  const str = String(raw).trim();
  const matchFaixa = str.match(/(\d+)\s*[-–aA\/]\s*(\d+)/);
  if (matchFaixa) {
    const a = Number(matchFaixa[1]);
    const b = Number(matchFaixa[2]);
    if (a > 0 && b > 0) return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const unico = Number(str.replace(/[^0-9]/g, ""));
  if (Number.isFinite(unico) && unico > 0) return { min: unico, max: unico };
  return null;
}

export function inferirTipoCargaPorNome(nomeExercicio: string): TipoCarga {
  const n = normalizarTextoChave(nomeExercicio);
  if (n.includes("unilateral") || n.includes("serrote") || n.includes("bulgaro") || n.includes("afundo")) {
    return "unilateral";
  }
  if (n.includes("halter") || n.includes("dumbbell") || n.includes("db ")) {
    return "halter_por_lado";
  }
  if (
    n.includes("barra fixa") ||
    n.includes("paralela") ||
    n.includes("flexao de braco") ||
    n.includes("peso corporal") ||
    n.includes("calistenia")
  ) {
    return "peso_corporal";
  }
  return "barra_maquina";
}

export function incrementoPadraoPorTipo(tipo: TipoCarga): number {
  if (tipo === "halter_por_lado" || tipo === "unilateral") return 2;
  if (tipo === "peso_corporal") return 2;
  return 2.5;
}

export function calcularE1RM(cargaEfetivaKg: number, reps: number): number | null {
  if (!Number.isFinite(cargaEfetivaKg) || cargaEfetivaKg <= 0 || !Number.isFinite(reps) || reps <= 0) {
    return null;
  }
  if (reps === 1) return Number(cargaEfetivaKg.toFixed(1));
  if (reps > 20) return null;
  const e1rm = cargaEfetivaKg * (1 + reps / 30);
  return Number(e1rm.toFixed(1));
}

export function calcularSerie(
  serie: SerieExecucaoRaw,
  tipoCarga: TipoCarga,
  pesoCorporalKg?: number | null
): SerieCalculada {
  const cargaInformadaKg = parseCargaKg(serie.carga_feita, serie.unidade || "kg");
  const { reps, precisao } = parseRepsRealizadas(serie.reps_feitas);
  const tecnica: TecnicaSerie = serie.tecnica || "normal";
  const ehAquecimento = tecnica === "aquecimento";

  let cargaEfetivaKg = cargaInformadaKg;
  if (tipoCarga === "halter_por_lado") {
    cargaEfetivaKg = Number((cargaInformadaKg * 2).toFixed(2));
  } else if (tipoCarga === "peso_corporal") {
    const baseCorporal = pesoCorporalKg && pesoCorporalKg > 20 ? pesoCorporalKg : 0;
    cargaEfetivaKg = Number((baseCorporal + cargaInformadaKg).toFixed(2));
  }

  const volumeKg = ehAquecimento ? 0 : Number((cargaEfetivaKg * reps).toFixed(1));
  const e1rmKg = ehAquecimento ? null : calcularE1RM(cargaEfetivaKg, reps);

  const rpe =
    serie.rpe !== null && serie.rpe !== undefined && Number.isFinite(Number(serie.rpe))
      ? Number(serie.rpe)
      : null;
  const rir =
    serie.rir !== null && serie.rir !== undefined && Number.isFinite(Number(serie.rir))
      ? Number(serie.rir)
      : null;

  return {
    numero: Number(serie.numero) || 1,
    cargaInformadaKg,
    cargaEfetivaKg,
    reps,
    repsPrecisao: precisao,
    volumeKg,
    e1rmKg,
    rpe,
    rir,
    tecnica,
    ehAquecimento,
  };
}

export function parseDadosExecucao(
  raw: ExercicioExecucaoRaw[] | string | null | undefined
): ExercicioExecucaoRaw[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function calcularResumoExercicio(
  ex: ExercicioExecucaoRaw,
  pesoCorporalKg?: number | null
): ResumoExercicioSessao {
  const nome = String(ex.nome || "Exercício").trim();
  const chaveNormalizada = normalizarTextoChave(nome);
  const grupoMuscular = normalizarGrupoMuscular(ex.grupo_muscular, nome);
  const tipoCarga: TipoCarga = ex.tipo_carga || inferirTipoCargaPorNome(nome);
  const incrementoKg =
    ex.incremento_kg && ex.incremento_kg > 0 ? Number(ex.incremento_kg) : incrementoPadraoPorTipo(tipoCarga);

  const seriesBrutas = Array.isArray(ex.series) ? ex.series : [];
  const faixaRepsAlvo =
    seriesBrutas.map((s) => parseFaixaRepsAlvo(s.reps_alvo)).find((f) => f !== null) || null;

  const seriesValidas: SerieCalculada[] = seriesBrutas
    .filter((s) => s.concluida !== false)
    .map((s) => calcularSerie(s, tipoCarga, pesoCorporalKg))
    .filter((s) => !s.ehAquecimento && s.reps > 0);

  const totalSeriesValidas = seriesValidas.length;
  const totalReps = seriesValidas.reduce((acc, s) => acc + s.reps, 0);
  const volumeTotalKg = Number(seriesValidas.reduce((acc, s) => acc + s.volumeKg, 0).toFixed(1));
  const maiorCargaKg = seriesValidas.reduce((max, s) => Math.max(max, s.cargaInformadaKg), 0);
  const cargaMediaKg =
    totalSeriesValidas > 0
      ? Number((seriesValidas.reduce((acc, s) => acc + s.cargaInformadaKg, 0) / totalSeriesValidas).toFixed(1))
      : 0;

  const e1rms = seriesValidas.map((s) => s.e1rmKg).filter((v): v is number => v !== null);
  const melhorE1rmKg = e1rms.length > 0 ? Math.max(...e1rms) : null;

  const rpes = seriesValidas.map((s) => s.rpe).filter((v): v is number => v !== null);
  const rpeMedio =
    rpes.length > 0 ? Number((rpes.reduce((a, b) => a + b, 0) / rpes.length).toFixed(1)) : null;

  const rirs = seriesValidas.map((s) => s.rir).filter((v): v is number => v !== null);
  const rirMedio =
    rirs.length > 0 ? Number((rirs.reduce((a, b) => a + b, 0) / rirs.length).toFixed(1)) : null;

  const usaFaixaEstimada = seriesValidas.some((s) => s.repsPrecisao === "faixa_estimada");

  return {
    chaveNormalizada,
    exercicioId: ex.id || null,
    globalExerciseId: ex.global_exercise_id || null,
    exerciseId: ex.exercise_id || null,
    nome,
    grupoMuscular,
    tipoCarga,
    incrementoKg,
    relatoDor: Boolean(ex.relato_dor),
    seriesValidas,
    totalSeriesValidas,
    totalReps,
    volumeTotalKg,
    maiorCargaKg,
    cargaMediaKg,
    melhorE1rmKg,
    rpeMedio,
    rirMedio,
    faixaRepsAlvo,
    usaFaixaEstimada,
  };
}

export function calcularResumoSessao(
  sessao: SessaoTreinoRecord,
  pesoCorporalKg?: number | null
): ResumoSessaoCalculado {
  const dataIso = sessao.data_inicio || sessao.criado_em || new Date().toISOString();
  const dt = new Date(dataIso);
  const dataMs = Number.isNaN(dt.getTime()) ? Date.now() : dt.getTime();

  const listaEx = parseDadosExecucao(sessao.dados_execucao);
  const exercicios = listaEx
    .map((ex) => calcularResumoExercicio(ex, pesoCorporalKg))
    .filter((ex) => ex.totalSeriesValidas > 0);

  const gruposMap = new Map<string, ResumoGrupoMuscularSessao>();
  exercicios.forEach((ex) => {
    const atual = gruposMap.get(ex.grupoMuscular) || {
      grupoMuscular: ex.grupoMuscular,
      volumeTotalKg: 0,
      seriesValidas: 0,
      totalReps: 0,
      exerciciosCount: 0,
    };
    atual.volumeTotalKg = Number((atual.volumeTotalKg + ex.volumeTotalKg).toFixed(1));
    atual.seriesValidas += ex.totalSeriesValidas;
    atual.totalReps += ex.totalReps;
    atual.exerciciosCount += 1;
    gruposMap.set(ex.grupoMuscular, atual);
  });

  const volumeCalculado = Number(exercicios.reduce((acc, ex) => acc + ex.volumeTotalKg, 0).toFixed(1));
  const volumeTotalKg =
    volumeCalculado > 0 ? volumeCalculado : Number(sessao.volume_total_kg) || 0;

  return {
    sessaoId: sessao.id,
    dataIso,
    dataMs,
    origem: String(sessao.origem || "app"),
    sentiuDor: Boolean(sessao.sentiu_dor) || exercicios.some((e) => e.relatoDor),
    esforcoRpe:
      sessao.esforco_rpe !== null && sessao.esforco_rpe !== undefined ? Number(sessao.esforco_rpe) : null,
    duracaoSegundos: Number(sessao.tempo_total_segundos) || 0,
    volumeTotalKg,
    totalSeriesValidas: exercicios.reduce((acc, ex) => acc + ex.totalSeriesValidas, 0),
    totalReps: exercicios.reduce((acc, ex) => acc + ex.totalReps, 0),
    exercicios,
    grupos: Array.from(gruposMap.values()).sort((a, b) => b.volumeTotalKg - a.volumeTotalKg),
  };
}