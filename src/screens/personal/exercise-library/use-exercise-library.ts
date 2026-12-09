import { useState, useEffect, useCallback, useRef } from 'react';
import type { FeedbackModalVariant } from '../../../components/ui/feedback-modal';
import { exerciseRepository } from '../../../../src/data/repositories/exercise-repository';
import { Exercise } from '../../../../src/domain/entities/exercise';
import { supabase } from '../../../services/supabase';
import { useWorkoutCreatorStore } from '../../../../src/store/use-workout-creator-store';

export const MATCH_COLORS = {
  primary: '#FF6B00',
  primaryGlow: 'rgba(255, 107, 0, 0.15)',
  surfaceDark: '#050505',
  surfaceCard: '#0A0A0C',
  borderLight: '#1A1A20',
  borderNeon: 'rgba(255, 107, 0, 0.4)',
  text: '#FAFAFA',
  textMuted: '#A1A1AA',
  textDim: '#71717A',
};

export const MUSCLE_FILTERS = ['Todos', 'Peito', 'Costas', 'Pernas', 'Ombros', 'Tríceps', 'Bíceps', 'CORE'];

const dedupeById = (items: Exercise[]): Exercise[] => {
  const seen = new Set<string>();
  const result: Exercise[] = [];
  for (const item of items) {
    if (!item || !item.id) continue;
    const key = String(item.id);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
};

export function useExerciseLibrary(route: any, navigation: any) {
  const params = route?.params || {};
  const isSelectionMode = Boolean(params.isSelectionMode);
  const isStudioMode = Boolean(params.isStudioMode);

  const addExerciseToActiveDay = useWorkoutCreatorStore((state) => state.addExerciseToActiveDay);

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingExercise, setEditingExercise] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [previewExercise, setPreviewExercise] = useState<{ name: string; mediaUrl: string; thumbnailUrl: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
  }>({ visible: false, variant: 'info', title: '', message: '' });

  const [searchQuery, setSearchQueryState] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Todos');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const selectingRef = useRef(false);
  const modalDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    selectingRef.current = false;
    return () => {
      isMountedRef.current = false;
      if (modalDelayTimerRef.current) {
        clearTimeout(modalDelayTimerRef.current);
        modalDelayTimerRef.current = null;
      }
    };
  }, []);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(typeof value === 'string' ? value : '');
  }, []);

  const scheduleAfterModalClose = useCallback((fn: () => void) => {
    if (modalDelayTimerRef.current) {
      clearTimeout(modalDelayTimerRef.current);
    }
    modalDelayTimerRef.current = setTimeout(() => {
      modalDelayTimerRef.current = null;
      if (isMountedRef.current) {
        fn();
      }
    }, 220);
  }, []);

  const loadExercises = useCallback(
    async (pageNum: number, query: string, filter: string, isReset: boolean = false, silent: boolean = false) => {
      const currentReqId = ++requestIdRef.current;
      if (isReset && !silent) setIsLoading(true);
      else if (!isReset) setIsLoadingMore(true);

      try {
        const safeQuery = typeof query === 'string' ? query : '';
        const safeFilter = typeof filter === 'string' && filter ? filter : 'Todos';
        const data = await exerciseRepository.getExercises(safeQuery, safeFilter, pageNum);
        if (!isMountedRef.current || currentReqId !== requestIdRef.current) return;

        const safeList = Array.isArray(data) ? data : [];
        if (isReset) {
          setExercises(dedupeById(safeList));
        } else {
          setExercises((prev) => dedupeById([...prev, ...safeList]));
        }
        setHasMore(safeList.length === 20);
      } catch (error) {
        console.error(error);
      } finally {
        if (isMountedRef.current && currentReqId === requestIdRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (isMountedRef.current) {
        setPage(1);
        loadExercises(1, searchQuery, selectedFilter, true);
      }
    }, 280);
    return () => {
      clearTimeout(timeoutId);
    };
  }, [searchQuery, selectedFilter, loadExercises]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setPage(1);
    loadExercises(1, searchQuery, selectedFilter, true, true);
  }, [loadExercises, searchQuery, selectedFilter]);

  const handleLoadMore = useCallback(() => {
    if (!isLoadingMore && hasMore && !isLoading && !isRefreshing) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadExercises(nextPage, searchQuery, selectedFilter, false);
    }
  }, [isLoadingMore, hasMore, isLoading, isRefreshing, page, loadExercises, searchQuery, selectedFilter]);

  const handleSelectExercise = useCallback((exercise: Exercise | any) => {
    if (!isSelectionMode || selectingRef.current || !exercise) return;
    selectingRef.current = true;
    setPreviewExercise(null);
    addExerciseToActiveDay(exercise);
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    }
  }, [isSelectionMode, addExerciseToActiveDay, navigation]);

  const handleOpenPreview = useCallback((exercise: any) => {
    if (!exercise) return;
    const mediaUrl = String(exercise.video_url || exercise.gif_url || '').trim();
    if (!mediaUrl) return;
    const thumbnailUrl = String(exercise.thumbnail_url || '').trim();
    setPreviewExercise({
      name: String(exercise.name || 'Demonstração'),
      mediaUrl,
      thumbnailUrl,
    });
  }, []);

  const handleClosePreview = useCallback(() => {
    setPreviewExercise(null);
  }, []);

  const handleOpenCreate = useCallback(() => {
    setPreviewExercise(null);
    setEditingExercise(null);
    setIsModalVisible(true);
  }, []);

  const handleOpenEdit = useCallback((exercise: any) => {
    setPreviewExercise(null);
    setEditingExercise(exercise);
    setIsModalVisible(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalVisible(false);
    setEditingExercise(null);
  }, []);

  const handleRequestDelete = useCallback((exercise: any) => {
    setPreviewExercise(null);
    setDeleteTarget(exercise);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget?.id) return;
    const targetId = deleteTarget.id;
    setIsDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Usuário não autenticado.');
      const { error } = await supabase
        .from('exercises')
        .delete()
        .eq('id', targetId)
        .eq('personal_id', session.user.id);
      if (error) throw new Error(error.message);

      if (!isMountedRef.current) return;
      setDeleteTarget(null);
      loadExercises(1, searchQuery, selectedFilter, true, true);
    } catch (error: any) {
      if (!isMountedRef.current) return;
      setDeleteTarget(null);
      const errMsg = error?.message || 'Não foi possível excluir este exercício agora.';
      scheduleAfterModalClose(() => {
        setFeedback({
          visible: true,
          variant: 'danger',
          title: 'Erro ao Excluir',
          message: errMsg,
        });
      });
    } finally {
      if (isMountedRef.current) {
        setIsDeleting(false);
      }
    }
  }, [deleteTarget, loadExercises, searchQuery, selectedFilter, scheduleAfterModalClose]);

  const closeFeedback = useCallback(() => {
    setFeedback((prev) => ({ ...prev, visible: false }));
  }, []);

  return {
    state: {
      exercises,
      isModalVisible,
      editingExercise,
      deleteTarget,
      previewExercise,
      isDeleting,
      feedback,
      searchQuery,
      selectedFilter,
      isLoading,
      isLoadingMore,
      isRefreshing,
      isSelectionMode,
      isStudioMode,
    },
    actions: {
      setSearchQuery,
      setSelectedFilter,
      setDeleteTarget: handleRequestDelete,
      clearDeleteTarget: () => setDeleteTarget(null),
      closeFeedback,
      handleOpenPreview,
      handleClosePreview,
      handleOpenCreate,
      handleOpenEdit,
      handleCloseModal,
      handleConfirmDelete,
      handleRefresh,
      handleLoadMore,
      handleSelectExercise,
      loadExercises,
    },
  };
}
