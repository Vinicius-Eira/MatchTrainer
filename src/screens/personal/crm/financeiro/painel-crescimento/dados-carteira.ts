import { supabase } from "../../../../../services/supabase";
import type { AlunoRiscoItem } from "./use-painel-crescimento";

const DIA_MS = 86400000;
const TAMANHO_PAGINA = 1000;
const MAX_PAGINAS = 6;
const TAMANHO_LOTE = 80;

export const JANELA_FREQUENCIA_DIAS = 30;
export const JANELA_HISTORICO_DIAS = 60;
export const DIAS_CICLO_PARCERIA = 60;
export const DIAS_ALERTA_SEM_TREINO = 10;
export const DIAS_RISCO_ALTO_SEM_TREINO = 21;

export interface AlunoCarteira {
  aluno_id: string;
  conexao_id: string;
  nome: string;
  foto_url: string | null;
  telefone: string | null;
  diasParceria: number | null;
  treinosRecentes: number;
  diasSemTreinar: number | null;
  valorMensal: number;
  nota: number | null;
}

export interface DepoimentoReal {
  id: string;
  nota: number;
  comentario: string;
  criado_em: string;
  aluno_nome: string;
  aluno_foto: string | null;
}

export interface AlunoQuente extends AlunoCarteira {
  pontos: number;
  sinais: string[];
}

export interface DadosCarteira {
  alunos: AlunoCarteira[];
  depoimentos: DepoimentoReal[];
  treinosConcluidosTotal: number;
  treinosConcluidosRecentes: number;
  alunosTreinandoRecentes: number;
  telefonePersonal: string | null;
  corMarca: string | null;
}

export function primeiroNome(nome?: string | null): string {
  return String(nome || "").trim().split(/\s+/)[0] || "Aluno";
}

function diasDesde(data?: string | null): number | null {
  if (!data) return null;
  const instante = new Date(data).getTime();
  if (Number.isNaN(instante)) return null;
  return Math.max(0, Math.floor((Date.now() - instante) / DIA_MS));
}

function extrairCorMarca(config: unknown): string | null {
  try {
    const objeto: any = typeof config === "string" ? JSON.parse(config) : config;
    const cor = String(objeto?.cor_destaque || "").trim();
    return /^#[0-9a-fA-F]{6}$/.test(cor) ? cor : null;
  } catch {
    return null;
  }
}

async function buscarUsuarios(ids: string[]): Promise<Map<string, any>> {
  const mapa = new Map<string, any>();
  for (let i = 0; i < ids.length; i += TAMANHO_LOTE) {
    const { data, error } = await supabase
      .from("usuarios")
      .select("id, nome, foto_url, telefone")
      .in("id", ids.slice(i, i + TAMANHO_LOTE));
    if (error) throw error;
    (data || []).forEach((usuario: any) => mapa.set(usuario.id, usuario));
  }
  return mapa;
}

async function buscarExecucoesRecentes(personalId: string): Promise<{ conexao_id: string; data_fim: string }[]> {
  const desde = new Date(Date.now() - JANELA_HISTORICO_DIAS * DIA_MS).toISOString();
  const linhas: { conexao_id: string; data_fim: string }[] = [];
  for (let pagina = 0; pagina < MAX_PAGINAS; pagina += 1) {
    const inicio = pagina * TAMANHO_PAGINA;
    const { data, error } = await supabase
      .from("treinos_execucoes")
      .select("id, conexao_id, data_fim, conexoes!inner(personal_id)")
      .eq("conexoes.personal_id", personalId)
      .not("data_fim", "is", null)
      .gte("data_fim", desde)
      .order("data_fim", { ascending: false })
      .order("id", { ascending: true })
      .range(inicio, inicio + TAMANHO_PAGINA - 1);
    if (error) throw error;
    const lote = (data || []) as any[];
    lote.forEach((linha) => linhas.push({ conexao_id: linha.conexao_id, data_fim: linha.data_fim }));
    if (lote.length < TAMANHO_PAGINA) break;
  }
  return linhas;
}

