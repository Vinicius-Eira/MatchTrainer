import {
  EvolucaoGrupoMuscular,
  HistoricoExercicioAnalise,
  PontoHistoricoExercicio,
  PontoPeriodoVolume,
  ResumoExercicioSessao,
  ResumoSessaoCalculado,
  SessaoTreinoRecord,
  TendenciaStatus,
} from "./types";
import { sugerirProgressaoCarga } from "./progression-engine";
import { calcularResumoSessao } from "./volume-engine";

const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function chaveInicioSemana(date: Date): { chave: string; label: string } {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const diaSemana = d.getDay();
  const diffParaSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
  d.setDate(d.getDate() + diffParaSegunda);

  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return {
    chave: `${y}-${m}-${day}`,
    label: `${day}/${m}`,
  };
}

function formatarLabelCurta(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--";
  return `${String(d.getDate()).padStart(2, "0")} ${MESES_CURTOS[d.getMonth()]}`;
}

function classificarTendencia(variacaoPct: number | null): {
  status: TendenciaStatus;
  label: string;
  cor: string;
} {
  if (variacaoPct === null) {
    return { status: "dados_insuficientes", label: "Linha de base", cor: "#8E8E93" };
  }
  if (variacaoPct >= 3) {
    return { status: "evoluindo", label: `Evoluindo (+${variacaoPct.toFixed(0)}%)`, cor: "#00E676" };
  }
  if (variacaoPct <= -3) {
    return { status: "regredindo", label: `Queda (${variacaoPct.toFixed(0)}%)`, cor: "#FF6B00" };
  }
  return { status: "mantendo", label: "Mantendo", cor: "#38BDF8" };
}

