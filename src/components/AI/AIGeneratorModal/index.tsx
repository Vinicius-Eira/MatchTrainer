import React from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather, FontAwesome5, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { FeedbackModal } from "../../AI/FeedbackModal";
import { MATCH_COLORS, styles } from "./styles";
import {
  AI_FREQUENCIAS,
  AI_NIVEIS,
  AI_OBJETIVOS,
  AITrainingParams,
  useAIGeneratorModal,
} from "./useAIGeneratorModal";

export type { AITrainingParams };

interface AIGeneratorModalProps {
  visible: boolean;
  onClose: () => void;
  onGenerate: (params: AITrainingParams) => void;
  isLoading: boolean;
  errorMessage?: string | null;
  onClearError?: () => void;
}

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({
  visible,
  onClose,
  onGenerate,
  isLoading,
  errorMessage,
  onClearError,
}) => {
  const v = useAIGeneratorModal({ isLoading, onClose, onGenerate, onClearError });

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={v.handleCloseModal}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={styles.overlay}>
          <BlurView intensity={Platform.OS === "ios" ? 35 : 90} tint="dark" style={StyleSheet.absoluteFill} />

          <View style={styles.container}>
            <View style={styles.header}>
              <View style={styles.headerTitleRow}>
                <View style={styles.iconGlowBox}>
                  <MaterialCommunityIcons name="auto-fix" size={22} color={MATCH_COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.title}>Copiloto IA</Text>
                  <Text style={styles.subtitle}>Geração inteligente de periodização</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={v.handleCloseModal}
                style={styles.closeBtn}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                <Feather name="x" size={20} color={MATCH_COLORS.danger} />
              </TouchableOpacity>
            </View>

            <View style={styles.segmentedControl}>
              <TouchableOpacity
                style={[styles.segmentBtn, v.mode === "manual" && styles.segmentBtnActive]}
                onPress={() => v.setMode("manual")}
                activeOpacity={0.8}
              >
                <Feather
                  name="sliders"
                  size={15}
                  color={v.mode === "manual" ? MATCH_COLORS.primary : MATCH_COLORS.textDim}
                />
                <Text style={[styles.segmentText, v.mode === "manual" && styles.segmentTextActive]}>Criar do Zero</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.segmentBtn, v.mode === "import" && styles.segmentBtnActive]}
                onPress={() => v.setMode("import")}
                activeOpacity={0.8}
              >
                <Feather
                  name="file-text"
                  size={15}
                  color={v.mode === "import" ? MATCH_COLORS.primary : MATCH_COLORS.textDim}
                />
                <Text style={[styles.segmentText, v.mode === "import" && styles.segmentTextActive]}>Ler Ficha</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {v.mode === "import" ? (
                <View style={styles.importSection}>
                  <Text style={styles.description}>
                    Envie uma foto, print da galeria, PDF ou cole o texto. A IA monta semanas, dias e exercícios
                    automaticamente.
                  </Text>

                  {v.imageUri ? (
                    <View style={styles.previewBox}>
                      <Image source={{ uri: v.imageUri }} style={styles.imagePreview} />
                      <TouchableOpacity style={styles.removeBtn} onPress={v.clearSelectedImage} activeOpacity={0.8}>
                        <Feather name="trash-2" size={15} color={MATCH_COLORS.danger} />
                        <Text style={styles.removeBtnText}>Descartar Foto</Text>
                      </TouchableOpacity>
                    </View>
                  ) : v.pdfName ? (
                    <View style={styles.previewBoxPdf}>
                      <FontAwesome5 name="file-pdf" size={38} color={MATCH_COLORS.primary} />
                      <Text style={styles.pdfNameText} numberOfLines={1}>
                        {v.pdfName}
                      </Text>
                      <TouchableOpacity style={styles.removeBtn} onPress={v.clearSelectedPdf} activeOpacity={0.8}>
                        <Feather name="trash-2" size={15} color={MATCH_COLORS.danger} />
                        <Text style={styles.removeBtnText}>Descartar PDF</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.uploadOptionsGrid}>
                      <TouchableOpacity
                        style={styles.uploadSquare}
                        onPress={() => v.handlePickImage(true)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.uploadIconCircle}>
                          <Ionicons name="camera" size={22} color={MATCH_COLORS.primary} />
                        </View>
                        <Text style={styles.uploadSquareText}>Câmera</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.uploadSquare}
                        onPress={() => v.handlePickImage(false)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.uploadIconCircle}>
                          <Ionicons name="image" size={22} color={MATCH_COLORS.primary} />
                        </View>
                        <Text style={styles.uploadSquareText}>Galeria</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.uploadSquare}
                        onPress={v.handlePickDocument}
                        activeOpacity={0.8}
                      >
                        <View style={styles.uploadIconCircle}>
                          <Ionicons name="document-text" size={22} color={MATCH_COLORS.primary} />
                        </View>
                        <Text style={styles.uploadSquareText}>PDF</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <View style={styles.dividerContainer}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>OU COLE O TEXTO</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <TextInput
                    style={[styles.textInputArea, styles.textInputAreaTall]}
                    placeholder="Ex: Treino A: Supino 3x12, Voador 4x10..."
                    placeholderTextColor={MATCH_COLORS.textDim}
                    keyboardAppearance="dark"
                    multiline
                    value={v.rawText}
                    onChangeText={v.setRawText}
                    textAlignVertical="top"
                    editable={!v.imageUri && !v.pdfName}
                  />
                  {(v.imageUri || v.pdfName) && (
                    <Text style={styles.hintText}>*Descarte o arquivo acima para colar texto manualmente.</Text>
                  )}
                </View>
              ) : (
                <View>
                  <Text style={styles.description}>
                    Defina o perfil do aluno e a IA estrutura as 4 semanas com divisões e progressão coerente.
                  </Text>

                  <View style={styles.fieldSection}>
                    <Text style={styles.fieldLabel}>NÍVEL DE EXPERIÊNCIA</Text>
                    <View style={styles.pillGroup}>
                      {AI_NIVEIS.map((n) => (
                        <TouchableOpacity
                          key={n}
                          style={[styles.pill, v.nivel === n && styles.pillActive]}
                          onPress={() => v.setNivel(n)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.pillText, v.nivel === n && styles.pillTextActive]}>{n}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.fieldSection}>
                    <Text style={styles.fieldLabel}>OBJETIVO PRINCIPAL</Text>
                    <View style={styles.pillGroup}>
                      {AI_OBJETIVOS.map((obj) => (
                        <TouchableOpacity
                          key={obj}
                          style={[styles.pill, v.objetivo === obj && styles.pillActive]}
                          onPress={() => v.setObjetivo(obj)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.pillText, v.objetivo === obj && styles.pillTextActive]}>{obj}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.fieldSection}>
                    <Text style={styles.fieldLabel}>DIAS DE TREINO POR SEMANA</Text>
                    <View style={styles.pillGroup}>
                      {AI_FREQUENCIAS.map((freq) => (
                        <TouchableOpacity
                          key={freq}
                          style={[styles.pill, styles.pillFrequency, v.frequencia === freq && styles.pillActive]}
                          onPress={() => v.setFrequencia(freq)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.pillText, v.frequencia === freq && styles.pillTextActive]}>
                            {freq}x
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.fieldSection}>
                    <Text style={styles.fieldLabel}>FOCO ESPECÍFICO OU LESÕES (OPCIONAL)</Text>
                    <TextInput
                      style={styles.textInputArea}
                      placeholder="Ex: Condromalácia patelar, evitar impacto no joelho..."
                      placeholderTextColor={MATCH_COLORS.textDim}
                      keyboardAppearance="dark"
                      multiline
                      value={v.restricoes}
                      onChangeText={v.setRestricoes}
                      textAlignVertical="top"
                    />
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.footer}>
              {errorMessage && !isLoading ? (
                <View style={styles.errorBanner}>
                  <View style={styles.errorBannerRow}>
                    <Ionicons
                      name="alert-circle"
                      size={18}
                      color={MATCH_COLORS.danger}
                      style={styles.errorBannerIcon}
                    />
                    <Text style={styles.errorBannerText}>{errorMessage}</Text>
                  </View>
                  <TouchableOpacity onPress={v.handleGenerate} style={styles.retryBtn} activeOpacity={0.8}>
                    <Ionicons name="refresh" size={15} color={MATCH_COLORS.danger} />
                    <Text style={styles.retryBtnText}>Tentar Novamente</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <TouchableOpacity
                onPress={v.handleGenerate}
                disabled={isLoading}
                style={[styles.generateBtnNeon, isLoading && styles.generateBtnDisabled]}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color={MATCH_COLORS.primary} />
                ) : (
                  <Ionicons name="sparkles" size={18} color={MATCH_COLORS.primary} />
                )}
                <Text style={styles.generateBtnTextNeon}>
                  {isLoading
                    ? "A IA ESTÁ TRABALHANDO..."
                    : v.mode === "import"
                      ? "EXTRAIR E MONTAR FICHA"
                      : "GERAR TREINO MÁGICO"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      <FeedbackModal
        visible={v.localFeedback.visible}
        variant={v.localFeedback.variant}
        title={v.localFeedback.title}
        message={v.localFeedback.message}
        onConfirm={v.closeLocalFeedback}
        onCancel={v.closeLocalFeedback}
      />
    </Modal>
  );
};