export async function carregarDadosCarteira(personalId: string): Promise<DadosCarteira> {
  const [conexoesReq, planosReq, avaliacoesReq, personalReq, totalReq, execucoes] = await Promise.all([
    supabase
      .from("conexoes")
      .select("id, usuario_id, confirmado_em, data_fechamento")
      .eq("personal_id", personalId)
      .eq("status", "aluno_ativo"),
    supabase
      .from("planos")
      .select("conexao_id, valor_mensal")
      .eq("personal_id", personalId)
      .eq("status", "ativo"),
    supabase
      .from("avaliacoes")
      .select("id, usuario_id, nota, comentario, criado_em")
      .eq("personal_id", personalId)
      .order("nota", { ascending: false })
      .order("criado_em", { ascending: false })
      .limit(200),
    supabase.from("personals").select("telefone, vitrine_config").eq("id", personalId).maybeSingle(),
    supabase
      .from("treinos_execucoes")
      .select("id, conexoes!inner(personal_id)", { count: "exact", head: true })
      .eq("conexoes.personal_id", personalId)
      .not("data_fim", "is", null),
    buscarExecucoesRecentes(personalId),
  ]);

  const erro =
    conexoesReq.error || planosReq.error || avaliacoesReq.error || personalReq.error || totalReq.error;
  if (erro) throw erro;

  const conexoes = ((conexoesReq.data || []) as any[]).filter((conexao) => conexao.usuario_id);
  const avaliacoes = (avaliacoesReq.data || []) as any[];
  const idsUsuarios = Array.from(
    new Set([...conexoes, ...avaliacoes].map((linha) => linha.usuario_id).filter(Boolean))
  ) as string[];
  const usuarios = await buscarUsuarios(idsUsuarios);

  const valores = new Map<string, number>();
  ((planosReq.data || []) as any[]).forEach((plano) => {
    if (!plano.conexao_id) return;
    valores.set(plano.conexao_id, (valores.get(plano.conexao_id) || 0) + Number(plano.valor_mensal || 0));
  });

  const notas = new Map<string, number>();
  avaliacoes.forEach((avaliacao) => {
    if (avaliacao.usuario_id) notas.set(avaliacao.usuario_id, Number(avaliacao.nota || 0));
  });

  const limiteFrequencia = Date.now() - JANELA_FREQUENCIA_DIAS * DIA_MS;
  const ultimoTreino = new Map<string, string>();
  const contagemRecente = new Map<string, number>();
  let treinosConcluidosRecentes = 0;
  execucoes.forEach((execucao) => {
    if (!ultimoTreino.has(execucao.conexao_id)) ultimoTreino.set(execucao.conexao_id, execucao.data_fim);
    if (new Date(execucao.data_fim).getTime() >= limiteFrequencia) {
      treinosConcluidosRecentes += 1;
      contagemRecente.set(execucao.conexao_id, (contagemRecente.get(execucao.conexao_id) || 0) + 1);
    }
  });

  const alunos: AlunoCarteira[] = conexoes.map((conexao) => {
    const usuario = usuarios.get(conexao.usuario_id);
    return {
      aluno_id: conexao.usuario_id,
      conexao_id: conexao.id,
      nome: usuario?.nome || "Aluno",
      foto_url: usuario?.foto_url || null,
      telefone: usuario?.telefone || null,
      diasParceria: diasDesde(conexao.confirmado_em || conexao.data_fechamento),
      treinosRecentes: contagemRecente.get(conexao.id) || 0,
      diasSemTreinar: diasDesde(ultimoTreino.get(conexao.id)),
      valorMensal: valores.get(conexao.id) || 0,
      nota: notas.get(conexao.usuario_id) ?? null,
    };
  });

  const depoimentos: DepoimentoReal[] = avaliacoes
    .filter((avaliacao) => Number(avaliacao.nota) >= 4 && String(avaliacao.comentario || "").trim())
    .slice(0, 20)
    .map((avaliacao) => {
      const usuario = usuarios.get(avaliacao.usuario_id);
      return {
        id: avaliacao.id,
        nota: Number(avaliacao.nota),
        comentario: String(avaliacao.comentario).trim(),
        criado_em: avaliacao.criado_em,
        aluno_nome: usuario?.nome || "Aluno",
        aluno_foto: usuario?.foto_url || null,
      };
    });

  return {
    alunos,
    depoimentos,
    treinosConcluidosTotal: totalReq.count || 0,
    treinosConcluidosRecentes,
    alunosTreinandoRecentes: alunos.filter((aluno) => aluno.treinosRecentes > 0).length,
    telefonePersonal: (personalReq.data as any)?.telefone || null,
    corMarca: extrairCorMarca((personalReq.data as any)?.vitrine_config),
  };
}

