import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import type { HistoricoExercicioAnalise, TipoCarga } from "../../domain/training-engine/types";

export const CHAVE_SESSAO_ATIVA = "@matchtrainer:sessao-ativa";
export const LIMITE_RESGATE_MS = 3 * 60 * 60 * 1000;

const ATRASO_GRAVACAO_MS = 400;

export type TecnicaSerieSessao = "normal" | "aquecimento" | "drop_set" | "falha";

export interface SerieSessao {
  id: string;
  numero: number;
  tecnica: TecnicaSerieSessao;
  tempo_alvo: string;
  reps_alvo: string;
  carga_alvo: string;
  carga_feita: string;
  reps_feitas: string;
  concluida: boolean;
  concluida_em: number | null;
  sugerido_kg: string;
  sugerido_reps: string;
}

export interface ExercicioSessao {
  id: string;
  exercise_id: string | null;
  global_exercise_id: string | null;
  nome: string;
  grupo_muscular: string;
  tipo_carga: TipoCarga;
  incremento_kg: number;
  imagem_url: string | null;
  thumbnail_url: string | null;
  descanso: number;
  tecnica: string;
  observacao_personal: string | null;
  observacao_anterior: string | null;
  observacao_aluno: string;
  relato_dor: boolean;
  sugestao_aplicada: boolean;
  anteriores: { cargaKg: number; reps: number }[];
  series: SerieSessao[];
  historicoAnalise: HistoricoExercicioAnalise | null;
  substituido_de?: string | null;
  rotina_planejado_id?: string | null;
  fora_da_rotina?: boolean;
}

export type OrigemSessao = "rotina" | "livre" | "repetir";

export interface DescansoAtivo {
  exercicioId: string;
  nomeExercicio: string;
  chaveExercicio: string;
  fimEm: number;
  duracaoBase: number;
  duracaoAtual: number;
}

export interface RascunhoSessao {
  versao: 1;
  userId: string;
  treinoId: string;
  treinoNome: string;
  conexaoId: string | null;
  modoAutonomo: boolean;
  iniciadoEm: number;
  ultimaAtividadeEm: number;
  ultimaSerieEm: number | null;
  pesoCorporal: number | null;
  sentiuDor: boolean;
  volumeUltimaVez: number | null;
  exercicioAberto: number;
  descanso: DescansoAtivo | null;
  exercicios: ExercicioSessao[];
  origem?: OrigemSessao;
  rotinaId?: string | null;
  estruturaAlterada?: boolean;
  versaoCurta?: boolean;
}

interface SessaoAtivaState {
  hidratado: boolean;
  rascunho: RascunhoSessao | null;
  hidratar: () => Promise<void>;
  iniciar: (rascunho: RascunhoSessao) => void;
  atualizar: (transformar: (rascunho: RascunhoSessao) => RascunhoSessao) => void;
  descartar: () => Promise<void>;
  salvarAgora: () => Promise<void>;
}

let timerGravacao: ReturnType<typeof setTimeout> | null = null;
let hidratacao: Promise<void> | null = null;

async function gravar(rascunho: RascunhoSessao | null) {
  try {
    if (rascunho) {
      await AsyncStorage.setItem(CHAVE_SESSAO_ATIVA, JSON.stringify(rascunho));
    } else {
      await AsyncStorage.removeItem(CHAVE_SESSAO_ATIVA);
    }
  } catch {
    return;
  }
}

function cancelarGravacaoPendente() {
  if (timerGravacao) {
    clearTimeout(timerGravacao);
    timerGravacao = null;
  }
}

function rascunhoValido(valor: unknown): valor is RascunhoSessao {
  const r = valor as RascunhoSessao | null;
  return (
    Boolean(r) &&
    r?.versao === 1 &&
    typeof r.userId === "string" &&
    typeof r.treinoId === "string" &&
    Array.isArray(r.exercicios) &&
    Number.isFinite(r.iniciadoEm)
  );
}

export const useSessaoAtiva = create<SessaoAtivaState>((set, get) => {
  const agendarGravacao = () => {
    cancelarGravacaoPendente();
    timerGravacao = setTimeout(() => {
      timerGravacao = null;
      gravar(get().rascunho);
    }, ATRASO_GRAVACAO_MS);
  };

  return {
    hidratado: false,
    rascunho: null,
    hidratar: () => {
      if (!hidratacao) {
        hidratacao = AsyncStorage.getItem(CHAVE_SESSAO_ATIVA)
          .then((bruto) => {
            if (get().rascunho || !bruto) return;
            const lido: unknown = JSON.parse(bruto);
            if (rascunhoValido(lido)) set({ rascunho: lido });
          })
          .catch(() => undefined)
          .finally(() => set({ hidratado: true }));
      }
      return hidratacao;
    },
    iniciar: (rascunho) => {
      set({ rascunho });
      agendarGravacao();
    },
    atualizar: (transformar) => {
      const atual = get().rascunho;
      if (!atual) return;
      set({ rascunho: { ...transformar(atual), ultimaAtividadeEm: Date.now() } });
      agendarGravacao();
    },
    descartar: async () => {
      cancelarGravacaoPendente();
      set({ rascunho: null });
      await gravar(null);
    },
    salvarAgora: async () => {
      cancelarGravacaoPendente();
      await gravar(get().rascunho);
    },
  };
});

