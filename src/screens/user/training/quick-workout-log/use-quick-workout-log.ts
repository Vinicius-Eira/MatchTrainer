import { useEffect, useMemo, useRef, useState } from "react";
import { TipoCarga } from "../../../../domain/training-engine/types";
import {
  calcularResumoSessao,
  incrementoPadraoPorTipo,
  inferirTipoCargaPorNome,
  parseCargaKg,
  parseRepsRealizadas,
} from "../../../../domain/training-engine/volume-engine";
import { supabase } from "../../../../services/supabase";

export const MUSCLE_GROUPS = ["Peito", "Costas", "Pernas", "Ombros", "Braços", "Glúteos", "Abdômen"] as const;

export const QUICK_EXERCISES_BY_GROUP: Record<string, string[]> = {
  Peito: ["Supino Reto", "Supino Inclinado Halter", "Crucifixo Máquina", "Cross Over"],
  Costas: ["Puxada Frontal", "Remada Curvada", "Remada Baixa", "Serrote Unilateral"],
  Pernas: ["Agachamento Livre", "Leg Press 45", "Cadeira Extensora", "Mesa Flexora", "Panturrilha em Pé"],
  Ombros: ["Desenvolvimento Halter", "Elevação Lateral", "Elevação Frontal", "Crucifixo Inverso"],
  Braços: ["Rosca Direta", "Rosca Alternada Halter", "Tríceps Corda", "Tríceps Testa"],
  Glúteos: ["Elevação Pélvica", "Búlgaro Unilateral", "Cadeira Abdutora", "Stiff"],
  Abdômen: ["Abdominal Supra", "Abdominal Infra", "Prancha", "Abdominal Corda"],
};

export const LOAD_TYPE_OPTIONS: { id: TipoCarga; label: string }[] = [
  { id: "barra_maquina", label: "Barra/Máq." },
  { id: "halter_por_lado", label: "Halter (lado)" },
  { id: "unilateral", label: "Unilateral" },
  { id: "peso_corporal", label: "Corporal" },
];

export const DURATION_OPTIONS = [30, 45, 60, 75];

export const INTENSITY_OPTIONS: { label: string; rpe: number; color: string }[] = [
  { label: "Leve", rpe: 4, color: "#4ADE80" },
  { label: "Moderado", rpe: 7, color: "#FBBF24" },
  { label: "Intenso", rpe: 8, color: "#FF6B00" },
  { label: "Máximo", rpe: 10, color: "#EF4444" },
];

export interface QuickSetItem {
  id: string;
  numero: number;
  reps_feitas: string;
  carga_feita: string;
}

export interface QuickExerciseItem {
  id: string;
  nome: string;
  grupo_muscular: string;
  tipo_carga: TipoCarga;
  series: QuickSetItem[];
}

