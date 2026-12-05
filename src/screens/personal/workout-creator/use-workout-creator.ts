import { useEffect, useState } from "react";
import type { AITrainingParams } from "../../../components/ai/ai-generator-modal";
import type { FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { supabase } from "../../../services/supabase";
import { WorkoutService } from "../../../services/workout-service";
import { useWorkoutCreatorStore } from "../../../store/use-workout-creator-store";
import { getAiCreditFeedback, parseAiCreditError } from "../../../utils/ai-credits";
import { vincularExerciciosDoCatalogo } from "./exercise-matcher";

interface FeedbackState {
  visible: boolean;
  variant: FeedbackModalVariant;
  kicker?: string;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
}

const INITIAL_FEEDBACK: FeedbackState = {
  visible: false,
  variant: "warning",
  title: "",
  message: "",
};

const mapDayFromDB = (day: any) => ({
  id: day.id,
  name: day.name,
  exercises: (day.planned_exercises || []).map((ex: any) => {
    const origin = ex.exercises || ex.global_exercises || {};

    return {
      id: ex.id,
      exercise_id: ex.exercise_id || null,
      global_exercise_id: ex.global_exercise_id || null,
      exercise_name: origin.name || ex.name || "Exercício Salvo",

      thumbnail_url: origin.thumbnail_url || origin.gif_url || origin.video_url || ex.custom_media_url || "",
      gif_url: origin.gif_url || "",
      video_url: origin.video_url || "",

      group_code: origin.muscle_group || origin.primaryMuscle || ex.group_code || "",
      sets: ex.sets || "3",
      reps_target: ex.reps_target || "10-12",
      weight_target: ex.weight_target || "",
      rest_seconds: ex.rest_seconds || "60",
      technique: ex.technique || "Normal",
      public_note: ex.public_note || "",
      private_note: ex.private_note || "",
      custom_media_url: ex.custom_media_url || "",
      target_rpe: ex.target_rpe || "",
    };
  }),
});

export function useWorkoutCreator(navigation: any, route: any) {
  const params = route?.params || {};
  const studentId = params.alunoId || params.studentId || params.usuarioId;
  const programIdToEdit = params.programIdToEdit || params.programId || params.id || params.workoutId;
  const isPresetMode = Boolean(params.isPresetMode);
  const isAutonomous = Boolean(params.isAutonomous);
  const openAIOnMount = Boolean(params.openAI);
  const openImportOnMount = Boolean(params.openImport);

  const store = useWorkoutCreatorStore();
  const { refreshEntitlements } = useEntitlements();

  const [isLoading, setIsLoading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isImportModalVisible, setIsImportModalVisible] = useState(false);
  const [presetsList, setPresetsList] = useState<any[]>([]);
  const [isFetchingPresets, setIsFetchingPresets] = useState(false);
  const [isAIModalVisible, setIsAIModalVisible] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiError, setAIError] = useState<string | null>(null);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAISuccessModal, setShowAISuccessModal] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(INITIAL_FEEDBACK);

  const clearAIError = () => setAIError(null);
  const closeFeedback = () => setFeedback((prev) => ({ ...prev, visible: false }));

  const showFeedback = (cfg: Omit<FeedbackState, "visible">) => {
    setFeedback({ ...cfg, visible: true });
  };

  useEffect(() => {
    const loadWorkout = async () => {
      if (!programIdToEdit) {
        if (typeof store?.reset === "function") {
          store.reset();
        }
        return;
      }

      setIsLoading(true);
      try {
        const { data, error } = await WorkoutService.getWorkoutById(programIdToEdit);
        if (error) throw new Error(error);
        if (data) {
          let mappedWeeks: any[] = [];
          if (Array.isArray(data.training_weeks) && data.training_weeks.length > 0) {
            mappedWeeks = data.training_weeks.map((week: any) => ({
              id: week.id,
              name: week.name,
              start_date: week.start_date,
              end_date: week.end_date,
              generalObservation: week.general_notes || "",
              days: (week.workout_days || []).map((day: any) => mapDayFromDB(day)),
            }));
          } else if (Array.isArray(data.workout_days)) {
            mappedWeeks = [
              {
                id: `week_${Date.now()}`,
                name: "Semana 1",
                start_date: null,
                end_date: null,
                generalObservation: data.general_observation || "",
                days: data.workout_days.map((day: any) => mapDayFromDB(day)),
              },
            ];
          }
          store?.hydrateWorkout?.(data.name || "", data.objective || "", mappedWeeks, data.id);
        }
      } catch (err: any) {
        showFeedback({
          variant: "danger",
          title: "Erro ao Carregar",
          message: "Não foi possível carregar o treino: " + (err?.message || "falha inesperada."),
          onConfirm: closeFeedback,
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadWorkout();
  }, [programIdToEdit]);

  const aiInitialMode: "import" | "manual" = openImportOnMount ? "import" : "manual";

  useEffect(() => {
    if ((openAIOnMount || openImportOnMount) && !programIdToEdit) {
      setIsAIModalVisible(true);
    }
  }, [openAIOnMount, openImportOnMount, programIdToEdit]);

  const handleOpenImportModal = async () => {
    try {
      setIsImportModalVisible(true);
      setIsFetchingPresets(true);
      const result = await WorkoutService.getGlobalPresets();
      if (result && result.success) {
        setPresetsList(Array.isArray(result.data) ? result.data : []);
      } else {
        setIsImportModalVisible(false);
        showFeedback({
          variant: "danger",
          title: "Erro ao Carregar Modelos",
          message: result?.error || "Falha ao carregar os modelos salvos.",
          onConfirm: closeFeedback,
        });
      }
    } catch {
      setIsImportModalVisible(false);
      showFeedback({
        variant: "danger",
        title: "Erro de Conexão",
        message: "Ocorreu um erro ao tentar buscar os modelos.",
        onConfirm: closeFeedback,
      });
    } finally {
      setIsFetchingPresets(false);
    }
  };

  const handleSelectPresetToImport = async (presetId: string) => {
    setIsImportModalVisible(false);
    setIsLoading(true);
    try {
      const { data, error } = await WorkoutService.getWorkoutById(presetId);
      if (error) throw new Error(error);
      if (data) {
        let mappedWeeks: any[] = [];

        if (Array.isArray(data.training_weeks) && data.training_weeks.length > 0) {
          mappedWeeks = data.training_weeks.map((week: any, wIndex: number) => ({
            id: `imp_w_${Date.now()}_${wIndex}`,
            name: week.name,
            start_date: null,
            end_date: null,
            generalObservation: week.general_notes || "",
            days: (week.workout_days || []).map((day: any, dIndex: number) => {
              const d = mapDayFromDB(day);
              d.id = `imp_d_${Date.now()}_${dIndex}`;
              d.exercises = d.exercises.map((e: any, eIndex: number) => ({
                ...e,
                id: `imp_e_${Date.now()}_${eIndex}`,
              }));
              return d;
            }),
          }));
        } else if (Array.isArray(data.workout_days)) {
          mappedWeeks = [
            {
              id: `week_${Date.now()}`,
              name: "Semana 1",
              start_date: null,
              end_date: null,
              generalObservation: data.general_observation || "",
              days: data.workout_days.map((day: any, dIndex: number) => {
                const d = mapDayFromDB(day);
                d.id = `imp_d_${Date.now()}_${dIndex}`;
                d.exercises = d.exercises.map((e: any, eIndex: number) => ({
                  ...e,
                  id: `imp_e_${Date.now()}_${eIndex}`,
                }));
                return d;
              }),
            },
          ];
        }

        store?.hydrateWorkout?.(data.name || "", data.objective || "", mappedWeeks, null);
        showFeedback({
          variant: "success",
          kicker: "MODELO IMPORTADO",
          title: "Pronto para editar!",
          message: "O modelo e todas as mídias dos exercícios foram carregados na ficha.",
          confirmText: "Continuar",
          onConfirm: closeFeedback,
        });
      }
    } catch {
      showFeedback({
        variant: "danger",
        title: "Erro ao Importar",
        message: "Não foi possível importar este modelo agora.",
        onConfirm: closeFeedback,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const extrairMensagemErroEdgeFunction = async (error: any, data: any): Promise<string> => {
    if (data && typeof data === "object" && typeof data.error === "string" && data.error.trim()) {
      return data.error.trim();
    }

    if (error?.context && typeof error.context.json === "function") {
      try {
        const parsedBody = await error.context.json();
        if (parsedBody && typeof parsedBody.error === "string" && parsedBody.error.trim()) {
          return parsedBody.error.trim();
        }
      } catch {
      }
    }

    const rawMsg = String(error?.message || "");
    if (rawMsg.toLowerCase().includes("timeout") || rawMsg.toLowerCase().includes("tempo esgotado")) {
      return "A geração demorou mais do que o esperado. Seus dados foram mantidos; toque em Tentar Novamente.";
    }
    if (rawMsg.includes("503") || rawMsg.toUpperCase().includes("UNAVAILABLE")) {
      return "A IA está com alta demanda no momento. Seus dados foram mantidos; toque em Tentar Novamente em alguns segundos.";
    }
    if (rawMsg.toLowerCase().includes("network") || rawMsg.toLowerCase().includes("failed to fetch")) {
      return "Falha de conexão com o servidor. Verifique sua internet e toque em Tentar Novamente.";
    }

    return "Não foi possível gerar o treino agora. Seus dados foram mantidos; toque em Tentar Novamente.";
  };

  const handleGenerateAITraining = async (aiParams: AITrainingParams) => {
    setIsGeneratingAI(true);
    setAIError(null);

    try {
      const invokePromise = supabase.functions.invoke("AI-Treino", {
        body: {
          isImport: Boolean(aiParams.isImport),
          nivel: aiParams.nivel,
          objetivo: aiParams.objetivo,
          frequencia: aiParams.frequencia,
          semanas: aiParams.semanas,
          restricoes: aiParams.restricoes,
          base64Image: aiParams.base64Image,
          imageMimeType: aiParams.imageMimeType,
          pdfBase64: aiParams.pdfBase64,
          csvContent: aiParams.csvContent,
          csvName: aiParams.csvName,
          rawText: aiParams.rawText,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Tempo esgotado ao gerar o treino com IA. Tente novamente.")), 75000)
      );

      const { data, error } = await Promise.race([invokePromise, timeoutPromise]);

      if (error || !data?.success || !data?.data) {
        let parsedBody: any = data;
        if (!parsedBody && error?.context && typeof error.context.json === "function") {
          try { parsedBody = await error.context.json(); } catch {}
        }
        const creditErr = parseAiCreditError(parsedBody, error?.context?.status);
        if (creditErr) {
          const fb = getAiCreditFeedback(creditErr);
          setIsAIModalVisible(false);
          refreshEntitlements();
          setTimeout(() => {
            setFeedback({
              visible: true,
              variant: "warning",
              kicker: "CRÉDITOS DE IA",
              title: fb.title,
              message: fb.message,
              confirmText: fb.confirmText,
              onConfirm: () => {
                closeFeedback();
                navigation.navigate("PlanosScreen", { foco: "planos", origem: "ai_treino" });
              },
            });
          }, 150);
          return;
        }
        const mensagemAmigavel = await extrairMensagemErroEdgeFunction(error, data);
        setAIError(mensagemAmigavel);
        return;
      }

      const treinoIA = data.data;
      if (!Array.isArray(treinoIA.weeks) || treinoIA.weeks.length === 0) {
        setAIError("A IA retornou uma ficha incompleta. Seus dados foram mantidos; toque em Tentar Novamente.");
        return;
      }

      const temExerciciosSemVinculoServidor = (treinoIA.weeks || []).some((w: any) =>
        (w.days || []).some((d: any) =>
          (d.exercises || []).some(
            (ex: any) => !ex.exercise_id || (ex.catalog_source !== "global" && ex.catalog_source !== "personal") || !ex.media_url
          )
        )
      );

      if (temExerciciosSemVinculoServidor) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const personalId = session?.user?.id;

        const [{ data: globais }, { data: pessoais }] = await Promise.all([
          supabase.from("global_exercises").select("id, name, gif_url, muscle_group"),
          personalId
            ? supabase
                .from("exercises")
                .select("id, name, gif_url, video_url, thumbnail_url, muscle_group, personal_id")
                .or(`personal_id.eq.${personalId},personal_id.is.null`)
            : Promise.resolve({ data: [] as any[] }),
        ]);

        const pessoaisDoUsuario = (pessoais || []).filter((p: any) => p.personal_id === personalId);
        const globaisDaTabelaExercises = (pessoais || []).filter((p: any) => !p.personal_id);

        vincularExerciciosDoCatalogo(
          treinoIA.weeks,
          pessoaisDoUsuario,
          [...(globais || []), ...globaisDaTabelaExercises]
        );
      } else {
        vincularExerciciosDoCatalogo(treinoIA.weeks, [], []);
      }

      store?.hydrateWorkout?.(treinoIA.programName || "Projeto IA", treinoIA.objective || "", treinoIA.weeks || [], null);

      if (typeof data.remaining === "number") {
        await refreshEntitlements().catch(() => {});
      } else {
        refreshEntitlements().catch(() => {});
      }
      setAIError(null);
      setIsAIModalVisible(false);
      setShowAISuccessModal(true);
    } catch (error: any) {
      const mensagemAmigavel = await extrairMensagemErroEdgeFunction(error, null);
      setAIError(mensagemAmigavel);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleSaveAndPublish = async () => {
    if (!store?.programName?.trim()) {
      showFeedback({
        variant: "warning",
        kicker: "CAMPO OBRIGATÓRIO",
        title: "Falta o nome da ficha",
        message: "Dê um nome para o programa antes de salvar ou publicar.",
        confirmText: "Entendi",
        onConfirm: closeFeedback,
      });
      return;
    }
    if (!isPresetMode && !isAutonomous && !studentId) {
      showFeedback({
        variant: "danger",
        title: "Aluno Não Identificado",
        message: "O ID do aluno não foi encontrado nesta tela. Volte e tente abrir novamente.",
        onConfirm: closeFeedback,
      });
      return;
    }

    setIsPublishing(true);

    const dataInicialBase = new Date();
    const weeksList = Array.isArray(store?.weeks) ? store.weeks : [];

    const cleanedWeeks = weeksList.map((week, index) => {
      let finalStart = week.start_date;
      let finalEnd = week.end_date;

      if (!finalStart || !finalEnd) {
        const startDate = new Date(dataInicialBase);
        startDate.setDate(startDate.getDate() + index * 7);

        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 6);

        finalStart = startDate.toISOString().split("T")[0];
        finalEnd = endDate.toISOString().split("T")[0];
      }

      return {
        ...week,
        start_date: finalStart,
        end_date: finalEnd,
        days: (Array.isArray(week.days) ? week.days : []).map((day) => ({
          ...day,
          exercises: (Array.isArray(day.exercises) ? day.exercises : []).map((ex) => ({
            ...ex,
            exercise_id: ex.exercise_id || undefined,
            global_exercise_id: ex.global_exercise_id || undefined,
            public_note: ex.public_note || undefined,
            private_note: ex.private_note || undefined,
          })),
        })),
      };
    });

    const result = await WorkoutService.publishWorkout(
      isPresetMode || isAutonomous ? null : studentId,
      store.programName,
      store.objective || "",
      cleanedWeeks as any,
      store.programId,
      isPresetMode,
      isAutonomous
    );
    setIsPublishing(false);

    if (result.success) {
      store?.reset?.();
      setShowSuccessModal(true);
    } else {
      showFeedback({
        variant: "danger",
        title: "Erro ao Salvar",
        message: result.error || "Não foi possível publicar a ficha agora.",
        onConfirm: closeFeedback,
      });
    }
  };

  const requestRemoveWeek = (weekId: string, weekName: string) => {
    showFeedback({
      variant: "danger",
      kicker: "EXCLUIR SEMANA",
      title: `Remover ${weekName}?`,
      message: "Todos os dias e exercícios dentro desta semana serão removidos da ficha.",
      cancelText: "Cancelar",
      confirmText: "Excluir",
      onConfirm: () => {
        store?.removeWeek?.(weekId);
        closeFeedback();
      },
    });
  };

  const requestRemoveDay = (weekId: string, dayId: string, dayName: string) => {
    showFeedback({
      variant: "danger",
      kicker: "EXCLUIR TREINO",
      title: `Remover ${dayName}?`,
      message: "Os exercícios configurados neste dia serão removidos.",
      cancelText: "Cancelar",
      confirmText: "Excluir",
      onConfirm: () => {
        store?.removeDay?.(weekId, dayId);
        closeFeedback();
      },
    });
  };

  const handleArchiveWorkout = () => {
    showFeedback({
      variant: "warning",
      kicker: "ARQUIVAR FICHA",
      title: "Mover para o histórico?",
      message: "A ficha deixará de aparecer nos treinos ativos e ficará salva no histórico do aluno.",
      cancelText: "Cancelar",
      confirmText: "Arquivar",
      onConfirm: async () => {
        closeFeedback();
        setIsLoading(true);
        const { error } = await supabase
          .from("training_programs")
          .update({ is_active: false, status: "arquivado" })
          .eq("id", programIdToEdit);
        setIsLoading(false);

        if (error) {
          showFeedback({
            variant: "danger",
            title: "Erro ao Arquivar",
            message: "Não foi possível arquivar esta ficha agora.",
            onConfirm: closeFeedback,
          });
        } else {
          showFeedback({
            variant: "success",
            kicker: "FICHA ARQUIVADA",
            title: "Movida para o histórico!",
            message: "Você pode consultar ou restaurar esta ficha quando quiser.",
            confirmText: "Voltar",
            onConfirm: () => {
              closeFeedback();
              navigation.goBack();
            },
          });
        }
      },
    });
  };

  const handleDeleteWorkout = () => {
    showFeedback({
      variant: "danger",
      kicker: "EXCLUSÃO PERMANENTE",
      title: "Excluir esta ficha?",
      message: "Esta ação apagará a ficha definitivamente e não poderá ser desfeita.",
      cancelText: "Cancelar",
      confirmText: "Excluir",
      onConfirm: async () => {
        closeFeedback();
        setIsLoading(true);
        const { error } = await supabase.from("training_programs").delete().eq("id", programIdToEdit);
        setIsLoading(false);

        if (error) {
          showFeedback({
            variant: "danger",
            title: "Erro ao Excluir",
            message: "Não foi possível excluir esta ficha agora.",
            onConfirm: closeFeedback,
          });
        } else {
          showFeedback({
            variant: "success",
            kicker: "FICHA EXCLUÍDA",
            title: "Removida com sucesso",
            message: "A ficha foi apagada definitivamente.",
            confirmText: "Voltar",
            onConfirm: () => {
              closeFeedback();
              navigation.goBack();
            },
          });
        }
      },
    });
  };

  return {
    store,
    isPresetMode,
    programIdToEdit,
    isLoading,
    isPublishing,
    isImportModalVisible,
    setIsImportModalVisible,
    presetsList,
    isFetchingPresets,
    isAIModalVisible,
    setIsAIModalVisible,
    isGeneratingAI,
    aiError,
    aiInitialMode,
    clearAIError,
    showSuccessModal,
    setShowSuccessModal,
    showAISuccessModal,
    setShowAISuccessModal,
    feedback,
    closeFeedback,
    handleOpenImportModal,
    handleSelectPresetToImport,
    handleGenerateAITraining,
    handleSaveAndPublish,
    handleArchiveWorkout,
    handleDeleteWorkout,
    requestRemoveWeek,
    requestRemoveDay,
  };
}