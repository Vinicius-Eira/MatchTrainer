import { prescricaoPadrao, type RotinaPronta } from "../../domain/training-engine/rotinas-prontas";
import { normalizarTextoChave, parseFaixaRepsAlvo } from "../../domain/training-engine/volume-engine";
import { supabase } from "../supabase";
import type { ExercicioCatalogo } from "./catalogo-exercicios";

export interface ExercicioRotina {
  chave: string;
  id: string | null;
  exerciseId: string | null;
  globalExerciseId: string | null;
  nome: string;
  grupo: string;
  equipamento: string | null;
  gifUrl: string | null;
  series: number;
  repsMin: number;
  repsMax: number;
  descansoSeg: number;
  nota: string;
  biset: string | null;
}

export interface Rotina {
  id: string;
  programaId: string;
  semanaId: string | null;
  semanaNome: string | null;
  nome: string;
  ordem: number;
  exercicios: ExercicioRotina[];
}

export interface ProgramaAutonomo {
  id: string;
  nome: string;
  semanas: { id: string; nome: string }[];
  rotinas: Rotina[];
}

export interface RascunhoRotina {
  id: string | null;
  nome: string;
  exercicios: ExercicioRotina[];
}

export interface ExercicioDaSessao {
  id: string;
  exercise_id: string | null;
  global_exercise_id: string | null;
  nome: string;
  grupo_muscular: string;
  imagem_url: string | null;
  descanso: number;
  observacao_personal: string | null;
  series: { tecnica: string; reps_alvo: string }[];
}

const SELECT_PLANEJADO =
  "*, global_exercises ( id, name, muscle_group, equipment, gif_url ), exercises ( id, name, muscle_group, equipment, gif_url, thumbnail_url )";
const SELECT_DIA = `id, name, order_index, week_id, planned_exercises ( ${SELECT_PLANEJADO} )`;
const SELECT_PROGRAMA = `id, name, created_at, training_weeks ( id, name, created_at, workout_days ( ${SELECT_DIA} ) ), workout_days ( ${SELECT_DIA} )`;
const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REGEX_NOME_NA_NOTA = /^\[([^\]]+)\]\s*(.*)$/s;

let ordemSuportada: boolean | null = null;

export function ehUuid(valor: unknown): valor is string {
  return typeof valor === "string" && REGEX_UUID.test(valor);
}

