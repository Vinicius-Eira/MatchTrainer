import { useMemo, useState } from "react";
import { useWindowDimensions } from "react-native";
import { grupoCanonico, ZONA_DO_GRUPO } from "../../../../../domain/training-engine/grupos-musculares";
import { sugerirProgressaoCarga } from "../../../../../domain/training-engine/progression-engine";
import {
  EvolucaoGrupoMuscular,
  HistoricoExercicioAnalise,
  ResumoSessaoCalculado,
} from "../../../../../domain/training-engine/types";
import { theme } from "../../../../../theme/theme";
import { scale } from "../../../../../utils/responsive";
import { BodySide, MuscleZoneId, ZoneSummary } from "./components/muscle-heatmap-svg";

export type ChartMode = "weight" | "volume";

export interface StrengthChartPoint {
  value: number;
  label: string;
  dataPointText: string;
  detail: string;
}

export const GOAL_PRESETS: { id: string; title: string; sub: string; reps: number | null }[] = [
  { id: "auto", title: "Ideal", sub: "Automático", reps: null },
  { id: "strength", title: "Força", sub: "6 reps", reps: 6 },
  { id: "hypertrophy", title: "Massa", sub: "10 reps", reps: 10 },
  { id: "endurance", title: "Resist.", sub: "15 reps", reps: 15 },
];

export function formatKg(valor?: number | null): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "--";
  if (Math.abs(valor) >= 1000) return Math.round(valor).toLocaleString("pt-BR");
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace(".", ",");
}

