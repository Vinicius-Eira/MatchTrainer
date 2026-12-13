import React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ModalScroll } from "../../../../components/ui/modal-scroll";
import { Text, TextInput } from "../../../../components/ui/text";
import { theme } from "../../../../theme/theme";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../utils/responsive";
import { styles } from "./styles";
import {
  DURATION_OPTIONS,
  INTENSITY_OPTIONS,
  LOAD_TYPE_OPTIONS,
  MUSCLE_GROUPS,
  QUICK_EXERCISES_BY_GROUP,
  useQuickWorkoutLog,
} from "./use-quick-workout-log";

export function QuickWorkoutLog({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const v = useQuickWorkoutLog(navigation, route);
  const suggestions = QUICK_EXERCISES_BY_GROUP[v.selectedGroup] || [];
  const feedbackColor = v.feedbackModal.type === "error" ? "#FF453A" : "#FFD700";

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
        <TouchableOpacity style={styles.btnCloseRed} onPress={v.handleRequestClose} activeOpacity={0.78}>
          <Ionicons name="close" size={22} color="#FF453A" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerKicker}>REGISTRO RÁPIDO</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={styles.headerTitle}>Treino Livre</Text>
        </View>

        <View style={styles.liveVolPill}>
          <Text style={styles.liveVolText}>{v.liveSummary.volumeKg.toLocaleString("pt-BR")} kg</Text>
        </View>
      </View>

      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: getSafeBottomPadding(insets.bottom, 28) },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.pickerCard}>
            <Text style={styles.sectionKicker}>PASSO 1 • ESCOLHA OS EXERCÍCIOS</Text>
            <Text style={styles.sectionTitle}>O que você treinou hoje?</Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsScroll}>
              {MUSCLE_GROUPS.map((group) => {
                const active = v.selectedGroup === group;
                return (
                  <TouchableOpacity
                    key={group}
                    style={[styles.groupChip, active && styles.groupChipActive]}
                    onPress={() => v.setSelectedGroup(group)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.groupChipText, active && styles.groupChipTextActive]}>{group}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.suggestionsWrap}>
              {suggestions.map((name) => (
                <TouchableOpacity
                  key={name}
                  style={styles.suggestionBtn}
                  onPress={() => v.addExercise(name)}
                  activeOpacity={0.78}
                >
                  <Ionicons name="add-circle-outline" size={14} color={theme.colors.primary} />
                  <Text style={styles.suggestionText}>{name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.customInputRow}>
              <TextInput
                style={styles.customInput}
                placeholder={`Outro exercício de ${v.selectedGroup}...`}
                placeholderTextColor="#52525B"
                keyboardAppearance="dark"
                value={v.customExerciseName}
                onChangeText={v.setCustomExerciseName}
                returnKeyType="done"
                onSubmitEditing={() => v.addExercise(v.customExerciseName)}
              />
              <TouchableOpacity
                style={styles.btnAddCustom}
                onPress={() => v.addExercise(v.customExerciseName)}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={16} color={theme.colors.primary} />
                <Text style={styles.btnAddCustomText}>Adicionar</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.listHeaderRow}>
            <Text style={styles.sectionTitle}>Exercícios da Sessão</Text>
            <Text style={styles.listCountText}>
              {v.exercises.length} ex. • {v.liveSummary.validSets} séries
            </Text>
          </View>

          {v.exercises.length === 0 ? (
            <View style={styles.emptyListCard}>
              <MaterialCommunityIcons name="dumbbell" size={30} color="#52525B" />
              <Text style={styles.emptyListTitle}>Nenhum exercício adicionado ainda</Text>
              <Text style={styles.emptyListSub}>
                Toque em qualquer sugestão acima ou digite o nome do exercício para montar seu registro rápido.
              </Text>
            </View>
          ) : (
            v.exercises.map((ex) => (
              <View key={ex.id} style={styles.exerciseCard}>
                <View style={styles.exTopRow}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.exGroupBadge}>
                      <Text style={styles.exGroupBadgeText}>{String(ex.grupo_muscular || "Geral").toUpperCase()}</Text>
                    </View>
                    <Text style={styles.exName}>{ex.nome || "Exercício"}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.btnRemoveEx}
                    onPress={() => v.removeExercise(ex.id)}
                    activeOpacity={0.78}
                  >
                    <Ionicons name="trash-outline" size={16} color="#FF453A" />
                  </TouchableOpacity>
                </View>

                <View style={styles.loadTypeRow}>
                  {LOAD_TYPE_OPTIONS.map((opt) => {
                    const active = ex.tipo_carga === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        style={[styles.loadTypeChip, active && styles.loadTypeChipActive]}
                        onPress={() => v.changeLoadType(ex.id, opt.id)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[styles.loadTypeText, active && styles.loadTypeTextActive]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.setsHeaderRow}>
                  <Text style={styles.setsHeaderNum}>#</Text>
                  <Text style={styles.setsHeaderInput}>REPS</Text>
                  <Text style={styles.setsHeaderInput}>
                    {ex.tipo_carga === "halter_por_lado"
                      ? "KG (POR LADO)"
                      : ex.tipo_carga === "peso_corporal"
                        ? "EXTRA (KG)"
                        : "CARGA (KG)"}
                  </Text>
                  <View style={styles.setsHeaderAct} />
                </View>

                {ex.series.map((s) => (
                  <View key={s.id} style={styles.setRow}>
                    <Text style={styles.setNumText}>{s.numero}</Text>
                    <TextInput
                      style={styles.setInput}
                      keyboardType="number-pad"
                      keyboardAppearance="dark"
                      placeholder="10"
                      placeholderTextColor="#4B4B58"
                      value={typeof s.reps_feitas === "string" ? s.reps_feitas : ""}
                      onChangeText={(txt) => v.updateSetField(ex.id, s.id, "reps_feitas", txt)}
                      maxLength={4}
                    />
                    <TextInput
                      style={styles.setInput}
                      keyboardType="decimal-pad"
                      keyboardAppearance="dark"
                      placeholder="0"
                      placeholderTextColor="#4B4B58"
                      value={typeof s.carga_feita === "string" ? s.carga_feita : ""}
                      onChangeText={(txt) => v.updateSetField(ex.id, s.id, "carga_feita", txt)}
                      maxLength={6}
                    />
                    <TouchableOpacity
                      style={[styles.btnRemoveSet, ex.series.length <= 1 && { opacity: 0.3 }]}
                      onPress={() => v.removeSet(ex.id, s.id)}
                      disabled={ex.series.length <= 1}
                    >
                      <Ionicons name="remove" size={16} color="#8E8E93" />
                    </TouchableOpacity>
                  </View>
                ))}

                <TouchableOpacity style={styles.btnAddSet} onPress={() => v.addSet(ex.id)} activeOpacity={0.8}>
                  <Ionicons name="add" size={15} color={theme.colors.primary} />
                  <Text style={styles.btnAddSetText}>Adicionar Série</Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          <View style={styles.metaCard}>
            <Text style={styles.fieldLabel}>DURAÇÃO ESTIMADA</Text>
            <View style={styles.chipsRow}>
              {DURATION_OPTIONS.map((min) => {
                const active = v.durationMinutes === min;
                return (
                  <TouchableOpacity
                    key={min}
                    style={[styles.optionChip, active && styles.optionChipActive]}
                    onPress={() => v.setDurationMinutes(min)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[styles.optionChipText, active && styles.optionChipTextActive]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {min} min
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>COMO FOI A INTENSIDADE?</Text>
            <View style={styles.chipsRow}>
              {INTENSITY_OPTIONS.map((opt) => {
                const active = v.selectedRpe === opt.rpe;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    style={[
                      styles.optionChip,
                      active && { backgroundColor: `${opt.color}22`, borderColor: opt.color },
                    ]}
                    onPress={() => v.setSelectedRpe(opt.rpe)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[styles.optionChipText, active && { color: opt.color, fontWeight: "900" }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>ANOTAÇÃO DO TREINO (OPCIONAL)</Text>
            <TextInput
              style={styles.notesInput}
              placeholder="Ex: Treino extra de sábado, boa energia nas cargas..."
              placeholderTextColor="#52525B"
              keyboardAppearance="dark"
              multiline
              value={v.notes}
              onChangeText={v.setNotes}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.btnSave, v.saving && { opacity: 0.7 }]}
            onPress={v.saveQuickWorkout}
            disabled={v.saving}
            activeOpacity={0.86}
          >
            {v.saving ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <>
                <Ionicons name="checkmark-done" size={20} color="#000" />
                <Text style={styles.btnSaveText}>SALVAR TREINO LIVRE</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <Modal
        visible={v.cancelModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => v.setCancelModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          {Platform.OS === "ios" ? <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} /> : null}
          <View style={[styles.modalCard, { borderColor: "rgba(255, 59, 48, 0.58)" }]}>
            <ModalScroll centered>
              <View
                style={[
                  styles.modalIconRing,
                  { backgroundColor: "rgba(255, 59, 48, 0.14)", borderColor: "rgba(255, 59, 48, 0.55)" },
                ]}
              >
                <Ionicons name="close-circle-outline" size={32} color="#FF453A" />
              </View>
              <Text style={[styles.modalKicker, { color: "#FF453A" }]}>DESCARTAR REGISTRO</Text>
              <Text style={styles.modalTitle}>Sair sem salvar?</Text>
              <Text style={styles.modalSub}>
                Os exercícios que você adicionou neste treino livre serão descartados.
              </Text>
              <View style={styles.modalBtnsRow}>
                <TouchableOpacity
                  style={styles.modalBtnSecondary}
                  onPress={() => v.setCancelModalVisible(false)}
                  activeOpacity={0.8}
                >
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.modalBtnSecondaryText}>Continuar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtnPrimary, { backgroundColor: "rgba(255, 59, 48, 0.16)", borderColor: "#FF453A" }]}
                  onPress={v.confirmCancel}
                  activeOpacity={0.8}
                >
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.modalBtnPrimaryText, { color: "#FF453A" }]}>Sair</Text>
                </TouchableOpacity>
              </View>
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <Modal visible={v.feedbackModal.visible} transparent animationType="fade" onRequestClose={v.closeFeedback}>
        <View style={styles.modalOverlay}>
          {Platform.OS === "ios" ? <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} /> : null}
          <View style={[styles.modalCard, { borderColor: `${feedbackColor}75` }]}>
            <ModalScroll centered>
              <View
                style={[
                  styles.modalIconRing,
                  { backgroundColor: `${feedbackColor}1F`, borderColor: `${feedbackColor}75` },
                ]}
              >
                <Ionicons
                  name={v.feedbackModal.type === "error" ? "alert-circle-outline" : "warning-outline"}
                  size={30}
                  color={feedbackColor}
                />
              </View>
              <Text style={styles.modalTitle}>{v.feedbackModal.title}</Text>
              <Text style={styles.modalSub}>{v.feedbackModal.message}</Text>
              <TouchableOpacity
                style={[styles.modalBtnFull, { backgroundColor: `${feedbackColor}20`, borderColor: feedbackColor }]}
                onPress={v.closeFeedback}
                activeOpacity={0.85}
              >
                <Text style={[styles.modalBtnPrimaryText, { color: feedbackColor }]}>Entendi</Text>
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <Modal visible={v.successModal.visible} transparent animationType="fade" onRequestClose={v.finishSuccess}>
        <View style={styles.modalOverlay}>
          {Platform.OS === "ios" ? <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} /> : null}
          <View style={[styles.modalCard, { borderColor: "rgba(0, 230, 118, 0.5)" }]}>
            <ModalScroll centered>
              <View
                style={[
                  styles.modalIconRing,
                  { backgroundColor: "rgba(0, 230, 118, 0.14)", borderColor: "rgba(0, 230, 118, 0.5)" },
                ]}
              >
                <Ionicons name="trophy-outline" size={32} color="#00E676" />
              </View>
              <Text style={[styles.modalKicker, { color: "#00E676" }]}>TREINO REGISTRADO</Text>
              <Text style={styles.modalTitle}>Mapa de Força atualizado!</Text>
              <Text style={styles.modalSub}>
                {v.successModal.conexaoIdSalva
                  ? "Suas cargas já entraram nos recordes, gráficos de evolução e histórico compartilhado com seu personal."
                  : "Suas cargas já entraram nos seus recordes, gráficos de evolução e histórico pessoal."}
              </Text>

              <View style={styles.summaryPillRow}>
                <View style={styles.summaryPillBox}>
                  <Text style={[styles.summaryPillVal, { color: theme.colors.primary }]} numberOfLines={1} adjustsFontSizeToFit>
                    {v.successModal.volumeKg.toLocaleString("pt-BR")} kg
                  </Text>
                  <Text style={styles.summaryPillLbl} numberOfLines={1}>
                    VOLUME
                  </Text>
                </View>
                <View style={styles.summaryPillBox}>
                  <Text style={[styles.summaryPillVal, { color: "#00E676" }]} numberOfLines={1} adjustsFontSizeToFit>
                    {v.successModal.totalSets}
                  </Text>
                  <Text style={styles.summaryPillLbl} numberOfLines={1}>
                    SÉRIES
                  </Text>
                </View>
                <View style={styles.summaryPillBox}>
                  <Text style={styles.summaryPillVal} numberOfLines={1} adjustsFontSizeToFit>
                    {v.successModal.exercisesCount}
                  </Text>
                  <Text style={styles.summaryPillLbl} numberOfLines={1}>
                    EXERCÍCIOS
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.modalBtnFull, { backgroundColor: "rgba(0, 230, 118, 0.16)", borderColor: "#00E676" }]}
                onPress={v.finishSuccess}
                activeOpacity={0.85}
              >
                <Text style={[styles.modalBtnPrimaryText, { color: "#00E676" }]}>Ver Minha Evolução</Text>
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}