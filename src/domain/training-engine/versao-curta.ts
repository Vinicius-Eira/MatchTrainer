import { ehExercicioComposto } from "./grupos-musculares";

export interface ItemVersaoCurta {
  id: string;
  nome: string;
  series: number;
  descansoSeg: number;
}

export interface ResultadoVersaoCurta {
  mantidos: string[];
  seriesPorId: Record<string, number>;
  minutosEstimados: number;
  minutosOriginais: number;
}

const SEGUNDOS_EXECUCAO = 45;
const SEGUNDOS_TRANSICAO = 60;
const MAX_SERIES_CURTA = 3;

function segundosDoItem(series: number, descansoSeg: number): number {
  const descanso = Math.max(30, Math.min(240, descansoSeg || 60));
  return SEGUNDOS_TRANSICAO + series * SEGUNDOS_EXECUCAO + Math.max(0, series - 1) * descanso;
}

export function minutosEstimados(itens: ItemVersaoCurta[]): number {
  const total = itens.reduce((acc, item) => acc + segundosDoItem(Math.max(1, item.series), item.descansoSeg), 0);
  return Math.round(total / 60);
}

export function selecionarVersaoCurta(itens: ItemVersaoCurta[], limiteMin = 30): ResultadoVersaoCurta {
  const limiteSeg = limiteMin * 60;
  const ordenados = [
    ...itens.filter((item) => ehExercicioComposto(item.nome)),
    ...itens.filter((item) => !ehExercicioComposto(item.nome)),
  ];
  const mantidos = new Set<string>();
  const seriesPorId: Record<string, number> = {};
  let total = 0;

  ordenados.forEach((item) => {
    const series = Math.max(1, Math.min(MAX_SERIES_CURTA, item.series));
    const custo = segundosDoItem(series, item.descansoSeg);
    if (mantidos.size === 0 || total + custo <= limiteSeg) {
      mantidos.add(item.id);
      seriesPorId[item.id] = series;
      total += custo;
    }
  });

  return {
    mantidos: itens.filter((item) => mantidos.has(item.id)).map((item) => item.id),
    seriesPorId,
    minutosEstimados: Math.round(total / 60),
    minutosOriginais: minutosEstimados(itens),
  };
}
