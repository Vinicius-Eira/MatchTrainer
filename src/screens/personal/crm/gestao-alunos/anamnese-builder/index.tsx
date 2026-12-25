import React, { useCallback } from "react";
import { ActivityIndicator, Modal, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import DraggableFlatList, { RenderItemParams } from "react-native-draggable-flatlist";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, TextInput } from "../../../../../components/ui/text";
import { theme } from "../../../../../theme/theme";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../../utils/responsive";
import { QuestionCard } from "./components/question-card";
import { QuestionModal } from "./components/question-modal";
import { styles } from "./styles";
import { PerguntaAnamnese } from "./types";
import { useAnamneseBuilder } from "./use-anamnese-builder";

import { ModalScroll } from "../../../../../components/ui/modal-scroll";
export function AnamneseBuilder({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const b = useAnamneseBuilder(route, navigation);
  const totalObrigatorias = b.questions.filter((q) => q.obrigatorio).length;

  const renderItem = useCallback(
    ({ item, getIndex, drag, isActive }: RenderItemParams<PerguntaAnamnese>) => (
      <QuestionCard
        item={item}
        index={getIndex() ?? 0}
        isActive={isActive}
        drag={drag}
        onEdit={b.abrirEdicao}
        onDelete={b.confirmarRemocao}
      />
    ),
    [b.abrirEdicao, b.confirmarRemocao]
  );

  const labelStatusSalvamento =
    b.statusSalvamento === "salvando"
      ? "Salvando..."
      : b.statusSalvamento === "salvo"
        ? "Salvo"
        : b.statusSalvamento === "erro"
          ? "Erro ao salvar"
          : null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
        <StatusBar style="light" />

        <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 12) }]}>
          <TouchableOpacity
            onPress={b.voltar}
            style={styles.btnVoltar}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              Configurar <Text style={styles.headerTitleAccent}>Anamnese</Text>
            </Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        {b.carregandoInicial ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Carregando formulário...</Text>
          </View>
        ) : (
          <DraggableFlatList
            data={b.questions}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            onDragEnd={({ data }) => b.reordenarPerguntas(data)}
            activationDistance={6}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <View>
                <View style={styles.titleSection}>
                  <View style={styles.sectionLabelRow}>
                    <Text style={styles.sectionLabel}>Nome do Formulário</Text>
                    {labelStatusSalvamento ? (
                      <View style={styles.saveBadge}>
                        <Ionicons
                          name={
                            b.statusSalvamento === "erro"
                              ? "alert-circle-outline"
                              : b.statusSalvamento === "salvando"
                                ? "sync-outline"
                                : "checkmark-circle-outline"
                          }
                          size={12}
                          color={
                            b.statusSalvamento === "erro"
                              ? theme.colors.danger
                              : b.statusSalvamento === "salvo"
                                ? theme.colors.success
                                : theme.colors.primary
                          }
                        />
                        <Text style={styles.saveBadgeText}>{labelStatusSalvamento}</Text>
                      </View>
                    ) : null}
                  </View>
                  <TextInput
                    style={styles.titleInput}
                    value={b.title}
                    onChangeText={b.setTitle}
                    onEndEditing={b.salvarTitulo}
                    placeholder="Ex: Avaliação Inicial"
                    placeholderTextColor={theme.colors.textMuted}
                  />
                  <Text style={styles.subtitleDesc}>
                    Este será o formulário que o aluno precisará preencher.
                  </Text>
                </View>

                <View style={styles.questionsHeader}>
                  <Text style={styles.sectionLabel}>Perguntas</Text>
                  <View style={styles.questionsHeaderRight}>
                    <View style={styles.counterPill}>
                      <Text style={styles.counterPillText} numberOfLines={1}>
                        {b.questions.length} {b.questions.length === 1 ? "pergunta" : "perguntas"}
                        {totalObrigatorias > 0
                          ? ` · ${totalObrigatorias} obrigatória${totalObrigatorias === 1 ? "" : "s"}`
                          : ""}
                      </Text>
                    </View>
                    {b.questions.length > 0 ? (
                      <TouchableOpacity
                        style={styles.btnClearAll}
                        onPress={b.confirmarLimparTudo}
                        activeOpacity={0.8}
                      >
                        <Feather name="trash-2" size={12} color={theme.colors.danger} />
                        <Text style={styles.btnClearAllText}>Limpar</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                {b.questions.length > 1 ? (
                  <View style={styles.dragHintRow}>
                    <MaterialCommunityIcons name="drag" size={16} color={theme.colors.primary} />
                    <Text style={styles.dragHintText}>
                      Segure e arraste qualquer pergunta para reorganizar a ordem do formulário.
                    </Text>
                  </View>
                ) : null}
              </View>
            }
            ListEmptyComponent={
              <TouchableOpacity style={styles.emptyState} onPress={b.abrirNovaPergunta} activeOpacity={0.82}>
                <MaterialCommunityIcons name="clipboard-text-outline" size={44} color={theme.colors.primary} />
                <Text style={styles.emptyStateTitle}>Nenhuma pergunta criada</Text>
                <Text style={styles.emptyStateDesc}>
                  Monte seu questionário para entender o histórico e as restrições do seu aluno.
                </Text>
                <View style={styles.emptyStateCta}>
                  <Feather name="plus" size={14} color={theme.colors.primary} />
                  <Text style={styles.emptyStateCtaText}>Criar primeira pergunta</Text>
                </View>
              </TouchableOpacity>
            }
          />
        )}

        <View style={[styles.footer, { paddingBottom: getSafeBottomPadding(insets.bottom, 14) }]}>
          <TouchableOpacity style={styles.btnOutlinePrimary} onPress={b.abrirNovaPergunta} activeOpacity={0.82}>
            <Feather name="plus" size={16} color={theme.colors.primary} />
            <Text style={styles.btnOutlinePrimaryText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              Nova Pergunta
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnOutlinePrimary}
            onPress={b.enviarParaOAluno}
            disabled={b.loading}
            activeOpacity={0.82}
          >
            {b.loading ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <>
                <Ionicons name="paper-plane-outline" size={16} color={theme.colors.primary} />
                <Text style={styles.btnOutlinePrimaryText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  Enviar Anamnese
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Modal
          visible={b.modalSucessoVisivel}
          transparent
          animationType="fade"
          onRequestClose={() => {
            b.setModalSucessoVisivel(false);
            navigation.goBack();
          }}
        >
          <View style={styles.successOverlay}>
            <View style={styles.successCard}>
              <ModalScroll centered>
                <View style={styles.successIconRing}>
                  <Ionicons name="checkmark-done" size={40} color={theme.colors.success} />
                </View>
                <Text style={styles.successKicker}>ENVIADO COM SUCESSO</Text>
                <Text style={styles.successTitle}>Anamnese Enviada!</Text>
                <Text style={styles.successDesc}>
                  O questionário foi disponibilizado com sucesso na tela inicial do seu aluno.
                </Text>
                <TouchableOpacity
                  style={styles.btnVoltarFicha}
                  onPress={() => {
                    b.setModalSucessoVisivel(false);
                    navigation.goBack();
                  }}
                  activeOpacity={0.82}
                >
                  <Ionicons name="chevron-back" size={16} color={theme.colors.primary} />
                  <Text style={styles.btnVoltarFichaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    Voltar à Ficha
                  </Text>
                </TouchableOpacity>
              </ModalScroll>
            </View>
          </View>
        </Modal>

        <QuestionModal
          visible={b.modalVisible}
          editingId={b.editingId}
          newQuestionText={b.newQuestionText}
          setNewQuestionText={b.setNewQuestionText}
          newQuestionType={b.newQuestionType}
          setNewQuestionType={b.setNewQuestionType}
          newQuestionOptions={b.newQuestionOptions}
          isRequired={b.isRequired}
          setIsRequired={b.setIsRequired}
          opcaoRefs={b.opcaoRefs}
          onClose={b.fecharModal}
          onUpdateOption={b.atualizarOpcao}
          onAddOption={b.adicionarOpcao}
          onRemoveOption={b.removerOpcao}
          onConfirm={b.handleAddQuestion}
        />
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
