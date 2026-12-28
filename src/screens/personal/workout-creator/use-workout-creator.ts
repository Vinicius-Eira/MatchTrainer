import { useCallback, useEffect, useRef, useState } from "react";
import type { AITrainingParams } from "../../../components/ai/ai-generator-modal";
import { isNativeVideoUrl } from "../../../components/exercise/exercise-media-player";
import type { FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { supabase } from "../../../services/supabase";
import { idProgramaAutonomo, salvarProgramaAutonomo } from "../../../services/treino/rotinas-service";
import { WorkoutService } from "../../../services/workout-service";
import { useWorkoutCreatorStore, type DraftWeek } from "../../../store/use-workout-creator-store";
import { getAiCreditFeedback, parseAiCreditError } from "../../../utils/ai-credits";
import { isValidVideoThumbnailUrl } from "../../../utils/video-thumbnail";
import { isYouTubeUrl } from "../../../utils/youtube";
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

export interface PreviewMediaState {
  url: string;
  title: string;
  thumbnailUrl?: string;
}

const INITIAL_FEEDBACK: FeedbackState = {
  visible: false,
  variant: "warning",
  title: "",
  message: "",
};

const toSafeFieldString = (val: unknown, fallback = ""): string => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : fallback;
  if (typeof val === "string") {
    const trimmed = val.trim().toLowerCase();
    if (trimmed === "nan" || trimmed === "undefined" || trimmed === "null") return fallback;
    return val;
  }
  return fallback;
};

const resolveImageThumbnail = (...candidates: unknown[]): string => {
  for (const candidate of candidates) {
    const raw = toSafeFieldString(candidate).trim();
    if (!raw) continue;
    if (isYouTubeUrl(raw) || isNativeVideoUrl(raw)) continue;
    if (isValidVideoThumbnailUrl(raw)) return raw;
  }
  return "";
};

const mapDayFromDB = (day: any) => ({
  id: toSafeFieldString(day?.id).trim() || `day_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  name: toSafeFieldString(day?.name, "Treino A").trim() || "Treino A",
  exercises: (Array.isArray(day?.planned_exercises) ? day.planned_exercises : []).map((ex: any) => {
    const origin = ex?.exercises || ex?.global_exercises || {};
    const videoUrl = toSafeFieldString(origin.video_url).trim();
    const gifUrl = toSafeFieldString(origin.gif_url).trim();
    const customMediaUrl = toSafeFieldString(ex?.custom_media_url).trim();

    return {
      id: toSafeFieldString(ex?.id).trim() || `ex_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      exercise_id: ex?.exercise_id || null,
      global_exercise_id: ex?.global_exercise_id || null,
      exercise_name: toSafeFieldString(origin.name || ex?.name, "Exercício Salvo").trim() || "Exercício Salvo",
      thumbnail_url: resolveImageThumbnail(origin.thumbnail_url, gifUrl, customMediaUrl),
      gif_url: gifUrl,
      video_url: videoUrl,
      group_code: toSafeFieldString(origin.muscle_group || origin.primaryMuscle || ex?.group_code, "Geral").trim() || "Geral",
      sets: toSafeFieldString(ex?.sets, "3").trim() || "3",
      reps_target: toSafeFieldString(ex?.reps_target, "10-12"),
      weight_target: toSafeFieldString(ex?.weight_target, ""),
      rest_seconds: toSafeFieldString(ex?.rest_seconds, "60").trim() || "60",
      technique: toSafeFieldString(ex?.technique, "Normal").trim() || "Normal",
      public_note: toSafeFieldString(ex?.public_note, ""),
      private_note: toSafeFieldString(ex?.private_note, ""),
      custom_media_url: customMediaUrl,
      target_rpe: toSafeFieldString(ex?.target_rpe, ""),
    };
  }),
});

const ordemDoDia = (dia: any) => (Number.isFinite(Number(dia?.order_index)) ? Number(dia.order_index) : 0);