export function useQuickWorkoutLog(navigation: any, route: any) {
  const { conexaoId, pesoCorporal = null } = route?.params || {};

  const [selectedGroup, setSelectedGroup] = useState<string>("Peito");
  const [customExerciseName, setCustomExerciseName] = useState("");
  const [exercises, setExercises] = useState<QuickExerciseItem[]>([]);
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [selectedRpe, setSelectedRpe] = useState<number>(7);
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState<{
    visible: boolean;
    type: "warning" | "error";
    title: string;
    message: string;
  }>({ visible: false, type: "warning", title: "", message: "" });

  const [successModal, setSuccessModal] = useState<{
    visible: boolean;
    volumeKg: number;
    totalSets: number;
    exercisesCount: number;
    conexaoIdSalva: string | null;
  }>({ visible: false, volumeKg: 0, totalSets: 0, exercisesCount: 0, conexaoIdSalva: null });

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const showFeedback = (type: "warning" | "error", title: string, message: string) => {
    if (!isMountedRef.current) return;
    setCancelModalVisible(false);
    setFeedbackModal({ visible: true, type, title, message });
  };

  const closeFeedback = () => setFeedbackModal((prev) => ({ ...prev, visible: false }));

  const addExercise = (rawName: string, groupOverride?: string) => {
    const cleanName = rawName.trim();
    if (!cleanName) return;

    const grupo = groupOverride || selectedGroup;
    const tipoCarga = inferirTipoCargaPorNome(cleanName);
    const uid = `ql-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const novoEx: QuickExerciseItem = {
      id: uid,
      nome: cleanName,
      grupo_muscular: grupo,
      tipo_carga: tipoCarga,
      series: [
        { id: `${uid}-s1`, numero: 1, reps_feitas: "10", carga_feita: "" },
        { id: `${uid}-s2`, numero: 2, reps_feitas: "10", carga_feita: "" },
        { id: `${uid}-s3`, numero: 3, reps_feitas: "10", carga_feita: "" },
      ],
    };

    setExercises((prev) => [...prev, novoEx]);
    setCustomExerciseName("");
  };

  const removeExercise = (exId: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== exId));
  };

  const changeLoadType = (exId: string, tipo: TipoCarga) => {
    setExercises((prev) => prev.map((ex) => (ex.id === exId ? { ...ex, tipo_carga: tipo } : ex)));
  };

  const updateSetField = (exId: string, setId: string, field: "reps_feitas" | "carga_feita", value: string) => {
    const raw = typeof value === "string" ? value : "";
    let sanitized = raw;
    if (field === "reps_feitas") {
      sanitized = raw.replace(/[^0-9]/g, "").slice(0, 4);
    } else {
      const cleaned = raw.replace(/[^0-9.,]/g, "");
      const parts = cleaned.split(/[.,]/);
      sanitized = parts.length <= 1 ? cleaned.slice(0, 6) : `${parts[0]}.${parts.slice(1).join("")}`.slice(0, 6);
    }

    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exId
          ? {
              ...ex,
              series: ex.series.map((s) => (s.id === setId ? { ...s, [field]: sanitized } : s)),
            }
          : ex
      )
    );
  };

  const addSet = (exId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = ex.series[ex.series.length - 1];
        const nextNum = ex.series.length + 1;
        return {
          ...ex,
          series: [
            ...ex.series,
            {
              id: `${ex.id}-s${nextNum}-${Date.now()}`,
              numero: nextNum,
              reps_feitas: last?.reps_feitas || "10",
              carga_feita: last?.carga_feita || "",
            },
          ],
        };
      })
    );
  };

  const removeSet = (exId: string, setId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId || ex.series.length <= 1) return ex;
        const filtered = ex.series
          .filter((s) => s.id !== setId)
          .map((s, idx) => ({ ...s, numero: idx + 1 }));
        return { ...ex, series: filtered };
      })
    );
  };

  const normalizedPayload = useMemo(() => {
    return exercises.map((ex) => ({
      id: ex.id,
      nome: ex.nome,
      grupo_muscular: ex.grupo_muscular,
      tipo_carga: ex.tipo_carga,
      incremento_kg: incrementoPadraoPorTipo(ex.tipo_carga),
      descanso: 60,
      relato_dor: false,
      observacao_aluno: "",
      observacao_personal: null,
      series: ex.series.map((s) => {
        const { reps } = parseRepsRealizadas(s.reps_feitas);
        const carga = parseCargaKg(s.carga_feita);
        return {
          id: s.id,
          numero: s.numero,
          concluida: reps > 0 && (carga > 0 || ex.tipo_carga === "peso_corporal"),
          reps_alvo: reps > 0 ? String(reps) : "10",
          carga_alvo: "",
          tempo_alvo: "60s",
          reps_feitas: reps > 0 ? String(reps) : "0",
          carga_feita: s.carga_feita.trim(),
        };
      }),
    }));
  }, [exercises]);

  const liveSummary = useMemo(() => {
    const calc = calcularResumoSessao(
      {
        id: "quick-preview",
        data_inicio: new Date().toISOString(),
        tempo_total_segundos: durationMinutes * 60,
        esforco_rpe: selectedRpe,
        sentiu_dor: false,
        dados_execucao: normalizedPayload,
      },
      pesoCorporal
    );
    const volumeRaw = Number.isFinite(calc.volumeTotalKg) ? calc.volumeTotalKg : 0;
    const validSetsRaw = Number.isFinite(calc.totalSeriesValidas) ? calc.totalSeriesValidas : 0;
    const totalRepsRaw = Number.isFinite(calc.totalReps) ? calc.totalReps : 0;
    return {
      volumeKg: Math.round(volumeRaw),
      validSets: validSetsRaw,
      totalReps: totalRepsRaw,
    };
  }, [normalizedPayload, durationMinutes, selectedRpe, pesoCorporal]);

  const handleRequestClose = () => {
    if (exercises.length > 0) {
      setCancelModalVisible(true);
    } else {
      navigation.goBack();
    }
  };

  const confirmCancel = () => {
    setCancelModalVisible(false);
    navigation.goBack();
  };

  const saveQuickWorkout = async () => {
    if (exercises.length === 0) {
      showFeedback("warning", "Adicione um exercício", "Escolha ou digite pelo menos um exercício antes de salvar.");
      return;
    }

    if (liveSummary.validSets === 0) {
      showFeedback(
        "warning",
        "Informe carga e repetições",
        "Preencha o peso e as repetições de pelo menos uma série para registrar o treino."
      );
      return;
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado.");

      let cidFinal = conexaoId || null;

      if (!cidFinal) {
        const { data: con } = await supabase
          .from("conexoes")
          .select("id")
          .eq("usuario_id", user.id)
          .in("status", ["aluno_ativo", "aguardando_assinatura", "pendente"])
          .order("criado_em", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (con?.id) cidFinal = con.id;
      }

      const fimIso = new Date().toISOString();
      const inicioIso = new Date(Date.now() - durationMinutes * 60 * 1000).toISOString();

      const payload: Record<string, any> = {
        treino_id: null,
        origem: "registro_rapido",
        data_inicio: inicioIso,
        data_fim: fimIso,
        tempo_total_segundos: durationMinutes * 60,
        volume_total_kg: liveSummary.volumeKg,
        esforco_rpe: selectedRpe,
        sentiu_dor: false,
        observacao_geral: notes.trim() || null,
        dados_execucao: normalizedPayload,
      };

      if (cidFinal) {
        payload.conexao_id = cidFinal;
      } else {
        payload.user_id = user.id;
      }

      const { error } = await supabase.from("treinos_execucoes").insert([payload]);

      if (error) throw error;

      if (!isMountedRef.current) return;
      setSuccessModal({
        visible: true,
        volumeKg: liveSummary.volumeKg,
        totalSets: liveSummary.validSets,
        exercisesCount: exercises.length,
        conexaoIdSalva: cidFinal || null,
      });
    } catch (err: any) {
      if (isMountedRef.current) {
        showFeedback("error", "Erro ao Salvar", err?.message || "Não foi possível salvar seu treino livre agora.");
      }
    } finally {
      if (isMountedRef.current) {
        setSaving(false);
      }
    }
  };

  const finishSuccess = () => {
    const cidSalva = successModal.conexaoIdSalva;
    setSuccessModal((prev) => ({ ...prev, visible: false }));
    navigation.replace("Progress", cidSalva ? { conexaoId: cidSalva } : { modoAutonomo: true });
  };

  return {
    selectedGroup,
    setSelectedGroup,
    customExerciseName,
    setCustomExerciseName,
    exercises,
    durationMinutes,
    setDurationMinutes,
    selectedRpe,
    setSelectedRpe,
    notes,
    setNotes,
    saving,
    liveSummary,
    cancelModalVisible,
    setCancelModalVisible,
    feedbackModal,
    closeFeedback,
    successModal,
    addExercise,
    removeExercise,
    changeLoadType,
    updateSetField,
    addSet,
    removeSet,
    handleRequestClose,
    confirmCancel,
    saveQuickWorkout,
    finishSuccess,
  };
}