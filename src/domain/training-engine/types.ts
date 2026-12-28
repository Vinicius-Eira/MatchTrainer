export type TipoCarga = "barra_maquina" | "halter_por_lado" | "unilateral" | "peso_corporal";

export type UnidadeCarga = "kg" | "lb";

export type OrigemTreino = "app" | "registro_rapido" | "csv" | "webhook" | "healthkit" | "health_connect";

export type TendenciaStatus = "evoluindo" | "mantendo" | "regredindo" | "dados_insuficientes";

export type TecnicaSerie = "normal" | "aquecimento" | "drop_set" | "rest_pause" | "bi_set" | "falha";

export interface SerieExecucaoRaw {
  id?: string;
  numero: number;
  concluida?: boolean;
  reps_alvo?: string | number | null;
  carga_alvo?: string | number | null;
  tempo_alvo?: string | number | null;
  carga_feita?: string | number | null;
  reps_feitas?: string | number | null;
  unidade?: UnidadeCarga;
  rpe?: number | null;
  rir?: number | null;
  tecnica?: TecnicaSerie;
}

export interface ExercicioExecucaoRaw {
  id?: string;
  exercise_id?: string | null;
  global_exercise_id?: string | null;
  nome: string;
  grupo_muscular?: string | null;
  tipo_carga?: TipoCarga | null;
  incremento_kg?: number | null;
  descanso?: number | null;
  relato_dor?: boolean;
  observacao_aluno?: string | null;
  observacao_personal?: string | null;
  series?: SerieExecucaoRaw[];
}

export interface SessaoTreinoRecord {
  id: string;
  conexao_id?: string | null;
  treino_id?: string | null;
  treino_nome?: string | null;
  data_inicio?: string | null;
  data_fim?: string | null;
  criado_em?: string | null;
  volume_total_kg?: number | null;
  tempo_total_segundos?: number | null;
  esforco_rpe?: number | null;
  sentiu_dor?: boolean | null;
  observacao_geral?: string | null;
  origem?: OrigemTreino | string | null;
  external_id?: string | null;
  dados_execucao?: ExercicioExecucaoRaw[] | string | null;
}

export interface SerieCalculada {
  numero: number;
  cargaInformadaKg: number;
  cargaEfetivaKg: number;
  reps: number;
  repsPrecisao: "exata" | "faixa_estimada";
  volumeKg: number;
  e1rmKg: number | null;
  rpe: number | null;
  rir: number | null;
  tecnica: TecnicaSerie;
  ehAquecimento: boolean;
}

export interface ResumoExercicioSessao {
  chaveNormalizada: string;
  exercicioId: string | null;
  globalExerciseId?: string | null;
  exerciseId?: string | null;
  nome: string;
  grupoMuscular: string;
  tipoCarga: TipoCarga;
  incrementoKg: number;
  relatoDor: boolean;
  seriesValidas: SerieCalculada[];
  totalSeriesValidas: number;
  totalReps: number;
  volumeTotalKg: number;
  maiorCargaKg: number;
  cargaMediaKg: number;
  melhorE1rmKg: number | null;
  rpeMedio: number | null;
  rirMedio: number | null;
  faixaRepsAlvo: { min: number; max: number } | null;
  usaFaixaEstimada: boolean;
}

export interface ResumoGrupoMuscularSessao {
  grupoMuscular: string;
  volumeTotalKg: number;
  seriesValidas: number;
  totalReps: number;
  exerciciosCount: number;
}

export interface ResumoSessaoCalculado {
  sessaoId: string;
  dataIso: string;
  dataMs: number;
  origem: string;
  sentiuDor: boolean;
  esforcoRpe: number | null;
  duracaoSegundos: number;
  volumeTotalKg: number;
  totalSeriesValidas: number;
  totalReps: number;
  exercicios: ResumoExercicioSessao[];
  grupos: ResumoGrupoMuscularSessao[];
}

export interface SugestaoProgressaoCarga {
  disponivel: boolean;
  acao: "aumentar_carga" | "aumentar_reps" | "manter" | "reduzir_carga" | "ajustar_faixa" | "sem_historico";
  cargaSugeridaKg: number | null;
  repsSugeridas: number | null;
  incrementoAplicadoKg: number;
  e1rmReferenciaKg: number | null;
  referenciaIsoVolumeKg: number | null;
  alertaIsoVolume: string | null;
  confianca: "alta" | "media" | "baixa";
  tituloCurto: string;
  explicacao: string;
}

export interface PontoPeriodoVolume {
  chavePeriodo: string;
  label: string;
  volumeTotalKg: number;
  seriesValidas: number;
  sessoesCount: number;
}

export interface EvolucaoGrupoMuscular {
  grupoMuscular: string;
  volumePeriodoAtualKg: number;
  volumePeriodoAnteriorKg: number;
  variacaoPercentual: number | null;
  seriesPeriodoAtual: number;
  tendencia: TendenciaStatus;
  tendenciaLabel: string;
  cor: string;
  historicoSemanal: PontoPeriodoVolume[];
}

export interface PontoHistoricoExercicio {
  sessaoId: string;
  dataIso: string;
  labelData: string;
  maiorCargaKg: number;
  volumeTotalKg: number;
  totalReps: number;
  totalSeries: number;
  melhorE1rmKg: number | null;
  rpeMedio: number | null;
  rirMedio: number | null;
  relatoDor: boolean;
}

export interface HistoricoExercicioAnalise {
  chaveNormalizada: string;
  chavesAlternativas?: string[];
  nome: string;
  grupoMuscular: string;
  tipoCarga: TipoCarga;
  incrementoKg: number;
  totalSessoes: number;
  prCargaKg: number;
  prVolumeSessaoKg: number;
  prE1rmKg: number | null;
  ultimaCargaKg: number;
  ultimoVolumeKg: number;
  variacaoVolumePct: number | null;
  variacaoCargaPct: number | null;
  tendencia: TendenciaStatus;
  tendenciaLabel: string;
  cor: string;
  pontos: PontoHistoricoExercicio[];
  sugestaoProximaSessao: SugestaoProgressaoCarga;
}