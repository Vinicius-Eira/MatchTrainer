import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../../ui/text';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useWorkoutCreatorStore } from '../../../store/use-workout-creator-store';
import { ExerciseService } from '../../../services/exercise-service';
import { FeedbackModal, type FeedbackModalVariant } from '../../ui/feedback-modal';
import { isNativeVideoUrl } from '../exercise-media-player';
import { YouTubeThumbnail } from '../youtube-thumbnail';
import { buildExerciseUploadOptions, pickExerciseVideoFromGallery } from '../video-picker-helper';
import { isValidVideoThumbnailUrl } from '../../../utils/video-thumbnail';
import { isYouTubeUrl } from '../../../utils/youtube';
import { DraftExerciseExpandedDetails } from './expanded-details';
import { styles } from './styles';

const TECHNIQUE_OPTIONS = ['Normal', 'Bi-Set', 'Drop-Set', 'Superset', 'Rest-Pause'];

const toInputString = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '';
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    if (trimmed === 'nan' || trimmed === 'undefined' || trimmed === 'null') return '';
    return val;
  }
  return '';
};

const sanitizeIntegerInput = (text: string): string => {
  return String(text || '').replace(/[^0-9]/g, '').slice(0, 4);
};

const sanitizeDecimalInput = (text: string): string => {
  const cleaned = String(text || '').replace(/[^0-9.,]/g, '');
  const parts = cleaned.split(/[.,]/);
  if (parts.length <= 1) return cleaned.slice(0, 6);
  return `${parts[0]}.${parts.slice(1).join('')}`.slice(0, 7);
};

export interface DraftExerciseCardProps {
  dayId: string;
  exercise: any;
  drag: () => void;
  isActive: boolean;
  onPreviewMedia?: (url: string, title: string, thumbnailUrl?: string) => void;
  onFeedback?: (variant: FeedbackModalVariant, title: string, message: string) => void;
  modoAutonomo?: boolean;
}

