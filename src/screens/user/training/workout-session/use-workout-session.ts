import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler } from "react-native";
import { isNativeVideoUrl } from "../../../../components/exercise/exercise-media-player";
import { mostrarToast } from "../../../../components/ui/toast";
import { analisarEvolucaoTreinos } from "../../../../domain/training-engine/analytics-engine";
import { ultimaExecucaoDoTreino } from "../../../../domain/training-engine/habito";
import {
  buscarExecucaoAnterior,
  chaveExercicio,
  formatarKg,
  formatarSerieAnterior,
} from "../../../../domain/training-engine/historico-exercicio";
import { recordesDoExercicio, referenciaDoHistorico, type TipoRecorde } from "../../../../domain/training-engine/recordes";
import type { HistoricoExercicioAnalise, SessaoTreinoRecord } from "../../../../domain/training-engine/types";
import {
  calcularResumoExercicio,
  incrementoPadraoPorTipo,
  inferirTipoCargaPorNome,
  normalizarTextoChave,
  parseCargaKg,
  parseFaixaRepsAlvo,
} from "../../../../domain/training-engine/volume-engine";
import {
  agendarFimDescanso,
  agendarTreinoEmAberto,
  cancelarFimDescanso,
  cancelarLembretesDaSessao,
  type DestinoSessao,
} from "../../../../services/notificacoes/lembretes-locais";
import { supabase } from "../../../../services/supabase";
import { listarExecucoesDoAluno, resolverEscopoAluno } from "../../../../services/treino/aluno-treinos-service";
import { usePreferenciasTreino } from "../../../../services/treino/preferencias-treino";
import {
  aplicarSeriesPendentes,
  contarSeries,
  contarSeriesSemCheck,
  useSessaoAtiva,
  type ExercicioSessao,
  type RascunhoSessao,
  type SerieSessao,
  type TecnicaSerieSessao,
} from "../../../../services/treino/sessao-ativa";
import { selecionarVersaoCurta } from "../../../../domain/training-engine/versao-curta";
import { prescricaoPadrao } from "../../../../domain/training-engine/rotinas-prontas";
import type { ExercicioCatalogo } from "../../../../services/treino/catalogo-exercicios";
import { salvarTreinoFinalizado } from "../../../../services/treino/finalizar-treino";
import {
  aplicarSessaoNaRotina,
  criarRotinaDaSessao,
  ehUuid,
  formatarFaixaReps,
  type ExercicioDaSessao,
} from "../../../../services/treino/rotinas-service";
import { tatil } from "../../../../utils/haptics";

export function valorSeguroInput(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "";
  const str = String(val);
  if (str === "NaN" || str === "undefined" || str === "null") return "";
  return str;
}

export function sanitizarRepsInput(val: string): string {
  return valorSeguroInput(val).replace(/[^0-9]/g, "").slice(0, 4);
}

export function sanitizarCargaInput(val: string): string {
  const bruto = valorSeguroInput(val).replace(/[^0-9.,]/g, "");
  let separadorUsado = false;
  let limpo = "";
  for (let i = 0; i < bruto.length; i += 1) {
    const ch = bruto[i];
    if (ch === "," || ch === ".") {
      if (separadorUsado) continue;
      separadorUsado = true;
      limpo += ",";
    } else {
      limpo += ch;
    }
  }
  return limpo.slice(0, 6);
}

const formatarCargaInput = (val?: number | string | null): string => {
  if (val === null || val === undefined || val === "") return "";
  const normalizado = sanitizarCargaInput(String(val)).replace(",", ".");
  if (!normalizado || normalizado === ".") return "";
  const num = Number(normalizado);
  if (!Number.isFinite(num) || num <= 0) return "";
  return formatarKg(num);
};

const TECNICAS_SESSAO: TecnicaSerieSessao[] = ["normal", "aquecimento", "drop_set", "falha"];

function tecnicaSegura(valor: unknown): TecnicaSerieSessao {
  return TECNICAS_SESSAO.includes(valor as TecnicaSerieSessao) ? (valor as TecnicaSerieSessao) : "normal";
}

function repsDoAlvo(alvo: string): string {
  const faixa = parseFaixaRepsAlvo(alvo);
  if (faixa) return String(faixa.min);
  return sanitizarRepsInput(alvo);
}

export function placeholderKg(ex: ExercicioSessao, indice: number): string {
  const serie = ex.series[indice];
  if (!serie) return "";
  if (serie.sugerido_kg) return serie.sugerido_kg;
  const anterior = ex.anteriores[indice];
  if (anterior && anterior.cargaKg > 0) return formatarKg(anterior.cargaKg);
  if (indice > 0) {
    const acima = ex.series[indice - 1];
    const valor = acima?.carga_feita || placeholderKg(ex, indice - 1);
    if (valor) return valor;
  }
  return serie.carga_alvo || "";
}

export function placeholderReps(ex: ExercicioSessao, indice: number): string {
  const serie = ex.series[indice];
  if (!serie) return "";
  if (serie.sugerido_reps) return serie.sugerido_reps;
  const anterior = ex.anteriores[indice];
  if (anterior && anterior.reps > 0) return String(anterior.reps);
  if (indice > 0) {
    const acima = ex.series[indice - 1];
    const valor = acima?.reps_feitas || placeholderReps(ex, indice - 1);
    if (valor) return valor;
  }
  return repsDoAlvo(serie.reps_alvo);
}

export function textoAnterior(ex: ExercicioSessao, indice: number): string {
  return formatarSerieAnterior(ex.anteriores[indice]);
}

function renumerar(series: SerieSessao[]): SerieSessao[] {
  return series.map((s, i) => ({ ...s, numero: i + 1 }));
}

function trocarExercicio(
  r: RascunhoSessao,
  exIndex: number,
  mudar: (ex: ExercicioSessao) => ExercicioSessao
): RascunhoSessao {
  return { ...r, exercicios: r.exercicios.map((ex, i) => (i === exIndex ? mudar(ex) : ex)) };
}

function trocarSerie(
  r: RascunhoSessao,
  exIndex: number,
  sIndex: number,
  mudar: (s: SerieSessao) => SerieSessao
): RascunhoSessao {
  return trocarExercicio(r, exIndex, (ex) => ({
    ...ex,
    series: ex.series.map((s, j) => (j === sIndex ? mudar(s) : s)),
  }));
}

function proximoExercicioPendente(exercicios: ExercicioSessao[], aPartirDe: number): number {
  const total = exercicios.length;
  for (let passo = 1; passo <= total; passo += 1) {
    const indice = (aPartirDe + passo) % total;
    if (exercicios[indice]?.series.some((s) => !s.concluida)) return indice;
  }
  return -1;
}

