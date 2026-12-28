import type { ExercicioCatalogoBase } from "../../domain/training-engine/substitutos";
import { normalizarTextoChave, parseDadosExecucao } from "../../domain/training-engine/volume-engine";
import { supabase } from "../supabase";
import { listarExecucoesDoAluno, type EscopoAluno } from "./aluno-treinos-service";

export interface ExercicioCatalogo extends ExercicioCatalogoBase {
  gifUrl: string | null;
}

export const GRUPOS_FILTRO = ["Peito", "Costas", "Ombros", "Bíceps", "Tríceps", "Pernas", "Abdômen"];
export const EQUIPAMENTOS_FILTRO = ["Barra", "Halteres", "Máquina", "Cabo", "Peso Corporal"];

let cache: ExercicioCatalogo[] | null = null;
let pendente: Promise<ExercicioCatalogo[]> | null = null;

export function catalogoEmCache(): ExercicioCatalogo[] | null {
  return cache;
}

export function carregarCatalogo(): Promise<ExercicioCatalogo[]> {
  if (cache) return Promise.resolve(cache);
  if (pendente) return pendente;
  pendente = (async () => {
    const { data, error } = await supabase
      .from("global_exercises")
      .select("id, name, muscle_group, equipment, gif_url")
      .order("name", { ascending: true });
    if (error) throw error;
    const lista: ExercicioCatalogo[] = (data || []).map((linha: any) => ({
      id: String(linha.id),
      nome: String(linha.name || "Exercício"),
      grupo: String(linha.muscle_group || "Geral"),
      equipamento: linha.equipment ? String(linha.equipment) : null,
      gifUrl: typeof linha.gif_url === "string" && linha.gif_url.trim() ? linha.gif_url.trim() : null,
    }));
    cache = lista;
    return lista;
  })().finally(() => {
    pendente = null;
  });
  return pendente;
}

export function filtrarCatalogo(
  lista: ExercicioCatalogo[],
  filtro: { termo?: string; grupo?: string | null; equipamento?: string | null }
): ExercicioCatalogo[] {
  const palavras = normalizarTextoChave(filtro.termo || "")
    .split(" ")
    .filter(Boolean);
  const grupo = filtro.grupo ? normalizarTextoChave(filtro.grupo) : null;
  const equipamento = filtro.equipamento ? normalizarTextoChave(filtro.equipamento) : null;
  return lista.filter((item) => {
    if (grupo && normalizarTextoChave(item.grupo) !== grupo) return false;
    if (equipamento && normalizarTextoChave(item.equipamento || "") !== equipamento) return false;
    if (palavras.length === 0) return true;
    const alvo = normalizarTextoChave(`${item.nome} ${item.grupo} ${item.equipamento || ""}`);
    return palavras.every((palavra) => alvo.includes(palavra));
  });
}

export interface HistoricoDeExercicios {
  idsRecentes: string[];
  ids: Set<string>;
  nomes: Set<string>;
}

export async function historicoDeExercicios(escopo: EscopoAluno, limite = 20): Promise<HistoricoDeExercicios> {
  const { data } = await listarExecucoesDoAluno(escopo, { select: "dados_execucao, data_inicio", limit: limite });
  const idsRecentes: string[] = [];
  const ids = new Set<string>();
  const nomes = new Set<string>();
  (data || []).forEach((execucao: any) => {
    parseDadosExecucao(execucao?.dados_execucao).forEach((ex: any) => {
      const feito = (Array.isArray(ex?.series) ? ex.series : []).some((s: any) => s?.concluida !== false);
      if (!feito) return;
      if (ex?.nome) nomes.add(normalizarTextoChave(ex.nome));
      const id = ex?.global_exercise_id ? String(ex.global_exercise_id) : null;
      if (id && !ids.has(id)) {
        ids.add(id);
        idsRecentes.push(id);
      }
    });
  });
  return { idsRecentes, ids, nomes };
}
