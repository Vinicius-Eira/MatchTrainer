import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, Modal, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text, TextInput } from '../ui/text';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { FeedbackModal, type FeedbackModalVariant } from '../ui/feedback-modal';
import { ExerciseService } from '../../services/exercise-service';
import { supabase } from '../../services/supabase';
import { isYouTubeUrl, validarYouTubeUrl, getYouTubeThumbnailUrl } from '../../utils/youtube';
import { buildExerciseUploadOptions, pickExerciseVideoFromGallery, validarDuracaoVideoExercicio } from './video-picker-helper';
import { CUSTOM_EX_COLORS as C, styles as s } from './create-custom-exercise-modal.styles';

const MUSCLE_OPTIONS = ['Peito', 'Costas', 'Pernas', 'Ombros', 'Tríceps', 'Bíceps', 'CORE'] as const;

interface Props {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

export const CreateCustomExerciseModal = ({ visible, onClose, onSuccess, initialData }: Props) => {
  const isEditing = Boolean(initialData?.id);
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState('');
  const [equipment, setEquipment] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaMeta, setMediaMeta] = useState<{ fileSize?: number | null; mimeType?: string | null; duration?: number | null }>({});
  const [existingMediaUrl, setExistingMediaUrl] = useState('');
  const [isPickingVideo, setIsPickingVideo] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ visible: boolean; variant: FeedbackModalVariant; title: string; message: string }>({ visible: false, variant: 'warning', title: '', message: '' });

  const isMountedRef = useRef(true);
  const [aberturaAnterior, setAberturaAnterior] = useState<{ visible: boolean; initialData: typeof initialData } | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  if (!aberturaAnterior || aberturaAnterior.visible !== visible || aberturaAnterior.initialData !== initialData) {
    setAberturaAnterior({ visible, initialData });
    if (!visible) {
      if (feedback.visible) {
        setFeedback((prev) => ({ ...prev, visible: false }));
      }
    } else if (initialData?.id) {
      setName(typeof initialData.name === 'string' ? initialData.name : '');
      const rawMuscle = typeof initialData.primaryMuscle === 'string'
        ? initialData.primaryMuscle
        : typeof initialData.group_code === 'string'
          ? initialData.group_code
          : '';
      const matched = MUSCLE_OPTIONS.find((opt) => opt.toLowerCase() === rawMuscle.toLowerCase());
      setMuscle(matched || rawMuscle || '');
      const rawEquip = typeof initialData.equipment === 'string' ? initialData.equipment : '';
      setEquipment(rawEquip && rawEquip !== 'Geral' ? rawEquip : '');
      const media = String(initialData.video_url || initialData.gif_url || '').trim();
      setExistingMediaUrl(media);
      setYoutubeUrl(isYouTubeUrl(media) ? media : '');
      setMediaUri(null);
      setMediaMeta({});
    } else {
      setName('');
      setMuscle('');
      setEquipment('');
      setYoutubeUrl('');
      setMediaUri(null);
      setMediaMeta({});
      setExistingMediaUrl('');
    }
  }

  const ytCheck = youtubeUrl.trim() ? validarYouTubeUrl(youtubeUrl) : null;
  const ytThumb = ytCheck?.videoId ? getYouTubeThumbnailUrl(ytCheck.videoId) : null;

  const handleRequestClose = () => {
    if (isSaving || isPickingVideo) return;
    if (feedback.visible) {
      setFeedback((prev) => ({ ...prev, visible: false }));
      return;
    }
    onClose();
  };

  const pickMedia = async () => {
    setIsPickingVideo(true);
    setUploadStatusText('Preparando vídeo...');
    try {
      const picked = await pickExerciseVideoFromGallery();
      if (!isMountedRef.current) return;
      if (picked.status === 'canceled') return;
      if (picked.status === 'error') {
        setFeedback({ visible: true, variant: 'warning', title: picked.title, message: picked.message });
        return;
      }
      setMediaUri(picked.video.uri);
      setMediaMeta({ fileSize: picked.video.fileSize, mimeType: picked.video.mimeType, duration: picked.video.duration });
      setYoutubeUrl('');
    } finally {
      if (isMountedRef.current) {
        setIsPickingVideo(false);
        setUploadStatusText(null);
      }
    }
  };

  const resetForm = () => {
    setName('');
    setMuscle('');
    setEquipment('');
    setYoutubeUrl('');
    setMediaUri(null);
    setMediaMeta({});
    setExistingMediaUrl('');
  };

  const handleSave = async () => {
    if (!name.trim() || !muscle.trim()) {
      setFeedback({ visible: true, variant: 'warning', title: 'Campos Obrigatórios', message: 'Preencha o nome e selecione o grupo muscular do exercício.' });
      return;
    }
    if (youtubeUrl.trim() && !ytCheck?.valido) {
      setFeedback({ visible: true, variant: 'warning', title: 'Link Inválido', message: ytCheck?.erro || 'Cole um link válido do YouTube.' });
      return;
    }

    setIsSaving(true);
    let finalMediaUrl = existingMediaUrl;

    try {
      if (youtubeUrl.trim() && ytCheck?.valido) {
        finalMediaUrl = youtubeUrl.trim();
      } else if (mediaUri) {
        const erroDuracao = validarDuracaoVideoExercicio(mediaMeta.duration);
        if (erroDuracao) throw new Error(erroDuracao);
        if (isMountedRef.current) {
          setUploadStatusText('Enviando vídeo...');
        }
        const uploadResult = await ExerciseService.uploadExerciseMedia(mediaUri, true, buildExerciseUploadOptions(mediaMeta));
        if (!uploadResult.success) throw new Error(uploadResult.error || 'Falha ao subir o vídeo. Tente novamente.');
        finalMediaUrl = uploadResult.url || '';
      }

      if (isEditing && initialData?.id) {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) throw new Error('Usuário não autenticado.');
        const { error } = await supabase.from('exercises').update({
          name: name.trim(),
          muscle_group: muscle.trim(),
          equipment: equipment.trim() || 'Geral',
          video_url: finalMediaUrl || null,
          gif_url: finalMediaUrl || null,
        }).eq('id', initialData.id).eq('personal_id', session.user.id);
        if (error) throw new Error(error.message);
      } else {
        const result = await ExerciseService.createCustomExercise(name, muscle, equipment, finalMediaUrl);
        if (!result.success) throw new Error(result.error || 'Não foi possível salvar o exercício.');
      }

      if (!isMountedRef.current) return;
      resetForm();
      onSuccess();
      onClose();
    } catch (error: any) {
      if (isMountedRef.current) {
        setFeedback({ visible: true, variant: 'danger', title: 'Erro ao Salvar', message: error?.message || 'Não foi possível salvar o exercício.' });
      }
    } finally {
      if (isMountedRef.current) {
        setIsSaving(false);
        setUploadStatusText(null);
      }
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleRequestClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.overlay}>
          <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={handleRequestClose} />

          <View style={s.container}>
            <View style={s.dragIndicator} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">
              <View style={s.header}>
                <View>
                  <Text style={s.title}>{isEditing ? 'Editar Exercício' : 'Estúdio de Criação'}</Text>
                  <Text style={s.subtitle}>
                    {isEditing ? 'Atualize nome, grupo muscular ou mídia' : 'Adicione um exercício à sua biblioteca'}
                  </Text>
                </View>
                <TouchableOpacity onPress={handleRequestClose} disabled={isSaving} style={s.closeButton}>
                  <Feather name="x" size={22} color={C.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={s.form}>
                <View style={s.inputGroup}>
                  <View style={s.sectionTitleRow}>
                    <Ionicons name="logo-youtube" size={18} color="#FF0000" />
                    <Text style={[s.label, { color: C.text }]}>LINK DO YOUTUBE (GRATUITO)</Text>
                  </View>
                  <View style={[s.inputWrapper, ytCheck && !ytCheck.valido && { borderColor: '#FF3B30' }, ytCheck?.valido && { borderColor: '#00E676' }]}>
                    <Ionicons name="link-outline" size={18} color={ytCheck?.valido ? '#00E676' : C.primary} style={s.inputIcon} />
                    <TextInput
                      style={s.input}
                      placeholder="Cole o link do YouTube aqui"
                      placeholderTextColor={C.textDim}
                      value={youtubeUrl}
                      onChangeText={(t) => { setYoutubeUrl(t); if (t.trim()) { setMediaUri(null); setMediaMeta({}); } }}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      keyboardAppearance="dark"
                    />
                    {ytCheck?.valido ? (
                      <Ionicons name="checkmark-circle" size={20} color="#00E676" />
                    ) : youtubeUrl.trim() ? (
                      <Ionicons name="close-circle" size={20} color="#FF3B30" />
                    ) : null}
                  </View>
                  {ytCheck && !ytCheck.valido ? (
                    <Text style={s.ytError}>{ytCheck.erro}</Text>
                  ) : !youtubeUrl.trim() ? (
                    <Text style={s.ytHint}>Aceita youtube.com/watch, youtu.be e youtube.com/shorts</Text>
                  ) : null}
                  {ytThumb ? (
                    <View style={s.ytThumbBox}>
                      <Image source={{ uri: ytThumb }} style={s.ytThumbImg} contentFit="cover" transition={200} />
                      <View style={s.ytPlayOverlay}>
                        <Ionicons name="play-circle" size={36} color="rgba(255,255,255,0.9)" />
                      </View>
                    </View>
                  ) : null}
                </View>

                <View style={s.dividerRow}>
                  <View style={s.dividerLine} />
                  <Text style={s.dividerText}>ou</Text>
                  <View style={s.dividerLine} />
                </View>

                <TouchableOpacity
                  style={[s.uploadBox, mediaUri ? s.uploadBoxActive : null, youtubeUrl.trim() || isPickingVideo ? { opacity: 0.55 } : null]}
                  activeOpacity={0.8}
                  onPress={!youtubeUrl.trim() && !isPickingVideo ? pickMedia : undefined}
                  disabled={!!youtubeUrl.trim() || isPickingVideo || isSaving}
                >
                  <View style={[s.iconWrapper, mediaUri ? { backgroundColor: 'rgba(0, 230, 118, 0.15)' } : null]}>
                    {isPickingVideo ? (
                      <ActivityIndicator size="small" color={C.primary} />
                    ) : (
                      <Feather name={mediaUri ? 'video' : 'upload-cloud'} size={28} color={mediaUri ? '#00E676' : C.primary} />
                    )}
                  </View>
                  <View style={s.uploadTextContainer}>
                    <Text style={[s.uploadTitle, mediaUri ? { color: '#00E676' } : null]}>
                      {isPickingVideo ? uploadStatusText || 'Preparando vídeo...' : mediaUri ? 'Novo Vídeo Selecionado!' : existingMediaUrl && !isYouTubeUrl(existingMediaUrl) ? 'Trocar Vídeo da Galeria' : 'Subir Vídeo da Galeria'}
                    </Text>
                    <Text style={s.uploadSubtitle}>
                      {isPickingVideo ? 'Baixando e comprimindo vídeo...' : mediaUri ? 'Toque para trocar (até 15s)' : 'Até 15s • compressão automática (máx. 50 MB)'}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={s.inputGroup}>
                  <Text style={s.label}>NOME DO EXERCÍCIO *</Text>
                  <View style={s.inputWrapper}>
                    <Feather name="edit-2" size={18} color={C.primary} style={s.inputIcon} />
                    <TextInput style={s.input} placeholder="Ex: Agachamento Búlgaro" placeholderTextColor={C.textDim} value={name} onChangeText={setName} keyboardAppearance="dark" />
                  </View>
                </View>

                <View style={s.inputGroup}>
                  <Text style={s.label}>GRUPO MUSCULAR *</Text>
                  <View style={s.muscleChipsWrap}>
                    {MUSCLE_OPTIONS.map((item) => {
                      const active = muscle === item;
                      return (
                        <TouchableOpacity
                          key={item}
                          style={[s.muscleChip, active && s.muscleChipActive]}
                          onPress={() => setMuscle(item)}
                          activeOpacity={0.8}
                        >
                          <Text style={[s.muscleChipText, active && s.muscleChipTextActive]}>{item}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={s.inputGroup}>
                  <Text style={s.label}>EQUIPAMENTO</Text>
                  <View style={s.inputWrapper}>
                    <MaterialCommunityIcons name="dumbbell" size={20} color={C.primary} style={s.inputIcon} />
                    <TextInput style={s.input} placeholder="Ex: Halteres" placeholderTextColor={C.textDim} value={equipment} onChangeText={setEquipment} keyboardAppearance="dark" />
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={s.footer}>
              <TouchableOpacity style={[s.saveBtn, (isSaving || isPickingVideo) && { opacity: 0.6 }]} onPress={handleSave} disabled={isSaving || isPickingVideo} activeOpacity={0.8}>
                {isSaving ? (
                  <>
                    <ActivityIndicator color={C.primary} />
                    {uploadStatusText ? (
                      <Text style={[s.saveBtnText, { fontSize: 12 }]}>{uploadStatusText}</Text>
                    ) : null}
                  </>
                ) : (
                  <>
                    <Feather name="check" size={22} color={C.primary} />
                    <Text style={s.saveBtnText}>{isEditing ? 'ATUALIZAR EXERCÍCIO' : 'SALVAR EXERCÍCIO'}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
      <FeedbackModal
        visible={feedback.visible}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        useNativeModal={false}
        onConfirm={() => setFeedback(p => ({ ...p, visible: false }))}
      />
    </Modal>
  );
};
