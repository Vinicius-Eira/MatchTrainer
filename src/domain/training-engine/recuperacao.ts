import {
  GRUPOS_CANONICOS,
  grupoCanonico,
  ROTULO_GRUPO,
  ZONA_DO_GRUPO,
  type GrupoCanonico,
  type ZonaCorpo,
} from "./grupos-musculares";
import { parseCargaKg, parseDadosExecucao, parseRepsRealizadas } from "./volume-engine";

export interface ExecucaoRecuperacao {
  data_inicio?: string | null;
  data_fim?: string | null;
  criado_em?: string | null;
  dados_execucao?: unknown;
}

export interface EstadoGrupo {
  grupo: GrupoCanonico;
  rotulo: string;
  horasDesde: number | null;
  horasNecessarias: number;
  horasRestantes: number;
  progresso: number;
  pronto: boolean;
  seriesUltimaVez: number;
}

const HORAS_BASE: Record<GrupoCanonico, number> = {
  peito: 60,
  costas: 60,
  ombros: 48,
  biceps: 48,
  triceps: 48,
  antebraco: 36,
  quadriceps: 72,
  posterior: 72,
  gluteos: 60,
  panturrilha: 36,
  abdomen: 36,
};

function momentoDaExecucao(execucao: ExecucaoRecuperacao): number | null {
  const bruto = execucao.data_fim || execucao.data_inicio || execucao.criado_em;
  if (!bruto) return null;
  const ms = new Date(bruto).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function serieValida(serie: any): boolean {
  if (!serie || serie.concluida === false) return false;
  if (serie.tecnica === "aquecimento") return false;
  const { reps } = parseRepsRealizadas(serie.reps_feitas);
  return reps > 0 || parseCargaKg(serie.carga_feita) > 0;
}

export function estadoDeRecuperacao(
  execucoes: ExecucaoRecuperacao[],
  agoraMs: number = Date.now()
): Record<GrupoCanonico, EstadoGrupo> {
  const ultimo = new Map<GrupoCanonico, { ms: number; series: number }>();

  execucoes.forEach((execucao) => {
    const ms = momentoDaExecucao(execucao);
    if (ms === null || ms > agoraMs + 60_000) return;
    const seriesPorGrupo = new Map<GrupoCanonico, number>();
    parseDadosExecucao(execucao.dados_execucao as any).forEach((ex: any) => {
      const grupo = grupoCanonico(ex?.grupo_muscular, ex?.nome);
      if (!grupo) return;
      const validas = (Array.isArray(ex?.series) ? ex.series : []).filter(serieValida).length;
      if (validas > 0) seriesPorGrupo.set(grupo, (seriesPorGrupo.get(grupo) || 0) + validas);
    });
    seriesPorGrupo.forEach((series, grupo) => {
      const atual = ultimo.get(grupo);
      if (!atual || ms > atual.ms) ultimo.set(grupo, { ms, series });
    });
  });

  const resultado = {} as Record<GrupoCanonico, EstadoGrupo>;
  GRUPOS_CANONICOS.forEach((grupo) => {
    const registro = ultimo.get(grupo) || null;
    const fator = registro && registro.series <= 3 ? 0.75 : 1;
    const horasNecessarias = Math.round(HORAS_BASE[grupo] * fator);
    const horasDesde = registro ? Math.max(0, (agoraMs - registro.ms) / 3_600_000) : null;
    const progresso = horasDesde === null ? 1 : Math.min(1, horasDesde / horasNecessarias);
    resultado[grupo] = {
      grupo,
      rotulo: ROTULO_GRUPO[grupo],
      horasDesde,
      horasNecessarias,
      horasRestantes: horasDesde === null ? 0 : Math.max(0, Math.ceil(horasNecessarias - horasDesde)),
      progresso,
      pronto: progresso >= 1,
      seriesUltimaVez: registro?.series ?? 0,
    };
  });
  return resultado;
}

export function gruposTreinadosRecentemente(
  estados: Record<GrupoCanonico, EstadoGrupo>,
  janelaHoras = 24 * 8
): EstadoGrupo[] {
  return GRUPOS_CANONICOS.map((grupo) => estados[grupo]).filter(
    (estado) => estado.horasDesde !== null && estado.horasDesde <= janelaHoras
  );
}

export interface EstadoZona {
  zona: ZonaCorpo;
  rotulo: string;
  progresso: number;
  pronto: boolean;
  horasRestantes: number;
  grupoLimitante: string | null;
  treinadaRecente: boolean;
}

export const ZONAS_CORPO: ZonaCorpo[] = ["chest", "back", "shoulders", "arms", "core", "legs", "glutes"];

export const ROTULO_ZONA: Record<ZonaCorpo, string> = {
  chest: "Peito",
  back: "Costas",
  shoulders: "Ombros",
  arms: "Braços",
  core: "Abdômen",
  legs: "Pernas",
  glutes: "Glúteos",
};

export function estadoPorZona(
  estados: Record<GrupoCanonico, EstadoGrupo>,
  janelaHoras = 24 * 8
): Record<ZonaCorpo, EstadoZona> {
  const resultado = {} as Record<ZonaCorpo, EstadoZona>;
  ZONAS_CORPO.forEach((zona) => {
    const grupos = GRUPOS_CANONICOS.filter((grupo) => ZONA_DO_GRUPO[grupo] === zona);
    const recentes = grupos
      .map((grupo) => estados[grupo])
      .filter((estado) => estado && estado.horasDesde !== null && estado.horasDesde <= janelaHoras)
      .sort((a, b) => a.progresso - b.progresso);
    const limitante = recentes[0] || null;
    const progresso = limitante ? limitante.progresso : 1;
    resultado[zona] = {
      zona,
      rotulo: ROTULO_ZONA[zona],
      progresso,
      pronto: progresso >= 1,
      horasRestantes: limitante ? limitante.horasRestantes : 0,
      grupoLimitante: limitante && grupos.length > 1 ? limitante.rotulo : null,
      treinadaRecente: recentes.length > 0,
    };
  });
  return resultado;
}

export function pontuarRotina(grupos: GrupoCanonico[], estados: Record<GrupoCanonico, EstadoGrupo>): number {
  if (grupos.length === 0) return 0;
  const soma = grupos.reduce((acc, grupo) => acc + (estados[grupo]?.progresso ?? 1), 0);
  return Number((soma / grupos.length).toFixed(3));
}

export function melhorRotinaParaHoje<T extends { id: string; grupos: GrupoCanonico[] }>(
  rotinas: T[],
  estados: Record<GrupoCanonico, EstadoGrupo>,
  preferidaId: string | null = null
): { id: string; pontuacao: number } | null {
  let melhor: { id: string; pontuacao: number } | null = null;
  rotinas.forEach((rotina) => {
    if (rotina.grupos.length === 0) return;
    const pontuacao = pontuarRotina(rotina.grupos, estados);
    const bonus = rotina.id === preferidaId ? 0.05 : 0;
    if (!melhor || pontuacao + bonus > melhor.pontuacao + (melhor.id === preferidaId ? 0.05 : 0)) {
      melhor = { id: rotina.id, pontuacao };
    }
  });
  return melhor;
}

export function textoDoRadar(estados: Record<GrupoCanonico, EstadoGrupo>): string {
  const recentes = gruposTreinadosRecentemente(estados);
  if (recentes.length === 0) return "Tudo recuperado. Qualquer rotina combina com hoje.";
  const prontos = recentes.filter((estado) => estado.pronto).map((estado) => estado.rotulo);
  const descansando = recentes
    .filter((estado) => !estado.pronto)
    .sort((a, b) => b.horasRestantes - a.horasRestantes)
    .map((estado) => estado.rotulo);
  const partes: string[] = [];
  if (prontos.length > 0) partes.push(`${prontos.slice(0, 3).join(", ")} ${prontos.length === 1 ? "pronto" : "prontos"}`);
  if (descansando.length > 0) partes.push(`${descansando.slice(0, 2).join(", ")} descansando`);
  return partes.join(" • ");
}