function destinoDe(r: RascunhoSessao): DestinoSessao {
  return { treinoId: r.treinoId, conexaoId: r.conexaoId };
}

interface DadosTreino {
  cid: string | null;
  pesoAluno: number | null;
  diaTreino: any;
  dicionario: any[];
  historicoSessoes: SessaoTreinoRecord[];
}

interface ContextoAluno {
  cid: string | null;
  pesoAluno: number | null;
  historicoSessoes: SessaoTreinoRecord[];
}

interface ContextoHistorico {
  historico: SessaoTreinoRecord[];
  mapaAnalise: Map<string, HistoricoExercicioAnalise>;
}

async function buscarContextoAluno(userId: string, conexaoParam: string | null): Promise<ContextoAluno> {
  let cid = conexaoParam;
  const [{ data: uData }, { data: con }] = await Promise.all([
    supabase.from("usuarios").select("peso").eq("id", userId).maybeSingle(),
    !cid
      ? supabase
          .from("conexoes")
          .select("id")
          .eq("usuario_id", userId)
          .in("status", ["aluno_ativo", "aguardando_assinatura", "pendente"])
          .order("criado_em", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const pesoAluno = uData?.peso ? Number(uData.peso) || null : null;
  if (!cid && con?.id) cid = con.id;
  const histRes = await listarExecucoesDoAluno(resolverEscopoAluno(userId, cid), {
    select:
      "id, conexao_id, treino_id, treino_nome, data_inicio, criado_em, volume_total_kg, tempo_total_segundos, esforco_rpe, sentiu_dor, origem, dados_execucao",
    limit: 25,
  });
  return {
    cid,
    pesoAluno,
    historicoSessoes: (Array.isArray(histRes.data) ? histRes.data : []) as SessaoTreinoRecord[],
  };
}

async function buscarDicionario(planejados: any[]): Promise<any[]> {
  const exerciseIds = planejados.map((pe: any) => pe.exercise_id).filter(Boolean);
  const globalIds = planejados.map((pe: any) => pe.global_exercise_id).filter(Boolean);
  const [exRes, globalRes] = await Promise.all([
    exerciseIds.length > 0 ? supabase.from("exercises").select("*").in("id", exerciseIds) : Promise.resolve({ data: [] }),
    globalIds.length > 0 ? supabase.from("global_exercises").select("*").in("id", globalIds) : Promise.resolve({ data: [] }),
  ]);
  return [...(Array.isArray(exRes.data) ? exRes.data : []), ...(Array.isArray(globalRes.data) ? globalRes.data : [])];
}

async function buscarDadosDoTreino(userId: string, treinoId: string, conexaoParam: string | null): Promise<DadosTreino> {
  const [contexto, { data: diaTreino, error: errDia }] = await Promise.all([
    buscarContextoAluno(userId, conexaoParam),
    supabase.from("workout_days").select("id, name, planned_exercises (*)").eq("id", treinoId).single(),
  ]);
  if (errDia || !diaTreino) throw errDia || new Error("Treino indisponível.");
  const planejados = Array.isArray(diaTreino.planned_exercises) ? diaTreino.planned_exercises.filter(Boolean) : [];
  return {
    cid: contexto.cid,
    pesoAluno: contexto.pesoAluno,
    diaTreino,
    dicionario: await buscarDicionario(planejados),
    historicoSessoes: contexto.historicoSessoes,
  };
}

async function buscarDadosDaRepeticao(userId: string, execucaoId: string, conexaoParam: string | null): Promise<DadosTreino> {
  const [contexto, { data: execucao, error }] = await Promise.all([
    buscarContextoAluno(userId, conexaoParam),
    supabase.from("treinos_execucoes").select("id, treino_nome, dados_execucao").eq("id", execucaoId).maybeSingle(),
  ]);
  if (error || !execucao) throw error || new Error("Não encontramos este treino no seu histórico.");
  const lista = Array.isArray(execucao.dados_execucao) ? execucao.dados_execucao.filter(Boolean) : [];
  const base = Date.now();
  const planejados = lista.map((ex: any, indice: number) => {
    const series = Array.isArray(ex.series) ? ex.series.filter(Boolean) : [];
    const referencia = series.find((serie: any) => serie?.tecnica !== "aquecimento") || series[0] || {};
    return {
      id: `rep-${base}-${indice}`,
      exercise_id: ex.exercise_id || null,
      global_exercise_id: ex.global_exercise_id || null,
      nome: ex.nome || "Exercício",
      grupo_muscular: ex.grupo_muscular || null,
      tipo_carga: ex.tipo_carga || null,
      sets: Math.max(1, series.length || 3),
      reps_target: referencia.reps_alvo || referencia.reps_feitas || "10",
      rest_seconds: Number(ex.descanso) > 0 ? Number(ex.descanso) : null,
      technique: ex.tecnica || null,
      custom_media_url: ex.imagem_url || null,
      public_note: null,
    };
  });
  return {
    cid: contexto.cid,
    pesoAluno: contexto.pesoAluno,
    diaTreino: { id: `livre-${base}`, name: execucao.treino_nome || "Treino", planned_exercises: planejados },
    dicionario: await buscarDicionario(planejados),
    historicoSessoes: contexto.historicoSessoes,
  };
}

function contextoDoHistorico(historicoSessoes: SessaoTreinoRecord[], pesoAluno: number | null): ContextoHistorico {
  const historico = historicoSessoes.filter(Boolean);
  const analiseGeral = analisarEvolucaoTreinos(historico, pesoAluno);
  const mapaAnalise = new Map<string, HistoricoExercicioAnalise>();
  (analiseGeral?.exercicios || []).forEach((item) => {
    (item.chavesAlternativas || [item.chaveNormalizada]).forEach((chave) => {
      if (!mapaAnalise.has(chave)) mapaAnalise.set(chave, item);
    });
    mapaAnalise.set(item.chaveNormalizada, item);
  });
  return { historico, mapaAnalise };
}

function montarExercicioSessao(
  ex: any,
  exIdx: number,
  dicionario: any[],
  contexto: ContextoHistorico,
  descansos: Record<string, number>
): ExercicioSessao {
  const { historico, mapaAnalise } = contexto;
  const lib = dicionario.find((d: any) => d && (d.id === ex.exercise_id || d.id === ex.global_exercise_id)) || {};
  const nome = lib.name || lib.nome || lib.title || ex.exercise_name || ex.name || ex.nome || ex.title || "Exercício";
  const analise = mapaAnalise.get(normalizarTextoChave(nome)) || null;
  const tipoCarga = ex.tipo_carga || inferirTipoCargaPorNome(nome);
  const mediaUrl = lib.gif_url || lib.video_url || lib.thumbnail_url || lib.media_url || lib.image_url || ex.custom_media_url || null;
  const thumbBruto = lib.thumbnail_url || lib.image_url || null;
  const thumbnailUrl =
    typeof thumbBruto === "string" && thumbBruto.trim() && !isNativeVideoUrl(thumbBruto) ? thumbBruto.trim() : null;

  const identidade = {
    global_exercise_id: ex.global_exercise_id || null,
    exercise_id: ex.exercise_id || null,
    nome,
  };
  const anterior = buscarExecucaoAnterior(historico, identidade);
  const chave = chaveExercicio(identidade);
  const descansoPlanejado = Number(ex.rest_seconds) > 0 ? Number(ex.rest_seconds) : 60;
  const descanso = descansos[chave] ?? descansoPlanejado;

  const faixa = parseFaixaRepsAlvo(ex.reps_target);
  const repsAlvo = valorSeguroInput(ex.reps_target) || (faixa ? String(faixa.min) : "10");
  const cargaAlvo = formatarCargaInput(ex.weight_target);
  const parsedSets = Number(ex.sets);
  const numSeries = Number.isFinite(parsedSets) && parsedSets > 0 ? Math.min(30, Math.floor(parsedSets)) : 3;
  const exId = String(ex.id ?? `ex-session-${exIdx}`);
  const tempoAlvo = ex.rest_seconds ? `${ex.rest_seconds}s` : ex.time_target ? String(ex.time_target) : "60s";

  const series: SerieSessao[] = Array.from({ length: numSeries }).map((_, sIdx) => ({
    id: `${exId}-serie-${sIdx + 1}`,
    numero: sIdx + 1,
    tecnica: tecnicaSegura(anterior?.series[sIdx]?.tecnica === "aquecimento" ? "aquecimento" : "normal"),
    tempo_alvo: tempoAlvo,
    reps_alvo: repsAlvo,
    carga_alvo: cargaAlvo,
    carga_feita: "",
    reps_feitas: "",
    concluida: false,
    concluida_em: null,
    sugerido_kg: "",
    sugerido_reps: "",
  }));

  return {
    id: exId,
    exercise_id: identidade.exercise_id,
    global_exercise_id: identidade.global_exercise_id,
    nome,
    grupo_muscular: lib.muscle_group || ex.grupo_muscular || "Geral",
    tipo_carga: tipoCarga,
    incremento_kg: incrementoPadraoPorTipo(tipoCarga),
    imagem_url: typeof mediaUrl === "string" ? mediaUrl.trim() : null,
    thumbnail_url: thumbnailUrl,
    descanso,
    tecnica: ex.technique || ex.tecnica || "Normal",
    observacao_personal: ex.public_note ? String(ex.public_note).trim() || null : null,
    observacao_anterior: anterior?.observacao ?? null,
    observacao_aluno: "",
    relato_dor: false,
    sugestao_aplicada: false,
    anteriores: (anterior?.series || []).map((s) => ({ cargaKg: s.cargaKg, reps: s.reps })),
    series,
    historicoAnalise: analise,
  };
}

function montarRascunho(userId: string, dados: DadosTreino, descansos: Record<string, number>): RascunhoSessao {
  const { cid, pesoAluno, diaTreino, dicionario, historicoSessoes } = dados;
  const contexto = contextoDoHistorico(historicoSessoes, pesoAluno);
  const historico = contexto.historico;
  const planejados = Array.isArray(diaTreino.planned_exercises) ? diaTreino.planned_exercises.filter(Boolean) : [];
  const ordenados = [...planejados].sort((a: any, b: any) => (Number(a.order_index) || 0) - (Number(b.order_index) || 0));
  const exercicios: ExercicioSessao[] = ordenados.map((ex: any, exIdx: number) =>
    montarExercicioSessao(ex, exIdx, dicionario, contexto, descansos)
  );

  const ultima = ultimaExecucaoDoTreino(historico, diaTreino.id, diaTreino.name);
  const volumeUltimaVez = Number(ultima?.volume_total_kg);
  const agora = Date.now();

  return {
    versao: 1,
    userId,
    treinoId: String(diaTreino.id),
    treinoNome: diaTreino.name || "Treino",
    conexaoId: cid,
    modoAutonomo: !cid,
    iniciadoEm: agora,
    ultimaAtividadeEm: agora,
    ultimaSerieEm: null,
    pesoCorporal: pesoAluno,
    sentiuDor: false,
    volumeUltimaVez: Number.isFinite(volumeUltimaVez) && volumeUltimaVez > 0 ? volumeUltimaVez : null,
    exercicioAberto: exercicios.length > 0 ? 0 : -1,
    descanso: null,
    exercicios,
    origem: "rotina",
    rotinaId: ehUuid(diaTreino.id) ? String(diaTreino.id) : null,
    estruturaAlterada: false,
  };
}

function aplicarVersaoCurta(r: RascunhoSessao): RascunhoSessao {
  const selecao = selecionarVersaoCurta(
    r.exercicios.map((ex) => ({ id: ex.id, nome: ex.nome, series: ex.series.length, descansoSeg: ex.descanso }))
  );
  const mantidos = new Set(selecao.mantidos);
  const exercicios = r.exercicios
    .filter((ex) => mantidos.has(ex.id))
    .map((ex) => ({ ...ex, series: ex.series.slice(0, selecao.seriesPorId[ex.id] ?? ex.series.length) }));
  if (exercicios.length === 0) return r;
  return { ...r, exercicios, versaoCurta: true, exercicioAberto: 0 };
}

async function montarRascunhoAvulso(
  userId: string,
  origem: "livre" | "repetir",
  execucaoId: string | null,
  conexaoParam: string | null,
  descansos: Record<string, number>
): Promise<RascunhoSessao> {
  if (origem === "repetir") {
    if (!execucaoId) throw new Error("Treino não encontrado.");
    const dados = await buscarDadosDaRepeticao(userId, execucaoId, conexaoParam);
    return { ...montarRascunho(userId, dados, descansos), origem: "repetir", rotinaId: null };
  }
  const contexto = await buscarContextoAluno(userId, conexaoParam);
  const dados: DadosTreino = {
    cid: contexto.cid,
    pesoAluno: contexto.pesoAluno,
    diaTreino: { id: `livre-${Date.now()}`, name: "Treino livre", planned_exercises: [] },
    dicionario: [],
    historicoSessoes: contexto.historicoSessoes,
  };
  return { ...montarRascunho(userId, dados, descansos), origem: "livre", rotinaId: null };
}

export function rotinaIdDe(r: RascunhoSessao): string | null {
  if (r.rotinaId !== undefined) return r.rotinaId && ehUuid(r.rotinaId) ? r.rotinaId : null;
  return ehUuid(r.treinoId) ? r.treinoId : null;
}

function exerciciosParaRotina(r: RascunhoSessao): ExercicioDaSessao[] {
  return r.exercicios
    .filter((ex) => !ex.fora_da_rotina)
    .map((ex) => ({
      id: ex.rotina_planejado_id || ex.id,
      exercise_id: ex.exercise_id,
      global_exercise_id: ex.global_exercise_id,
      nome: ex.nome,
      grupo_muscular: ex.grupo_muscular,
      imagem_url: ex.imagem_url,
      descanso: ex.descanso,
      observacao_personal: ex.observacao_personal,
      series: ex.series.map((serie) => ({ tecnica: serie.tecnica, reps_alvo: serie.reps_alvo })),
    }));
}

export type PerguntaFinal = "atualizar-rotina" | "salvar-rotina";

export type AcaoFinal = { tipo: "nenhuma" } | { tipo: "atualizar" } | { tipo: "criar"; nome: string };

function perguntaDeFinalizacao(r: RascunhoSessao): PerguntaFinal | null {
  if (!r.modoAutonomo) return null;
  const rotinaId = rotinaIdDe(r);
  if (!rotinaId) return r.exercicios.length > 0 ? "salvar-rotina" : null;
  if (r.estruturaAlterada && !r.versaoCurta) return "atualizar-rotina";
  return null;
}

function planejadoDoCatalogo(item: ExercicioCatalogo, indice: number) {
  const prescricao = prescricaoPadrao(item.nome, item.grupo);
  return {
    planejado: {
      id: `novo-${Date.now()}-${indice}`,
      exercise_id: null,
      global_exercise_id: item.id,
      sets: prescricao.series,
      reps_target: formatarFaixaReps(prescricao.repsMin, prescricao.repsMax),
      rest_seconds: prescricao.descansoSeg,
      public_note: null,
    },
    lib: { id: item.id, name: item.nome, muscle_group: item.grupo, gif_url: item.gifUrl },
  };
}

export type FaseSessao = "carregando" | "conflito" | "erro" | "pronto";

type ResultadoCarga = { fase: "pronto" } | { fase: "conflito"; conflito: RascunhoSessao };

export function useWorkoutSession(navigation: any, route: any) {
  const params = route?.params || {};
  const treinoIdParam: string | null = params.treinoId ? String(params.treinoId) : null;
  const conexaoParam: string | null = params.conexaoId && params.conexaoId !== "1" ? String(params.conexaoId) : null;
  const acaoInicial: string | null = typeof params.acao === "string" ? params.acao : null;
  const retomar = params.retomar === true;
  const origemParam: "livre" | "repetir" | null =
    params.origem === "livre" || params.origem === "repetir" ? params.origem : null;
  const execucaoIdParam: string | null = params.execucaoId ? String(params.execucaoId) : null;
  const versaoCurtaParam = params.versao === "30min";
  const fecharEmParam = Number(params.fecharEm);

  const rascunhoLoja = useSessaoAtiva((s) => s.rascunho);
  const [fase, setFase] = useState<FaseSessao>("carregando");
  const [erro, setErro] = useState<string | null>(null);
  const [conflito, setConflito] = useState<RascunhoSessao | null>(null);
  const [saidaVisivel, setSaidaVisivel] = useState(false);
  const [pendentesSemCheck, setPendentesSemCheck] = useState(0);
  const [dorAlvo, setDorAlvo] = useState<{ id: string; nome: string } | null>(null);
  const [perguntaFinal, setPerguntaFinal] = useState<PerguntaFinal | null>(null);
  const [salvandoFinal, setSalvandoFinal] = useState(false);
  const salvandoFinalRef = useRef(false);
  const fimRef = useRef<number | null>(null);
  const contextoRef = useRef<Promise<ContextoHistorico> | null>(null);

  const faseRef = useRef<FaseSessao>("carregando");
  const saidaLiberadaRef = useRef(false);
  const fimForcadoRef = useRef<number | null>(Number.isFinite(fecharEmParam) && fecharEmParam > 0 ? fecharEmParam : null);
  const acaoExecutadaRef = useRef(false);

  const mudarFase = useCallback((nova: FaseSessao) => {
    faseRef.current = nova;
    setFase(nova);
  }, []);

  const sessao = fase === "pronto" ? rascunhoLoja : null;

  const carregar = useCallback(
    async (ignorarConflito: boolean): Promise<ResultadoCarga> => {
      const loja = useSessaoAtiva.getState();
      await loja.hidratar();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sua sessão expirou. Entre novamente para treinar.");

      const existente = useSessaoAtiva.getState().rascunho;
      if (existente && existente.userId !== user.id) {
        await cancelarLembretesDaSessao();
        await useSessaoAtiva.getState().descartar();
      }

      const atual = useSessaoAtiva.getState().rascunho;
      const descansos = usePreferenciasTreino.getState().descansoPorExercicio;
      if (origemParam && !treinoIdParam) {
        if (atual && !ignorarConflito) return { fase: "conflito", conflito: atual };
        if (atual) {
          await cancelarLembretesDaSessao();
          await useSessaoAtiva.getState().descartar();
        }
        const avulso = await montarRascunhoAvulso(user.id, origemParam, execucaoIdParam, conexaoParam, descansos);
        useSessaoAtiva.getState().iniciar(avulso);
        return { fase: "pronto" };
      }
      const alvoId = treinoIdParam || atual?.treinoId || null;
      if (!alvoId) throw new Error("Treino não encontrado.");

      if (atual && atual.treinoId === alvoId) return { fase: "pronto" };
      if (retomar || !ehUuid(alvoId)) throw new Error("Este treino já foi finalizado ou descartado.");
      if (atual && !ignorarConflito) return { fase: "conflito", conflito: atual };
      if (atual) {
        await cancelarLembretesDaSessao();
        await useSessaoAtiva.getState().descartar();
      }

      const dados = await buscarDadosDoTreino(user.id, alvoId, conexaoParam);
      const completo = montarRascunho(user.id, dados, descansos);
      useSessaoAtiva.getState().iniciar(versaoCurtaParam ? aplicarVersaoCurta(completo) : completo);
      return { fase: "pronto" };
    },
    [conexaoParam, execucaoIdParam, origemParam, retomar, treinoIdParam, versaoCurtaParam]
  );

  const aplicarResultado = useCallback(
    (resultado: ResultadoCarga) => {
      if (resultado.fase === "conflito") {
        setConflito(resultado.conflito);
        mudarFase("conflito");
        return;
      }
      mudarFase("pronto");
    },
    [mudarFase]
  );

  const tratarErroCarregamento = useCallback(
    (err: any) => {
      console.log("Erro ao carregar execução:", err);
      setErro(err?.message && typeof err.message === "string" ? err.message : "Não foi possível carregar este treino.");
      mudarFase("erro");
    },
    [mudarFase]
  );

  useEffect(() => {
    let ativo = true;
    carregar(false)
      .then((resultado) => {
        if (ativo) aplicarResultado(resultado);
      })
      .catch((err) => {
        if (ativo) tratarErroCarregamento(err);
      });
    return () => {
      ativo = false;
    };
  }, [aplicarResultado, carregar, tratarErroCarregamento]);

  const recarregar = useCallback(
    (ignorarConflito: boolean) => {
      setErro(null);
      mudarFase("carregando");
      carregar(ignorarConflito).then(aplicarResultado).catch(tratarErroCarregamento);
    },
    [aplicarResultado, carregar, mudarFase, tratarErroCarregamento]
  );

  useEffect(() => {
    navigation.setOptions?.({ gestureEnabled: false });
  }, [navigation]);

  const sair = useCallback(() => {
    saidaLiberadaRef.current = true;
    setSaidaVisivel(false);
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    const autonomo = useSessaoAtiva.getState().rascunho?.modoAutonomo ?? !conexaoParam;
    navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: autonomo ? { modoAutonomo: true } : {} }] });
  }, [conexaoParam, navigation]);

  useEffect(() => {
    const remover = navigation.addListener("beforeRemove", (evento: any) => {
      if (saidaLiberadaRef.current || faseRef.current !== "pronto") return;
      if (!useSessaoAtiva.getState().rascunho) return;
      evento.preventDefault();
      setSaidaVisivel(true);
    });
    return remover;
  }, [navigation]);

  useEffect(() => {
    const assinatura = BackHandler.addEventListener("hardwareBackPress", () => {
      if (saidaLiberadaRef.current || faseRef.current !== "pronto") return false;
      setSaidaVisivel(true);
      return true;
    });
    return () => assinatura.remove();
  }, []);

  const atualizar = useCallback((transformar: (r: RascunhoSessao) => RascunhoSessao) => {
    useSessaoAtiva.getState().atualizar(transformar);
  }, []);

  const atualizarCampo = useCallback(
    (exIndex: number, sIndex: number, campo: "carga_feita" | "reps_feitas", valor: string) => {
      const limpo = campo === "reps_feitas" ? sanitizarRepsInput(valor) : sanitizarCargaInput(valor);
      atualizar((r) => trocarSerie(r, exIndex, sIndex, (s) => (s[campo] === limpo ? s : { ...s, [campo]: limpo })));
    },
    [atualizar]
  );

  const ajustarCarga = useCallback(
    (exIndex: number, sIndex: number, delta: number) => {
      const r = useSessaoAtiva.getState().rascunho;
      const ex = r?.exercicios[exIndex];
      const serie = ex?.series[sIndex];
      if (!ex || !serie) return;
      const base = parseCargaKg(serie.carga_feita) || parseCargaKg(placeholderKg(ex, sIndex)) || 0;
      const novo = Math.max(0, Math.round((base + delta) * 100) / 100);
      tatil.selecao();
      atualizar((atual) => trocarSerie(atual, exIndex, sIndex, (s) => ({ ...s, carga_feita: formatarKg(novo) })));
    },
    [atualizar]
  );

  const alternarSerie = useCallback(
    (exIndex: number, sIndex: number) => {
      const r = useSessaoAtiva.getState().rascunho;
      const ex = r?.exercicios[exIndex];
      const serie = ex?.series[sIndex];
      if (!r || !ex || !serie) return;

      if (serie.concluida) {
        tatil.selecao();
        atualizar((atual) => trocarSerie(atual, exIndex, sIndex, (s) => ({ ...s, concluida: false, concluida_em: null })));
        return;
      }

      const carga = sanitizarCargaInput(serie.carga_feita || placeholderKg(ex, sIndex));
      const reps = sanitizarRepsInput(serie.reps_feitas || placeholderReps(ex, sIndex));
      if (!reps) {
        tatil.aviso();
        mostrarToast({ message: "Informe as repetições desta série.", tone: "aviso" });
        return;
      }

      const agora = Date.now();
      const exNovo: ExercicioSessao = {
        ...ex,
        series: ex.series.map((s, j) =>
          j === sIndex ? { ...s, carga_feita: carga, reps_feitas: reps, concluida: true, concluida_em: agora } : s
        ),
      };
      const exerciciosNovos = r.exercicios.map((item, i) => (i === exIndex ? exNovo : item));
      const recorde = recordesDoExercicio(
        exNovo.series,
        exNovo.tipo_carga,
        referenciaDoHistorico(exNovo.historicoAnalise),
        r.pesoCorporal
      )[sIndex];
      const exercicioCompleto = exNovo.series.every((s) => s.concluida);
      const treinoCompleto = exerciciosNovos.every((item) => item.series.every((s) => s.concluida));
      const proximoAberto = exercicioCompleto ? proximoExercicioPendente(exerciciosNovos, exIndex) : exIndex;
      const chave = chaveExercicio(exNovo);
      const descanso = treinoCompleto
        ? null
        : {
            exercicioId: exNovo.id,
            nomeExercicio: exNovo.nome,
            chaveExercicio: chave,
            fimEm: agora + exNovo.descanso * 1000,
            duracaoBase: exNovo.descanso,
            duracaoAtual: exNovo.descanso,
          };

      atualizar((atual) => ({
        ...atual,
        exercicios: exerciciosNovos,
        ultimaSerieEm: agora,
        exercicioAberto: proximoAberto,
        descanso,
      }));

      if (recorde) {
        tatil.sucesso();
        mostrarToast({
          message:
            recorde === "carga"
              ? `Novo recorde: ${carga} kg em ${exNovo.nome}`
              : `Recorde de força estimada em ${exNovo.nome}`,
          tone: "pr",
        });
      } else if (exercicioCompleto) {
        tatil.sucesso();
      } else {
        tatil.leve();
      }
      if (treinoCompleto && !recorde) {
        mostrarToast({ message: "Todas as séries feitas. Toque em Finalizar para salvar.", tone: "sucesso" });
      }

      agendarTreinoEmAberto(agora, r.treinoNome, destinoDe(r));
      if (descanso) {
        agendarFimDescanso(descanso.fimEm, descanso.nomeExercicio, destinoDe(r));
      } else {
        cancelarFimDescanso();
      }
    },
    [atualizar]
  );

  const definirTecnica = useCallback(
    (exIndex: number, sIndex: number, tecnica: TecnicaSerieSessao) => {
      tatil.selecao();
      atualizar((r) => trocarSerie(r, exIndex, sIndex, (s) => ({ ...s, tecnica })));
    },
    [atualizar]
  );

  const restaurarSerie = useCallback(
    (exIndex: number, sIndex: number, serie: SerieSessao) => {
      atualizar((r) =>
        trocarExercicio(r, exIndex, (ex) => {
          if (ex.series.some((s) => s.id === serie.id)) return ex;
          const lista = [...ex.series];
          lista.splice(Math.min(sIndex, lista.length), 0, serie);
          return { ...ex, series: renumerar(lista) };
        })
      );
    },
    [atualizar]
  );

  const removerSerie = useCallback(
    (exIndex: number, sIndex: number) => {
      const ex = useSessaoAtiva.getState().rascunho?.exercicios[exIndex];
      const removida = ex?.series[sIndex];
      if (!ex || !removida) return;
      if (ex.series.length <= 1) {
        tatil.aviso();
        mostrarToast({ message: "O exercício precisa de pelo menos 1 série.", tone: "aviso" });
        return;
      }
      tatil.medio();
      atualizar((r) =>
        trocarExercicio(r, exIndex, (item) => ({ ...item, series: renumerar(item.series.filter((_, j) => j !== sIndex)) }))
      );
      mostrarToast({
        message: `Série ${removida.numero} removida`,
        tone: "neutral",
        actionLabel: "Desfazer",
        onAction: () => restaurarSerie(exIndex, sIndex, removida),
      });
    },
    [atualizar, restaurarSerie]
  );

  const adicionarSerie = useCallback(
    (exIndex: number) => {
      tatil.leve();
      atualizar((r) =>
        trocarExercicio(r, exIndex, (ex) => {
          const ultima = ex.series[ex.series.length - 1];
          const nova: SerieSessao = {
            id: `${ex.id}-serie-${Date.now()}`,
            numero: ex.series.length + 1,
            tecnica: "normal",
            tempo_alvo: ultima?.tempo_alvo || `${ex.descanso}s`,
            reps_alvo: ultima?.reps_alvo || "",
            carga_alvo: ultima?.carga_alvo || "",
            carga_feita: "",
            reps_feitas: "",
            concluida: false,
            concluida_em: null,
            sugerido_kg: ultima?.sugerido_kg || "",
            sugerido_reps: ultima?.sugerido_reps || "",
          };
          return { ...ex, series: [...ex.series, nova] };
        })
      );
    },
    [atualizar]
  );

  const alternarSugestao = useCallback(
    (exIndex: number) => {
      const ex = useSessaoAtiva.getState().rascunho?.exercicios[exIndex];
      const sugestao = ex?.historicoAnalise?.sugestaoProximaSessao;
      if (!ex || !sugestao?.disponivel) return;
      tatil.selecao();
      const aplicar = !ex.sugestao_aplicada;
      const kg = aplicar && sugestao.cargaSugeridaKg ? formatarKg(sugestao.cargaSugeridaKg) : "";
      const reps = aplicar && sugestao.repsSugeridas ? String(Math.round(sugestao.repsSugeridas)) : "";
      atualizar((r) =>
        trocarExercicio(r, exIndex, (item) => ({
          ...item,
          sugestao_aplicada: aplicar,
          series: item.series.map((s) => (s.concluida ? s : { ...s, sugerido_kg: kg, sugerido_reps: reps })),
        }))
      );
    },
    [atualizar]
  );

  const atualizarObservacao = useCallback(
    (exIndex: number, valor: string) => {
      atualizar((r) => trocarExercicio(r, exIndex, (ex) => ({ ...ex, observacao_aluno: valorSeguroInput(valor) })));
    },
    [atualizar]
  );

  const repetirNotaAnterior = useCallback(
    (exIndex: number) => {
      tatil.selecao();
      atualizar((r) =>
        trocarExercicio(r, exIndex, (ex) => ({ ...ex, observacao_aluno: ex.observacao_anterior || ex.observacao_aluno }))
      );
    },
    [atualizar]
  );

  const alternarExercicio = useCallback(
    (exIndex: number) => {
      atualizar((r) => ({ ...r, exercicioAberto: r.exercicioAberto === exIndex ? -1 : exIndex }));
    },
    [atualizar]
  );

  const ajustarDescanso = useCallback(
    (deltaSegundos: number) => {
      const r = useSessaoAtiva.getState().rascunho;
      if (!r?.descanso) return;
      tatil.selecao();
      const agora = Date.now();
      const fimEm = r.descanso.fimEm + deltaSegundos * 1000;
      if (fimEm <= agora + 1000) {
        atualizar((atual) => ({ ...atual, descanso: null }));
        cancelarFimDescanso();
        return;
      }
      const descanso = {
        ...r.descanso,
        fimEm,
        duracaoAtual: Math.max(5, r.descanso.duracaoAtual + deltaSegundos),
      };
      atualizar((atual) => ({ ...atual, descanso }));
      agendarFimDescanso(fimEm, descanso.nomeExercicio, destinoDe(r));
    },
    [atualizar]
  );

  const pularDescanso = useCallback(() => {
    tatil.leve();
    atualizar((r) => ({ ...r, descanso: null }));
    cancelarFimDescanso();
  }, [atualizar]);

  const terminarDescanso = useCallback(
    (fimEm: number) => {
      atualizar((r) => (r.descanso && r.descanso.fimEm === fimEm ? { ...r, descanso: null } : r));
      cancelarFimDescanso();
    },
    [atualizar]
  );

  const salvarDescansoComoPadrao = useCallback(() => {
    const r = useSessaoAtiva.getState().rascunho;
    const descanso = r?.descanso;
    if (!r || !descanso) return;
    const segundos = Math.max(15, Math.min(600, Math.round(descanso.duracaoAtual)));
    usePreferenciasTreino.getState().salvarDescansoPadrao(descanso.chaveExercicio, segundos);
    tatil.sucesso();
    atualizar((atual) => ({
      ...atual,
      descanso: atual.descanso ? { ...atual.descanso, duracaoBase: segundos } : null,
      exercicios: atual.exercicios.map((ex) => (ex.id === descanso.exercicioId ? { ...ex, descanso: segundos } : ex)),
    }));
    const minutos = Math.floor(segundos / 60);
    const resto = String(segundos % 60).padStart(2, "0");
    mostrarToast({ message: `Descanso de ${minutos}:${resto} salvo para ${descanso.nomeExercicio}`, tone: "sucesso" });
  }, [atualizar]);

  const gravarFinalizacao = useCallback(
    async (acao: AcaoFinal) => {
      const atual = useSessaoAtiva.getState().rascunho;
      if (!atual || salvandoFinalRef.current) return;
      salvandoFinalRef.current = true;
      setSalvandoFinal(true);
      const fim = fimRef.current ?? Date.now();
      let rotinaId = rotinaIdDe(atual);
      if (acao.tipo === "atualizar" && rotinaId) {
        try {
          await aplicarSessaoNaRotina(atual.userId, rotinaId, exerciciosParaRotina(atual));
          useSessaoAtiva.getState().atualizar((r) => ({ ...r, estruturaAlterada: false }));
          mostrarToast({ message: "Rotina atualizada para as próximas vezes", tone: "sucesso" });
        } catch {
          mostrarToast({ message: "Não deu para atualizar a rotina agora. O treino será salvo.", tone: "aviso" });
        }
      }
      if (acao.tipo === "criar" && acao.nome.trim()) {
        try {
          const criadaId = await criarRotinaDaSessao(atual.userId, acao.nome, exerciciosParaRotina(atual));
          rotinaId = criadaId;
          const nome = acao.nome.trim();
          useSessaoAtiva.getState().atualizar((r) => ({
            ...r,
            rotinaId: criadaId,
            origem: "rotina",
            estruturaAlterada: false,
            treinoNome: nome,
          }));
          mostrarToast({ message: `Rotina "${nome}" salva`, tone: "sucesso" });
        } catch {
          mostrarToast({ message: "Não deu para criar a rotina agora. O treino será salvo.", tone: "aviso" });
        }
      }
      const rascunhoFinal = useSessaoAtiva.getState().rascunho || atual;
      const res = await salvarTreinoFinalizado(rascunhoFinal, fim, rotinaId);
      if (!res.ok) {
        salvandoFinalRef.current = false;
        setSalvandoFinal(false);
        setPerguntaFinal(null);
        tatil.erro();
        mostrarToast({ message: "Sem conexão para salvar. Seu treino continua aqui, tente de novo.", tone: "destrutivo" });
        return;
      }
      await cancelarLembretesDaSessao();
      await useSessaoAtiva.getState().descartar();
      saidaLiberadaRef.current = true;
      setPerguntaFinal(null);
      navigation.replace("WorkoutCompletion", { resumo: res.resumo });
    },
    [navigation]
  );

  const responderPergunta = useCallback((acao: AcaoFinal) => gravarFinalizacao(acao), [gravarFinalizacao]);

  const fecharPergunta = useCallback(() => {
    if (salvandoFinalRef.current) return;
    setPerguntaFinal(null);
  }, []);

  const obterContexto = useCallback((): Promise<ContextoHistorico> => {
    const r = useSessaoAtiva.getState().rascunho;
    if (!r) return Promise.resolve(contextoDoHistorico([], null));
    if (!contextoRef.current) {
      contextoRef.current = buscarContextoAluno(r.userId, r.conexaoId)
        .then((c) => contextoDoHistorico(c.historicoSessoes, r.pesoCorporal))
        .catch(() => {
          contextoRef.current = null;
          return contextoDoHistorico([], null);
        });
    }
    return contextoRef.current;
  }, []);

  const adicionarExercicios = useCallback(
    async (itens: ExercicioCatalogo[]) => {
      if (itens.length === 0) return;
      const contexto = await obterContexto();
      const descansos = usePreferenciasTreino.getState().descansoPorExercicio;
      const novos = itens.map((item, indice) => {
        const { planejado, lib } = planejadoDoCatalogo(item, indice);
        return montarExercicioSessao(planejado, indice, [lib], contexto, descansos);
      });
      tatil.sucesso();
      atualizar((r) => {
        const abertoAtual = r.exercicios[r.exercicioAberto];
        const manterAberto = Boolean(abertoAtual?.series.some((serie) => !serie.concluida));
        return {
          ...r,
          exercicios: [...r.exercicios, ...novos],
          estruturaAlterada: true,
          exercicioAberto: manterAberto ? r.exercicioAberto : r.exercicios.length,
        };
      });
    },
    [atualizar, obterContexto]
  );

  const removerExercicio = useCallback(
    (exIndex: number) => {
      const r = useSessaoAtiva.getState().rascunho;
      const alvo = r?.exercicios[exIndex];
      if (!r || !alvo) return;
      tatil.medio();
      if (r.descanso?.exercicioId === alvo.id) cancelarFimDescanso();
      atualizar((atual) => ({
        ...atual,
        exercicios: atual.exercicios.filter((ex) => ex.id !== alvo.id),
        estruturaAlterada: true,
        exercicioAberto: -1,
        descanso: atual.descanso?.exercicioId === alvo.id ? null : atual.descanso,
      }));
      mostrarToast({
        message: `${alvo.nome} saiu do treino`,
        tone: "neutral",
        actionLabel: "Desfazer",
        onAction: () =>
          atualizar((atual) => {
            if (atual.exercicios.some((ex) => ex.id === alvo.id)) return atual;
            const lista = [...atual.exercicios];
            lista.splice(Math.min(exIndex, lista.length), 0, alvo);
            return { ...atual, exercicios: lista };
          }),
      });
    },
    [atualizar]
  );

  const substituirExercicio = useCallback(
    async (exIndex: number, item: ExercicioCatalogo) => {
      const r = useSessaoAtiva.getState().rascunho;
      const alvo = r?.exercicios[exIndex];
      if (!r || !alvo) return;
      const contexto = await obterContexto();
      const descansos = usePreferenciasTreino.getState().descansoPorExercicio;
      const feitas = alvo.series.filter((serie) => serie.concluida).length;
      const pendentes = alvo.series.length - feitas;
      const { planejado, lib } = planejadoDoCatalogo(item, 0);
      const repsAlvo = alvo.series.find((serie) => !serie.concluida)?.reps_alvo || alvo.series[0]?.reps_alvo;
      const montado = montarExercicioSessao(
        {
          ...planejado,
          id: feitas > 0 ? `${alvo.id}-troca-${Date.now()}` : alvo.id,
          sets: Math.max(1, feitas > 0 ? pendentes : alvo.series.length),
          reps_target: repsAlvo || planejado.reps_target,
          rest_seconds: alvo.descanso,
        },
        exIndex,
        [lib],
        contexto,
        descansos
      );
      const substituto: ExercicioSessao = {
        ...montado,
        substituido_de: alvo.substituido_de || alvo.nome,
        rotina_planejado_id: alvo.rotina_planejado_id ?? alvo.id,
      };
      tatil.sucesso();
      if (r.descanso?.exercicioId === alvo.id) cancelarFimDescanso();
      atualizar((atual) => {
        const indice = atual.exercicios.findIndex((ex) => ex.id === alvo.id);
        if (indice < 0) return atual;
        const lista = [...atual.exercicios];
        if (feitas > 0) {
          lista[indice] = {
            ...lista[indice],
            series: renumerar(lista[indice].series.filter((serie) => serie.concluida)),
            fora_da_rotina: true,
          };
          lista.splice(indice + 1, 0, substituto);
        } else {
          lista[indice] = substituto;
        }
        return {
          ...atual,
          exercicios: lista,
          estruturaAlterada: true,
          exercicioAberto: feitas > 0 ? indice + 1 : indice,
          descanso: atual.descanso?.exercicioId === alvo.id ? null : atual.descanso,
        };
      });
      mostrarToast({ message: `Trocado por ${item.nome}`, tone: "sucesso" });
    },
    [atualizar, obterContexto]
  );

  const concluir = useCallback(
    async (marcarPendentes: boolean) => {
      const loja = useSessaoAtiva.getState();
      if (!loja.rascunho) return;
      setPendentesSemCheck(0);
      const fim = fimForcadoRef.current ?? Date.now();
      loja.atualizar((r) => ({ ...(marcarPendentes ? aplicarSeriesPendentes(r, fim) : r), descanso: null }));
      const atual = useSessaoAtiva.getState().rascunho;
      if (!atual) return;
      if (contarSeries(atual).feitas === 0) {
        tatil.aviso();
        mostrarToast({ message: "Marque ao menos 1 série com ✓ para salvar o treino.", tone: "aviso" });
        return;
      }
      await useSessaoAtiva.getState().salvarAgora();
      cancelarFimDescanso();
      fimRef.current = fim;
      const pergunta = perguntaDeFinalizacao(atual);
      if (pergunta) {
        tatil.leve();
        setPerguntaFinal(pergunta);
        return;
      }
      await gravarFinalizacao({ tipo: "nenhuma" });
    },
    [gravarFinalizacao]
  );

  const pedirFinalizacao = useCallback(() => {
    const r = useSessaoAtiva.getState().rascunho;
    if (!r) return;
    const pendentes = contarSeriesSemCheck(r);
    if (pendentes > 0) {
      tatil.aviso();
      setPendentesSemCheck(pendentes);
      return;
    }
    concluir(false);
  }, [concluir]);

  useEffect(() => {
    if (fase !== "pronto" || acaoExecutadaRef.current || acaoInicial !== "finalizar") return;
    acaoExecutadaRef.current = true;
    const t = setTimeout(pedirFinalizacao, 350);
    return () => clearTimeout(t);
  }, [acaoInicial, fase, pedirFinalizacao]);

  const descartarTreino = useCallback(async () => {
    tatil.aviso();
    await cancelarLembretesDaSessao();
    await useSessaoAtiva.getState().descartar();
    sair();
  }, [sair]);

  const sairMantendoAberto = useCallback(async () => {
    await useSessaoAtiva.getState().salvarAgora();
    sair();
  }, [sair]);

  const continuarConflito = useCallback(() => {
    if (!conflito) return;
    saidaLiberadaRef.current = true;
    navigation.replace("WorkoutSession", { treinoId: conflito.treinoId, conexaoId: conflito.conexaoId, retomar: true });
  }, [conflito, navigation]);

  const descartarConflito = useCallback(() => {
    setConflito(null);
    recarregar(true);
  }, [recarregar]);

  const abrirDor = useCallback((exId: string, exNome: string) => setDorAlvo({ id: exId, nome: exNome }), []);
  const fecharDor = useCallback(() => setDorAlvo(null), []);
  const registrarDor = useCallback(() => {
    const alvo = dorAlvo;
    if (!alvo) return;
    atualizar((r) => ({
      ...r,
      sentiuDor: true,
      exercicios: r.exercicios.map((ex) => (ex.id === alvo.id ? { ...ex, relato_dor: true } : ex)),
    }));
  }, [atualizar, dorAlvo]);

  const volumes = useMemo(() => {
    const lista = sessao?.exercicios || [];
    const porExercicio: Record<string, number> = {};
    let total = 0;
    lista.forEach((ex) => {
      const volume = calcularResumoExercicio(ex, sessao?.pesoCorporal ?? null).volumeTotalKg;
      const seguro = Number.isFinite(volume) ? volume : 0;
      porExercicio[ex.id] = Math.round(seguro);
      total += seguro;
    });
    return { total: Math.round(total), porExercicio };
  }, [sessao?.exercicios, sessao?.pesoCorporal]);

  const recordes = useMemo(() => {
    const mapa: Record<string, (TipoRecorde | null)[]> = {};
    (sessao?.exercicios || []).forEach((ex) => {
      mapa[ex.id] = recordesDoExercicio(
        ex.series,
        ex.tipo_carga,
        referenciaDoHistorico(ex.historicoAnalise),
        sessao?.pesoCorporal ?? null
      );
    });
    return mapa;
  }, [sessao?.exercicios, sessao?.pesoCorporal]);

  const contagem = useMemo(() => contarSeries(sessao), [sessao]);

  return {
    fase,
    erro,
    conflito,
    sessao,
    volumes,
    recordes,
    contagem,
    saidaVisivel,
    pendentesSemCheck,
    dorAlvo,
    abrirSaida: () => setSaidaVisivel(true),
    fecharSaida: () => setSaidaVisivel(false),
    fecharPendentes: () => setPendentesSemCheck(0),
    tentarNovamente: () => recarregar(false),
    sair,
    atualizarCampo,
    ajustarCarga,
    alternarSerie,
    definirTecnica,
    removerSerie,
    adicionarSerie,
    alternarSugestao,
    atualizarObservacao,
    repetirNotaAnterior,
    alternarExercicio,
    ajustarDescanso,
    pularDescanso,
    terminarDescanso,
    salvarDescansoComoPadrao,
    pedirFinalizacao,
    concluir,
    descartarTreino,
    sairMantendoAberto,
    continuarConflito,
    descartarConflito,
    abrirDor,
    fecharDor,
    registrarDor,
    perguntaFinal,
    salvandoFinal,
    responderPergunta,
    fecharPergunta,
    adicionarExercicios,
    removerExercicio,
    substituirExercicio,
  };
}
