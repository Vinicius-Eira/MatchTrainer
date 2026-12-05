import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { FeedbackModal, type FeedbackModalVariant } from '../ui/feedback-modal';
import { ExerciseService } from '../../services/exercise-service';
import { supabase } from '../../services/supabase';
import { isYouTubeUrl, validarYouTubeUrl, getYouTubeThumbnailUrl } from '../../utils/youtube';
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
  const [mediaMeta, setMediaMeta] = useState<{ fileSize?: number | null; mimeType?: string | null }>({});
  const [existingMediaUrl, setExistingMediaUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ visible: boolean; variant: FeedbackModalVariant; title: string; message: string }>({ visible: false, variant: 'warning', title: '', message: '' });

  useEffect(() => {
    if (!visible) return;
    if (initialData?.id) {
      setName(initialData.name || '');
      const rawMuscle = initialData.primaryMuscle || initialData.group_code || '';
      const matched = MUSCLE_OPTIONS.find((opt) => opt.toLowerCase() === String(rawMuscle).toLowerCase());
      setMuscle(matched || rawMuscle || '');
      setEquipment(initialData.equipment && initialData.equipment !== 'Geral' ? initialData.equipment : '');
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
  }, [visible, initialData]);

  const ytCheck = youtubeUrl.trim() ? validarYouTubeUrl(youtubeUrl) : null;
  const ytThumb = ytCheck?.videoId ? getYouTubeThumbnailUrl(ytCheck.videoId) : null;

  const pickMedia = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setFeedback({ visible: true, variant: 'warning', title: 'Permissão Necessária', message: 'Libere o acesso à galeria para selecionar vídeos.' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 0.5,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setMediaUri(asset.uri);
      setMediaMeta({ fileSize: asset.fileSize, mimeType: asset.mimeType });
      setYoutubeUrl('');
    }
  };

  const resetForm = () => {
    setName(''); setMuscle(''); setEquipment(''); setYoutubeUrl(''); setMediaUri(null); setMediaMeta({}); setExistingMediaUrl('');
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
        const uploadResult = await ExerciseService.uploadExerciseMedia(mediaUri, true, {
          fileSize: mediaMeta.fileSize,
          mimeType: mediaMeta.mimeType,
        });
        if (!uploadResult.success) {
          throw new Error(uploadResult.error || 'Falha ao subir o vídeo. Tente novamente.');
        }
        finalMediaUrl = uploadResult.url || '';
      }

      if (isEditing && initialData?.id) {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) throw new Error('Usuário não autenticado.');
        const { error } = await supabase
          .from('exercises')
          .update({
            name: name.trim(),
            muscle_group: muscle.trim(),
            equipment: equipment.trim() || 'Geral',
            video_url: finalMediaUrl || null,
            gif_url: finalMediaUrl || null,
          })
          .eq('id', initialData.id)
          .eq('personal_id', session.user.id);
        if (error) throw new Error(error.message);
      } else {
        const result = await ExerciseService.createCustomExercise(name, muscle, equipment, finalMediaUrl);
        if (!result.success) {
          throw new Error(result.error || 'Não foi possível salvar o exercício.');
        }
      }

      resetForm();
      onSuccess();
      onClose();
    } catch (error: any) {
      setFeedback({ visible: true, variant: 'danger', title: 'Erro ao Salvar', message: error?.message || 'Não foi possível salvar o exercício.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.overlay}>
          <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={onClose} />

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
                <TouchableOpacity onPress={onClose} disabled={isSaving} style={s.closeButton}>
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
                  style={[s.uploadBox, mediaUri ? s.uploadBoxActive : null, youtubeUrl.trim() ? { opacity: 0.4 } : null]}
                  activeOpacity={0.8}
                  onPress={!youtubeUrl.trim() ? pickMedia : undefined}
                  disabled={!!youtubeUrl.trim()}
                >
                  <View style={[s.iconWrapper, mediaUri ? { backgroundColor: 'rgba(0, 230, 118, 0.15)' } : null]}>
                    <Feather name={mediaUri ? 'video' : 'upload-cloud'} size={28} color={mediaUri ? '#00E676' : C.primary} />
                  </View>
                  <View style={s.uploadTextContainer}>
                    <Text style={[s.uploadTitle, mediaUri ? { color: '#00E676' } : null]}>
                      {mediaUri ? 'Novo Vídeo Selecionado!' : existingMediaUrl && !isYouTubeUrl(existingMediaUrl) ? 'Trocar Vídeo da Galeria' : 'Subir Vídeo da Galeria'}
                    </Text>
                    <Text style={s.uploadSubtitle}>
                      {mediaUri ? 'Toque para trocar' : 'Limite de 30 MB no Storage'}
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
              <TouchableOpacity style={[s.saveBtn, isSaving && { opacity: 0.6 }]} onPress={handleSave} disabled={isSaving} activeOpacity={0.8}>
                {isSaving ? (
                  <ActivityIndicator color={C.primary} />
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
      <FeedbackModal visible={feedback.visible} variant={feedback.variant} title={feedback.title} message={feedback.message} onConfirm={() => setFeedback(p => ({ ...p, visible: false }))} />
    </Modal>
  );
};
