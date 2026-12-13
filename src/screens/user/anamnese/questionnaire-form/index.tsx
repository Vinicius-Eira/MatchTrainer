import React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { Text, TextInput } from "../../../../components/ui/text";
import { theme } from "../../../../theme/theme";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../utils/responsive";
import { obterChavePergunta, obterRespostaPergunta, temRespostaValida } from "./anamnese-progress";
import { LeituraRespostas } from "./leitura-respostas";
import { styles } from "./styles";
import { useQuestionnaireForm } from "./use-questionnaire-form";

const TIPO_LABEL: Record<string, { label: string; icone: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  texto: { label: "Texto livre", icone: "text" },
  booleano: { label: "Sim / Não", icone: "toggle-switch-outline" },
  sim_nao: { label: "Sim / Não", icone: "toggle-switch-outline" },
  multipla: { label: "Opções", icone: "format-list-checks" },
};

const doisDigitos = (n: number) => String(n).padStart(2, "0");

export function QuestionnaireForm({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const {
    titulo,
    perguntas,
    respostas,
    atualizarResposta,
    validarEEnviar,
    voltar,
    enviando,
    leituraModoPersonal,
    alunoNome,
    statusQuestionario,
    enviadoEm,
    respondidoEm,
    carregando,
    semQuestionario,
    totalPerguntas,
    respondidasCount,
    progressoPct,
    feedbackModal,
    confirmarFeedback,
    cancelarFeedback,
  } = useQuestionnaireForm(navigation, route);

  const renderizarPergunta = (pergunta: any, index: number) => {
    const chave = obterChavePergunta(pergunta, index);
    const respostaAtual = obterRespostaPergunta(respostas, pergunta, index);
    const respondida = temRespostaValida(respostaAtual);
    const tipo = TIPO_LABEL[pergunta.tipo] || TIPO_LABEL.texto;

    return (
      <View key={chave} style={[styles.questionCard, respondida && styles.questionCardAnswered]}>
        <View style={styles.questionHeader}>
          <View style={styles.questionMetaRow}>
            <View style={[styles.questionNumberBox, respondida && styles.questionNumberBoxDone]}>
              <Text style={[styles.questionNumberText, respondida && styles.questionNumberTextDone]}>
                {doisDigitos(index + 1)}
              </Text>
            </View>
            <View style={styles.questionTypeTag}>
              <MaterialCommunityIcons name={tipo.icone} size={12} color={theme.colors.textSecondary} />
              <Text style={styles.questionTypeText}>{tipo.label}</Text>
            </View>
            <View style={styles.questionBadgeRight}>
              {respondida ? (
                <Ionicons name="checkmark-circle" size={15} color={theme.colors.success} />
              ) : null}
              {pergunta.obrigatorio ? <Text style={styles.requiredTag}>Obrigatória</Text> : null}
            </View>
          </View>

          <Text style={styles.questionText}>
            {pergunta.pergunta}
            {pergunta.obrigatorio ? <Text style={styles.requiredAsterisk}> *</Text> : null}
          </Text>
        </View>

        <View style={styles.answerArea}>
          {pergunta.tipo === "sim_nao" || pergunta.tipo === "booleano" ? (
            <View style={styles.yesNoRow}>
              {["Sim", "Não"].map((opcao) => {
                const selecionada = respostaAtual === opcao;
                return (
                  <TouchableOpacity
                    key={opcao}
                    style={[styles.yesNoBtn, selecionada && styles.yesNoBtnSelected]}
                    onPress={() => atualizarResposta(chave, opcao)}
                    activeOpacity={0.78}
                  >
                    <Ionicons
                      name={opcao === "Sim" ? "checkmark-circle-outline" : "close-circle-outline"}
                      size={17}
                      color={selecionada ? theme.colors.primary : theme.colors.textSecondary}
                    />
                    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.yesNoText, selecionada && styles.yesNoTextSelected]}>
                      {opcao.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {pergunta.tipo === "multipla" && Array.isArray(pergunta.opcoes) ? (
            <View style={styles.optionsWrap}>
              {pergunta.opcoes.map((op: string, idx: number) => {
                const selecionada = respostaAtual === op;
                return (
                  <TouchableOpacity
                    key={`${op}-${idx}`}
                    style={[styles.optionChip, selecionada && styles.optionChipSelected]}
                    onPress={() => atualizarResposta(chave, op)}
                    activeOpacity={0.78}
                  >
                    {selecionada ? (
                      <Ionicons name="checkmark" size={14} color={theme.colors.primary} />
                    ) : null}
                    <Text style={[styles.optionChipText, selecionada && styles.optionChipTextSelected]}>
                      {op}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {pergunta.tipo === "texto" ? (
            <TextInput
              style={[styles.inputText, respondida && styles.inputTextFilled]}
              placeholder="Descreva aqui sua resposta..."
              placeholderTextColor={theme.colors.textMuted}
              multiline
              blurOnSubmit={false}
              keyboardAppearance="dark"
              value={respostaAtual ? String(respostaAtual) : ""}
              onChangeText={(text) => atualizarResposta(chave, text)}
            />
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 12) }]}>
        <TouchableOpacity
          style={styles.btnVoltar}
          onPress={voltar}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          activeOpacity={0.8}
        >
          <Ionicons name="chevron-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {leituraModoPersonal ? (
              <>
                Respostas da <Text style={styles.headerTitleAccent}>Anamnese</Text>
              </>
            ) : (
              <>
                Responder <Text style={styles.headerTitleAccent}>Anamnese</Text>
              </>
            )}
          </Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      {leituraModoPersonal ? (
        <LeituraRespostas
          titulo={titulo}
          perguntas={perguntas}
          respostas={respostas}
          alunoNome={alunoNome}
          statusQuestionario={statusQuestionario}
          enviadoEm={enviadoEm}
          respondidoEm={respondidoEm}
          carregando={carregando}
          semQuestionario={semQuestionario}
          bottomPadding={getSafeBottomPadding(insets.bottom, 28)}
          onVoltar={voltar}
        />
      ) : carregando ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Carregando questionário...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
          style={styles.container}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: getSafeBottomPadding(insets.bottom, 34) },
            ]}
          >
            <View style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={styles.summaryIconBox}>
                  <MaterialCommunityIcons
                    name="clipboard-text-outline"
                    size={22}
                    color={theme.colors.primary}
                  />
                </View>
                <View style={styles.summaryTitleCol}>
                  <Text style={styles.summaryKicker}>AVALIAÇÃO INICIAL</Text>
                  <Text style={styles.mainTitle} numberOfLines={2}>
                    {titulo}
                  </Text>
                </View>
              </View>

              <Text style={styles.introText}>
                Responda com sinceridade: suas informações ajudam seu personal a montar um treino seguro e sob medida.
              </Text>

              {totalPerguntas > 0 ? (
                <View style={styles.progressBox}>
                  <View style={styles.progressHeaderRow}>
                    <Text style={styles.progressLabel}>Progresso do formulário</Text>
                    <Text
                      style={[
                        styles.progressValue,
                        progressoPct === 100 && { color: theme.colors.success },
                      ]}
                    >
                      {respondidasCount}/{totalPerguntas} · {progressoPct}%
                    </Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${progressoPct}%`,
                          backgroundColor:
                            progressoPct === 100 ? theme.colors.success : theme.colors.primary,
                        },
                      ]}
                    />
                  </View>
                </View>
              ) : null}
            </View>

            <View style={styles.formContainer}>
              {perguntas.map((pergunta: any, index: number) => renderizarPergunta(pergunta, index))}
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={voltar}
                activeOpacity={0.8}
                disabled={enviando}
              >
                <Text
                  style={styles.btnCancelText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnSubmit, enviando && { opacity: 0.65 }]}
                onPress={validarEEnviar}
                activeOpacity={0.82}
                disabled={enviando}
              >
                {enviando ? (
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                ) : (
                  <>
                    <Ionicons name="paper-plane-outline" size={16} color={theme.colors.primary} />
                    <Text
                      style={styles.btnSubmitText}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      Finalizar e Enviar
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <FeedbackModal
        visible={feedbackModal.visible}
        variant={feedbackModal.variant}
        kicker={feedbackModal.kicker}
        title={feedbackModal.title}
        message={feedbackModal.message}
        confirmText={feedbackModal.confirmText}
        cancelText={feedbackModal.cancelText}
        onConfirm={confirmarFeedback}
        onCancel={feedbackModal.cancelText ? cancelarFeedback : undefined}
      />
    </SafeAreaView>
  );
}
