import React from "react";
import { View, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, TextInput } from "../../../../components/ui/text";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../utils/responsive";
import { styles } from "./styles";
import { useQuestionnaireForm } from "./use-questionnaire-form";
import { LeituraRespostas } from "./leitura-respostas";
import { obterChavePergunta, obterRespostaPergunta } from "./anamnese-progress";
import { theme } from "../../../../theme/theme";

const COR_DESTAQUE = "#FF6B00";
const BG_DESTAQUE = "rgba(255, 107, 0, 0.1)";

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
  } = useQuestionnaireForm(navigation, route);

  const renderizarPergunta = (pergunta: any, index: number) => {
    const chave = obterChavePergunta(pergunta, index);
    const respostaAtual = obterRespostaPergunta(respostas, pergunta, index);

    return (
      <View key={chave} style={styles.questionCard}>
        <LinearGradient colors={["#0A0A0C", "#120B05"]} style={styles.cardGradient} />

        <View style={styles.questionHeader}>
          <View style={[styles.questionNumberBox, { backgroundColor: BG_DESTAQUE }]}>
            <Text style={[styles.questionNumberText, { color: COR_DESTAQUE }]}>{index + 1}</Text>
          </View>
          <Text style={styles.questionText}>
            {pergunta.pergunta} {pergunta.obrigatorio && <Text style={styles.requiredAsterisk}>*</Text>}
          </Text>
        </View>

        <View style={styles.answerArea}>
          {(pergunta.tipo === "sim_nao" || pergunta.tipo === "booleano") && (
            <View style={styles.yesNoRow}>
              {["Sim", "Não"].map((opcao) => (
                <TouchableOpacity
                  key={opcao}
                  style={[styles.yesNoBtn, respostaAtual === opcao && { backgroundColor: BG_DESTAQUE, borderColor: COR_DESTAQUE }]}
                  onPress={() => atualizarResposta(chave, opcao)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.yesNoText, respostaAtual === opcao && { color: COR_DESTAQUE, fontWeight: "900" }]}>
                    {opcao.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {pergunta.tipo === "multipla" && pergunta.opcoes && (
            <View style={styles.optionsWrap}>
              {pergunta.opcoes.map((op: string, idx: number) => {
                const isSelected = respostaAtual === op;
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.optionChip, isSelected && { backgroundColor: BG_DESTAQUE, borderColor: COR_DESTAQUE }]}
                    onPress={() => atualizarResposta(chave, op)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.optionChipText, isSelected && { color: COR_DESTAQUE, fontWeight: "bold" }]}>{op}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {pergunta.tipo === "texto" && (
            <TextInput
              style={styles.inputText}
              placeholder="Descreva aqui sua resposta..."
              placeholderTextColor="#555"
              multiline
              blurOnSubmit={false}
              value={respostaAtual || ""}
              onChangeText={(text) => atualizarResposta(chave, text)}
            />
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 12) }]}>
        <TouchableOpacity style={styles.btnVoltar} onPress={voltar} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
          <Ionicons name={leituraModoPersonal ? "chevron-back" : "close"} size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {leituraModoPersonal ? (
              <>
                Respostas da <Text style={styles.headerTitleAccent}>Anamnese</Text>
              </>
            ) : (
              <>
                Avaliação <Text style={styles.headerTitleAccent}>VIP</Text>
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
      ) : (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: getSafeBottomPadding(insets.bottom, 28) }]}
          >
            <View style={styles.titleWrapper}>
              <Text style={styles.mainTitle}>{titulo}</Text>
            </View>

            <View style={styles.introBox}>
              <View style={styles.introRow}>
                <Ionicons name="compass" size={20} color={COR_DESTAQUE} />
                <Text style={[styles.introText, { marginLeft: 8 }]}>
                  Sinceridade é a chave! Suas respostas moldam a qualidade do seu planejamento.
                </Text>
              </View>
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
                          backgroundColor: progressoPct === 100 ? theme.colors.success : COR_DESTAQUE,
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

            <TouchableOpacity
              style={[styles.btnSubmit, enviando && { opacity: 0.65 }]}
              onPress={validarEEnviar}
              activeOpacity={0.82}
              disabled={enviando}
            >
              {enviando ? (
                <Text style={[styles.btnSubmitText, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  SALVANDO...
                </Text>
              ) : (
                <>
                  <Ionicons name="paper-plane-outline" size={18} color={COR_DESTAQUE} />
                  <Text style={[styles.btnSubmitText, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    FINALIZAR E ENVIAR
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}