export const DraftExerciseCard = React.memo(function DraftExerciseCard({
  dayId,
  exercise,
  drag,
  isActive,
  onPreviewMedia,
  onFeedback,
  modoAutonomo = false,
}: DraftExerciseCardProps) {
  const activeWeekId = useWorkoutCreatorStore((state) => state.activeWeekId);
  const updateExercise = useWorkoutCreatorStore((state) => state.updateExercise);
  const removeExercise = useWorkoutCreatorStore((state) => state.removeExercise);

  const [isExpanded, setIsExpanded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [localFeedback, setLocalFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
  }>({ visible: false, variant: 'info', title: '', message: '' });

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const notify = (variant: FeedbackModalVariant, title: string, message: string) => {
    if (onFeedback) {
      onFeedback(variant, title, message);
    } else if (isMountedRef.current) {
      setLocalFeedback({ visible: true, variant, title, message });
    }
  };

  const safeExercise = exercise && typeof exercise === 'object' ? exercise : {};
  const exerciseId = typeof safeExercise.id === 'string' ? safeExercise.id : '';
  const exerciseName = toInputString(safeExercise.exercise_name) || 'Exercício';
  const groupCode = toInputString(safeExercise.group_code) || 'Geral';
  const currentTechnique = toInputString(safeExercise.technique) || 'Normal';

  const handleUpdate = (field: string, value: string | number) => {
    if (activeWeekId && dayId && exerciseId) {
      updateExercise(activeWeekId, dayId, exerciseId, field, value);
    }
  };

  const handleCycleTechnique = () => {
    const idx = TECHNIQUE_OPTIONS.indexOf(currentTechnique);
    const nextTech = TECHNIQUE_OPTIONS[(idx + 1) % TECHNIQUE_OPTIONS.length];
    handleUpdate('technique', nextTech);
  };

  const handleRemove = () => {
    if (activeWeekId && dayId && exerciseId) {
      removeExercise(activeWeekId, dayId, exerciseId);
    }
  };

  const rawCustom = toInputString(safeExercise.custom_media_url).trim();
  const rawVideo = toInputString(safeExercise.video_url).trim();
  const rawGif = toInputString(safeExercise.gif_url).trim();
  const rawThumb = toInputString(safeExercise.thumbnail_url).trim();

  const displayMedia = rawCustom || rawVideo || rawGif || rawThumb;
  const hasValidMedia = Boolean(displayMedia) && isValidVideoThumbnailUrl(displayMedia);
  const isYT = hasValidMedia && isYouTubeUrl(displayMedia);
  const isVideo = hasValidMedia && !isYT && isNativeVideoUrl(displayMedia);

  const safeImageThumb =
    rawThumb && !isNativeVideoUrl(rawThumb) && !isYouTubeUrl(rawThumb) && isValidVideoThumbnailUrl(rawThumb)
      ? rawThumb
      : !isVideo && !isYT && hasValidMedia
        ? displayMedia
        : '';

  const showStaticImage = Boolean(safeImageThumb) && !thumbFailed;

  const toggleExpand = () => {
    setIsExpanded((prev) => !prev);
  };

  const handleUploadVideo = async () => {
    try {
      setIsUploading(true);
      setUploadStatusText('Preparando vídeo...');
      const picked = await pickExerciseVideoFromGallery();
      if (!isMountedRef.current) return;

      if (picked.status === 'canceled') return;
      if (picked.status === 'error') {
        notify('warning', picked.title, picked.message);
        return;
      }

      setUploadStatusText('Enviando vídeo...');
      const uploadResult = await ExerciseService.uploadExerciseMedia(
        picked.video.uri,
        true,
        buildExerciseUploadOptions(picked.video)
      );
      if (!isMountedRef.current) return;

      if (uploadResult.success && uploadResult.url) {
        setThumbFailed(false);
        handleUpdate('custom_media_url', uploadResult.url);
        notify('success', 'Vídeo Adicionado', 'Vídeo exclusivo adicionado para este exercício!');
      } else {
        throw new Error(uploadResult.error || 'Não foi possível concluir o upload do vídeo.');
      }
    } catch (error: any) {
      notify('danger', 'Erro no Upload', error?.message || 'Ocorreu um problema durante o upload do vídeo.');
    } finally {
      if (isMountedRef.current) {
        setIsUploading(false);
        setUploadStatusText(null);
      }
    }
  };

  const handleOpenPreview = () => {
    if (isVideo && displayMedia && onPreviewMedia) {
      onPreviewMedia(displayMedia, exerciseName, safeImageThumb || undefined);
    }
  };

  return (
    <View style={[styles.card, isActive && styles.activeCard]}>
      <View style={styles.header}>
        <TouchableOpacity
          onLongPress={drag}
          delayLongPress={150}
          style={styles.dragHandle}
        >
          <MaterialCommunityIcons name="drag-vertical" size={26} color={isActive ? '#FF6B00' : '#555'} />
        </TouchableOpacity>

        <View style={styles.titleContainer}>
          <Text style={styles.title} numberOfLines={2}>{exerciseName}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{groupCode}</Text>
            </View>
            <TouchableOpacity
              onPress={handleCycleTechnique}
              activeOpacity={0.7}
              style={[styles.badge, { backgroundColor: 'rgba(255, 107, 0, 0.1)', borderColor: 'rgba(255, 107, 0, 0.35)' }]}
            >
              <Text style={[styles.badgeText, { color: '#FF6B00' }]}>{currentTechnique}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity onPress={handleRemove} style={styles.deleteBtn}>
          <Feather name="trash-2" size={16} color="#FF3B30" />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <View style={styles.mediaColumn}>
          {isUploading ? (
            <View style={{ alignItems: 'center', paddingHorizontal: 6, gap: 6 }}>
              <ActivityIndicator size="small" color="#FF6B00" />
              <Text style={[styles.noMediaText, { textAlign: 'center', fontSize: 10 }]} numberOfLines={3}>
                {uploadStatusText || 'Preparando vídeo...'}
              </Text>
            </View>
          ) : hasValidMedia ? (
            <>
              {isYT ? (
                <YouTubeThumbnail url={displayMedia} style={styles.image} compact />
              ) : showStaticImage ? (
                <Image
                  source={{ uri: safeImageThumb }}
                  style={styles.image}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={150}
                  onError={() => setThumbFailed(true)}
                />
              ) : (
                <View style={{ alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <MaterialCommunityIcons name={isVideo ? 'video-outline' : 'dumbbell'} size={26} color="#666" />
                  <Text style={styles.noMediaText}>{isVideo ? 'Vídeo' : 'Mídia'}</Text>
                </View>
              )}

              {isVideo ? (
                <TouchableOpacity style={styles.playOverlay} onPress={handleOpenPreview} activeOpacity={0.8}>
                  <Feather name="play-circle" size={30} color="rgba(255,255,255,0.92)" />
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity style={styles.editMediaBadge} onPress={handleUploadVideo}>
                <Feather name="edit-2" size={12} color="#FFF" />
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.imagePlaceholder} onPress={handleUploadVideo}>
              <Feather name="video" size={24} color="#555" style={{ marginBottom: 6 }} />
              <Text style={styles.noMediaText}>Vídeo</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.inputsColumn}>
          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Séries</Text>
              <TextInput
                style={styles.input}
                value={toInputString(safeExercise.sets)}
                keyboardType="number-pad"
                maxLength={4}
                onChangeText={(text) => handleUpdate('sets', sanitizeIntegerInput(text))}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Reps</Text>
              <TextInput
                style={styles.input}
                value={toInputString(safeExercise.reps_target)}
                maxLength={20}
                onChangeText={(text) => handleUpdate('reps_target', text)}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Carga (kg)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: 20"
                placeholderTextColor="#444"
                keyboardType="decimal-pad"
                maxLength={7}
                value={toInputString(safeExercise.weight_target)}
                onChangeText={(text) => handleUpdate('weight_target', sanitizeDecimalInput(text))}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Pausa (s)</Text>
              <TextInput
                style={styles.input}
                value={toInputString(safeExercise.rest_seconds)}
                keyboardType="number-pad"
                maxLength={4}
                onChangeText={(text) => handleUpdate('rest_seconds', sanitizeIntegerInput(text))}
              />
            </View>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.expandButton} onPress={toggleExpand} activeOpacity={0.8}>
        <Text style={styles.expandButtonText}>
          {modoAutonomo
            ? isExpanded ? 'Ocultar Técnica e Nota' : 'Técnica e Nota Fixa'
            : isExpanded ? 'Ocultar Detalhes e Vídeo' : 'Vídeo YouTube e Anotações'}
        </Text>
        <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#FF6B00" />
      </TouchableOpacity>

      {isExpanded ? (
        <DraftExerciseExpandedDetails
          exercise={safeExercise}
          currentTechnique={currentTechnique}
          isUploading={isUploading}
          uploadStatusText={uploadStatusText}
          onUpdate={handleUpdate}
          onUploadGallery={handleUploadVideo}
          onFeedback={notify}
          modoAutonomo={modoAutonomo}
        />
      ) : null}

      {!onFeedback ? (
        <FeedbackModal
          visible={localFeedback.visible}
          variant={localFeedback.variant}
          title={localFeedback.title}
          message={localFeedback.message}
          onConfirm={() => setLocalFeedback((prev) => ({ ...prev, visible: false }))}
        />
      ) : null}
    </View>
  );
});
