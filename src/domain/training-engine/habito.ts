export interface ExecucaoHabito {
  treino_id?: string | number | null;
  treino_nome?: string | null;
  data_inicio?: string | null;
  criado_em?: string | null;
  tempo_total_segundos?: number | null;
  volume_total_kg?: number | null;
}

export type TomInsight = "sucesso" | "aviso" | "info" | "pr";

export interface InsightHabito {
  id: string;
  texto: string;
  tom: TomInsight;
}

export interface ResumoHabito {
  meta: number;
  feitosNaSemana: number;
  diasDaSemana: boolean[];
  indiceHoje: number;
  sequenciaSemanas: number;
  semanaBatida: boolean;
  treinouHoje: boolean;
  diasDesdeUltimo: number | null;
  duracaoMediaMin: number | null;
}

const DIA_MS = 24 * 60 * 60 * 1000;

export function metaSemanalPorFrequencia(frequencia?: string | null): number {
  switch (String(frequencia || "").trim()) {
    case "1-2":
      return 2;
    case "3-4":
      return 3;
    case "5-6":
      return 5;
    case "7":
      return 6;
    default:
      return 3;
  }
}

export function dataDaExecucao(execucao: ExecucaoHabito): Date | null {
  const iso = execucao.data_inicio || execucao.criado_em;
  if (!iso) return null;
  const data = new Date(iso);
  return Number.isFinite(data.getTime()) ? data : null;
}

export function inicioDaSemana(referencia: Date): Date {
  const data = new Date(referencia);
  data.setHours(0, 0, 0, 0);
  data.setDate(data.getDate() - ((data.getDay() + 6) % 7));
  return data;
}

function somarDias(data: Date, dias: number): Date {
  const nova = new Date(data);
  nova.setDate(nova.getDate() + dias);
  return nova;
}

function ordenarRecentesPrimeiro(execucoes: ExecucaoHabito[]): ExecucaoHabito[] {
  return [...execucoes]
    .filter((item) => dataDaExecucao(item) !== null)
    .sort((a, b) => (dataDaExecucao(b)?.getTime() ?? 0) - (dataDaExecucao(a)?.getTime() ?? 0));
}

export function diasTreinadosNaSemana(execucoes: ExecucaoHabito[], inicio: Date): boolean[] {
  const fim = somarDias(inicio, 7).getTime();
  const dias = Array.from({ length: 7 }, () => false);
  execucoes.forEach((execucao) => {
    const data = dataDaExecucao(execucao);
    if (!data) return;
    const ms = data.getTime();
    if (ms < inicio.getTime() || ms >= fim) return;
    dias[(data.getDay() + 6) % 7] = true;
  });
  return dias;
}

function contarDiasDistintos(execucoes: ExecucaoHabito[], inicio: Date): number {
  return diasTreinadosNaSemana(execucoes, inicio).filter(Boolean).length;
}

export function sequenciaSemanal(
  execucoes: ExecucaoHabito[],
  meta: number,
  referencia: Date = new Date(),
): { semanas: number; semanaAtualBatida: boolean } {
  const metaSegura = Math.max(1, Math.round(meta));
  const inicioAtual = inicioDaSemana(referencia);
  const semanaAtualBatida = contarDiasDistintos(execucoes, inicioAtual) >= metaSegura;
  let semanas = semanaAtualBatida ? 1 : 0;
  for (let k = 1; k <= 104; k += 1) {
    const inicio = somarDias(inicioAtual, -7 * k);
    if (contarDiasDistintos(execucoes, inicio) < metaSegura) break;
    semanas += 1;
  }
  return { semanas, semanaAtualBatida };
}

export function duracaoMediaMinutos(execucoes: ExecucaoHabito[], limite = 10): number | null {
  const validas = ordenarRecentesPrimeiro(execucoes)
    .map((item) => Number(item.tempo_total_segundos))
    .filter((segundos) => Number.isFinite(segundos) && segundos >= 600 && segundos <= 4 * 3600)
    .slice(0, limite);
  if (validas.length < 2) return null;
  const media = validas.reduce((acc, valor) => acc + valor, 0) / validas.length;
  return Math.max(10, Math.round(media / 60));
}

export function horarioHabitual(execucoes: ExecucaoHabito[]): { hora: number; minuto: number } | null {
  const minutos = ordenarRecentesPrimeiro(execucoes)
    .slice(0, 10)
    .map((item) => {
      const data = dataDaExecucao(item) as Date;
      return data.getHours() * 60 + data.getMinutes();
    })
    .sort((a, b) => a - b);
  if (minutos.length < 3) return null;
  const meio = Math.floor(minutos.length / 2);
  const mediana = minutos.length % 2 === 0 ? (minutos[meio - 1] + minutos[meio]) / 2 : minutos[meio];
  const arredondado = Math.round(mediana / 5) * 5;
  const limitado = Math.min(arredondado, 23 * 60 + 55);
  return { hora: Math.floor(limitado / 60), minuto: limitado % 60 };
}

