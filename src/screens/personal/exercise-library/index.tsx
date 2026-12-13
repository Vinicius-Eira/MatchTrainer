import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../../../components/ui/text';
import { getSafeBottomPadding, getSafeTopPadding } from '../../../utils/responsive';
import { StatusBar } from 'expo-status-bar';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { CreateCustomExerciseModal } from '../../../components/exercise/create-custom-exercise-modal';
import { ExerciseMediaPlayer, isNativeVideoUrl } from '../../../components/exercise/exercise-media-player';
import { YouTubeThumbnail } from '../../../components/exercise/youtube-thumbnail';
import { FeedbackModal } from '../../../components/ui/feedback-modal';
import { LinearGradient } from 'expo-linear-gradient';
import { isValidVideoThumbnailUrl } from '../../../utils/video-thumbnail';
import { isYouTubeUrl } from '../../../utils/youtube';

import { useExerciseLibrary, MATCH_COLORS, MUSCLE_FILTERS } from './use-exercise-library';
import { styles } from './styles';

interface ExerciseCardProps {
  item: any;
  isSelectionMode: boolean;
  onSelect: (item: any) => void;
  onOpenEdit: (item: any) => void;
  onRequestDelete: (item: any) => void;
  onOpenPreview: (item: any) => void;
  onMediaError: (id: string, isPersonal: boolean) => void;
}

