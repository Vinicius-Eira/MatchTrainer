import { grupoCanonico, type GrupoCanonico } from "../../domain/training-engine/grupos-musculares";
import { referenciaDoHistorico } from "../../domain/training-engine/recordes";
import type { ExercicioExecucaoRaw, SerieExecucaoRaw } from "../../domain/training-engine/types";
import { calcularResumoSessao, calcularSerie, parseRepsRealizadas } from "../../domain/training-engine/volume-engine";
import { resolverEscopoAluno, salvarExecucaoTreino } from "./aluno-treinos-service";
import { ehUuid } from "./rotinas-service";
import { contarSeries, montarParametrosConclusao, type RascunhoSessao } from "./sessao-ativa";

export interface RecordeVitoria {
  nome: string;
  tipo: "carga" | "e1rm";
  antesKg: number;
  depoisKg: number;
}

export interface GrupoVitoria {
  grupo: GrupoCanonico;
  series: number;
  volumeKg: number;
}

export interface ResumoVitoria {
  execucaoId: string;
  treinoNome: string;
  tempoTotalSeg: number;
  volumeKg: number;
  volumeUltimaVez: number | null;
  seriesFeitas: number;
  seriesTotal: number;
  totalReps: number;
  exerciciosFeitos: number;
  maiorCargaKg: number;
  recordes: RecordeVitoria[];
  grupos: GrupoVitoria[];
  modoAutonomo: boolean;
  conexaoId: string | null;
  dataInicio: string;
  dataFim: string;
  sentiuDor: boolean;
}

export function recordesDaSessao(rascunho: RascunhoSessao): RecordeVitoria[] {
  return rascunho.exercicios.flatMap((ex): RecordeVitoria[] => {
    const referencia = referenciaDoHistorico(ex.historicoAnalise);
    if (!referencia) return [];
    const calculadas = ex.series
      .filter((serie) => serie.concluida && serie.tecnica !== "aquecimento")
      .map((serie) => calcularSerie(serie, ex.tipo_carga, rascunho.pesoCorporal))
      .filter((serie) => serie.reps > 0);
    if (calculadas.length === 0) return [];
    const melhorCarga = Math.max(...calculadas.map((serie) => serie.cargaInformadaKg));
    const e1rms = calculadas.map((serie) => serie.e1rmKg).filter((valor): valor is number => valor !== null);
    const melhorE1rm = e1rms.length > 0 ? Math.max(...e1rms) : null;
    if (referencia.cargaKg > 0 && melhorCarga > referencia.cargaKg) {
      return [{ nome: ex.nome, tipo: "carga", antesKg: referencia.cargaKg, depoisKg: melhorCarga }];
    }
    if (melhorE1rm !== null && referencia.e1rmKg !== null && melhorE1rm > referencia.e1rmKg) {
      return [{ nome: ex.nome, tipo: "e1rm", antesKg: referencia.e1rmKg, depoisKg: melhorE1rm }];
    }
    return [];
  });
}

export function prepararExecucao(rascunho: RascunhoSessao, fimEm: number) {
  const parametros = montarParametrosConclusao(rascunho, fimEm);
  const brutos = parametros.exercicios as unknown as (ExercicioExecucaoRaw & { series: SerieExecucaoRaw[] })[];
  const exercicios: ExercicioExecucaoRaw[] = brutos.map((ex) => ({
    ...ex,
    observacao_aluno: ex.observacao_aluno ? String(ex.observacao_aluno).trim() : "",
    series: ex.series.map((serie) => {
      const { reps } = parseRepsRealizadas(serie.reps_feitas || serie.reps_alvo);
      return {
        ...serie,
        reps_feitas: reps > 0 ? String(reps) : String(serie.reps_feitas || "0"),
        concluida: Boolean(serie.concluida),
      };
    }),
  }));
  const resumo = calcularResumoSessao(
    {
      id: "previa",
      data_inicio: parametros.dataInicio,
      sentiu_dor: Boolean(parametros.sentiuDor),
      tempo_total_segundos: parametros.tempoTotal,
      dados_execucao: exercicios,
    },
    parametros.pesoCorporalAluno
  );

  const grupos = new Map<GrupoCanonico, GrupoVitoria>();
  rascunho.exercicios.forEach((ex) => {
    const grupo = grupoCanonico(ex.grupo_muscular, ex.nome);
    if (!grupo) return;
    const calc = resumo.exercicios.find((item) => item.exercicioId === ex.id);
    if (!calc || calc.totalSeriesValidas === 0) return;
    const atual = grupos.get(grupo) || { grupo, series: 0, volumeKg: 0 };
    atual.series += calc.totalSeriesValidas;
    atual.volumeKg = Math.round(atual.volumeKg + calc.volumeTotalKg);
    grupos.set(grupo, atual);
  });

  const contagem = contarSeries(rascunho);
  return {
    parametros,
    exercicios,
    volumeKg: Math.round(resumo.volumeTotalKg),
    sentiuDor: resumo.sentiuDor,
    totalReps: resumo.totalReps,
    exerciciosFeitos: resumo.exercicios.length,
    maiorCargaKg: resumo.exercicios.reduce((maior, ex) => Math.max(maior, ex.maiorCargaKg), 0),
    grupos: Array.from(grupos.values()).sort((a, b) => b.series - a.series),
    contagem,
  };
}

export async function salvarTreinoFinalizado(
  rascunho: RascunhoSessao,
  fimEm: number,
  rotinaId: string | null
): Promise<{ ok: true; resumo: ResumoVitoria } | { ok: false; error: string }> {
  const preparo = prepararExecucao(rascunho, fimEm);
  const { parametros } = preparo;
  const treinoId = rotinaId && ehUuid(rotinaId) ? rotinaId : null;
  const res = await salvarExecucaoTreino(resolverEscopoAluno(rascunho.userId, rascunho.conexaoId), {
    treino_id: treinoId,
    treino_nome: rascunho.treinoNome,
    origem: "app",
    tempo_total_segundos: parametros.tempoTotal,
    volume_total_kg: preparo.volumeKg,
    dados_execucao: preparo.exercicios,
    esforco_rpe: null,
    sentiu_dor: preparo.sentiuDor,
    observacao_geral: null,
    data_inicio: parametros.dataInicio,
    data_fim: parametros.dataFim,
  });
  if (!res.ok) return { ok: false, error: res.error };
  return {
    ok: true,
    resumo: {
      execucaoId: res.id,
      treinoNome: rascunho.treinoNome,
      tempoTotalSeg: parametros.tempoTotal,
      volumeKg: preparo.volumeKg,
      volumeUltimaVez: rascunho.volumeUltimaVez,
      seriesFeitas: preparo.contagem.feitas,
      seriesTotal: preparo.contagem.total,
      totalReps: preparo.totalReps,
      exerciciosFeitos: preparo.exerciciosFeitos,
      maiorCargaKg: preparo.maiorCargaKg,
      recordes: recordesDaSessao(rascunho),
      grupos: preparo.grupos,
      modoAutonomo: rascunho.modoAutonomo,
      conexaoId: rascunho.conexaoId,
      dataInicio: parametros.dataInicio,
      dataFim: parametros.dataFim,
      sentiuDor: preparo.sentiuDor,
    },
  };
}