const semanasDoProgramaAutonomo = (programa: any): any[] => {
  const semanas = (Array.isArray(programa?.training_weeks) ? programa.training_weeks : [])
    .filter(Boolean)
    .sort((a: any, b: any) => String(a?.created_at || "").localeCompare(String(b?.created_at || "")));
  const soltos = (Array.isArray(programa?.workout_days) ? programa.workout_days : [])
    .filter((dia: any) => dia && !dia.week_id)
    .sort((a: any, b: any) => ordemDoDia(a) - ordemDoDia(b));
  if (semanas.length === 0) {
    return soltos.length > 0
      ? [{ id: `week_${Date.now()}`, name: "Rotinas", start_date: null, end_date: null, generalObservation: "", days: soltos.map(mapDayFromDB) }]
      : [];
  }
  return semanas.map((semana: any, indice: number) => {
    const dias = (Array.isArray(semana.workout_days) ? semana.workout_days : [])
      .filter(Boolean)
      .sort((a: any, b: any) => ordemDoDia(a) - ordemDoDia(b));
    return {
      id: semana.id,
      name: semana.name,
      start_date: semana.start_date,
      end_date: semana.end_date,
      generalObservation: toSafeFieldString(semana.general_notes, ""),
      days: [...dias, ...(indice === 0 ? soltos : [])].map(mapDayFromDB),
    };
  });
};

const focarRotinaAutonoma = (rotinaId: string | null, novaRotina: boolean) => {
  const estado = useWorkoutCreatorStore.getState();
  if (rotinaId) {
    const semana = estado.weeks.find((w) => w.days.some((d) => d.id === rotinaId));
    if (semana) {
      estado.setActiveWeek(semana.id);
      useWorkoutCreatorStore.getState().setActiveDay(rotinaId);
      return;
    }
  }
  if (!novaRotina) return;
  const semana = estado.weeks[0];
  if (!semana) return;
  const vazia = semana.days.find((d) => d.exercises.length === 0);
  estado.setActiveWeek(semana.id);
  if (vazia) useWorkoutCreatorStore.getState().setActiveDay(vazia.id);
  else useWorkoutCreatorStore.getState().addDay(semana.id);
};

const acrescentarRotinasDaIA = (treinoIA: any) => {
  const estado = useWorkoutCreatorStore.getState();
  const primeiraSemana = Array.isArray(treinoIA?.weeks) ? treinoIA.weeks[0] : null;
  const diasIA = Array.isArray(primeiraSemana?.days) ? primeiraSemana.days : [];
  const semanas: any[] = estado.weeks
    .map((semana) => ({ ...semana, days: semana.days.filter((dia) => dia.exercises.length > 0) }))
    .filter((semana, indice) => indice === 0 || semana.days.length > 0);
  const existentes = semanas[0]?.days.length ?? 0;
  if (semanas.length === 0) {
    semanas.push({ id: `week_${Date.now()}`, name: "Rotinas", start_date: null, end_date: null, generalObservation: "", days: diasIA });
  } else {
    semanas[0] = { ...semanas[0], days: [...semanas[0].days, ...diasIA] };
  }
  estado.hydrateWorkout(
    estado.programName.trim() || "Minhas rotinas",
    estado.objective || toSafeFieldString(treinoIA?.objective, ""),
    semanas,
    estado.programId
  );
  const atualizado = useWorkoutCreatorStore.getState();
  const primeiraNova = atualizado.weeks[0]?.days[existentes];
  if (primeiraNova) atualizado.setActiveDay(primeiraNova.id);
};

