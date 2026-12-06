import { useState, useEffect, useCallback } from 'react';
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

export function useExerciseLibrary(route: any, navigation: any) {
  const params = route.params || {};
  const isSelectionMode = Boolean(params.isSelectionMode);
  const isStudioMode = Boolean(params.isStudioMode);

  const addExerciseToActiveDay = useWorkoutCreatorStore((state: any) => state.addExerciseToActiveDay);

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingExercise, setEditingExercise] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
  }>({ visible: false, variant: 'info', title: '', message: '' });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Todos');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const loadExercises = useCallback(
    async (pageNum: number, query: string, filter: string, isReset: boolean = false, silent: boolean = false) => {
      if (isReset && !silent) setIsLoading(true);
      else if (!isReset) setIsLoadingMore(true);

      try {
        const data = await exerciseRepository.getExercises(query, filter, pageNum);
        if (isReset) setExercises(data);
        else setExercises((prev) => [...prev, ...data]);
        setHasMore(data.length === 20);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    let isMounted = true;
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        setPage(1);
        loadExercises(1, searchQuery, selectedFilter, true);
      }
    }, 300);
    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [searchQuery, selectedFilter, loadExercises]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setPage(1);
    loadExercises(1, searchQuery, selectedFilter, true, true);
  };

  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore && !isLoading && !isRefreshing) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadExercises(nextPage, searchQuery, selectedFilter, false);
    }
  };

  const handleSelectExercise = (exercise: Exercise | any) => {
    if (isSelectionMode) {
      addExerciseToActiveDay(exercise);
      navigation.goBack();
    }
  };

  const handleOpenCreate = () => {
    setEditingExercise(null);
    setIsModalVisible(true);
  };

  const handleOpenEdit = (exercise: any) => {
    setEditingExercise(exercise);
    setIsModalVisible(true);
  };

  const handleCloseModal = () => {
    setIsModalVisible(false);
    setEditingExercise(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setIsDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Usuário não autenticado.');
      const { error } = await supabase
        .from('exercises')
        .delete()
        .eq('id', deleteTarget.id)
        .eq('personal_id', session.user.id);
      if (error) throw new Error(error.message);

      setDeleteTarget(null);
      loadExercises(1, searchQuery, selectedFilter, true, true);
    } catch (error: any) {
      setDeleteTarget(null);
      setFeedback({
        visible: true,
        variant: 'danger',
        title: 'Erro ao Excluir',
        message: error?.message || 'Não foi possível excluir este exercício agora.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    state: {
      exercises,
      isModalVisible,
      editingExercise,
      deleteTarget,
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
      setDeleteTarget,
      closeFeedback: () => setFeedback((prev) => ({ ...prev, visible: false })),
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