function normalizeKey(text: string): string {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function mapMuscleGroupToZone(groupName: string, exerciseName = ""): MuscleZoneId | null {
  const canonico = grupoCanonico(groupName, exerciseName);
  if (canonico) return ZONA_DO_GRUPO[canonico];
  const n = normalizeKey(groupName);
  if (n.includes("peit")) return "chest";
  if (n.includes("ombr") || n.includes("deltoid") || n.includes("trapez")) return "shoulders";
  if (n.includes("bicep") || n.includes("tricep") || n.includes("brac") || n.includes("antebrac")) return "arms";
  if (n.includes("abdom") || n.includes("core") || n.includes("lombar")) return "core";
  if (n.includes("costa") || n.includes("dorsal") || n.includes("remada")) return "back";
  if (n.includes("glut")) return "glutes";
  if (n.includes("pern") || n.includes("quadr") || n.includes("post") || n.includes("coxa") || n.includes("pantur")) {
    return "legs";
  }
  return null;
}

function getFunWeightComparison(totalKg: number): { icon: string; text: string } {
  if (totalKg <= 0) {
    return { icon: "barbell-outline", text: "Conclua seu próximo treino para começar a somar sua carga!" };
  }
  if (totalKg < 400) {
    const bags = Math.max(1, Math.round(totalKg / 20));
    return {
      icon: "flame-outline",
      text: `Você já ergueu o equivalente a ${bags} anilhas olímpicas de 20 kg!`,
    };
  }
  if (totalKg < 1500) {
    const bikes = (totalKg / 160).toFixed(1).replace(".", ",");
    return {
      icon: "bicycle-outline",
      text: `Força impressionante: isso equivale a levantar ${bikes} motos!`,
    };
  }
  if (totalKg < 9000) {
    const cars = (totalKg / 1100).toFixed(1).replace(".", ",");
    return {
      icon: "car-sport-outline",
      text: `Você já movimentou o peso equivalente a ${cars} carros populares!`,
    };
  }
  if (totalKg < 30000) {
    const elephants = (totalKg / 5000).toFixed(1).replace(".", ",");
    return {
      icon: "trophy-outline",
      text: `Nível monstro: equivalente a levantar ${elephants} elefantes adultos!`,
    };
  }
  const buses = (totalKg / 15000).toFixed(1).replace(".", ",");
  return {
    icon: "rocket-outline",
    text: `Marca lendária: você já levantou o peso de ${buses} ônibus urbanos!`,
  };
}

function getFriendlyStatus(tendencia: string): { label: string; color: string } {
  if (tendencia === "evoluindo") return { label: "Subindo forte", color: "#00E676" };
  if (tendencia === "mantendo") return { label: "Ritmo firme", color: "#38BDF8" };
  if (tendencia === "regredindo") return { label: "Carga mais leve", color: theme.colors.primary };
  return { label: "Início", color: theme.colors.primary };
}

export function useStrengthOverview(params: {
  sessions: ResumoSessaoCalculado[];
  muscleGroups: EvolucaoGrupoMuscular[];
  exercises: HistoricoExercicioAnalise[];
}) {
  const { sessions, muscleGroups, exercises } = params;

  const [bodySide, setBodySide] = useState<BodySide>("front");
  const [selectedZone, setSelectedZone] = useState<MuscleZoneId | "all">("all");
  const [selectedExerciseKey, setSelectedExerciseKey] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<ChartMode>("weight");
  const [targetReps, setTargetReps] = useState<number | null>(null);
  const [focusedPoint, setFocusedPoint] = useState<StrengthChartPoint | null>(null);

  const { width: windowWidth } = useWindowDimensions();
  const horizontalInset = scale(16) * 2 + scale(16) * 2 + 44;
  const chartWidth = Math.max(190, Math.floor(Math.min(windowWidth, 720) - horizontalInset));

  const heroStats = useMemo(() => {
    const totalVolumeKg = Math.round(sessions.reduce((acc, s) => acc + s.volumeTotalKg, 0));
    const totalSeries = sessions.reduce((acc, s) => acc + s.totalSeriesValidas, 0);
    const totalPrs = exercises.filter((ex) => ex.prCargaKg > 0).length;
    const funComparison = getFunWeightComparison(totalVolumeKg);

    const levelLabel =
      totalVolumeKg >= 30000
        ? "Nível Lenda"
        : totalVolumeKg >= 10000
          ? "Nível Avançado"
          : totalVolumeKg >= 2500
            ? "Em Evolução"
            : "Aquecendo";

    return {
      totalVolumeKg,
      totalSeries,
      totalPrs,
      totalSessions: sessions.length,
      funComparison,
      levelLabel,
    };
  }, [sessions, exercises]);

  const zonesMap = useMemo<Record<MuscleZoneId, ZoneSummary>>(() => {
    const baseDefs: { id: MuscleZoneId; label: string; side: BodySide }[] = [
      { id: "shoulders", label: "Ombros", side: "front" },
      { id: "chest", label: "Peito", side: "front" },
      { id: "arms", label: "Braços", side: "front" },
      { id: "core", label: "Abdômen", side: "front" },
      { id: "legs", label: "Pernas", side: "front" },
      { id: "back", label: "Costas", side: "back" },
      { id: "glutes", label: "Glúteos", side: "back" },
    ];

    const maxVol = Math.max(...muscleGroups.map((g) => g.volumePeriodoAtualKg), 1);

    const entries = baseDefs.map((def) => {
      const matching = muscleGroups.filter((g) => mapMuscleGroupToZone(g.grupoMuscular) === def.id);
      const volumeKg = matching.reduce((acc, g) => acc + g.volumePeriodoAtualKg, 0);
      const seriesCount = matching.reduce((acc, g) => acc + g.seriesPeriodoAtual, 0);
      const trained = matching.length > 0 && seriesCount > 0;

      const isEvolving = matching.some((g) => g.tendencia === "evoluindo");
      const statusLabel = isEvolving ? "Subindo" : trained ? "Ativo" : "Sem dados";
      const statusColor = isEvolving ? "#00E676" : trained ? theme.colors.primary : "#52525B";

      const summary: ZoneSummary = {
        id: def.id,
        label: def.label,
        side: def.side,
        trained,
        volumeKg: Math.round(volumeKg),
        seriesCount,
        statusLabel,
        statusColor,
        intensity: trained ? Math.min(1, volumeKg / maxVol) : 0,
      };
      return [def.id, summary] as const;
    });

    return Object.fromEntries(entries) as Record<MuscleZoneId, ZoneSummary>;
  }, [muscleGroups]);

  const filteredExercises = useMemo(() => {
    if (selectedZone === "all") return exercises;
    const filtered = exercises.filter((ex) => mapMuscleGroupToZone(ex.grupoMuscular, ex.nome) === selectedZone);
    return filtered.length > 0 ? filtered : exercises;
  }, [exercises, selectedZone]);

  const hasExactZoneMatches = useMemo(() => {
    if (selectedZone === "all") return true;
    return exercises.some((ex) => mapMuscleGroupToZone(ex.grupoMuscular, ex.nome) === selectedZone);
  }, [exercises, selectedZone]);

  const activeExercise = useMemo(() => {
    if (filteredExercises.length === 0) return null;
    if (selectedExerciseKey) {
      const found = filteredExercises.find((e) => e.chaveNormalizada === selectedExerciseKey);
      if (found) return found;
    }
    return filteredExercises[0];
  }, [filteredExercises, selectedExerciseKey]);

  const activeStatus = useMemo(
    () => getFriendlyStatus(activeExercise?.tendencia || "dados_insuficientes"),
    [activeExercise?.tendencia]
  );

  const chartColor = chartMode === "weight" ? theme.colors.primary : "#00E676";

  const chartPoints = useMemo<StrengthChartPoint[]>(() => {
    if (!activeExercise) return [];
    return activeExercise.pontos
      .map((p) => {
        const val = chartMode === "weight" ? p.maiorCargaKg : p.volumeTotalKg;
        if (!val || val <= 0) return null;
        return {
          value: Number(val.toFixed(1)),
          label: p.labelData,
          dataPointText: formatKg(val),
          detail: `${p.totalSeries} séries • ${p.totalReps} reps`,
        };
      })
      .filter((item): item is StrengthChartPoint => item !== null);
  }, [activeExercise, chartMode]);

  const yAxisScale = useMemo(() => {
    if (chartPoints.length < 2) return { offset: 0, maxRange: 10 };
    const vals = chartPoints.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(max - min, 2);
    const pad = Math.max(span * 0.28, 1);
    const offset = Math.max(0, Math.floor(min - pad));
    const top = Math.ceil(max + pad);
    return { offset, maxRange: Math.max(2, top - offset) };
  }, [chartPoints]);

  const chartSpacing = useMemo(() => {
    if (chartPoints.length <= 1) return 56;
    if (chartPoints.length <= 5) {
      return Math.max(40, Math.floor((chartWidth - 52) / (chartPoints.length - 1)));
    }
    return 60;
  }, [chartPoints.length, chartWidth]);

  const nextSessionCoach = useMemo(() => {
    if (!activeExercise) return null;
    const chaves = new Set(activeExercise.chavesAlternativas || [activeExercise.chaveNormalizada]);
    const raw =
      targetReps === null
        ? activeExercise.sugestaoProximaSessao
        : sugerirProgressaoCarga({
            historicoRecentePrimeiro: sessions.flatMap((s) =>
              s.exercicios.filter((ex) => chaves.has(ex.chaveNormalizada))
            ),
            repsAlvoDesejadas: targetReps,
            incrementoEquipamentoKg: activeExercise.incrementoKg,
            esforcoSessaoRpe:
              sessions.find((s) => s.exercicios.some((ex) => chaves.has(ex.chaveNormalizada)))
                ?.esforcoRpe ?? null,
          });

    if (!raw?.disponivel) {
      return {
        headline: "Complete mais um treino",
        body: "Registre o peso e as repetições exatas na sua próxima sessão para liberarmos sua meta personalizada.",
        safetyTip: null,
      };
    }

    const kgTxt = raw.cargaSugeridaKg ? `${formatKg(raw.cargaSugeridaKg)} kg` : "";
    const repsTxt = raw.repsSugeridas ? `${raw.repsSugeridas} reps` : "";

    let headline = raw.tituloCurto;
    if (raw.acao === "aumentar_carga") headline = `Hora de subir: tente ${kgTxt}`;
    else if (raw.acao === "aumentar_reps") headline = `Mantenha ${kgTxt} e busque ${repsTxt}`;
    else if (raw.acao === "ajustar_faixa") headline = `Para ${repsTxt}, comece com ${kgTxt}`;
    else if (raw.acao === "reduzir_carga") headline = `Alivie para ${kgTxt} hoje`;
    else if (raw.acao === "manter") headline = `Consolide ${kgTxt} com calma`;

    const safetyTip = raw.alertaIsoVolume
      ? "Calculamos um peso seguro para proteger suas articulações na troca de repetições."
      : null;

    return {
      headline,
      body: raw.explicacao,
      safetyTip,
    };
  }, [activeExercise, targetReps, sessions]);

  const handleSelectZone = (zone: MuscleZoneId) => {
    setSelectedZone((prev) => (prev === zone ? "all" : zone));
    setFocusedPoint(null);
  };

  const handleSelectExercise = (key: string) => {
    setSelectedExerciseKey(key);
    setFocusedPoint(null);
  };

  const handleChangeChartMode = (mode: ChartMode) => {
    setChartMode(mode);
    setFocusedPoint(null);
  };

  return {
    chartWidth,
    bodySide,
    setBodySide,
    selectedZone,
    setSelectedZone,
    zonesMap,
    heroStats,
    filteredExercises,
    hasExactZoneMatches,
    activeExercise,
    activeStatus,
    chartMode,
    chartColor,
    chartPoints,
    yAxisScale,
    chartSpacing,
    targetReps,
    setTargetReps,
    focusedPoint,
    setFocusedPoint,
    nextSessionCoach,
    handleSelectZone,
    handleSelectExercise,
    handleChangeChartMode,
  };
}