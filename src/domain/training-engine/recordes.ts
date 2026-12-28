import type { HistoricoExercicioAnalise, SerieExecucaoRaw, TipoCarga } from "./types";
import { calcularSerie } from "./volume-engine";

export type TipoRecorde = "carga" | "e1rm";

export interface ReferenciaRecorde {
  cargaKg: number;
  e1rmKg: number | null;
}

export function referenciaDoHistorico(
  analise: Pick<HistoricoExercicioAnalise, "totalSessoes" | "prCargaKg" | "prE1rmKg"> | null | undefined,
): ReferenciaRecorde | null {
  if (!analise || !analise.totalSessoes || analise.totalSessoes < 1) return null;
  const cargaKg = Number(analise.prCargaKg) > 0 ? Number(analise.prCargaKg) : 0;
  const e1rmKg = analise.prE1rmKg !== null && Number(analise.prE1rmKg) > 0 ? Number(analise.prE1rmKg) : null;
  if (cargaKg <= 0 && e1rmKg === null) return null;
  return { cargaKg, e1rmKg };
}

export function recordesDoExercicio(
  series: SerieExecucaoRaw[],
  tipoCarga: TipoCarga,
  referenciaInicial: ReferenciaRecorde | null,
  pesoCorporalKg?: number | null,
): (TipoRecorde | null)[] {
  if (!referenciaInicial) return series.map(() => null);
  let melhorCarga = referenciaInicial.cargaKg;
  let melhorE1rm = referenciaInicial.e1rmKg;

  return series.map((serie) => {
    if (!serie || serie.concluida !== true) return null;
    const calculada = calcularSerie(serie, tipoCarga, pesoCorporalKg);
    if (calculada.ehAquecimento || calculada.reps <= 0) return null;

    let tipo: TipoRecorde | null = null;
    if (calculada.cargaInformadaKg > 0 && calculada.cargaInformadaKg > melhorCarga) {
      tipo = "carga";
    } else if (calculada.e1rmKg !== null && melhorE1rm !== null && calculada.e1rmKg > melhorE1rm) {
      tipo = "e1rm";
    }

    melhorCarga = Math.max(melhorCarga, calculada.cargaInformadaKg);
    if (calculada.e1rmKg !== null) {
      melhorE1rm = melhorE1rm === null ? calculada.e1rmKg : Math.max(melhorE1rm, calculada.e1rmKg);
    }
    return tipo;
  });
}
