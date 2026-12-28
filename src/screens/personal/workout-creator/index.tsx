import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, TextInput } from "../../../components/ui/text";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import DraggableFlatList, { RenderItemParams } from "react-native-draggable-flatlist";
import { GestureHandlerRootView, ScrollView } from "react-native-gesture-handler";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../utils/responsive";

import { AIGeneratorModal } from "../../../components/ai/ai-generator-modal";
import { DraftExerciseCard } from "../../../components/exercise/draft-exercise-card";
import { ExerciseMediaPlayer } from "../../../components/exercise/exercise-media-player";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { styles, WC_COLORS } from "./styles";
import { useWorkoutCreator } from "./use-workout-creator";

import { ModalScroll } from "../../../components/ui/modal-scroll";
const QUICK_OBJECTIVES = ["Hipertrofia", "Emagrecimento", "Força", "Resistência", "Mobilidade"];

export function WorkoutCreator({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const v = useWorkoutCreator(navigation, route);

  const weeks = Array.isArray(v.store?.weeks) ? v.store.weeks : [];
  const activeWeekData = weeks.find((w: any) => w.id === v.store?.activeWeekId) || weeks[0];
  const days = Array.isArray(activeWeekData?.days) ? activeWeekData.days : [];
  const activeDayData = days.find((d: any) => d.id === v.store?.activeDayId) || days[0];
  const exercises = Array.isArray(activeDayData?.exercises) ? activeDayData.exercises : [];

  const programNameValue = typeof v.store?.programName === "string" ? v.store.programName : "";
  const objectiveValue = typeof v.store?.objective === "string" ? v.store.objective : "";
  const activeDayId = v.store?.activeDayId || activeDayData?.id || "";

  const autonomo = v.isAutonomous;
  const mostrarSemanas = !autonomo || weeks.length > 1;
  const dayNameValue = typeof activeDayData?.name === "string" ? activeDayData.name : "";

  const headerTitle = autonomo
    ? v.novaRotina
      ? "Nova Rotina"
      : "Editar Rotina"
    : v.isPresetMode
    ? v.programIdToEdit
      ? "Editar Modelo"
      : "Novo Modelo"
    : v.programIdToEdit
      ? "Editar Ficha"
      : "Nova Ficha";

  const renderExerciseItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<any>) => (
      <DraftExerciseCard
        dayId={activeDayId}
        exercise={item}
        drag={drag}
        isActive={isActive}
        onPreviewMedia={v.handleOpenPreviewMedia}
        onFeedback={v.handleCardFeedback}
        modoAutonomo={autonomo}
      />
    ),
    [activeDayId, v.handleOpenPreviewMedia, v.handleCardFeedback, autonomo]
  );

  if (v.isLoading) {
    return (
      <View style={styles.center}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color={WC_COLORS.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
        <StatusBar barStyle="light-content" />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              disabled={v.isPublishing}
              style={styles.backBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.8}
            >
              <Feather name="chevron-left" size={22} color="#FFF" />
            </TouchableOpacity>

            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {headerTitle}
              </Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {autonomo
                  ? activeDayData?.name || "Treino A"
                  : `${activeWeekData?.name || "Semana 1"} • ${activeDayData?.name || "Treino A"}`}
              </Text>
            </View>

            <View style={styles.headerActionsRight}>
              {v.programIdToEdit && !v.isPresetMode && !autonomo ? (
                <TouchableOpacity onPress={v.handleArchiveWorkout} style={styles.iconActionBtn} activeOpacity={0.8}>
                  <Feather name="archive" size={16} color={WC_COLORS.textSecondary} />
                </TouchableOpacity>
              ) : null}

              {v.programIdToEdit && !autonomo ? (
                <TouchableOpacity onPress={v.handleDeleteWorkout} style={styles.iconActionDanger} activeOpacity={0.8}>
                  <Feather name="trash-2" size={16} color={WC_COLORS.danger} />
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={[styles.publishBtn, (v.isPublishing || exercises.length === 0) && styles.publishBtnDisabled]}
                onPress={v.handleSaveAndPublish}
                disabled={v.isPublishing || exercises.length === 0}
                activeOpacity={0.82}
              >
                {v.isPublishing ? (
                  <ActivityIndicator size="small" color={WC_COLORS.primary} />
                ) : (
                  <Text style={styles.publishText}>{v.isPresetMode || autonomo ? "Salvar" : "Publicar"}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.container}>
            <DraggableFlatList
              data={exercises}
              keyExtractor={(item, idx) => String(item?.id || `draft-${idx}`)}
              onDragEnd={({ data }) => {
                if (v.store?.activeWeekId && activeDayId) {
                  v.store?.reorderExercises?.(v.store.activeWeekId, activeDayId, data);
                }
              }}
              renderItem={renderExerciseItem}
              initialNumToRender={8}
              maxToRenderPerBatch={6}
              windowSize={5}
              automaticallyAdjustKeyboardInsets={true}
              ListEmptyComponent={
                <View style={styles.emptyExercisesCard}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="barbell-outline" size={26} color={WC_COLORS.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>Nenhum exercício em {activeDayData?.name || "Treino A"}</Text>
                  <Text style={styles.emptySub}>
                    {autonomo
                      ? "Toque no botão abaixo para montar sua rotina ou use o Copiloto IA para gerar o treino."
                      : "Toque no botão abaixo para montar sua sequência ou use o Copiloto IA para gerar a ficha completa."}
                  </Text>
                </View>
              }
              ListHeaderComponent={
                <View style={styles.headerBody}>
                  {!v.isPresetMode ? (
                    <View style={styles.shortcutsRow}>
                      <TouchableOpacity
                        style={styles.shortcutCardAI}
                        onPress={() => {
                          v.handleClosePreviewMedia();
                          v.setIsAIModalVisible(true);
                        }}
                        activeOpacity={0.82}
                      >
                        <View style={styles.shortcutIconAI}>
                          <Ionicons name="barbell-outline" size={18} color={WC_COLORS.primary} />
                        </View>
                        <View style={styles.shortcutTextWrap}>
                          <Text style={styles.shortcutTitleAI} numberOfLines={1}>
                            Copiloto IA
                          </Text>
                          <Text style={styles.shortcutSub} numberOfLines={1}>
                            Gerar ou ler PDF
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {autonomo ? null : (
                      <TouchableOpacity
                        style={styles.shortcutCardModel}
                        onPress={v.handleOpenImportModal}
                        activeOpacity={0.82}
                      >
                        <View style={styles.shortcutIconModel}>
                          <Feather name="download" size={17} color={WC_COLORS.textSecondary} />
                        </View>
                        <View style={styles.shortcutTextWrap}>
                          <Text style={styles.shortcutTitleModel} numberOfLines={1}>
                            Modelos
                          </Text>
                          <Text style={styles.shortcutSub} numberOfLines={1}>
                            Importar pronto
                          </Text>
                        </View>
                      </TouchableOpacity>
                      )}
                    </View>
                  ) : null}

                  <View style={styles.programCard}>
                    {autonomo ? (
                      <>
                        <Text style={styles.fieldCaption}>Nome da rotina</Text>
                        <TextInput
                          style={styles.programTitleInput}
                          placeholder="Ex: Peito e Tríceps"
                          placeholderTextColor={WC_COLORS.textDim}
                          keyboardAppearance="dark"
                          value={dayNameValue}
                          maxLength={60}
                          onChangeText={(txt) => {
                            if (activeWeekData?.id && activeDayId) v.store?.setDayName?.(activeWeekData.id, activeDayId, txt);
                          }}
                        />
                      </>
                    ) : (
                      <>
                        <Text style={styles.fieldCaption}>Nome da ficha</Text>
                        <TextInput
                          style={styles.programTitleInput}
                          placeholder={v.isPresetMode ? "Ex: Hipertrofia Iniciante" : "Ex: Projeto Hipertrofia"}
                          placeholderTextColor={WC_COLORS.textDim}
                          keyboardAppearance="dark"
                          value={programNameValue}
                          onChangeText={(txt) => v.store?.setProgramName?.(txt)}
                        />
                      </>
                    )}

                    <Text style={styles.fieldCaption}>Objetivo</Text>
                    <View style={styles.objectiveRow}>
                      <Feather name="target" size={15} color={WC_COLORS.primary} />
                      <TextInput
                        style={styles.objectiveInput}
                        placeholder="Defina ou escolha abaixo..."
                        placeholderTextColor={WC_COLORS.textDim}
                        keyboardAppearance="dark"
                        value={objectiveValue}
                        onChangeText={(txt) => v.store?.setObjective?.(txt)}
                      />
                    </View>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.quickTagsRow}
                    >
                      {QUICK_OBJECTIVES.map((obj, idx) => {
                        const isSelected = objectiveValue.includes(obj);
                        return (
                          <TouchableOpacity
                            key={idx}
                            style={[styles.quickTag, isSelected && styles.quickTagActive]}
                            onPress={() => v.store?.setObjective?.(obj)}
                            activeOpacity={0.8}
                          >
                            <Text style={[styles.quickTagText, isSelected && styles.quickTagTextActive]}>{obj}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>

                  <View style={styles.scheduleCard}>
                    {mostrarSemanas ? (
                    <View>
                      <View style={styles.scheduleBlockHeader}>
                        <Text style={styles.scheduleLabel}>Semanas</Text>
                        <Text style={styles.scheduleCount}>
                          {weeks.length} {weeks.length === 1 ? "semana" : "semanas"}
                        </Text>
                      </View>

                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.scheduleScroll}
                      >
                        {weeks.map((week: any) => {
                          const isActive = v.store?.activeWeekId === week.id;
                          return (
                            <View key={week.id} style={[styles.weekChip, isActive && styles.weekChipActive]}>
                              <TouchableOpacity
                                style={styles.chipTouch}
                                onPress={() => v.store?.setActiveWeek?.(week.id)}
                                activeOpacity={0.8}
                              >
                                <Feather
                                  name="calendar"
                                  size={13}
                                  color={isActive ? WC_COLORS.primary : WC_COLORS.textMuted}
                                />
                                <Text style={[styles.weekChipText, isActive && styles.weekChipTextActive]}>
                                  {week.name}
                                </Text>
                              </TouchableOpacity>

                              {isActive && weeks.length > 1 ? (
                                <TouchableOpacity
                                  style={styles.chipRemoveBtn}
                                  onPress={() => v.requestRemoveWeek(week.id, week.name)}
                                  activeOpacity={0.8}
                                >
                                  <Feather name="x" size={11} color={WC_COLORS.danger} />
                                </TouchableOpacity>
                              ) : null}
                            </View>
                          );
                        })}

                        <TouchableOpacity
                          style={styles.addChipBtn}
                          onPress={() => v.store?.addWeek?.()}
                          activeOpacity={0.8}
                        >
                          <Feather name="plus" size={14} color={WC_COLORS.textMuted} />
                          <Text style={styles.addChipText}>Semana</Text>
                        </TouchableOpacity>
                      </ScrollView>
                    </View>
                    ) : null}

                    {activeWeekData ? (
                      <>
                        {mostrarSemanas ? <View style={styles.scheduleDivider} /> : null}
                        <View>
                          <View style={styles.scheduleBlockHeader}>
                            <Text style={styles.scheduleLabel}>
                              {autonomo ? "Suas rotinas" : `Treinos • ${activeWeekData.name}`}
                            </Text>
                            <Text style={styles.scheduleCount}>
                              {days.length} {days.length === 1 ? "dia" : "dias"}
                            </Text>
                          </View>

                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.scheduleScroll}
                          >
                            {days.map((day: any) => {
                              const isActive = activeDayId === day.id;
                              const qtdEx = Array.isArray(day.exercises) ? day.exercises.length : 0;
                              return (
                                <View key={day.id} style={[styles.dayChip, isActive && styles.dayChipActive]}>
                                  <TouchableOpacity
                                    style={styles.chipTouch}
                                    onPress={() => v.store?.setActiveDay?.(day.id)}
                                    activeOpacity={0.8}
                                  >
                                    <MaterialCommunityIcons
                                      name="dumbbell"
                                      size={14}
                                      color={isActive ? WC_COLORS.primary : WC_COLORS.textMuted}
                                    />
                                    <Text style={[styles.dayChipText, isActive && styles.dayChipTextActive]}>
                                      {day.name}
                                    </Text>
                                    <View style={[styles.dayBadgeCount, isActive && styles.dayBadgeCountActive]}>
                                      <Text
                                        style={[styles.dayBadgeCountText, isActive && styles.dayBadgeCountTextActive]}
                                      >
                                        {qtdEx}
                                      </Text>
                                    </View>
                                  </TouchableOpacity>

                                  {isActive && days.length > 1 ? (
                                    <TouchableOpacity
                                      style={styles.chipRemoveBtn}
                                      onPress={() => v.requestRemoveDay(activeWeekData.id, day.id, day.name)}
                                      activeOpacity={0.8}
                                    >
                                      <Feather name="x" size={11} color={WC_COLORS.danger} />
                                    </TouchableOpacity>
                                  ) : null}
                                </View>
                              );
                            })}

                            <TouchableOpacity
                              style={styles.addChipBtn}
                              onPress={() => v.store?.addDay?.(activeWeekData.id)}
                              activeOpacity={0.8}
                            >
                              <Feather name="plus" size={14} color={WC_COLORS.textMuted} />
                              <Text style={styles.addChipText}>{autonomo ? "Rotina" : "Treino"}</Text>
                            </TouchableOpacity>
                          </ScrollView>
                        </View>
                      </>
                    ) : null}
                  </View>

                  {activeDayData ? (
                    <View style={styles.sectionBar}>
                      <View style={styles.sectionTitleRow}>
                        <Text style={styles.sectionTitle}>Exercícios</Text>
                        <View style={styles.sectionCountPill}>
                          <Text style={styles.sectionCountText}>{exercises.length}</Text>
                        </View>
                      </View>
                      {exercises.length > 1 ? (
                        <View style={styles.dragHintRow}>
                          <Ionicons name="swap-vertical-outline" size={13} color={WC_COLORS.textDim} />
                          <Text style={styles.dragHintText}>Segure para reordenar</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              }
              ListFooterComponent={
                <View style={styles.footerBody}>
                  <TouchableOpacity
                    style={styles.addExerciseBtn}
                    onPress={() => {
                      v.handleClosePreviewMedia();
                      navigation.navigate("ExerciseLibrary", {
                        isSelectionMode: true,
                        dayId: activeDayId,
                      });
                    }}
                    activeOpacity={0.84}
                  >
                    <Ionicons name="add-circle-outline" size={21} color={WC_COLORS.primary} />
                    <Text style={styles.addExerciseText}>ADICIONAR EXERCÍCIO</Text>
                  </TouchableOpacity>

                  {activeWeekData && !autonomo ? (
                    <View style={styles.notesCard}>
                      <View style={styles.notesHeader}>
                        <Ionicons name="document-text-outline" size={16} color={WC_COLORS.primary} />
                        <Text style={styles.notesTitle}>Orientações • {activeWeekData.name}</Text>
                      </View>
                      <TextInput
                        style={styles.notesInput}
                        placeholder="Ex: Foco em progressão de carga e controle excêntrico..."
                        placeholderTextColor={WC_COLORS.textDim}
                        keyboardAppearance="dark"
                        multiline
                        textAlignVertical="top"
                        value={typeof activeWeekData.generalObservation === "string" ? activeWeekData.generalObservation : ""}
                        onChangeText={(obs) => v.store?.setGeneralObservation?.(activeWeekData.id, obs)}
                      />
                    </View>
                  ) : null}
                </View>
              }
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: getSafeBottomPadding(insets.bottom, 28) },
              ]}
              showsVerticalScrollIndicator={false}
            />
          </View>

          <Modal
            visible={Boolean(v.previewMedia)}
            transparent
            animationType="fade"
            onRequestClose={v.handleClosePreviewMedia}
          >
            <View style={styles.videoPreviewOverlay}>
              <View style={styles.videoPreviewCard}>
                <View style={styles.videoPreviewHeader}>
                  <Text style={styles.videoPreviewTitle} numberOfLines={1}>
                    {v.previewMedia?.title || "Demonstração"}
                  </Text>
                  <TouchableOpacity
                    onPress={v.handleClosePreviewMedia}
                    style={styles.modalCloseRedBtn}
                    activeOpacity={0.8}
                  >
                    <Feather name="x" size={19} color={WC_COLORS.danger} />
                  </TouchableOpacity>
                </View>
                <View style={styles.videoPreviewPlayerBox}>
                  {v.previewMedia ? (
                    <ExerciseMediaPlayer
                      url={v.previewMedia.url}
                      thumbnailUrl={v.previewMedia.thumbnailUrl}
                      mode="expanded"
                      isVideoActive={true}
                      isVideoPaused={false}
                      style={StyleSheet.absoluteFill}
                    />
                  ) : null}
                </View>
              </View>
            </View>
          </Modal>

          <AIGeneratorModal
            visible={v.isAIModalVisible}
            onClose={() => {
              if (!v.isGeneratingAI) {
                v.clearAIError();
                v.setIsAIModalVisible(false);
              }
            }}
            onGenerate={v.handleGenerateAITraining}
            isLoading={v.isGeneratingAI}
            errorMessage={v.aiError}
            onClearError={v.clearAIError}
            initialMode={v.aiInitialMode}
          />

          <Modal
            visible={v.isImportModalVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={() => v.setIsImportModalVisible(false)}
          >
            <View style={styles.modalOverlay}>
              {Platform.OS === "ios" ? <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} /> : null}
              <View style={styles.modalContainer}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Importar Modelo</Text>
                  <TouchableOpacity
                    onPress={() => v.setIsImportModalVisible(false)}
                    style={styles.modalCloseRedBtn}
                    activeOpacity={0.8}
                  >
                    <Feather name="x" size={19} color={WC_COLORS.danger} />
                  </TouchableOpacity>
                </View>

                {v.isFetchingPresets ? (
                  <View style={styles.modalLoading}>
                    <ActivityIndicator size="large" color={WC_COLORS.primary} />
                    <Text style={styles.modalLoadingText}>Buscando modelos...</Text>
                  </View>
                ) : v.presetsList.length === 0 ? (
                  <View style={styles.modalEmpty}>
                    <Feather name="folder-minus" size={40} color={WC_COLORS.textDim} />
                    <Text style={styles.modalEmptyText}>Nenhum modelo global encontrado.</Text>
                  </View>
                ) : (
                  <FlatList
                    data={v.presetsList}
                    keyExtractor={(item, idx) => String(item?.id || `preset-${idx}`)}
                    initialNumToRender={10}
                    maxToRenderPerBatch={8}
                    windowSize={5}
                    removeClippedSubviews={Platform.OS === "android"}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={styles.presetCard}
                        onPress={() => v.handleSelectPresetToImport(item.id)}
                        activeOpacity={0.82}
                      >
                        <Text style={styles.presetCardTitle}>{item?.name || "Modelo"}</Text>
                        {item?.objective ? <Text style={styles.presetCardObjective}>{item.objective}</Text> : null}
                        <View style={styles.presetCardAction}>
                          <Text style={styles.presetCardActionText}>Usar este modelo</Text>
                          <Feather name="arrow-right" size={15} color={WC_COLORS.primary} />
                        </View>
                      </TouchableOpacity>
                    )}
                  />
                )}
              </View>
            </View>
          </Modal>

          <Modal
            visible={v.showSuccessModal}
            transparent
            animationType="fade"
            onRequestClose={() => {
              v.setShowSuccessModal(false);
              navigation.goBack();
            }}
          >
            <View style={styles.celebrationOverlay}>
              {Platform.OS === "ios" ? <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} /> : null}
              <View style={styles.celebrationCard}>
                <ModalScroll centered>
                  <View style={styles.celebrationIconRing}>
                    <Ionicons name="checkmark-done" size={36} color={WC_COLORS.success} />
                  </View>
                  <Text style={styles.celebrationTitle}>
                    {autonomo ? "Rotina Salva!" : v.isPresetMode ? "Modelo Salvo!" : "Treino Publicado!"}
                  </Text>
                  <Text style={styles.celebrationSub}>
                    {autonomo
                      ? "Suas rotinas já estão na aba Rotinas, prontas para treinar. Seu histórico continua intacto."
                      : v.isPresetMode
                      ? "Seu modelo foi salvo na biblioteca e já pode ser importado em qualquer aluno."
                      : "A ficha foi salva com sucesso e já está disponível para o aluno no aplicativo."}
                  </Text>
                  <TouchableOpacity
                    style={styles.celebrationBtn}
                    onPress={() => {
                      v.setShowSuccessModal(false);
                      navigation.goBack();
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.celebrationBtnText}>{autonomo ? "Ver minhas rotinas" : "Voltar ao Painel"}</Text>
                  </TouchableOpacity>
                </ModalScroll>
              </View>
            </View>
          </Modal>

          <Modal
            visible={v.showAISuccessModal}
            transparent
            animationType="fade"
            onRequestClose={() => v.setShowAISuccessModal(false)}
          >
            <View style={styles.celebrationOverlay}>
              {Platform.OS === "ios" ? <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} /> : null}
              <View style={styles.celebrationCard}>
                <ModalScroll centered>
                  <View style={styles.celebrationIconRing}>
                    <MaterialCommunityIcons name="robot-excited-outline" size={38} color={WC_COLORS.success} />
                  </View>
                  <Text style={styles.celebrationTitle}>Ficha Gerada com IA!</Text>
                  <Text style={styles.celebrationSub}>
                    {autonomo
                      ? "Seu treino foi montado com sucesso. Revise cargas e séries antes de salvar."
                      : "A periodização foi montada com sucesso. Revise cargas, séries e observações antes de publicar."}
                  </Text>
                  <TouchableOpacity
                    style={styles.celebrationBtn}
                    onPress={() => v.setShowAISuccessModal(false)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.celebrationBtnText}>Revisar Treino</Text>
                  </TouchableOpacity>
                </ModalScroll>
              </View>
            </View>
          </Modal>

          <FeedbackModal
            visible={v.feedback.visible}
            variant={v.feedback.variant}
            kicker={v.feedback.kicker}
            title={v.feedback.title}
            message={v.feedback.message}
            confirmText={v.feedback.confirmText}
            cancelText={v.feedback.cancelText}
            onConfirm={v.feedback.onConfirm || v.closeFeedback}
            onCancel={v.closeFeedback}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