export function serieTemValorDigitado(serie: SerieSessao): boolean {
  return String(serie.carga_feita || "").trim() !== "" || String(serie.reps_feitas || "").trim() !== "";
}

export function contarSeries(rascunho: RascunhoSessao | null): { feitas: number; total: number } {
  if (!rascunho) return { feitas: 0, total: 0 };
  return rascunho.exercicios.reduce(
    (acc, ex) => ({
      feitas: acc.feitas + ex.series.filter((s) => s.concluida).length,
      total: acc.total + ex.series.length,
    }),
    { feitas: 0, total: 0 }
  );
}

export function contarSeriesSemCheck(rascunho: RascunhoSessao | null): number {
  if (!rascunho) return 0;
  return rascunho.exercicios.reduce(
    (acc, ex) => acc + ex.series.filter((s) => !s.concluida && serieTemValorDigitado(s)).length,
    0
  );
}

export function nomeDoExercicioAtual(rascunho: RascunhoSessao | null): string | null {
  if (!rascunho) return null;
  const aberto = rascunho.exercicios[rascunho.exercicioAberto];
  if (aberto && aberto.series.some((s) => !s.concluida)) return aberto.nome;
  const pendente = rascunho.exercicios.find((ex) => ex.series.some((s) => !s.concluida));
  return pendente ? pendente.nome : null;
}

export function sessaoEstaParada(rascunho: RascunhoSessao, agora: number = Date.now()): boolean {
  const referencia = rascunho.ultimaSerieEm ?? rascunho.iniciadoEm;
  return agora - referencia >= LIMITE_RESGATE_MS;
}

export interface ParametrosConclusao {
  tempoTotal: number;
  conexaoId: string | null;
  treinoId: string;
  treinoNome: string;
  exercicios: Record<string, unknown>[];
  pesoCorporalAluno: number | null;
  dataInicio: string;
  dataFim: string;
  sentiuDor: boolean;
}

export function aplicarSeriesPendentes(rascunho: RascunhoSessao, agora: number = Date.now()): RascunhoSessao {
  return {
    ...rascunho,
    exercicios: rascunho.exercicios.map((ex) => ({
      ...ex,
      series: ex.series.map((s) =>
        !s.concluida && serieTemValorDigitado(s) ? { ...s, concluida: true, concluida_em: s.concluida_em ?? agora } : s
      ),
    })),
  };
}

export function montarParametrosConclusao(rascunho: RascunhoSessao, fimEm: number): ParametrosConclusao {
  const fimSeguro = Math.max(rascunho.iniciadoEm, fimEm);
  return {
    tempoTotal: Math.max(0, Math.floor((fimSeguro - rascunho.iniciadoEm) / 1000)),
    conexaoId: rascunho.conexaoId,
    treinoId: rascunho.treinoId,
    treinoNome: rascunho.treinoNome,
    pesoCorporalAluno: rascunho.pesoCorporal,
    dataInicio: new Date(rascunho.iniciadoEm).toISOString(),
    dataFim: new Date(fimSeguro).toISOString(),
    sentiuDor: rascunho.sentiuDor,
    exercicios: rascunho.exercicios.map((ex) => ({
      id: ex.id,
      exercise_id: ex.exercise_id,
      global_exercise_id: ex.global_exercise_id,
      nome: ex.nome,
      grupo_muscular: ex.grupo_muscular,
      tipo_carga: ex.tipo_carga,
      incremento_kg: ex.incremento_kg,
      imagem_url: ex.imagem_url,
      descanso: ex.descanso,
      tecnica: ex.tecnica,
      observacao_personal: ex.observacao_personal,
      observacao_aluno: ex.observacao_aluno,
      relato_dor: ex.relato_dor,
      ...(ex.substituido_de ? { substituido_de: ex.substituido_de } : {}),
      series: ex.series.map((s) => ({
        id: s.id,
        numero: s.numero,
        tecnica: s.tecnica,
        tempo_alvo: s.tempo_alvo,
        reps_alvo: s.reps_alvo,
        carga_alvo: s.carga_alvo,
        carga_feita: s.carga_feita,
        reps_feitas: s.reps_feitas,
        concluida: s.concluida,
      })),
    })),
  };
}
