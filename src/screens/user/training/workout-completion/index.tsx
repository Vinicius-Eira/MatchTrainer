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
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ModalScroll } from "../../../../components/ui/modal-scroll";
import { Text, TextInput } from "../../../../components/ui/text";
import { iosShadow } from "../../../../theme/shadows";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../utils/responsive";
import { styles } from "./styles";
import { useFinalizacaoTreino } from "./use-workout-completion";

export function WorkoutCompletion({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const {
    treinoNome,
    tempoTotal,
    seriesResumo,
    maiorCargaTreino,
    volumeTotalFormatado,
    totalReps,
    resumoExercicios,
    salvando,
    intensidade,
    setIntensidade,
    feedback,
    setFeedback,
    alertaModal,
    fecharAlerta,
    finalizarESalvar,
  } = useFinalizacaoTreino(navigation, route);

  const opcoesIntensidade = [
    { label: "Leve", cor: "#4ADE80", icon: "emoticon-happy-outline" },
    { label: "Moderado", cor: "#FBBF24", icon: "emoticon-neutral-outline" },
    { label: "Intenso", cor: "#F97316", icon: "emoticon-sad-outline" },
    { label: "Máximo", cor: "#EF4444", icon: "emoticon-dead-outline" },
  ];

  const corAlerta = alertaModal.tipo === "error" ? "#FF453A" : "#FFD700";

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: getSafeTopPadding(insets.top, 14),
              paddingBottom: getSafeBottomPadding(insets.bottom, 28),
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.successHeader}>
            <View style={styles.iconCircle}>
              <Ionicons name="checkmark-done" size={40} color="#00E676" />
            </View>
            <Text style={styles.title}>TREINO CONCLUÍDO</Text>
            <Text style={styles.subtitle}>{treinoNome}</Text>
          </View>

          <View style={styles.volumeHeroCard}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.14)", "transparent"]} style={styles.statsGradient} />
            <View style={styles.volumeHeroLeft}>
              <Text style={styles.volumeHeroKicker}>VOLUME TOTAL MOVIMENTADO</Text>
              <Text style={styles.volumeHeroValue} numberOfLines={1} adjustsFontSizeToFit>
                {volumeTotalFormatado}
              </Text>
              <Text style={styles.volumeHeroSub}>
                {totalReps} repetições válidas registradas nesta sessão
              </Text>
            </View>
            <View style={styles.volumeHeroIconBox}>
              <MaterialCommunityIcons name="weight-kilogram" size={24} color="#FF6B00" />
            </View>
          </View>

          <View style={styles.statsContainer}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.06)", "transparent"]} style={styles.statsGradient} />

            <View style={styles.statBox}>
              <Ionicons name="timer-outline" size={20} color="#FF6B00" style={{ marginBottom: 4 }} />
              <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                {tempoTotal}
              </Text>
              <Text style={styles.statLabel} numberOfLines={1}>
                Duração
              </Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <Ionicons name="checkmark-done-circle-outline" size={20} color="#00E676" style={{ marginBottom: 4 }} />
              <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                {seriesResumo}
              </Text>
              <Text style={styles.statLabel} numberOfLines={1}>
                Séries Feitas
              </Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <MaterialCommunityIcons name="dumbbell" size={20} color="#FF6B00" style={{ marginBottom: 4 }} />
              <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                {maiorCargaTreino}
              </Text>
              <Text style={styles.statLabel} numberOfLines={1}>
                Maior Carga
              </Text>
            </View>
          </View>

          {resumoExercicios && resumoExercicios.length > 0 && (
            <View style={styles.summarySection}>
              <View style={styles.summaryHeaderRow}>
                <Ionicons name="barbell-outline" size={18} color="#FF6B00" style={{ marginRight: 8 }} />
                <Text style={styles.summarySectionTitle}>Resumo de Cargas & Volume</Text>
              </View>

              <View style={styles.summaryCard}>
                {resumoExercicios.map((item: any, idx: number) => (
                  <View
                    key={item.id || idx}
                    style={[
                      styles.summaryItemRow,
                      idx === resumoExercicios.length - 1 && {
                        borderBottomWidth: 0,
                        paddingBottom: 0,
                        marginBottom: 0,
                      },
                    ]}
                  >
                    <View style={styles.summaryItemTop}>
                      <Text style={styles.summaryExName} numberOfLines={1}>
                        {item.nome}
                      </Text>
                      <View style={styles.summaryBadgesRow}>
                        {item.volumeEx > 0 ? (
                          <View style={styles.summaryVolBadge}>
                            <Text style={styles.summaryVolBadgeText}>
                              {item.volumeEx.toLocaleString("pt-BR")} kg
                            </Text>
                          </View>
                        ) : null}
                        <View style={styles.summaryLoadBadge}>
                          <Text style={styles.summaryLoadBadgeText}>
                            {item.maiorCarga > 0 ? `Máx ${item.maiorCarga}kg` : `${item.seriesFeitas} séries`}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {item.cargasPorSerieTexto ? (
                      <Text style={styles.summarySeriesDetail}>{item.cargasPorSerieTexto}</Text>
                    ) : null}

                    {item.observacaoAluno ? (
                      <View style={styles.savedNotePill}>
                        <Ionicons name="bookmark" size={12} color="#00E676" style={{ marginRight: 6, marginTop: 1 }} />
                        <Text style={styles.savedNoteText} numberOfLines={2}>
                          Anotação salva: {item.observacaoAluno}
                        </Text>
                      </View>
                    ) : null}

                    {item.relatoDor ? (
                      <View style={styles.painSavedPill}>
                        <Ionicons name="alert-circle" size={12} color="#F59E0B" style={{ marginRight: 6 }} />
                        <Text style={styles.painSavedText}>Desconforto registrado neste exercício</Text>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.feedbackSection}>
            <Text style={styles.sectionTitle}>Como foi o seu treino?</Text>
            <Text style={styles.sectionSubtitle}>Selecione a intensidade percebida</Text>

            <View style={styles.intensityRow}>
              {opcoesIntensidade.map((opcao) => {
                const selecionado = intensidade === opcao.label;
                return (
                  <TouchableOpacity
                    key={opcao.label}
                    activeOpacity={0.75}
                    style={[
                      styles.intensityBtn,
                      selecionado && {
                        backgroundColor: opcao.cor,
                        borderColor: opcao.cor,
                        ...iosShadow({ color: opcao.cor, opacity: 0.4, radius: 8, offsetY: 4 }),
                      },
                    ]}
                    onPress={() => setIntensidade(opcao.label)}
                  >
                    <MaterialCommunityIcons
                      name={opcao.icon as any}
                      size={25}
                      color={selecionado ? "#000" : opcao.cor}
                      style={{ marginBottom: 4 }}
                    />
                    <Text
                      style={[styles.intensityText, selecionado && { color: "#000", fontWeight: "900" }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {opcao.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>Deixe um comentário (Opcional)</Text>
            <TextInput
              style={styles.feedbackInput}
              placeholder="Ex: Treino muito bom, consegui aumentar a carga no supino..."
              placeholderTextColor="#666"
              keyboardAppearance="dark"
              value={feedback}
              onChangeText={setFeedback}
              multiline
              textAlignVertical="top"
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <LinearGradient colors={["transparent", "#050505"]} style={styles.footerGradient} />
          <TouchableOpacity
            style={[styles.btnSalvar, salvando && { opacity: 0.7 }]}
            activeOpacity={0.88}
            onPress={finalizarESalvar}
            disabled={salvando}
          >
            {salvando ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Text style={styles.btnSalvarText}>ENVIAR E FINALIZAR</Text>
                <Ionicons name="checkmark-circle" size={20} color="#000" style={{ marginLeft: 8 }} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={alertaModal.visivel} transparent animationType="fade" onRequestClose={fecharAlerta}>
        <View style={styles.modalOverlay}>
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.modalCard, { borderColor: `${corAlerta}75` }]}>
            <ModalScroll centered>
              <View
                style={[
                  styles.modalIconRing,
                  { backgroundColor: `${corAlerta}1F`, borderColor: `${corAlerta}75` },
                ]}
              >
                <Ionicons
                  name={alertaModal.tipo === "error" ? "alert-circle-outline" : "warning-outline"}
                  size={30}
                  color={corAlerta}
                />
              </View>
              <Text style={styles.modalTitle}>{alertaModal.titulo}</Text>
              <Text style={styles.modalMessage}>{alertaModal.mensagem}</Text>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: `${corAlerta}20`, borderColor: corAlerta }]}
                onPress={fecharAlerta}
                activeOpacity={0.85}
              >
                <Text style={[styles.modalBtnText, { color: corAlerta }]}>Entendi</Text>
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}