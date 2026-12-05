import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Modal, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { FeedbackModal, type FeedbackModalVariant } from '../ui/feedback-modal';
import { scale, verticalScale, moderateScale } from '../../utils/responsive';
import { ExerciseService } from '../../services/exercise-service';
import { isYouTubeUrl, validarYouTubeUrl, getYouTubeThumbnailUrl, extrairYouTubeVideoId } from '../../utils/youtube';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

const C = {
  primary: '#FF6B00',
  primaryGlow: 'rgba(255, 107, 0, 0.15)',
  surfaceCard: '#0A0A0C',
  borderLight: '#1A1A20',
  text: '#FAFAFA',
  textMuted: '#A1A1AA',
  textDim: '#71717A',
};

export const CreateCustomExerciseModal = ({ visible, onClose, onSuccess }: Props) => {
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState('');
  const [equipment, setEquipment] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaMeta, setMediaMeta] = useState<{ fileSize?: number | null; mimeType?: string | null }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ visible: boolean; variant: FeedbackModalVariant; title: string; message: string }>({ visible: false, variant: 'warning', title: '', message: '' });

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
    }
  };

  const resetForm = () => {
    setName(''); setMuscle(''); setEquipment(''); setYoutubeUrl(''); setMediaUri(null); setMediaMeta({});
  };

  const handleSave = async () => {
    if (!name.trim() || !muscle.trim()) {
      setFeedback({ visible: true, variant: 'warning', title: 'Campos Obrigatórios', message: 'Preencha o nome e o grupo muscular do exercício.' });
      return;
    }
    if (youtubeUrl.trim() && !ytCheck?.valido) {
      setFeedback({ visible: true, variant: 'warning', title: 'Link Inválido', message: ytCheck?.erro || 'Cole um link válido do YouTube.' });
      return;
    }

    setIsSaving(true);
    let finalMediaUrl = '';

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

      const result = await ExerciseService.createCustomExercise(name, muscle, equipment, finalMediaUrl);
      if (result.success) {
        resetForm();
        onSuccess();
        onClose();
      } else {
        throw new Error(result.error || 'Não foi possível salvar o exercício.');
      }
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
                  <Text style={s.title}>Estúdio de Criação</Text>
                  <Text style={s.subtitle}>Adicione um exercício à sua biblioteca</Text>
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
                    <Feather name={mediaUri ? "video" : "upload-cloud"} size={28} color={mediaUri ? "#00E676" : C.primary} />
                  </View>
                  <View style={s.uploadTextContainer}>
                    <Text style={[s.uploadTitle, mediaUri ? { color: '#00E676' } : null]}>
                      {mediaUri ? 'Vídeo Carregado!' : 'Subir Vídeo da Galeria'}
                    </Text>
                    <Text style={s.uploadSubtitle}>
                      {mediaUri ? 'Toque para trocar' : 'Upload para o Storage (consome espaço)'}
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

                <View style={s.rowInputs}>
                  <View style={[s.inputGroup, { flex: 1 }]}>
                    <Text style={s.label}>GRUPO MUSCULAR *</Text>
                    <View style={s.inputWrapper}>
                      <MaterialCommunityIcons name="arm-flex-outline" size={20} color={C.primary} style={s.inputIcon} />
                      <TextInput style={s.input} placeholder="Ex: Pernas" placeholderTextColor={C.textDim} value={muscle} onChangeText={setMuscle} keyboardAppearance="dark" />
                    </View>
                  </View>
                  <View style={[s.inputGroup, { flex: 1 }]}>
                    <Text style={s.label}>EQUIPAMENTO</Text>
                    <View style={s.inputWrapper}>
                      <MaterialCommunityIcons name="dumbbell" size={20} color={C.primary} style={s.inputIcon} />
                      <TextInput style={s.input} placeholder="Ex: Halteres" placeholderTextColor={C.textDim} value={equipment} onChangeText={setEquipment} keyboardAppearance="dark" />
                    </View>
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
                    <Text style={s.saveBtnText}>SALVAR EXERCÍCIO</Text>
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

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill },
  container: { backgroundColor: '#0A0A0C', borderTopLeftRadius: moderateScale(28), borderTopRightRadius: moderateScale(28), borderTopWidth: 1, borderColor: '#1A1A20', maxHeight: '92%' },
  dragIndicator: { width: scale(40), height: scale(4), backgroundColor: '#333', borderRadius: scale(2), alignSelf: 'center', marginTop: verticalScale(12), marginBottom: verticalScale(8) },
  scrollContent: { padding: scale(24), paddingBottom: verticalScale(20) },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: verticalScale(26) },
  title: { color: C.text, fontSize: moderateScale(22), fontWeight: '900', letterSpacing: 0.5, marginBottom: scale(4) },
  subtitle: { color: C.textMuted, fontSize: moderateScale(13), fontWeight: '500' },
  closeButton: { padding: scale(8), backgroundColor: '#121214', borderRadius: scale(12), borderWidth: 1, borderColor: '#1E1E24' },
  form: { gap: verticalScale(20) },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: verticalScale(4) },
  inputGroup: { gap: verticalScale(8) },
  rowInputs: { flexDirection: 'row', gap: scale(16) },
  label: { color: C.textMuted, fontSize: moderateScale(11), fontWeight: '900', letterSpacing: 1 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#121214', borderWidth: 1, borderColor: '#1E1E24', borderRadius: moderateScale(14), paddingHorizontal: scale(14) },
  inputIcon: { marginRight: scale(10) },
  input: { flex: 1, color: C.text, fontSize: moderateScale(15), paddingVertical: verticalScale(14), fontWeight: '600' },
  ytError: { color: '#FF3B30', fontSize: moderateScale(11), fontWeight: '600', marginTop: -4 },
  ytHint: { color: C.textDim, fontSize: moderateScale(11), fontWeight: '500', marginTop: -4 },
  ytThumbBox: { borderRadius: moderateScale(12), overflow: 'hidden', height: verticalScale(140), backgroundColor: '#111' },
  ytThumbImg: { width: '100%', height: '100%' },
  ytPlayOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: scale(12) },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#1E1E24' },
  dividerText: { color: C.textDim, fontSize: moderateScale(12), fontWeight: '700' },
  uploadBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#121214', borderWidth: 1, borderColor: '#1E1E24', borderStyle: 'dashed', borderRadius: moderateScale(16), padding: scale(16), gap: scale(16) },
  uploadBoxActive: { backgroundColor: 'rgba(0, 230, 118, 0.05)', borderColor: 'rgba(0, 230, 118, 0.3)' },
  iconWrapper: { width: scale(48), height: scale(48), borderRadius: moderateScale(14), backgroundColor: C.primaryGlow, justifyContent: 'center', alignItems: 'center' },
  uploadTextContainer: { flex: 1 },
  uploadTitle: { color: C.text, fontSize: moderateScale(14), fontWeight: '800', marginBottom: verticalScale(2) },
  uploadSubtitle: { color: C.textDim, fontSize: moderateScale(11), fontWeight: '500' },
  footer: { paddingHorizontal: scale(24), paddingTop: verticalScale(16), paddingBottom: Platform.OS === 'ios' ? verticalScale(40) : verticalScale(24), borderTopWidth: 1, borderColor: '#1A1A20', backgroundColor: '#0A0A0C' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 107, 0, 0.14)', borderWidth: 1.5, borderColor: '#FF6B00', borderRadius: scale(20), paddingVertical: verticalScale(16), gap: scale(10) },
  saveBtnText: { color: '#FF6B00', fontSize: moderateScale(14), fontWeight: '900', letterSpacing: 1 },
});