export function novaChaveLocal(): string {
  return `nova-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatarFaixaReps(min: number, max: number): string {
  return min === max ? String(min) : `${min}-${max}`;
}

function detectarOrdem(linhas: any[]) {
  if (linhas.length === 0) return;
  ordemSuportada = linhas.some((linha) => linha && Object.prototype.hasOwnProperty.call(linha, "order_index"));
}

function ordenarPlanejados(linhas: any[]): any[] {
  const validas = linhas.filter(Boolean);
  detectarOrdem(validas);
  const todasComOrdem = validas.length > 0 && validas.every((linha) => Number.isFinite(Number(linha.order_index)) && linha.order_index !== null);
  if (!todasComOrdem) return validas;
  return [...validas].sort((a, b) => Number(a.order_index) - Number(b.order_index));
}

export function paraExercicioRotina(linha: any): ExercicioRotina {
  const lib = linha?.global_exercises || linha?.exercises || null;
  const notaBruta = typeof linha?.public_note === "string" ? linha.public_note : "";
  let nome = lib?.name ? String(lib.name) : "";
  let nota = notaBruta;
  if (!lib) {
    const achado = REGEX_NOME_NA_NOTA.exec(notaBruta.trim());
    if (achado) {
      nome = achado[1].trim();
      nota = achado[2].trim();
    }
  }
  const faixa = parseFaixaRepsAlvo(linha?.reps_target);
  const series = Number(linha?.sets);
  const descanso = Number(linha?.rest_seconds);
  return {
    chave: String(linha?.id || novaChaveLocal()),
    id: linha?.id ? String(linha.id) : null,
    exerciseId: linha?.exercise_id ? String(linha.exercise_id) : null,
    globalExerciseId: linha?.global_exercise_id ? String(linha.global_exercise_id) : null,
    nome: nome || "Exercício",
    grupo: String(lib?.muscle_group || "Geral"),
    equipamento: lib?.equipment ? String(lib.equipment) : null,
    gifUrl: lib?.gif_url || lib?.thumbnail_url || linha?.custom_media_url || null,
    series: Number.isFinite(series) && series > 0 ? Math.min(20, Math.floor(series)) : 3,
    repsMin: faixa?.min ?? 10,
    repsMax: faixa?.max ?? faixa?.min ?? 10,
    descansoSeg: Number.isFinite(descanso) && descanso > 0 ? descanso : 60,
    nota: nota || "",
    biset: linha?.group_code ? String(linha.group_code) : null,
  };
}

export function exercicioDoCatalogo(item: ExercicioCatalogo): ExercicioRotina {
  const prescricao = prescricaoPadrao(item.nome, item.grupo);
  return {
    chave: novaChaveLocal(),
    id: null,
    exerciseId: null,
    globalExerciseId: item.id,
    nome: item.nome,
    grupo: item.grupo,
    equipamento: item.equipamento,
    gifUrl: item.gifUrl,
    series: prescricao.series,
    repsMin: prescricao.repsMin,
    repsMax: prescricao.repsMax,
    descansoSeg: prescricao.descansoSeg,
    nota: "",
    biset: null,
  };
}

function paraRotina(dia: any, programaId: string, semana: { id: string; nome: string } | null, ordem: number): Rotina {
  const planejados = ordenarPlanejados(Array.isArray(dia?.planned_exercises) ? dia.planned_exercises : []);
  return {
    id: String(dia.id),
    programaId,
    semanaId: semana?.id ?? (dia.week_id ? String(dia.week_id) : null),
    semanaNome: semana?.nome ?? null,
    nome: String(dia.name || "Rotina"),
    ordem,
    exercicios: planejados.map(paraExercicioRotina),
  };
}

export async function carregarProgramaAutonomo(userId: string): Promise<ProgramaAutonomo | null> {
  const { data, error } = await supabase
    .from("training_programs")
    .select(SELECT_PROGRAMA)
    .eq("user_id", userId)
    .is("personal_id", null)
    .eq("is_active", true)
    .or("is_template.is.null,is_template.eq.false")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const programa: any = data;
  const semanas = (Array.isArray(programa.training_weeks) ? programa.training_weeks : [])
    .filter(Boolean)
    .sort((a: any, b: any) => String(a.created_at || "").localeCompare(String(b.created_at || "")));
  const vistos = new Set<string>();
  const rotinas: Rotina[] = [];
  semanas.forEach((semana: any) => {
    const dias = (Array.isArray(semana.workout_days) ? semana.workout_days : [])
      .filter(Boolean)
      .sort((a: any, b: any) => (Number(a.order_index) || 0) - (Number(b.order_index) || 0));
    dias.forEach((dia: any) => {
      if (vistos.has(String(dia.id))) return;
      vistos.add(String(dia.id));
      rotinas.push(paraRotina(dia, programa.id, { id: String(semana.id), nome: String(semana.name || "Semana") }, rotinas.length));
    });
  });
  (Array.isArray(programa.workout_days) ? programa.workout_days : [])
    .filter(Boolean)
    .sort((a: any, b: any) => (Number(a.order_index) || 0) - (Number(b.order_index) || 0))
    .forEach((dia: any) => {
      if (vistos.has(String(dia.id))) return;
      vistos.add(String(dia.id));
      rotinas.push(paraRotina(dia, programa.id, null, rotinas.length));
    });
  return {
    id: String(programa.id),
    nome: String(programa.name || "Minhas rotinas"),
    semanas: semanas.map((semana: any) => ({ id: String(semana.id), nome: String(semana.name || "Semana") })),
    rotinas,
  };
}

export async function buscarRotina(diaId: string): Promise<Rotina | null> {
  const { data, error } = await supabase.from("workout_days").select(`program_id, ${SELECT_DIA}`).eq("id", diaId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return paraRotina(data, String((data as any).program_id), null, 0);
}

async function garantirDestino(userId: string): Promise<{ programaId: string; semanaId: string | null; proximaOrdem: number }> {
  const programa = await carregarProgramaAutonomo(userId);
  if (programa) {
    const semanaId = programa.semanas[0]?.id ?? null;
    if (semanaId || programa.rotinas.length > 0) {
      return { programaId: programa.id, semanaId, proximaOrdem: programa.rotinas.length };
    }
    const { data: semana, error } = await supabase
      .from("training_weeks")
      .insert({ program_id: programa.id, name: "Rotinas" })
      .select("id")
      .single();
    if (error) throw error;
    return { programaId: programa.id, semanaId: String(semana.id), proximaOrdem: 0 };
  }
  const { data: novo, error: erroPrograma } = await supabase
    .from("training_programs")
    .insert({ name: "Minhas rotinas", objective: "", is_active: true, is_template: false, user_id: userId, personal_id: null, student_id: null })
    .select("id")
    .single();
  if (erroPrograma) throw erroPrograma;
  const { data: semana, error: erroSemana } = await supabase
    .from("training_weeks")
    .insert({ program_id: novo.id, name: "Rotinas" })
    .select("id")
    .single();
  if (erroSemana) throw erroSemana;
  return { programaId: String(novo.id), semanaId: String(semana.id), proximaOrdem: 0 };
}

function linhaPlanejada(ex: ExercicioRotina) {
  const nota = ex.nota.trim();
  const semIdentidade = !ex.exerciseId && !ex.globalExerciseId;
  return {
    exercise_id: ex.exerciseId,
    global_exercise_id: ex.exerciseId ? null : ex.globalExerciseId,
    sets: Math.max(1, Math.min(20, Math.round(ex.series))),
    reps_target: formatarFaixaReps(Math.min(ex.repsMin, ex.repsMax), Math.max(ex.repsMin, ex.repsMax)),
    rest_seconds: Math.max(0, Math.round(ex.descansoSeg)),
    public_note: semIdentidade ? `[${ex.nome}] ${nota}`.trim() : nota || null,
    group_code: ex.biset || null,
  };
}

function erroDeColunaDeOrdem(error: any): boolean {
  const texto = `${error?.message || ""} ${error?.details || ""} ${error?.hint || ""}`;
  return texto.includes("order_index");
}

async function gravarComOrdem<T>(executar: (comOrdem: boolean) => PromiseLike<{ error: any; data?: T }>) {
  const comOrdem = ordemSuportada !== false;
  const resultado = await executar(comOrdem);
  if (resultado.error && comOrdem && erroDeColunaDeOrdem(resultado.error)) {
    ordemSuportada = false;
    const nova = await executar(false);
    if (nova.error) throw nova.error;
    return nova;
  }
  if (resultado.error) throw resultado.error;
  return resultado;
}

export async function salvarRotina(userId: string, rascunho: RascunhoRotina): Promise<string> {
  const nome = rascunho.nome.trim() || "Nova rotina";
  let diaId = rascunho.id;
  let existentes: string[] = [];

  if (diaId) {
    const { error } = await supabase.from("workout_days").update({ name: nome }).eq("id", diaId);
    if (error) throw error;
    const { data, error: erroLista } = await supabase.from("planned_exercises").select("*").eq("workout_day_id", diaId);
    if (erroLista) throw erroLista;
    detectarOrdem(data || []);
    existentes = (data || []).map((linha: any) => String(linha.id));
  } else {
    const destino = await garantirDestino(userId);
    const { data, error } = await supabase
      .from("workout_days")
      .insert({ program_id: destino.programaId, week_id: destino.semanaId, name: nome, order_index: destino.proximaOrdem })
      .select("id")
      .single();
    if (error) throw error;
    diaId = String(data.id);
  }

  const mantidos = new Set(rascunho.exercicios.map((ex) => ex.id).filter((id): id is string => Boolean(id)));
  const remover = existentes.filter((id) => !mantidos.has(id));
  if (remover.length > 0) {
    const { error } = await supabase.from("planned_exercises").delete().in("id", remover);
    if (error) throw error;
  }

  const novos: { linha: ReturnType<typeof linhaPlanejada>; ordem: number }[] = [];
  for (let indice = 0; indice < rascunho.exercicios.length; indice += 1) {
    const ex = rascunho.exercicios[indice];
    const linha = linhaPlanejada(ex);
    if (ex.id && existentes.includes(ex.id)) {
      const alvo = ex.id;
      await gravarComOrdem((comOrdem) =>
        supabase
          .from("planned_exercises")
          .update(comOrdem ? { ...linha, order_index: indice } : linha)
          .eq("id", alvo)
      );
    } else {
      novos.push({ linha, ordem: indice });
    }
  }

  if (novos.length > 0) {
    const alvoDia = diaId;
    await gravarComOrdem((comOrdem) =>
      supabase.from("planned_exercises").insert(
        novos.map(({ linha, ordem }) =>
          comOrdem ? { ...linha, workout_day_id: alvoDia, order_index: ordem } : { ...linha, workout_day_id: alvoDia }
        )
      )
    );
  }

  return diaId;
}

export async function excluirRotina(diaId: string): Promise<void> {
  const { error } = await supabase.from("workout_days").delete().eq("id", diaId);
  if (error) throw error;
}

export async function renomearRotina(diaId: string, nome: string): Promise<void> {
  const { error } = await supabase.from("workout_days").update({ name: nome.trim() || "Rotina" }).eq("id", diaId);
  if (error) throw error;
}

export async function criarRotinasDoModelo(
  userId: string,
  modelo: RotinaPronta,
  catalogo: ExercicioCatalogo[]
): Promise<{ criadas: string[]; naoEncontrados: string[] }> {
  const porNome = new Map(catalogo.map((item) => [normalizarTextoChave(item.nome), item]));
  const criadas: string[] = [];
  const naoEncontrados: string[] = [];
  for (const dia of modelo.dias) {
    const exercicios: ExercicioRotina[] = [];
    dia.exercicios.forEach((nome) => {
      const item = porNome.get(normalizarTextoChave(nome));
      if (item) exercicios.push(exercicioDoCatalogo(item));
      else naoEncontrados.push(nome);
    });
    if (exercicios.length === 0) continue;
    criadas.push(await salvarRotina(userId, { id: null, nome: dia.nome, exercicios }));
  }
  return { criadas, naoEncontrados };
}

function seriesUteis(ex: ExercicioDaSessao): number {
  const lista = Array.isArray(ex.series) ? ex.series : [];
  return Math.max(1, lista.filter((serie) => serie.tecnica !== "aquecimento").length);
}

function exercicioDaSessaoParaRotina(ex: ExercicioDaSessao, base: ExercicioRotina | null): ExercicioRotina {
  const faixa = parseFaixaRepsAlvo(ex.series?.[0]?.reps_alvo);
  const prescricao = prescricaoPadrao(ex.nome, ex.grupo_muscular);
  const trocou =
    base !== null &&
    ((ex.global_exercise_id || null) !== base.globalExerciseId || (ex.exercise_id || null) !== base.exerciseId);
  const origem = base && !trocou ? base : null;
  return {
    chave: base?.chave ?? novaChaveLocal(),
    id: base?.id ?? null,
    exerciseId: ex.exercise_id || null,
    globalExerciseId: ex.exercise_id ? null : ex.global_exercise_id || null,
    nome: ex.nome,
    grupo: ex.grupo_muscular || base?.grupo || "Geral",
    equipamento: origem?.equipamento ?? null,
    gifUrl: ex.imagem_url || origem?.gifUrl || null,
    series: seriesUteis(ex),
    repsMin: origem?.repsMin ?? faixa?.min ?? prescricao.repsMin,
    repsMax: origem?.repsMax ?? faixa?.max ?? faixa?.min ?? prescricao.repsMax,
    descansoSeg: Number(ex.descanso) > 0 ? Number(ex.descanso) : origem?.descansoSeg ?? prescricao.descansoSeg,
    nota: base?.nota ?? "",
    biset: origem?.biset ?? null,
  };
}

export async function aplicarSessaoNaRotina(userId: string, diaId: string, exercicios: ExercicioDaSessao[]): Promise<void> {
  const atual = await buscarRotina(diaId);
  if (!atual) throw new Error("Esta rotina não existe mais.");
  const porId = new Map(atual.exercicios.map((ex) => [ex.id, ex]));
  const lista = exercicios.map((ex) => exercicioDaSessaoParaRotina(ex, porId.get(ex.id) ?? null));
  await salvarRotina(userId, { id: diaId, nome: atual.nome, exercicios: lista });
}

export async function criarRotinaDaSessao(userId: string, nome: string, exercicios: ExercicioDaSessao[]): Promise<string> {
  const lista = exercicios.map((ex) => exercicioDaSessaoParaRotina(ex, null));
  return salvarRotina(userId, { id: null, nome, exercicios: lista });
}
