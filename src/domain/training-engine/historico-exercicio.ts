import type { ExercicioExecucaoRaw, SessaoTreinoRecord, TecnicaSerie } from "./types";
import { normalizarTextoChave, parseCargaKg, parseDadosExecucao, parseRepsRealizadas } from "./volume-engine";

export interface IdentidadeExercicio {
  global_exercise_id?: string | null;
  exercise_id?: string | null;
  nome?: string | null;
}

export interface SerieAnterior {
  cargaKg: number;
  reps: number;
  tecnica: TecnicaSerie;
}

export interface ExecucaoAnterior {
  dataIso: string | null;
  series: SerieAnterior[];
  observacao: string | null;
}

export function chaveExercicio(ex: IdentidadeExercicio): string {
  if (ex.global_exercise_id) return `g:${ex.global_exercise_id}`;
  if (ex.exercise_id) return `e:${ex.exercise_id}`;
  return `n:${normalizarTextoChave(String(ex.nome || ""))}`;
}

export function mesmoExercicio(alvo: IdentidadeExercicio, candidato: IdentidadeExercicio): boolean {
  if (alvo.global_exercise_id && candidato.global_exercise_id) {
    return String(alvo.global_exercise_id) === String(candidato.global_exercise_id);
  }
  if (alvo.exercise_id && candidato.exercise_id) {
    return String(alvo.exercise_id) === String(candidato.exercise_id);
  }
  const nomeAlvo = normalizarTextoChave(String(alvo.nome || ""));
  return nomeAlvo !== "" && nomeAlvo === normalizarTextoChave(String(candidato.nome || ""));
}

function instanteDaSessao(sessao: SessaoTreinoRecord): number {
  const iso = sessao.data_inicio || sessao.criado_em;
  const ms = iso ? new Date(iso).getTime() : 0;
  return Number.isFinite(ms) ? ms : 0;
}

function seriesFeitas(exercicio: ExercicioExecucaoRaw): SerieAnterior[] {
  const lista = Array.isArray(exercicio.series) ? exercicio.series : [];
  return lista
    .filter((serie) => serie && serie.concluida !== false)
    .map((serie) => ({
      cargaKg: parseCargaKg(serie.carga_feita, serie.unidade || "kg"),
      reps: parseRepsRealizadas(serie.reps_feitas).reps,
      tecnica: serie.tecnica || "normal",
    }))
    .filter((serie) => serie.reps > 0 || serie.cargaKg > 0);
}

export function buscarExecucaoAnterior(
  historico: SessaoTreinoRecord[],
  alvo: IdentidadeExercicio,
): ExecucaoAnterior | null {
  const ordenado = [...historico].filter(Boolean).sort((a, b) => instanteDaSessao(b) - instanteDaSessao(a));
  for (const sessao of ordenado) {
    const exercicio = parseDadosExecucao(sessao.dados_execucao).find(
      (item) => Boolean(item) && mesmoExercicio(alvo, item),
    );
    if (!exercicio) continue;
    const series = seriesFeitas(exercicio);
    const observacao = exercicio.observacao_aluno ? String(exercicio.observacao_aluno).trim() : "";
    if (series.length === 0 && !observacao) continue;
    return {
      dataIso: sessao.data_inicio || sessao.criado_em || null,
      series,
      observacao: observacao || null,
    };
  }
  return null;
}

export function formatarKg(valor: number): string {
  if (!Number.isFinite(valor) || valor <= 0) return "";
  const arredondado = Math.round(valor * 100) / 100;
  return Number.isInteger(arredondado) ? String(arredondado) : String(arredondado).replace(".", ",");
}

export function formatarSerieAnterior(serie: Pick<SerieAnterior, "cargaKg" | "reps"> | null | undefined): string {
  if (!serie) return "";
  if (serie.cargaKg > 0 && serie.reps > 0) return `${formatarKg(serie.cargaKg)} × ${serie.reps}`;
  if (serie.reps > 0) return `${serie.reps} reps`;
  if (serie.cargaKg > 0) return `${formatarKg(serie.cargaKg)} kg`;
  return "";
}