export function useWorkoutCreator(navigation: any, route: any) {
  const params = route?.params || {};
  const studentId = params.alunoId || params.studentId || params.usuarioId;
  const programIdToEdit = params.programIdToEdit || params.programId || params.id || params.workoutId;
  const isPresetMode = Boolean(params.isPresetMode);
  const isAutonomous = Boolean(params.isAutonomous);
  const rotinaFocoId: string | null = typeof params.rotinaId === "string" ? params.rotinaId : null;
  const novaRotina = Boolean(params.novaRotina);
  const openAIOnMount = Boolean(params.openAI);
  const openImportOnMount = Boolean(params.openImport);

  const store = useWorkoutCreatorStore();
  const { refreshEntitlements } = useEntitlements();

  const [isLoading, setIsLoading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isImportModalVisible, setIsImportModalVisible] = useState(false);
  const [presetsList, setPresetsList] = useState<any[]>([]);
  const [isFetchingPresets, setIsFetchingPresets] = useState(false);
  const [isAIModalVisible, setIsAIModalVisible] = useState(() => (openAIOnMount || openImportOnMount) && !programIdToEdit);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiError, setAIError] = useState<string | null>(null);
  const [previewMedia, setPreviewMedia] = useState<PreviewMediaState | null>(null);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAISuccessModal, setShowAISuccessModal] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(INITIAL_FEEDBACK);

  const isMountedRef = useRef(true);
  const modalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (modalTimerRef.current) {
        clearTimeout(modalTimerRef.current);
        modalTimerRef.current = null;
      }
    };
  }, []);

  const openAfterModalClose = useCallback((fn: () => void) => {
    if (modalTimerRef.current) {
      clearTimeout(modalTimerRef.current);
    }
    modalTimerRef.current = setTimeout(() => {
      modalTimerRef.current = null;
      if (isMountedRef.current) {
        fn();
      }
    }, 240);
  }, []);

  const clearAIError = useCallback(() => setAIError(null), []);
  const closeFeedback = useCallback(() => setFeedback((prev) => ({ ...prev, visible: false })), []);

  const showFeedback = useCallback((cfg: Omit<FeedbackState, "visible">) => {
    if (!isMountedRef.current) return;
    setPreviewMedia(null);
    setFeedback({ ...cfg, visible: true });
  }, []);

  const handleOpenPreviewMedia = useCallback((url: string, title: string, thumbnailUrl?: string) => {
    if (!url || !isMountedRef.current) return;
    setPreviewMedia({ url, title, thumbnailUrl });
  }, []);

  const handleClosePreviewMedia = useCallback(() => {
    setPreviewMedia(null);
  }, []);

  const handleCardFeedback = useCallback(
    (variant: FeedbackModalVariant, title: string, message: string) => {
      showFeedback({ variant, title, message, onConfirm: closeFeedback });
    },
    [showFeedback, closeFeedback]
  );

  useEffect(() => {
    let active = true;

    const loadAutonomo = async () => {
      setIsLoading(true);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const userId = session?.user?.id;
        const alvo = programIdToEdit || (userId ? await idProgramaAutonomo(userId) : null);
        if (!active || !isMountedRef.current) return;
        if (!alvo) {
          useWorkoutCreatorStore.getState().reset();
          useWorkoutCreatorStore.getState().setProgramName("Minhas rotinas");
          return;
        }
        const { data, error } = await WorkoutService.getWorkoutById(alvo);
        if (!active || !isMountedRef.current) return;
        if (error) throw new Error(error);
        useWorkoutCreatorStore.getState().hydrateWorkout(
          toSafeFieldString(data?.name, "").trim() || "Minhas rotinas",
          toSafeFieldString(data?.objective, ""),
          semanasDoProgramaAutonomo(data),
          data?.id || alvo
        );
        focarRotinaAutonoma(rotinaFocoId, novaRotina);
      } catch (err: any) {
        if (!active || !isMountedRef.current) return;
        showFeedback({
          variant: "danger",
          title: "Erro ao Carregar",
          message: "Não foi possível carregar suas rotinas: " + (err?.message || "falha inesperada."),
          onConfirm: closeFeedback,
        });
      } finally {
        if (active && isMountedRef.current) {
          setIsLoading(false);
        }
      }
    };

    const loadWorkout = async () => {
      if (isAutonomous) {
        await loadAutonomo();
        return;
      }
      if (!programIdToEdit) {
        useWorkoutCreatorStore.getState().reset();
        return;
      }

      setIsLoading(true);
      try {
        const { data, error } = await WorkoutService.getWorkoutById(programIdToEdit);
        if (!active || !isMountedRef.current) return;
        if (error) throw new Error(error);
        if (data) {
          let mappedWeeks: any[] = [];
          if (Array.isArray(data.training_weeks) && data.training_weeks.length > 0) {
            mappedWeeks = data.training_weeks.map((week: any) => ({
              id: week.id,
              name: week.name,
              start_date: week.start_date,
              end_date: week.end_date,
              generalObservation: toSafeFieldString(week.general_notes, ""),
              days: (Array.isArray(week.workout_days) ? week.workout_days : []).map((day: any) => mapDayFromDB(day)),
            }));
          } else if (Array.isArray(data.workout_days)) {
            mappedWeeks = [
              {
                id: `week_${Date.now()}`,
                name: "Semana 1",
                start_date: null,
                end_date: null,
                generalObservation: toSafeFieldString(data.general_observation, ""),
                days: data.workout_days.map((day: any) => mapDayFromDB(day)),
              },
            ];
          }
          useWorkoutCreatorStore.getState().hydrateWorkout(
            toSafeFieldString(data.name, ""),
            toSafeFieldString(data.objective, ""),
            mappedWeeks,
            data.id
          );
        }
      } catch (err: any) {
        if (!active || !isMountedRef.current) return;
        showFeedback({
          variant: "danger",
          title: "Erro ao Carregar",
          message: "Não foi possível carregar o treino: " + (err?.message || "falha inesperada."),
          onConfirm: closeFeedback,
        });
      } finally {
        if (active && isMountedRef.current) {
          setIsLoading(false);
        }
      }
    };

    loadWorkout();

    return () => {
      active = false;
    };
  }, [programIdToEdit, showFeedback, closeFeedback, isAutonomous, rotinaFocoId, novaRotina]);

  const aiInitialMode: "import" | "manual" = openImportOnMount ? "import" : "manual";

  const handleOpenImportModal = async () => {
    try {
      setPreviewMedia(null);
      setIsImportModalVisible(true);
      setIsFetchingPresets(true);
      const result = await WorkoutService.getGlobalPresets();
      if (!isMountedRef.current) return;
      if (result && result.success) {
        setPresetsList(Array.isArray(result.data) ? result.data : []);
      } else {
        setIsImportModalVisible(false);
        const errMsg = result?.error || "Falha ao carregar os modelos salvos.";
        openAfterModalClose(() => {
          showFeedback({
            variant: "danger",
            title: "Erro ao Carregar Modelos",
            message: errMsg,
            onConfirm: closeFeedback,
          });
        });
      }
    } catch {
      if (!isMountedRef.current) return;
      setIsImportModalVisible(false);
      openAfterModalClose(() => {
        showFeedback({
          variant: "danger",
          title: "Erro de Conexão",
          message: "Ocorreu um erro ao tentar buscar os modelos.",
          onConfirm: closeFeedback,
        });
      });
    } finally {
      if (isMountedRef.current) {
        setIsFetchingPresets(false);
      }
    }
  };

  const handleSelectPresetToImport = async (presetId: string) => {
    setIsImportModalVisible(false);
    setIsLoading(true);
    try {
      const { data, error } = await WorkoutService.getWorkoutById(presetId);
      if (!isMountedRef.current) return;
      if (error) throw new Error(error);
      if (data) {
        let mappedWeeks: any[] = [];

        if (Array.isArray(data.training_weeks) && data.training_weeks.length > 0) {
          mappedWeeks = data.training_weeks.map((week: any, wIndex: number) => ({
            id: `imp_w_${Date.now()}_${wIndex}`,
            name: toSafeFieldString(week?.name, `Semana ${wIndex + 1}`),
            start_date: null,
            end_date: null,
            generalObservation: toSafeFieldString(week?.general_notes, ""),
            days: (Array.isArray(week?.workout_days) ? week.workout_days : []).map((day: any, dIndex: number) => {
              const d = mapDayFromDB(day);
              d.id = `imp_d_${Date.now()}_${wIndex}_${dIndex}`;
              d.exercises = d.exercises.map((e: any, eIndex: number) => ({
                ...e,
                id: `imp_e_${Date.now()}_${wIndex}_${dIndex}_${eIndex}`,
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
              generalObservation: toSafeFieldString(data.general_observation, ""),
              days: data.workout_days.map((day: any, dIndex: number) => {
                const d = mapDayFromDB(day);
                d.id = `imp_d_${Date.now()}_${dIndex}`;
                d.exercises = d.exercises.map((e: any, eIndex: number) => ({
                  ...e,
                  id: `imp_e_${Date.now()}_${dIndex}_${eIndex}`,
                }));
                return d;
              }),
            },
          ];
        }

        useWorkoutCreatorStore.getState().hydrateWorkout(
          toSafeFieldString(data.name, ""),
          toSafeFieldString(data.objective, ""),
          mappedWeeks,
          null
        );
        openAfterModalClose(() => {
          showFeedback({
            variant: "success",
            kicker: "MODELO IMPORTADO",
            title: "Pronto para editar!",
            message: "O modelo e todas as mídias dos exercícios foram carregados na ficha.",
            confirmText: "Continuar",
            onConfirm: closeFeedback,
          });
        });
      }
    } catch {
      if (!isMountedRef.current) return;
      openAfterModalClose(() => {
        showFeedback({
          variant: "danger",
          title: "Erro ao Importar",
          message: "Não foi possível importar este modelo agora.",
          onConfirm: closeFeedback,
        });
      });
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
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
      } catch {}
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
      if (!isMountedRef.current) return;

      if (error || !data?.success || !data?.data) {
        let parsedBody: any = data;
        if (!parsedBody && error?.context && typeof error.context.json === "function") {
          try { parsedBody = await error.context.json(); } catch {}
        }
        const creditErr = parseAiCreditError(parsedBody, error?.context?.status);
        if (creditErr) {
          const fb = getAiCreditFeedback(creditErr);
          setIsAIModalVisible(false);
          refreshEntitlements().catch(() => {});
          openAfterModalClose(() => {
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
          });
          return;
        }
        const mensagemAmigavel = await extrairMensagemErroEdgeFunction(error, data);
        if (isMountedRef.current) {
          setAIError(mensagemAmigavel);
        }
        return;
      }

      const treinoIA = data.data;
      if (!Array.isArray(treinoIA.weeks) || treinoIA.weeks.length === 0) {
        if (isMountedRef.current) {
          setAIError("A IA retornou uma ficha incompleta. Seus dados foram mantidos; toque em Tentar Novamente.");
        }
        return;
      }

      const temExerciciosSemVinculoServidor = (treinoIA.weeks || []).some((w: any) =>
        (w?.days || []).some((d: any) =>
          (d?.exercises || []).some(
            (ex: any) => !ex?.exercise_id || (ex?.catalog_source !== "global" && ex?.catalog_source !== "personal") || !ex?.media_url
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

      if (!isMountedRef.current) return;

      if (isAutonomous) {
        acrescentarRotinasDaIA(treinoIA);
      } else {
        useWorkoutCreatorStore.getState().hydrateWorkout(
          toSafeFieldString(treinoIA.programName, "Projeto IA"),
          toSafeFieldString(treinoIA.objective, ""),
          treinoIA.weeks || [],
          null
        );
      }

      if (typeof data.remaining === "number") {
        await refreshEntitlements().catch(() => {});
      } else {
        refreshEntitlements().catch(() => {});
      }

      if (!isMountedRef.current) return;
      setAIError(null);
      setIsAIModalVisible(false);
      openAfterModalClose(() => {
        setShowAISuccessModal(true);
      });
    } catch (error: any) {
      const mensagemAmigavel = await extrairMensagemErroEdgeFunction(error, null);
      if (isMountedRef.current) {
        setAIError(mensagemAmigavel);
      }
    } finally {
      if (isMountedRef.current) {
        setIsGeneratingAI(false);
      }
    }
  };

  const handleSaveAndPublish = async () => {
    const currentState = useWorkoutCreatorStore.getState();
    if (!currentState.programName?.trim()) {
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

    try {
      const dataInicialBase = new Date();
      const weeksList = Array.isArray(currentState.weeks) ? currentState.weeks : [];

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
              sets: toSafeFieldString(ex.sets, "3").trim() || "3",
              reps_target: toSafeFieldString(ex.reps_target, "10-12").trim() || "10-12",
              weight_target: toSafeFieldString(ex.weight_target, "").trim(),
              rest_seconds: toSafeFieldString(ex.rest_seconds, "60").trim() || "60",
              exercise_id: ex.exercise_id || undefined,
              global_exercise_id: ex.global_exercise_id || undefined,
              public_note: ex.public_note || undefined,
              private_note: ex.private_note || undefined,
            })),
          })),
        };
      });

      const result: { success: boolean; error?: string } = isAutonomous
        ? await salvarProgramaAutonomo({
            programaId: currentState.programId,
            nome: currentState.programName,
            objetivo: currentState.objective || "",
            semanas: cleanedWeeks as DraftWeek[],
          })
            .then(() => ({ success: true }))
            .catch((err: any) => ({ success: false, error: err?.message || "Não foi possível salvar suas rotinas agora." }))
        : await WorkoutService.publishWorkout(
            isPresetMode || isAutonomous ? null : studentId,
            currentState.programName,
            currentState.objective || "",
            cleanedWeeks as any,
            currentState.programId,
            isPresetMode,
            isAutonomous
          );

      if (!isMountedRef.current) return;

      if (result.success) {
        useWorkoutCreatorStore.getState().reset();
        setShowSuccessModal(true);
      } else {
        showFeedback({
          variant: "danger",
          title: "Erro ao Salvar",
          message: result.error || "Não foi possível publicar a ficha agora.",
          onConfirm: closeFeedback,
        });
      }
    } catch (error: any) {
      if (isMountedRef.current) {
        showFeedback({
          variant: "danger",
          title: "Erro ao Salvar",
          message: error?.message || "Não foi possível publicar a ficha agora.",
          onConfirm: closeFeedback,
        });
      }
    } finally {
      if (isMountedRef.current) {
        setIsPublishing(false);
      }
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
        useWorkoutCreatorStore.getState().removeWeek(weekId);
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
        useWorkoutCreatorStore.getState().removeDay(weekId, dayId);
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
        try {
          const { error } = await supabase
            .from("training_programs")
            .update({ is_active: false, status: "arquivado" })
            .eq("id", programIdToEdit);
          if (!isMountedRef.current) return;
          setIsLoading(false);

          if (error) {
            openAfterModalClose(() => {
              showFeedback({
                variant: "danger",
                title: "Erro ao Arquivar",
                message: "Não foi possível arquivar esta ficha agora.",
                onConfirm: closeFeedback,
              });
            });
          } else {
            openAfterModalClose(() => {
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
            });
          }
        } catch {
          if (!isMountedRef.current) return;
          setIsLoading(false);
          openAfterModalClose(() => {
            showFeedback({
              variant: "danger",
              title: "Erro ao Arquivar",
              message: "Não foi possível arquivar esta ficha agora.",
              onConfirm: closeFeedback,
            });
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
        try {
          const { error } = await supabase.from("training_programs").delete().eq("id", programIdToEdit);
          if (!isMountedRef.current) return;
          setIsLoading(false);

          if (error) {
            openAfterModalClose(() => {
              showFeedback({
                variant: "danger",
                title: "Erro ao Excluir",
                message: "Não foi possível excluir esta ficha agora.",
                onConfirm: closeFeedback,
              });
            });
          } else {
            openAfterModalClose(() => {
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
            });
          }
        } catch {
          if (!isMountedRef.current) return;
          setIsLoading(false);
          openAfterModalClose(() => {
            showFeedback({
              variant: "danger",
              title: "Erro ao Excluir",
              message: "Não foi possível excluir esta ficha agora.",
              onConfirm: closeFeedback,
            });
          });
        }
      },
    });
  };

  return {
    store,
    isAutonomous,
    novaRotina,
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
    previewMedia,
    handleOpenPreviewMedia,
    handleClosePreviewMedia,
    handleCardFeedback,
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