export function diasDeAusencia(aluno: AlunoCarteira): number | null {
  if (aluno.diasSemTreinar !== null) return aluno.diasSemTreinar;
  if (aluno.diasParceria === null) return null;
  return Math.min(aluno.diasParceria, JANELA_HISTORICO_DIAS);
}

export function listarAlunosSemTreinar(alunos: AlunoCarteira[]): AlunoRiscoItem[] {
  return alunos
    .map((aluno) => ({ aluno, dias: diasDeAusencia(aluno) }))
    .filter((item): item is { aluno: AlunoCarteira; dias: number } =>
      item.dias !== null && item.dias >= DIAS_ALERTA_SEM_TREINO
    )
    .sort((a, b) => b.dias - a.dias || b.aluno.valorMensal - a.aluno.valorMensal)
    .map(({ aluno, dias }) => ({
      aluno_id: aluno.aluno_id,
      conexao_id: aluno.conexao_id,
      nome: aluno.nome,
      valor_mensal: aluno.valorMensal,
      motivo:
        aluno.diasSemTreinar !== null
          ? `Sem treinar há ${dias} dias`
          : `Nenhum treino registrado nos últimos ${dias} dias`,
      prioridade: dias >= DIAS_RISCO_ALTO_SEM_TREINO ? "alta" : "media",
    }));
}

export function unirAlunosEmRisco(
  riscosServidor: AlunoRiscoItem[],
  semTreinar: AlunoRiscoItem[]
): AlunoRiscoItem[] {
  const ordem = { alta: 0, media: 1, baixa: 2 } as const;
  const porConexao = new Map<string, AlunoRiscoItem>();
  semTreinar.forEach((item) => porConexao.set(item.conexao_id, item));
  riscosServidor.forEach((item) => {
    const existente = porConexao.get(item.conexao_id);
    if (!existente) {
      porConexao.set(item.conexao_id, item);
      return;
    }
    const bloqueioOuPausa = item.prioridade !== "baixa" && !/treina|treino/i.test(item.motivo);
    if (!bloqueioOuPausa) return;
    porConexao.set(item.conexao_id, {
      ...item,
      motivo: `${item.motivo}. ${existente.motivo}`,
      prioridade: ordem[item.prioridade] <= ordem[existente.prioridade] ? item.prioridade : existente.prioridade,
    });
  });
  return Array.from(porConexao.values())
    .sort((a, b) => ordem[a.prioridade] - ordem[b.prioridade] || Number(b.valor_mensal) - Number(a.valor_mensal))
    .slice(0, 8);
}

export function calcularAlunosQuentes(alunos: AlunoCarteira[]): AlunoQuente[] {
  return alunos
    .map((aluno) => {
      const sinais: string[] = [];
      let pontos = 0;
      const treinandoAgora = aluno.diasSemTreinar !== null && aluno.diasSemTreinar <= 14;

      if (aluno.nota === 5) {
        pontos += 4;
        sinais.push("Avaliou você com 5 estrelas");
      }
      if (aluno.treinosRecentes >= 12) {
        pontos += 3;
        sinais.push(`${aluno.treinosRecentes} treinos em ${JANELA_FREQUENCIA_DIAS} dias`);
      } else if (aluno.treinosRecentes >= 8) {
        pontos += 2;
        sinais.push(`${aluno.treinosRecentes} treinos em ${JANELA_FREQUENCIA_DIAS} dias`);
      }
      if (treinandoAgora && aluno.diasParceria !== null && aluno.diasParceria >= DIAS_CICLO_PARCERIA) {
        pontos += aluno.diasParceria <= DIAS_CICLO_PARCERIA + 30 ? 2 : 1;
        sinais.push(`Completou o ciclo de ${DIAS_CICLO_PARCERIA} dias`);
      }

      return { ...aluno, pontos, sinais };
    })
    .filter((aluno) => aluno.pontos > 0 && !(aluno.nota !== null && aluno.nota <= 3))
    .sort((a, b) => b.pontos - a.pontos || b.treinosRecentes - a.treinosRecentes)
    .slice(0, 5);
}
