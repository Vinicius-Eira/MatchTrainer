import React from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../../ui/text";
import { Feather, FontAwesome5, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { AICreditsBar } from "../ai-credits-bar";
import { FeedbackModal } from "../../ui/feedback-modal";
import { MATCH_COLORS, styles } from "./styles";
import {
  AI_FREQUENCIAS,
  AI_NIVEIS,
  AI_OBJETIVOS,
  AI_PROMPT_SUGESTOES,
  AI_SEMANAS,
  AITrainingParams,
  useAIGeneratorModal,
} from "./use-ai-generator-modal";

export type { AITrainingParams };

interface AIGeneratorModalProps {
  visible: boolean;
  onClose: () => void;
  onGenerate: (params: AITrainingParams) => void;
  isLoading: boolean;
  errorMessage?: string | null;
  onClearError?: () => void;
  initialMode?: "import" | "manual";
}

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({
  visible,
  onClose,
  onGenerate,
  isLoading,
  errorMessage,
  onClearError,
  initialMode,
}) => {
  const v = useAIGeneratorModal({ visible, isLoading, onClose, onGenerate, onClearError, initialMode });
  const hasAttachment = Boolean(v.imageUri || v.pdfName || v.csvName);

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={v.handleCloseModal}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={styles.overlay}>
          {Platform.OS === "ios" ? <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} /> : null}

          <View style={styles.container}>
            <View style={styles.header}>
              <View style={styles.headerTitleRow}>
                <View style={styles.iconGlowBox}>
                  <MaterialCommunityIcons name="auto-fix" size={22} color={MATCH_COLORS.primary} />
                </View>
                <View style={styles.headerTextWrap}>
                  <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    Copiloto IA
                  </Text>
                  <Text style={styles.subtitle} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    Geração inteligente de periodização
                  </Text>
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
                <Text
                  style={[styles.segmentText, v.mode === "manual" && styles.segmentTextActive]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                >
                  Criar do Zero
                </Text>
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
                <Text
                  style={[styles.segmentText, v.mode === "import" && styles.segmentTextActive]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                >
                  Ler Ficha
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {v.mode === "import" ? (
                <View style={styles.importSection}>
                  <View style={styles.importHeroBanner}>
                    <View style={styles.importHeroBadge}>
                      <Ionicons name="scan-outline" size={13} color={MATCH_COLORS.primary} />
                      <Text style={styles.importHeroBadgeText} maxFontSizeMultiplier={1.2}>
                        EXTRATOR INTELIGENTE
                      </Text>
                    </View>
                    <Text style={styles.importHeroTitle}>Traga qualquer ficha em segundos</Text>
                    <Text style={styles.importHeroSub}>
                      Escolha uma foto, PDF, planilha CSV ou cole o texto abaixo. A IA organiza semanas, dias, séries e
                      cargas automaticamente.
                    </Text>
                  </View>

                  {v.imageUri ? (
                    <View style={styles.previewBox}>
                      <View style={styles.previewStatusBar}>
                        <View style={styles.readyPill}>
                          <Ionicons name="checkmark-circle" size={14} color={MATCH_COLORS.emerald} />
                          <Text style={styles.readyPillText}>FOTO PRONTA PARA LEITURA</Text>
                        </View>
                      </View>
                      <Image source={{ uri: v.imageUri }} style={styles.imagePreview} />
                      <TouchableOpacity style={styles.removeBtn} onPress={v.clearSelectedImage} activeOpacity={0.8}>
                        <Feather name="trash-2" size={15} color={MATCH_COLORS.danger} />
                        <Text style={styles.removeBtnText}>Trocar Foto</Text>
                      </TouchableOpacity>
                    </View>
                  ) : v.pdfName ? (
                    <View style={styles.previewBoxFile}>
                      <View style={styles.readyPill}>
                        <Ionicons name="checkmark-circle" size={14} color={MATCH_COLORS.emerald} />
                        <Text style={styles.readyPillText}>PDF ANEXADO</Text>
                      </View>
                      <View style={[styles.filePreviewIconRing, styles.accentRoseBg]}>
                        <FontAwesome5 name="file-pdf" size={30} color={MATCH_COLORS.rose} />
                      </View>
                      <Text style={styles.fileNameText} numberOfLines={2}>
                        {v.pdfName}
                      </Text>
                      <TouchableOpacity style={styles.removeBtn} onPress={v.clearSelectedPdf} activeOpacity={0.8}>
                        <Feather name="trash-2" size={15} color={MATCH_COLORS.danger} />
                        <Text style={styles.removeBtnText}>Trocar PDF</Text>
                      </TouchableOpacity>
                    </View>
                  ) : v.csvName ? (
                    <View style={styles.previewBoxFile}>
                      <View style={styles.readyPill}>
                        <Ionicons name="checkmark-circle" size={14} color={MATCH_COLORS.emerald} />
                        <Text style={styles.readyPillText}>PLANILHA PRONTA</Text>
                      </View>
                      <View style={[styles.filePreviewIconRing, styles.accentEmeraldBg]}>
                        <MaterialCommunityIcons
                          name="file-delimited-outline"
                          size={34}
                          color={MATCH_COLORS.emerald}
                        />
                      </View>
                      <Text style={styles.fileNameText} numberOfLines={2}>
                        {v.csvName}
                      </Text>
                      <Text style={styles.fileSubText}>Arquivo CSV pronto para conversão</Text>
                      <TouchableOpacity style={styles.removeBtn} onPress={v.clearSelectedCsv} activeOpacity={0.8}>
                        <Feather name="trash-2" size={15} color={MATCH_COLORS.danger} />
                        <Text style={styles.removeBtnText}>Trocar CSV</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.uploadOptionsStack}>
                      <View style={styles.uploadRow}>
                        <TouchableOpacity
                          style={[styles.importCard, styles.importCardOrange]}
                          onPress={() => v.handlePickImage(true)}
                          activeOpacity={0.82}
                        >
                          <View style={styles.importCardTopRow}>
                            <View style={[styles.importIconBadge, styles.accentOrangeBg]}>
                              <Ionicons name="camera" size={20} color={MATCH_COLORS.primary} />
                            </View>
                            <Feather name="arrow-up-right" size={16} color={MATCH_COLORS.textDim} />
                          </View>
                          <Text style={styles.importCardTitle} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                            Câmera
                          </Text>
                          <Text style={styles.importCardSub} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                            Fotografar ficha
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.importCard, styles.importCardSky]}
                          onPress={() => v.handlePickImage(false)}
                          activeOpacity={0.82}
                        >
                          <View style={styles.importCardTopRow}>
                            <View style={[styles.importIconBadge, styles.accentSkyBg]}>
                              <Ionicons name="images" size={20} color={MATCH_COLORS.sky} />
                            </View>
                            <Feather name="arrow-up-right" size={16} color={MATCH_COLORS.textDim} />
                          </View>
                          <Text style={styles.importCardTitle} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                            Galeria
                          </Text>
                          <Text style={styles.importCardSub} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                            Print ou imagem
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.uploadRow}>
                        <TouchableOpacity
                          style={[styles.importCard, styles.importCardRose]}
                          onPress={v.handlePickDocument}
                          activeOpacity={0.82}
                        >
                          <View style={styles.importCardTopRow}>
                            <View style={[styles.importIconBadge, styles.accentRoseBg]}>
                              <Ionicons name="document-text" size={20} color={MATCH_COLORS.rose} />
                            </View>
                            <Feather name="arrow-up-right" size={16} color={MATCH_COLORS.textDim} />
                          </View>
                          <Text style={styles.importCardTitle} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                            PDF
                          </Text>
                          <Text style={styles.importCardSub} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                            Ficha em arquivo
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.importCard, styles.importCardEmerald]}
                          onPress={v.handlePickCsv}
                          activeOpacity={0.82}
                        >
                          <View style={styles.importCardTopRow}>
                            <View style={[styles.importIconBadge, styles.accentEmeraldBg]}>
                              <MaterialCommunityIcons
                                name="file-delimited-outline"
                                size={21}
                                color={MATCH_COLORS.emerald}
                              />
                            </View>
                            <Feather name="arrow-up-right" size={16} color={MATCH_COLORS.textDim} />
                          </View>
                          <Text style={styles.importCardTitle} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                            Planilha CSV
                          </Text>
                          <Text style={styles.importCardSub} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                            Excel ou Sheets
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  <View style={styles.textCardWrapper}>
                    <View style={styles.textCardHeader}>
                      <View style={styles.textCardHeaderLeft}>
                        <Feather name="edit-3" size={14} color={MATCH_COLORS.primary} />
                        <Text style={styles.textCardTitle} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                          {hasAttachment ? "INSTRUÇÕES EXTRAS (OPCIONAL)" : "OU COLE O TEXTO DA FICHA"}
                        </Text>
                      </View>
                      {v.rawText.trim().length > 0 && (
                        <TouchableOpacity onPress={() => v.setRawText("")} activeOpacity={0.7}>
                          <Text style={styles.clearPromptText}>Limpar</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    <TextInput
                      style={[styles.textInputClean, !hasAttachment && styles.textInputAreaTall]}
                      placeholder={
                        hasAttachment
                          ? "Ex: Manter apenas 2 semanas, substituir agachamento livre por leg press..."
                          : "Cole aqui os exercícios do WhatsApp ou bloco de notas (ex: Treino A: Supino 3x12...)"
                      }
                      placeholderTextColor={MATCH_COLORS.textDim}
                      keyboardAppearance="dark"
                      multiline
                      value={v.rawText}
                      onChangeText={v.setRawText}
                      textAlignVertical="top"
                    />
                  </View>
                </View>
              ) : (
                <View>
                  <Text style={styles.description}>
                    Escolha a base abaixo e use o campo de instruções para personalizar tudo (semanas, divisão, tempo,
                    equipamentos ou lesões).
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
                          <Text
                            style={[styles.pillText, v.nivel === n && styles.pillTextActive]}
                            maxFontSizeMultiplier={1.2}
                          >
                            {n}
                          </Text>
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
                          <Text
                            style={[styles.pillText, v.objetivo === obj && styles.pillTextActive]}
                            maxFontSizeMultiplier={1.2}
                          >
                            {obj}
                          </Text>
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
                          <Text
                            style={[styles.pillText, v.frequencia === freq && styles.pillTextActive]}
                            maxFontSizeMultiplier={1.2}
                          >
                            {freq}x
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.fieldSection}>
                    <Text style={styles.fieldLabel}>QUANTIDADE DE SEMANAS</Text>
                    <View style={styles.pillGroup}>
                      {AI_SEMANAS.map((sem) => (
                        <TouchableOpacity
                          key={sem}
                          style={[styles.pill, styles.pillWeek, v.semanas === sem && styles.pillActive]}
                          onPress={() => v.setSemanas(sem)}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[styles.pillText, v.semanas === sem && styles.pillTextActive]}
                            maxFontSizeMultiplier={1.2}
                          >
                            {sem} {sem === 1 ? "sem" : "sems"}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.fieldSection}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={styles.fieldLabelInline}>INSTRUÇÕES E RESTRIÇÕES (PRIORIDADE MÁXIMA)</Text>
                      {v.restricoes.trim().length > 0 && (
                        <TouchableOpacity onPress={() => v.setRestricoes("")} activeOpacity={0.7}>
                          <Text style={styles.clearPromptText}>Limpar</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    <TextInput
                      style={[styles.textInputArea, styles.textInputAreaTall]}
                      placeholder="Ex: Treino de no máximo 40 min, sem agachamento livre por dor no joelho, foco em posterior e glúteos..."
                      placeholderTextColor={MATCH_COLORS.textDim}
                      keyboardAppearance="dark"
                      multiline
                      value={v.restricoes}
                      onChangeText={v.setRestricoes}
                      textAlignVertical="top"
                    />

                    <Text style={styles.hintText}>
                      Tudo o que você escrever aqui manda na geração (tempo, divisão, exercícios proibidos ou ajustes).
                    </Text>

                    <View style={styles.suggestionGroup}>
                      {AI_PROMPT_SUGESTOES.map((sugestao) => (
                        <TouchableOpacity
                          key={sugestao}
                          style={styles.suggestionChip}
                          onPress={() => v.appendRestricaoSugestao(sugestao)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="add" size={13} color={MATCH_COLORS.primary} />
                          <Text style={styles.suggestionChipText} maxFontSizeMultiplier={1.2}>
                            {sugestao}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.footer}>
              <AICreditsBar cost={1} />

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
                  <Ionicons name="flash" size={18} color={MATCH_COLORS.primary} />
                )}
                <Text style={styles.generateBtnTextNeon} numberOfLines={1} maxFontSizeMultiplier={1.2}>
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
        useNativeModal={false}
        onConfirm={v.closeLocalFeedback}
        onCancel={v.closeLocalFeedback}
      />
    </Modal>
  );
};