const ExerciseLibraryCard = React.memo(function ExerciseLibraryCard({
  item,
  isSelectionMode,
  onSelect,
  onOpenEdit,
  onRequestDelete,
  onOpenPreview,
  onMediaError,
}: ExerciseCardProps) {
  const [thumbFailed, setThumbFailed] = useState(false);

  const safeName = typeof item?.name === 'string' && item.name.trim() ? item.name.trim() : 'Exercício';
  const safeMuscle = typeof item?.primaryMuscle === 'string' && item.primaryMuscle.trim() ? item.primaryMuscle.trim() : 'Geral';
  const safeEquipment = typeof item?.equipment === 'string' ? item.equipment.trim() : '';
  const isPersonal = item?.type === 'PERSONAL';
  const canManageCustom = isPersonal && !isSelectionMode;

  const rawVideo = typeof item?.video_url === 'string' ? item.video_url.trim() : '';
  const rawGif = typeof item?.gif_url === 'string' ? item.gif_url.trim() : '';
  const rawThumb = typeof item?.thumbnail_url === 'string' ? item.thumbnail_url.trim() : '';

  const mediaUrl = rawVideo || rawGif;
  const hasMedia = mediaUrl.length > 0 && isValidVideoThumbnailUrl(mediaUrl);
  const isYT = hasMedia && isYouTubeUrl(mediaUrl);
  const isNativeVideo = hasMedia && !isYT && isNativeVideoUrl(mediaUrl);

  const candidateThumb =
    rawThumb && !isNativeVideoUrl(rawThumb) && !isYouTubeUrl(rawThumb) && isValidVideoThumbnailUrl(rawThumb)
      ? rawThumb
      : !isNativeVideo && !isYT && hasMedia
        ? mediaUrl
        : '';

  const showStaticImage = Boolean(candidateThumb) && !thumbFailed;
  const canPreviewMedia = hasMedia && (isNativeVideo || isYT);

  const handleImageError = () => {
    setThumbFailed(true);
    if (!isNativeVideo && item?.id) {
      onMediaError(String(item.id), isPersonal);
    }
  };

  const cardBody = (
    <View style={styles.card}>
      <View style={StyleSheet.absoluteFill} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
        {isYT ? (
          <YouTubeThumbnail url={mediaUrl} disabled={isSelectionMode} />
        ) : showStaticImage ? (
          <Image
            source={{ uri: candidateThumb, headers: { 'User-Agent': 'Mozilla/5.0' } }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={String(item?.id || candidateThumb)}
            transition={150}
            onError={handleImageError}
          />
        ) : (
          <View style={styles.videoPlaceholder}>
            <MaterialCommunityIcons
              name={isNativeVideo ? 'play-circle-outline' : 'dumbbell'}
              size={isNativeVideo ? 52 : 56}
              color={isNativeVideo ? 'rgba(255, 107, 0, 0.55)' : '#1E1E24'}
            />
            {isNativeVideo ? <Text style={styles.videoPlaceholderLabel}>Vídeo disponível</Text> : null}
          </View>
        )}
      </View>

      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(5, 5, 5, 0.55)', '#050505']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.content} pointerEvents="box-none">
        <View style={styles.cardTopRow} pointerEvents="box-none">
          <View style={styles.cardTopLeft}>
            {isPersonal ? (
              <View style={styles.customBadge}>
                <Feather name="star" size={12} color="#FFF" />
                <Text style={styles.customBadgeText}>Meu Exercício</Text>
              </View>
            ) : null}

            {isNativeVideo ? (
              <View style={styles.videoBadge}>
                <Ionicons name="videocam" size={11} color="#FF6B00" />
                <Text style={styles.videoBadgeText}>Vídeo</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.studioActionsRow}>
            {canPreviewMedia ? (
              <TouchableOpacity
                style={styles.previewActionBtn}
                onPress={() => onOpenPreview(item)}
                activeOpacity={0.8}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="play" size={13} color="#FFF" style={{ marginLeft: 1 }} />
              </TouchableOpacity>
            ) : null}

            {canManageCustom ? (
              <>
                <TouchableOpacity
                  style={styles.studioActionBtn}
                  onPress={() => onOpenEdit(item)}
                  activeOpacity={0.8}
                >
                  <Feather name="edit-2" size={14} color="#FFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.studioDeleteBtn}
                  onPress={() => onRequestDelete(item)}
                  activeOpacity={0.8}
                >
                  <Feather name="trash-2" size={14} color="#FF453A" />
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.bottomSection} pointerEvents="none">
          <View style={styles.textInfo}>
            <Text style={styles.title} numberOfLines={2}>{safeName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <View style={styles.muscleTag}>
                <Text style={styles.muscleText}>{safeMuscle}</Text>
              </View>
              {safeEquipment && safeEquipment !== 'Geral' ? (
                <View style={[styles.muscleTag, { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)' }]}>
                  <Text style={[styles.muscleText, { color: '#D4D4D8' }]}>{safeEquipment}</Text>
                </View>
              ) : null}
            </View>
          </View>

          {isSelectionMode ? (
            <View style={styles.addButton}>
              <Feather name="plus" size={22} color="#FFF" />
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );

  if (isSelectionMode) {
    return (
      <TouchableOpacity
        style={styles.cardWrapper}
        onPress={() => onSelect(item)}
        activeOpacity={0.8}
      >
        {cardBody}
      </TouchableOpacity>
    );
  }

  return <View style={styles.cardWrapper}>{cardBody}</View>;
});

export function ExerciseLibraryScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { state, actions } = useExerciseLibrary(route, navigation);
  const [brokenGlobalIds, setBrokenGlobalIds] = useState<Record<string, boolean>>({});

  const visibleExercises = useMemo(() => {
    return (state.exercises || []).filter((ex: any) => {
      if (!ex || !ex.id) return false;
      if (ex.type === 'PERSONAL') return true;
      return !brokenGlobalIds[String(ex.id)];
    });
  }, [state.exercises, brokenGlobalIds]);

  const handleGlobalMediaError = useCallback((exerciseId: string, isPersonal: boolean) => {
    if (!isPersonal && exerciseId) {
      setBrokenGlobalIds((prev) => (prev[exerciseId] ? prev : { ...prev, [exerciseId]: true }));
    }
  }, []);

  const renderExerciseCard = useCallback(
    ({ item }: { item: any }) => (
      <ExerciseLibraryCard
        item={item}
        isSelectionMode={state.isSelectionMode}
        onSelect={actions.handleSelectExercise}
        onOpenEdit={actions.handleOpenEdit}
        onRequestDelete={actions.setDeleteTarget}
        onOpenPreview={actions.handleOpenPreview}
        onMediaError={handleGlobalMediaError}
      />
    ),
    [
      state.isSelectionMode,
      actions.handleSelectExercise,
      actions.handleOpenEdit,
      actions.setDeleteTarget,
      actions.handleOpenPreview,
      handleGlobalMediaError,
    ]
  );

  const keyExtractor = useCallback((item: any, index: number) => {
    return item?.id ? String(item.id) : `ex-${index}`;
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
          <Feather name="chevron-left" size={26} color={MATCH_COLORS.text} />
        </TouchableOpacity>

        <View style={{ alignItems: 'center', flex: 1, minWidth: 0, paddingHorizontal: 8 }}>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
            {state.isSelectionMode ? 'SELECIONAR EXERCÍCIO' : state.isStudioMode ? 'MEU ESTÚDIO' : 'BIBLIOTECA'}
          </Text>
          {state.isStudioMode ? <Text style={styles.headerSubtitle}>Crie seu exercício no botão (+)</Text> : null}
        </View>

        <TouchableOpacity onPress={actions.handleOpenCreate} style={styles.iconButtonPrimary}>
          <Feather name="plus" size={22} color="#000" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color={MATCH_COLORS.textDim} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar exercício..."
          placeholderTextColor={MATCH_COLORS.textDim}
          value={typeof state.searchQuery === 'string' ? state.searchQuery : ''}
          onChangeText={actions.setSearchQuery}
        />
        {state.searchQuery !== '' ? (
          <TouchableOpacity onPress={() => actions.setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Feather name="x-circle" size={20} color={MATCH_COLORS.textDim} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.filtersWrapper}>
        <FlatList
          horizontal
          data={MUSCLE_FILTERS}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContainer}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterChip, state.selectedFilter === item && styles.filterChipActive]}
              onPress={() => actions.setSelectedFilter(item)}
            >
              <Text style={[styles.filterChipText, state.selectedFilter === item && styles.filterChipTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {state.isLoading && !state.isRefreshing ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={MATCH_COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={visibleExercises}
          keyExtractor={keyExtractor}
          renderItem={renderExerciseCard}
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: getSafeBottomPadding(insets.bottom, 28) },
          ]}
          showsVerticalScrollIndicator={false}
          onEndReached={actions.handleLoadMore}
          onEndReachedThreshold={0.5}
          refreshControl={<RefreshControl refreshing={state.isRefreshing} onRefresh={actions.handleRefresh} tintColor={MATCH_COLORS.primary} />}
          ListFooterComponent={
            state.isLoadingMore ? (
              <ActivityIndicator size="small" color={MATCH_COLORS.primary} style={{ marginVertical: 16 }} />
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBg}>
                <MaterialCommunityIcons name="dumbbell" size={40} color={MATCH_COLORS.primary} />
              </View>
              <Text style={styles.emptyTitle}>Nenhum exercício encontrado</Text>
            </View>
          }
        />
      )}

      <Modal
        visible={Boolean(state.previewExercise)}
        transparent
        animationType="fade"
        onRequestClose={actions.handleClosePreview}
      >
        <View style={styles.previewModalOverlay}>
          <View style={styles.previewModalCard}>
            <View style={styles.previewModalHeader}>
              <Text style={styles.previewModalTitle} numberOfLines={1}>
                {state.previewExercise?.name || 'Demonstração'}
              </Text>
              <TouchableOpacity
                style={styles.previewModalCloseBtn}
                onPress={actions.handleClosePreview}
                activeOpacity={0.8}
              >
                <Feather name="x" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.previewPlayerBox}>
              {state.previewExercise ? (
                <ExerciseMediaPlayer
                  url={state.previewExercise.mediaUrl}
                  thumbnailUrl={state.previewExercise.thumbnailUrl}
                  mode="expanded"
                  isVideoActive={true}
                  isVideoPaused={false}
                  style={StyleSheet.absoluteFill}
                />
              ) : null}
            </View>
          </View>
        </View>
      </Modal>

      <CreateCustomExerciseModal
        visible={state.isModalVisible}
        initialData={state.editingExercise}
        onClose={actions.handleCloseModal}
        onSuccess={() => actions.loadExercises(1, state.searchQuery, state.selectedFilter, true, true)}
      />

      <FeedbackModal
        visible={Boolean(state.deleteTarget)}
        variant="danger"
        kicker="EXCLUIR EXERCÍCIO"
        title="Remover da biblioteca?"
        message={`Deseja excluir "${state.deleteTarget?.name || 'este exercício'}" permanentemente da sua biblioteca?`}
        confirmText="Excluir"
        cancelText="Cancelar"
        loading={state.isDeleting}
        onConfirm={actions.handleConfirmDelete}
        onCancel={actions.clearDeleteTarget}
      />

      <FeedbackModal
        visible={state.feedback.visible}
        variant={state.feedback.variant}
        title={state.feedback.title}
        message={state.feedback.message}
        onConfirm={actions.closeFeedback}
      />
    </SafeAreaView>
  );
}
