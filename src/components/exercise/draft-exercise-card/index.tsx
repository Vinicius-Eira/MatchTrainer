import React, { useState, useRef } from 'react';
import { View, TouchableOpacity, LayoutAnimation, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../../ui/text';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useWorkoutCreatorStore } from '../../../store/use-workout-creator-store';
import { ExerciseService } from '../../../services/exercise-service';
import { FeedbackModal, type FeedbackModalVariant } from '../../ui/feedback-modal';
import { YouTubeThumbnail } from '../youtube-thumbnail';
import { buildExerciseUploadOptions, pickExerciseVideoFromGallery } from '../video-picker-helper';
import { isYouTubeUrl } from '../../../utils/youtube';
import { DraftExerciseExpandedDetails } from './expanded-details';
import { styles } from './styles';

const TECHNIQUE_OPTIONS = ['Normal', 'Bi-Set', 'Drop-Set', 'Superset', 'Rest-Pause'];

export const DraftExerciseCard = ({ dayId, exercise, drag, isActive }: any) => {
  const store = useWorkoutCreatorStore((state: any) => state);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ visible: boolean; variant: FeedbackModalVariant; title: string; message: string }>({ visible: false, variant: 'info', title: '', message: '' });
  const videoViewRef = useRef(null);

  const currentTechnique = exercise.technique || 'Normal';

  const handleUpdate = (field: string, value: string | number) => {
    if (store.activeWeekId && dayId) {
      store.updateExercise(store.activeWeekId, dayId, exercise.id, field, value);
    }
  };

  const handleCycleTechnique = () => {
    const idx = TECHNIQUE_OPTIONS.indexOf(currentTechnique);
    const nextTech = TECHNIQUE_OPTIONS[(idx + 1) % TECHNIQUE_OPTIONS.length];
    handleUpdate('technique', nextTech);
  };

  const handleRemove = () => {
    if (store.activeWeekId && dayId) {
      store.removeExercise(store.activeWeekId, dayId, exercise.id);
    }
  };

  const displayMedia = exercise.custom_media_url || exercise.video_url || exercise.gif_url || exercise.thumbnail_url;
  const isYT = displayMedia ? isYouTubeUrl(displayMedia) : false;
  const isVideo = displayMedia && !isYT ? displayMedia.toLowerCase().includes('.mp4') || displayMedia.toLowerCase().includes('.mov') : false;

  const videoSource = isVideo && displayMedia ? displayMedia : null;
  const player = useVideoPlayer(videoSource, (player) => {
    player.loop = false;
    player.muted = false;
    player.currentTime = 0.5; 
  });

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(!isExpanded);
  };

  const handleUploadVideo = async () => {
    try {
      setIsUploading(true);
      setUploadStatusText('Preparando vídeo...');
      const picked = await pickExerciseVideoFromGallery();

      if (picked.status === 'canceled') return;
      if (picked.status === 'error') {
        setFeedback({ visible: true, variant: 'warning', title: picked.title, message: picked.message });
        return;
      }

      setUploadStatusText('Baixando vídeo do iCloud e enviando...');
      const uploadResult = await ExerciseService.uploadExerciseMedia(
        picked.video.uri,
        true,
        buildExerciseUploadOptions(picked.video)
      );

      if (uploadResult.success && uploadResult.url) {
        handleUpdate('custom_media_url', uploadResult.url);
        setFeedback({ visible: true, variant: 'success', title: 'Vídeo Adicionado', message: 'Vídeo exclusivo adicionado para este exercício!' });
      } else {
        throw new Error(uploadResult.error || 'Não foi possível concluir o upload do vídeo.');
      }
    } catch (error: any) {
      setFeedback({ visible: true, variant: 'danger', title: 'Erro no Upload', message: error?.message || 'Ocorreu um problema durante o upload do vídeo.' });
    } finally {
      setIsUploading(false);
      setUploadStatusText(null);
    }
  };

  const handlePlayFullscreen = () => {
    if (player) {
      player.play();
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
          <MaterialCommunityIcons name="drag-vertical" size={26} color={isActive ? "#FF6B00" : "#555"} />
        </TouchableOpacity>

        <View style={styles.titleContainer}>
          <Text style={styles.title} numberOfLines={2}>{exercise.exercise_name}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{exercise.group_code || 'Geral'}</Text>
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
          ) : displayMedia ? (
            <>
              {isYT ? (
                <YouTubeThumbnail url={displayMedia} style={styles.image} />
              ) : isVideo ? (
                <VideoView
                  ref={videoViewRef}
                  player={player}
                  style={styles.image}
                  contentFit="cover"
                  nativeControls={true}
                />
              ) : (
                <Image source={{ uri: displayMedia }} style={styles.image} contentFit="cover" transition={200} />
              )}

              {isVideo && !isYT && (
                <TouchableOpacity style={styles.playOverlay} onPress={handlePlayFullscreen}>
                  <Feather name="play-circle" size={32} color="rgba(255,255,255,0.9)" />
                </TouchableOpacity>
              )}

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
                value={exercise.sets?.toString() || ''} 
                keyboardType="numeric" 
                onChangeText={(text) => handleUpdate('sets', text)} 
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Reps</Text>
              <TextInput 
                style={styles.input} 
                value={exercise.reps_target?.toString() || ''} 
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
                value={exercise.weight_target?.toString() || ''} 
                onChangeText={(text) => handleUpdate('weight_target', text)} 
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Pausa (s)</Text>
              <TextInput 
                style={styles.input} 
                value={exercise.rest_seconds?.toString() || ''} 
                keyboardType="numeric" 
                onChangeText={(text) => handleUpdate('rest_seconds', text)} 
              />
            </View>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.expandButton} onPress={toggleExpand} activeOpacity={0.8}>
        <Text style={styles.expandButtonText}>{isExpanded ? 'Ocultar Detalhes e Vídeo' : 'Vídeo YouTube e Anotações'}</Text>
        <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#FF6B00" />
      </TouchableOpacity>

      {isExpanded && (
        <DraftExerciseExpandedDetails
          exercise={exercise}
          currentTechnique={currentTechnique}
          isUploading={isUploading}
          uploadStatusText={uploadStatusText}
          onUpdate={handleUpdate}
          onUploadGallery={handleUploadVideo}
          onFeedback={(variant, title, message) => setFeedback({ visible: true, variant, title, message })}
        />
      )}

      <FeedbackModal
        visible={feedback.visible}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        onConfirm={() => setFeedback((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};