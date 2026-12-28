import { create } from 'zustand';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { isNativeVideoUrl } from '../components/exercise/exercise-media-player';
import { isValidVideoThumbnailUrl } from '../utils/video-thumbnail';
import { isYouTubeUrl } from '../utils/youtube';

export interface DraftExercise {
  id: string;
  exercise_id?: string | null;
  global_exercise_id?: string | null;
  exercise_name: string;
  thumbnail_url?: string;
  gif_url?: string;
  video_url?: string;
  group_code: string;
  sets: number | string;
  reps_target: string;
  weight_target: string;
  rest_seconds: number | string;
  technique: string;
  public_note?: string;
  private_note?: string;
  target_rpe?: string;
  custom_media_url?: string;
}

export interface DraftDay {
  id: string;
  name: string;
  exercises: DraftExercise[];
}

export interface DraftWeek {
  id: string;
  name: string;
  start_date?: string | null;
  end_date?: string | null;
  generalObservation: string;
  days: DraftDay[];
}

interface WorkoutCreatorState {
  programId: string | null;
  programName: string;
  objective: string;
  weeks: DraftWeek[];
  activeWeekId: string | null;
  activeDayId: string | null;

  setProgramName: (name: string) => void;
  setObjective: (objective: string) => void;
  setProgramInfo: (name: string, objective: string) => void;
  setActiveWeek: (weekId: string) => void;
  addWeek: (nameArg?: string) => void;
  removeWeek: (weekId: string) => void;
  setGeneralObservation: (weekId: string, obs: string) => void;
  setActiveDay: (dayId: string) => void;
  addDay: (weekId: string, nameArg?: string) => void;
  removeDay: (weekId: string, dayId: string) => void;
  setDayName: (weekId: string, dayId: string, name: string) => void;
  addExerciseToActiveDay: (exerciseFromLibrary: any) => void;
  addExercise: (weekId: string, dayId: string, exercise: DraftExercise) => void;
  updateExercise: (weekId: string, dayId: string, draftExerciseId: string, field: string, value: string | number) => void;
  removeExercise: (weekId: string, dayId: string, draftExerciseId: string) => void;
  reorderExercises: (weekId: string, dayId: string, newExercises: DraftExercise[]) => void;
  hydrateWorkout: (name: string, objective: string, weeks: DraftWeek[], programId?: string | null) => void;
  reset: () => void;
}

const toSafeString = (val: unknown, fallback = ''): string => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : fallback;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.toLowerCase() === 'nan' || trimmed.toLowerCase() === 'undefined' || trimmed.toLowerCase() === 'null') {
      return fallback;
    }
    return val;
  }
  return fallback;
};

const resolveImageThumbOnly = (...candidates: unknown[]): string => {
  for (const candidate of candidates) {
    const raw = toSafeString(candidate).trim();
    if (!raw) continue;
    if (isYouTubeUrl(raw) || isNativeVideoUrl(raw)) continue;
    if (isValidVideoThumbnailUrl(raw)) return raw;
  }
  return '';
};

const sanitizeDraftExercise = (ex: any): DraftExercise => {
  const safeObj = ex && typeof ex === 'object' ? ex : {};
  const videoUrl = toSafeString(safeObj.video_url).trim();
  const gifUrl = toSafeString(safeObj.gif_url).trim();
  const customMediaUrl = toSafeString(safeObj.custom_media_url).trim();
  const thumbUrl = resolveImageThumbOnly(safeObj.thumbnail_url, gifUrl, customMediaUrl);

  return {
    id: toSafeString(safeObj.id).trim() || uuidv4(),
    exercise_id: safeObj.exercise_id ? String(safeObj.exercise_id) : null,
    global_exercise_id: safeObj.global_exercise_id ? String(safeObj.global_exercise_id) : null,
    exercise_name: toSafeString(safeObj.exercise_name || safeObj.name, 'Exercício').trim() || 'Exercício',
    thumbnail_url: thumbUrl,
    gif_url: gifUrl,
    video_url: videoUrl,
    group_code: toSafeString(safeObj.group_code || safeObj.primaryMuscle || safeObj.muscle_group, 'Geral').trim() || 'Geral',
    sets: toSafeString(safeObj.sets, '3').trim() || '3',
    reps_target: toSafeString(safeObj.reps_target, '10-12'),
    weight_target: toSafeString(safeObj.weight_target, ''),
    rest_seconds: toSafeString(safeObj.rest_seconds, '60').trim() || '60',
    technique: toSafeString(safeObj.technique, 'Normal').trim() || 'Normal',
    public_note: toSafeString(safeObj.public_note, ''),
    private_note: toSafeString(safeObj.private_note, ''),
    target_rpe: toSafeString(safeObj.target_rpe, ''),
    custom_media_url: customMediaUrl,
  };
};

