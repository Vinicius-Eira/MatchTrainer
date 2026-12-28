interface DiaRodizioBase {
  id: string | number;
  name?: string | null;
  order_index?: number | null;
  planned_exercises?: unknown[] | null;
}

interface SemanaRodizio<D extends DiaRodizioBase> {
  name?: string | null;
  start_date?: string | null;
  workout_days?: D[] | null;
}

export interface ItemRodizio<D extends DiaRodizioBase> {
  dia: D;
  nomeSemana: string;
}

function ehDescansoExplicito(dia: DiaRodizioBase): boolean {
  const nome = String(dia.name || "").toLowerCase().trim();
  const qtdExercicios = Array.isArray(dia.planned_exercises) ? dia.planned_exercises.length : 0;
  const nomeDeDescanso = nome.includes("descanso") || nome.includes("day off") || nome.includes("folga");
  return nomeDeDescanso && qtdExercicios === 0;
}

function compararSemanas<D extends DiaRodizioBase>(a: SemanaRodizio<D>, b: SemanaRodizio<D>): number {
  if (a.start_date && b.start_date) {
    return new Date(a.start_date).getTime() - new Date(b.start_date).getTime();
  }
  return String(a.name || "").localeCompare(String(b.name || ""), undefined, { numeric: true, sensitivity: "base" });
}

export function sequenciaDoRodizio<D extends DiaRodizioBase>(semanas: SemanaRodizio<D>[]): ItemRodizio<D>[] {
  return [...semanas].sort(compararSemanas).flatMap((semana) =>
    [...(semana.workout_days || [])]
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
      .filter((dia) => !ehDescansoExplicito(dia))
      .map((dia) => ({ dia, nomeSemana: semana.name || "Semana 1" })),
  );
}

export function proximoTreinoDoRodizio<D extends DiaRodizioBase>(
  semanas: SemanaRodizio<D>[],
  treinoIdsRecentesPrimeiro: (string | number | null | undefined)[],
): ItemRodizio<D> | null {
  const sequencia = sequenciaDoRodizio(semanas);

  if (sequencia.length === 0) return null;

  const posicaoPorId = new Map(sequencia.map((item, indice) => [String(item.dia.id), indice]));
  const ultimoFeito = treinoIdsRecentesPrimeiro.find(
    (id) => id !== null && id !== undefined && posicaoPorId.has(String(id)),
  );

  if (ultimoFeito === null || ultimoFeito === undefined) return sequencia[0];

  const indiceUltimo = posicaoPorId.get(String(ultimoFeito)) ?? -1;
  return sequencia[(indiceUltimo + 1) % sequencia.length];
}