export function analisarEvolucaoTreinos(
  sessoesRaw: SessaoTreinoRecord[],
  pesoCorporalKg?: number | null
): {
  sessoes: ResumoSessaoCalculado[];
  evolucaoGrupos: EvolucaoGrupoMuscular[];
  exercicios: HistoricoExercicioAnalise[];
} {
  const sessoes = (sessoesRaw || [])
    .map((s) => calcularResumoSessao(s, pesoCorporalKg))
    .sort((a, b) => b.dataMs - a.dataMs);

  const mapaGruposSemanas = new Map<string, Map<string, PontoPeriodoVolume>>();

  sessoes.forEach((sessao) => {
    const { chave, label } = chaveInicioSemana(new Date(sessao.dataMs));

    sessao.grupos.forEach((g) => {
      if (!mapaGruposSemanas.has(g.grupoMuscular)) {
        mapaGruposSemanas.set(g.grupoMuscular, new Map());
      }
      const semanasDoGrupo = mapaGruposSemanas.get(g.grupoMuscular)!;
      const atual = semanasDoGrupo.get(chave) || {
        chavePeriodo: chave,
        label,
        volumeTotalKg: 0,
        seriesValidas: 0,
        sessoesCount: 0,
      };
      atual.volumeTotalKg = Number((atual.volumeTotalKg + g.volumeTotalKg).toFixed(1));
      atual.seriesValidas += g.seriesValidas;
      atual.sessoesCount += 1;
      semanasDoGrupo.set(chave, atual);
    });
  });

  const evolucaoGrupos: EvolucaoGrupoMuscular[] = Array.from(mapaGruposSemanas.entries())
    .map(([grupoMuscular, semanasMap]) => {
      const historicoSemanal = Array.from(semanasMap.values())
        .sort((a, b) => a.chavePeriodo.localeCompare(b.chavePeriodo))
        .slice(-8);

      const ultima = historicoSemanal[historicoSemanal.length - 1];
      const penultima = historicoSemanal.length >= 2 ? historicoSemanal[historicoSemanal.length - 2] : null;

      const volumeAtual = ultima?.volumeTotalKg || 0;
      const volumeAnterior = penultima?.volumeTotalKg || 0;

      const variacaoPct =
        penultima && volumeAnterior > 0
          ? Number((((volumeAtual - volumeAnterior) / volumeAnterior) * 100).toFixed(1))
          : null;

      const tend = classificarTendencia(variacaoPct);

      return {
        grupoMuscular,
        volumePeriodoAtualKg: volumeAtual,
        volumePeriodoAnteriorKg: volumeAnterior,
        variacaoPercentual: variacaoPct,
        seriesPeriodoAtual: ultima?.seriesValidas || 0,
        tendencia: tend.status,
        tendenciaLabel: tend.label,
        cor: tend.cor,
        historicoSemanal,
      };
    })
    .sort((a, b) => b.volumePeriodoAtualKg - a.volumePeriodoAtualKg);

  const mapaExercicios = new Map<
    string,
    {
      recentesPrimeiro: ResumoExercicioSessao[];
      pontosRecentesPrimeiro: PontoHistoricoExercicio[];
      ultimoRpeSessao: number | null;
    }
  >();

  const chavePorId = new Map<string, string>();
  const chavePorNome = new Map<string, string>();
  const idsDoExercicio = (ex: ResumoExercicioSessao) =>
    [ex.globalExerciseId ? `g:${ex.globalExerciseId}` : null, ex.exerciseId ? `e:${ex.exerciseId}` : null].filter(
      (id): id is string => id !== null
    );
  sessoes.forEach((sessao) => {
    sessao.exercicios.forEach((ex) => {
      if (!ex.chaveNormalizada) return;
      const ids = idsDoExercicio(ex);
      const canonica =
        ids.map((id) => chavePorId.get(id)).find((chave): chave is string => Boolean(chave)) ||
        chavePorNome.get(ex.chaveNormalizada) ||
        ex.chaveNormalizada;
      ids.forEach((id) => {
        if (!chavePorId.has(id)) chavePorId.set(id, canonica);
      });
      if (!chavePorNome.has(ex.chaveNormalizada)) chavePorNome.set(ex.chaveNormalizada, canonica);
    });
  });
  const chaveCanonica = (ex: ResumoExercicioSessao) =>
    idsDoExercicio(ex)
      .map((id) => chavePorId.get(id))
      .find((chave): chave is string => Boolean(chave)) ||
    chavePorNome.get(ex.chaveNormalizada) ||
    ex.chaveNormalizada;
  const alternativas = new Map<string, Set<string>>();

  sessoes.forEach((sessao) => {
    sessao.exercicios.forEach((ex) => {
      if (!ex.chaveNormalizada) return;
      const chave = chaveCanonica(ex);
      const conjunto = alternativas.get(chave) || new Set<string>([chave]);
      conjunto.add(ex.chaveNormalizada);
      alternativas.set(chave, conjunto);
      const entry = mapaExercicios.get(chave) || {
        recentesPrimeiro: [],
        pontosRecentesPrimeiro: [],
        ultimoRpeSessao: sessao.esforcoRpe,
      };
      entry.recentesPrimeiro.push(ex);
      entry.pontosRecentesPrimeiro.push({
        sessaoId: sessao.sessaoId,
        dataIso: sessao.dataIso,
        labelData: formatarLabelCurta(sessao.dataIso),
        maiorCargaKg: ex.maiorCargaKg,
        volumeTotalKg: ex.volumeTotalKg,
        totalReps: ex.totalReps,
        totalSeries: ex.totalSeriesValidas,
        melhorE1rmKg: ex.melhorE1rmKg,
        rpeMedio: ex.rpeMedio,
        rirMedio: ex.rirMedio,
        relatoDor: ex.relatoDor,
      });
      mapaExercicios.set(chave, entry);
    });
  });

  const exercicios: HistoricoExercicioAnalise[] = Array.from(mapaExercicios.entries())
    .map(([chaveNormalizada, entry]) => {
      const ultimoEx = entry.recentesPrimeiro[0];
      const penultimoEx = entry.recentesPrimeiro[1] || null;
      const pontosCronologicos = [...entry.pontosRecentesPrimeiro].reverse();

      const prCargaKg = Math.max(...pontosCronologicos.map((p) => p.maiorCargaKg), 0);
      const prVolumeSessaoKg = Math.max(...pontosCronologicos.map((p) => p.volumeTotalKg), 0);
      const e1rms = pontosCronologicos.map((p) => p.melhorE1rmKg).filter((v): v is number => v !== null);
      const prE1rmKg = e1rms.length > 0 ? Math.max(...e1rms) : null;

      const variacaoVolumePct =
        penultimoEx && penultimoEx.volumeTotalKg > 0
          ? Number((((ultimoEx.volumeTotalKg - penultimoEx.volumeTotalKg) / penultimoEx.volumeTotalKg) * 100).toFixed(1))
          : null;

      const variacaoCargaPct =
        penultimoEx && penultimoEx.maiorCargaKg > 0
          ? Number((((ultimoEx.maiorCargaKg - penultimoEx.maiorCargaKg) / penultimoEx.maiorCargaKg) * 100).toFixed(1))
          : null;

      const tend = classificarTendencia(variacaoVolumePct);

      const sugestaoProximaSessao = sugerirProgressaoCarga({
        historicoRecentePrimeiro: entry.recentesPrimeiro,
        incrementoEquipamentoKg: ultimoEx.incrementoKg,
        esforcoSessaoRpe: entry.ultimoRpeSessao,
      });

      return {
        chaveNormalizada,
        chavesAlternativas: Array.from(alternativas.get(chaveNormalizada) || [chaveNormalizada]),
        nome: ultimoEx.nome,
        grupoMuscular: ultimoEx.grupoMuscular,
        tipoCarga: ultimoEx.tipoCarga,
        incrementoKg: ultimoEx.incrementoKg,
        totalSessoes: pontosCronologicos.length,
        prCargaKg,
        prVolumeSessaoKg,
        prE1rmKg,
        ultimaCargaKg: ultimoEx.maiorCargaKg,
        ultimoVolumeKg: ultimoEx.volumeTotalKg,
        variacaoVolumePct,
        variacaoCargaPct,
        tendencia: tend.status,
        tendenciaLabel: tend.label,
        cor: tend.cor,
        pontos: pontosCronologicos,
        sugestaoProximaSessao,
      };
    })
    .sort((a, b) => b.totalSessoes - a.totalSessoes || b.ultimoVolumeKg - a.ultimoVolumeKg);

  return { sessoes, evolucaoGrupos, exercicios };
}