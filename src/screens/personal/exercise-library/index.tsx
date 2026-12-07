import React, { useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../../../components/ui/text';
import { getSafeBottomPadding, getSafeTopPadding } from '../../../utils/responsive';
import { StatusBar } from "expo-status-bar";
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { CreateCustomExerciseModal } from '../../../components/exercise/create-custom-exercise-modal';
import { YouTubeThumbnail } from '../../../components/exercise/youtube-thumbnail';
import { FeedbackModal } from '../../../components/ui/feedback-modal';
import { LinearGradient } from 'expo-linear-gradient';
import { isYouTubeUrl } from '../../../utils/youtube';

import { useExerciseLibrary, MATCH_COLORS, MUSCLE_FILTERS } from './use-exercise-library';
import { styles } from './styles';

const ReprodutorVideo = ({ url }: { url: string }) => {
  const player = useVideoPlayer(url, player => {
    player.loop = true;
    player.muted = true;
    player.play();
  });
  return (
    <VideoView 
      style={StyleSheet.absoluteFill} 
      player={player} 
      contentFit="cover" 
      nativeControls={false} 
    />
  );
};

export function ExerciseLibraryScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { state, actions } = useExerciseLibrary(route, navigation);
  const [brokenGlobalIds, setBrokenGlobalIds] = useState<Record<string, boolean>>({});

  const visibleExercises = useMemo(() => {
    return (state.exercises || []).filter((ex: any) => {
      if (ex.type === 'PERSONAL') return true; 
      return !brokenGlobalIds[ex.id];
    });
  }, [state.exercises, brokenGlobalIds]);

  const handleGlobalMediaError = (exerciseId: string, isPersonal: boolean) => {
    if (!isPersonal) {
      setBrokenGlobalIds(prev => (prev[exerciseId] ? prev : { ...prev, [exerciseId]: true }));
    }
  };

  const renderExerciseCard = ({ item }: any) => {
    const mediaUrl = (item.gif_url || item.video_url || '').trim();
    const hasMedia = mediaUrl.length > 0;
    const isYT = hasMedia && isYouTubeUrl(mediaUrl);
    const isVideo = hasMedia && !isYT && (mediaUrl.toLowerCase().includes('.mp4') || mediaUrl.toLowerCase().includes('.mov'));
    const isPersonal = item.type === 'PERSONAL';
    const canManageCustom = isPersonal && !state.isSelectionMode;

    const cardBody = (
      <View style={styles.card}>
        <View style={StyleSheet.absoluteFill} pointerEvents={state.isSelectionMode ? 'none' : 'auto'}>
          {hasMedia ? (
            isYT ? (
              <YouTubeThumbnail url={mediaUrl} disabled={state.isSelectionMode} />
            ) : isVideo ? (
              <ReprodutorVideo url={mediaUrl} />
            ) : (
              <Image
                source={{ uri: mediaUrl, headers: { 'User-Agent': 'Mozilla/5.0' } }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                transition={200}
                onError={() => handleGlobalMediaError(item.id, isPersonal)}
              />
            )
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: MATCH_COLORS.surfaceCard, justifyContent: 'center', alignItems: 'center' }]}>
              <MaterialCommunityIcons name="dumbbell" size={60} color="#1E1E24" />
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
            {isPersonal ? (
              <View style={styles.customBadge}>
                <Feather name="star" size={12} color="#FFF" />
                <Text style={styles.customBadgeText}>Meu Exercício</Text>
              </View>
            ) : (
              <View />
            )}

            {canManageCustom ? (
              <View style={styles.studioActionsRow}>
                <TouchableOpacity
                  style={styles.studioActionBtn}
                  onPress={() => actions.handleOpenEdit(item)}
                  activeOpacity={0.8}
                >
                  <Feather name="edit-2" size={14} color="#FFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.studioDeleteBtn}
                  onPress={() => actions.setDeleteTarget(item)}
                  activeOpacity={0.8}
                >
                  <Feather name="trash-2" size={14} color="#FF453A" />
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          <View style={styles.bottomSection} pointerEvents="none">
            <View style={styles.textInfo}>
              <Text style={styles.title} numberOfLines={2}>{item.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <View style={styles.muscleTag}>
                  <Text style={styles.muscleText}>{item.primaryMuscle || 'Geral'}</Text>
                </View>
                {item.equipment && item.equipment !== 'Geral' && (
                  <View style={[styles.muscleTag, { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)' }]}>
                    <Text style={[styles.muscleText, { color: '#D4D4D8' }]}>{item.equipment}</Text>
                  </View>
                )}
              </View>
            </View>

            {state.isSelectionMode && (
              <View style={styles.addButton}>
                <Feather name="plus" size={22} color="#FFF" />
              </View>
            )}
          </View>
        </View>
      </View>
    );

    if (state.isSelectionMode) {
      return (
        <TouchableOpacity
          style={styles.cardWrapper}
          onPress={() => actions.handleSelectExercise(item)}
          activeOpacity={0.8}
        >
          {cardBody}
        </TouchableOpacity>
      );
    }

    return <View style={styles.cardWrapper}>{cardBody}</View>;
  };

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
          {state.isStudioMode && <Text style={styles.headerSubtitle}>Crie seu exercício no botão (+)</Text>}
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
          value={state.searchQuery}
          onChangeText={actions.setSearchQuery}
        />
        {state.searchQuery !== '' && (
          <TouchableOpacity onPress={() => actions.setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Feather name="x-circle" size={20} color={MATCH_COLORS.textDim} />
          </TouchableOpacity>
        )}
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
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={renderExerciseCard}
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
        onCancel={() => actions.setDeleteTarget(null)}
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