export function diasDesdeUltimoTreino(execucoes: ExecucaoHabito[], referencia: Date = new Date()): number | null {
  const ultima = ordenarRecentesPrimeiro(execucoes)[0];
  const data = ultima ? dataDaExecucao(ultima) : null;
  if (!data) return null;
  const hoje = new Date(referencia);
  hoje.setHours(0, 0, 0, 0);
  const dia = new Date(data);
  dia.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((hoje.getTime() - dia.getTime()) / DIA_MS));
}

export function ultimaExecucaoDoTreino(
  execucoes: ExecucaoHabito[],
  treinoId?: string | number | null,
  treinoNome?: string | null,
): ExecucaoHabito | null {
  const nomeAlvo = String(treinoNome || "").trim().toLowerCase();
  return (
    ordenarRecentesPrimeiro(execucoes).find((item) => {
      if (treinoId !== null && treinoId !== undefined && item.treino_id !== null && item.treino_id !== undefined) {
        if (String(item.treino_id) === String(treinoId)) return true;
      }
      return nomeAlvo !== "" && String(item.treino_nome || "").trim().toLowerCase() === nomeAlvo;
    }) || null
  );
}

export function resumirHabito(
  execucoes: ExecucaoHabito[],
  frequencia?: string | null,
  referencia: Date = new Date(),
): ResumoHabito {
  const meta = metaSemanalPorFrequencia(frequencia);
  const inicio = inicioDaSemana(referencia);
  const diasDaSemana = diasTreinadosNaSemana(execucoes, inicio);
  const indiceHoje = (referencia.getDay() + 6) % 7;
  const { semanas, semanaAtualBatida } = sequenciaSemanal(execucoes, meta, referencia);
  return {
    meta,
    feitosNaSemana: diasDaSemana.filter(Boolean).length,
    diasDaSemana,
    indiceHoje,
    sequenciaSemanas: semanas,
    semanaBatida: semanaAtualBatida,
    treinouHoje: diasDaSemana[indiceHoje],
    diasDesdeUltimo: diasDesdeUltimoTreino(execucoes, referencia),
    duracaoMediaMin: duracaoMediaMinutos(execucoes),
  };
}

function formatarVolume(valor: number): string {
  return Math.round(valor).toLocaleString("pt-BR");
}

export function insightDoDia(
  resumo: ResumoHabito,
  execucoes: ExecucaoHabito[],
  proximoTreino?: { id?: string | number | null; nome?: string | null } | null,
): InsightHabito | null {
  if (resumo.treinouHoje) {
    return { id: "treinou_hoje", tom: "sucesso", texto: "Treino de hoje feito. Descanso também faz parte do plano." };
  }
  if (resumo.semanaBatida) {
    return { id: "meta_batida", tom: "sucesso", texto: "Meta da semana batida. Daqui pra frente é bônus." };
  }
  const faltam = Math.max(0, resumo.meta - resumo.feitosNaSemana);
  const diasRestantes = 7 - resumo.indiceHoje;
  if (faltam > 0 && faltam >= diasRestantes) {
    const sufixo =
      resumo.sequenciaSemanas > 0
        ? ` para manter a sequência de ${resumo.sequenciaSemanas} ${resumo.sequenciaSemanas === 1 ? "semana" : "semanas"}`
        : " para bater a meta";
    const treinos = faltam === 1 ? "1 treino" : `${faltam} treinos`;
    const dias = diasRestantes === 1 ? "resta 1 dia" : `restam ${diasRestantes} dias`;
    return { id: "meta_em_risco", tom: "aviso", texto: `Falta${faltam === 1 ? "" : "m"} ${treinos} e ${dias}${sufixo}.` };
  }
  if (resumo.diasDesdeUltimo !== null && resumo.diasDesdeUltimo >= 4) {
    return {
      id: "sumido",
      tom: "info",
      texto: `Faz ${resumo.diasDesdeUltimo} dias desde o último treino. Um treino curto já conta.`,
    };
  }
  if (proximoTreino) {
    const ultima = ultimaExecucaoDoTreino(execucoes, proximoTreino.id, proximoTreino.nome);
    const volume = Number(ultima?.volume_total_kg);
    if (ultima && Number.isFinite(volume) && volume > 0) {
      return {
        id: "corrida",
        tom: "pr",
        texto: `Última vez no ${proximoTreino.nome || "treino"}: ${formatarVolume(volume)} kg. Hoje dá pra superar.`,
      };
    }
  }
  if (execucoes.length === 0) {
    return { id: "primeiro", tom: "info", texto: "O primeiro treino é o que mais conta. Bora começar?" };
  }
  return null;
}