const createInitialDay = (): DraftDay => ({ id: uuidv4(), name: 'Treino A', exercises: [] });
const createInitialWeek = (): DraftWeek => ({ id: uuidv4(), name: 'Semana 1', generalObservation: '', days: [createInitialDay()] });

const defaultInitialWeek = createInitialWeek();

export const useWorkoutCreatorStore = create<WorkoutCreatorState>((set) => ({
  programId: null,
  programName: '',
  objective: '',
  weeks: [defaultInitialWeek],
  activeWeekId: defaultInitialWeek.id,
  activeDayId: defaultInitialWeek.days[0].id,

  setProgramName: (name) => set({ programName: toSafeString(name) }),
  setObjective: (objective) => set({ objective: toSafeString(objective) }),
  setProgramInfo: (name, objective) => set({ programName: toSafeString(name), objective: toSafeString(objective) }),

  setActiveWeek: (weekId) => set((state) => {
    const week = state.weeks.find(w => w.id === weekId);
    return { activeWeekId: weekId, activeDayId: week && week.days.length > 0 ? week.days[0].id : null };
  }),

  addWeek: (nameArg) => set((state) => {
    const nextNumber = state.weeks.length + 1;
    const finalName = toSafeString(nameArg).trim() || `Semana ${nextNumber}`;
    const newWeek = { id: uuidv4(), name: finalName, generalObservation: '', days: [createInitialDay()] };
    return { weeks: [...state.weeks, newWeek], activeWeekId: newWeek.id, activeDayId: newWeek.days[0].id };
  }),

  removeWeek: (weekId) => set((state) => {
    const newWeeks = state.weeks.filter((week) => week.id !== weekId);
    if (newWeeks.length === 0) newWeeks.push(createInitialWeek());
    const nextWeekId = state.activeWeekId === weekId ? newWeeks[0].id : state.activeWeekId;
    const nextDayId = state.activeWeekId === weekId ? (newWeeks[0].days[0]?.id || null) : state.activeDayId;
    return { weeks: newWeeks, activeWeekId: nextWeekId, activeDayId: nextDayId };
  }),

  setGeneralObservation: (weekId, obs) => set((state) => ({
    weeks: state.weeks.map(w => w.id === weekId ? { ...w, generalObservation: toSafeString(obs) } : w)
  })),

  setActiveDay: (dayId) => set({ activeDayId: dayId }),

  addDay: (weekId, nameArg) => set((state) => {
    const week = state.weeks.find(w => w.id === weekId);
    if (!week) return state;
    const nextLetter = String.fromCharCode(65 + (week.days.length % 26));
    const finalName = toSafeString(nameArg).trim() || `Treino ${nextLetter}`;
    const newDay = { id: uuidv4(), name: finalName, exercises: [] };
    return { weeks: state.weeks.map(w => w.id === weekId ? { ...w, days: [...w.days, newDay] } : w), activeDayId: newDay.id };
  }),

  removeDay: (weekId, dayId) => set((state) => {
    const week = state.weeks.find(w => w.id === weekId);
    if (!week) return state;
    const newDays = week.days.filter((day) => day.id !== dayId);
    if (newDays.length === 0) newDays.push(createInitialDay());
    return { weeks: state.weeks.map(w => w.id === weekId ? { ...w, days: newDays } : w), activeDayId: state.activeDayId === dayId ? (newDays[0]?.id || null) : state.activeDayId };
  }),

  setDayName: (weekId, dayId, name) => set((state) => ({
    weeks: state.weeks.map(w => w.id === weekId ? { ...w, days: w.days.map(d => d.id === dayId ? { ...d, name: toSafeString(name) } : d) } : w)
  })),

  addExerciseToActiveDay: (exerciseFromLibrary) => set((state) => {
    if (!exerciseFromLibrary || typeof exerciseFromLibrary !== 'object') return state;
    const weeks = Array.isArray(state.weeks) && state.weeks.length > 0 ? state.weeks : [createInitialWeek()];
    const targetWeek = weeks.find(w => w.id === state.activeWeekId) || weeks[0];
    if (!targetWeek) return state;
    const targetDays = Array.isArray(targetWeek.days) && targetWeek.days.length > 0 ? targetWeek.days : [createInitialDay()];
    const targetDay = targetDays.find(d => d.id === state.activeDayId) || targetDays[0];
    if (!targetDay) return state;

    const isFromExercisesTable =
      exerciseFromLibrary.originTable === 'EXERCISES' || Boolean(exerciseFromLibrary.personal_id);

    const rawVideo = toSafeString(exerciseFromLibrary.video_url).trim();
    const rawGif = toSafeString(exerciseFromLibrary.gif_url).trim();
    const rawThumb = toSafeString(exerciseFromLibrary.thumbnail_url).trim();
    const mediaPrincipal = rawVideo || rawGif || rawThumb;
    const imageThumb = resolveImageThumbOnly(rawThumb, rawGif);

    const newDraftExercise = sanitizeDraftExercise({
      id: uuidv4(),
      exercise_id: isFromExercisesTable ? exerciseFromLibrary.id : null,
      global_exercise_id: isFromExercisesTable ? null : exerciseFromLibrary.id,
      exercise_name: exerciseFromLibrary.name || exerciseFromLibrary.exercise_name || 'Exercício',
      thumbnail_url: imageThumb,
      gif_url: rawGif,
      video_url: rawVideo || (isNativeVideoUrl(rawGif) ? rawGif : ''),
      group_code: exerciseFromLibrary.primaryMuscle || exerciseFromLibrary.muscle_group || exerciseFromLibrary.group_code || 'Geral',
      sets: '3',
      reps_target: '10-12',
      weight_target: '',
      rest_seconds: '60',
      technique: 'Normal',
      public_note: '',
      private_note: '',
      target_rpe: '',
      custom_media_url: mediaPrincipal,
    });

    return {
      activeWeekId: targetWeek.id,
      activeDayId: targetDay.id,
      weeks: weeks.map(week =>
        week.id === targetWeek.id
          ? {
              ...week,
              days: targetDays.map(day =>
                day.id === targetDay.id
                  ? { ...day, exercises: [...(Array.isArray(day.exercises) ? day.exercises : []), newDraftExercise] }
                  : day
              ),
            }
          : week
      ),
    };
  }),

  addExercise: (weekId, dayId, exercise) => set((state) => ({
    weeks: state.weeks.map(week =>
      week.id === weekId
        ? {
            ...week,
            days: week.days.map(day =>
              day.id === dayId
                ? { ...day, exercises: [...day.exercises, sanitizeDraftExercise(exercise)] }
                : day
            ),
          }
        : week
    ),
  })),

  updateExercise: (weekId, dayId, draftExerciseId, field, value) => set((state) => {
    const safeValue = typeof value === 'number' ? (Number.isFinite(value) ? String(value) : '') : toSafeString(value);
    return {
      weeks: state.weeks.map(week =>
        week.id === weekId
          ? {
              ...week,
              days: week.days.map(day =>
                day.id === dayId
                  ? {
                      ...day,
                      exercises: day.exercises.map(ex =>
                        ex.id === draftExerciseId ? { ...ex, [field]: safeValue } : ex
                      ),
                    }
                  : day
              ),
            }
          : week
      ),
    };
  }),

  removeExercise: (weekId, dayId, draftExerciseId) => set((state) => ({
    weeks: state.weeks.map(week =>
      week.id === weekId
        ? {
            ...week,
            days: week.days.map(day =>
              day.id === dayId
                ? { ...day, exercises: day.exercises.filter(ex => ex.id !== draftExerciseId) }
                : day
            ),
          }
        : week
    ),
  })),

  reorderExercises: (weekId, dayId, newExercises) => set((state) => ({
    weeks: state.weeks.map(week =>
      week.id === weekId
        ? {
            ...week,
            days: week.days.map(day =>
              day.id === dayId
                ? { ...day, exercises: Array.isArray(newExercises) ? newExercises : day.exercises }
                : day
            ),
          }
        : week
    ),
  })),

  hydrateWorkout: (name, objective, weeks, programId) => {
    const sanitizedWeeks: DraftWeek[] =
      Array.isArray(weeks) && weeks.length > 0
        ? weeks.map((week, wIdx) => {
            const rawDays = Array.isArray(week?.days) && week.days.length > 0 ? week.days : [createInitialDay()];
            return {
              id: toSafeString(week?.id).trim() || uuidv4(),
              name: toSafeString(week?.name, `Semana ${wIdx + 1}`).trim() || `Semana ${wIdx + 1}`,
              start_date: week?.start_date || null,
              end_date: week?.end_date || null,
              generalObservation: toSafeString(week?.generalObservation, ''),
              days: rawDays.map((day, dIdx) => ({
                id: toSafeString(day?.id).trim() || uuidv4(),
                name: toSafeString(day?.name, `Treino ${String.fromCharCode(65 + (dIdx % 26))}`).trim() || `Treino ${String.fromCharCode(65 + (dIdx % 26))}`,
                exercises: (Array.isArray(day?.exercises) ? day.exercises : []).map(sanitizeDraftExercise),
              })),
            };
          })
        : [createInitialWeek()];

    const firstWeek = sanitizedWeeks[0];
    const firstDay = firstWeek.days.length > 0 ? firstWeek.days[0] : null;
    set({
      programId: programId || null,
      programName: toSafeString(name, ''),
      objective: toSafeString(objective, ''),
      weeks: sanitizedWeeks,
      activeWeekId: firstWeek.id,
      activeDayId: firstDay?.id || null,
    });
  },

  reset: () => {
    const initWeek = createInitialWeek();
    set({
      programId: null,
      programName: '',
      objective: '',
      weeks: [initWeek],
      activeWeekId: initWeek.id,
      activeDayId: initWeek.days[0].id,
    });
  },
}));
