import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { PainModal } from "../../../../components/training/pain-modal";
import { YouTubeThumbnail } from "../../../../components/exercise/youtube-thumbnail";
import { isYouTubeUrl } from "../../../../utils/youtube";
import { styles } from "./styles";
import { useWorkoutSession } from "./use-workout-session";

export function WorkoutSession({ route, navigation }: any) {
  const {
    treinoInfo,
    exercicios,
    progressoBarra,
    volumesAoVivo,
    sugestaoAplicadaMapa,
    emDescanso,
    tempoDescansoRestante,
    tempoTotalTreino,
    modalCancelarVisivel,
    modalDorVisivel,
    exercicioDorId,
    exercicioDorNome,
    abrirModalDor,
    fecharModalDor,
    handleDorRegistradaSucesso,
    abrirModalCancelar,
    fecharModalCancelar,
    confirmarCancelamentoTreino,
    formatarTempo,
    atualizarExecucaoSerie,
    aplicarSugestaoExercicio,
    atualizarObservacaoAluno,
    concluirSerie,
    pularDescanso,
    finalizarParaRevisao,
  } = useWorkoutSession(navigation, route);

  const [expandedIndex, setExpandedIndex] = useState<number>(0);
  const [fullScreenMedia, setFullScreenMedia] = useState<string | null>(null);

  const toggleExpand = (index: number) => {
    setExpandedIndex((prev) => (prev === index ? -1 : index));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.btnCloseRed}
            onPress={abrirModalCancelar}
            activeOpacity={0.78}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="close" size={22} color="#FF453A" />
          </TouchableOpacity>

          <View style={styles.dynamicIsland}>
            <Ionicons name="time-outline" size={15} color="#FF6B00" />
            <Text style={styles.globalTimerText}> {formatarTempo(tempoTotalTreino)}</Text>
            <View style={styles.islandDivider} />
            <Text style={styles.treinoTitleText} numberOfLines={1}>
              {treinoInfo.nome}
            </Text>
          </View>
          <View style={{ width: 38 }} />
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressTextRow}>
            <Text style={styles.progressLabel}>Progresso do Treino</Text>
            <View style={styles.progressRightRow}>
              {volumesAoVivo.total > 0 ? (
                <View style={styles.liveVolumeHeaderPill}>
                  <MaterialCommunityIcons name="weight-kilogram" size={12} color="#FF6B00" />
                  <Text style={styles.liveVolumeHeaderText}>
                    {volumesAoVivo.total.toLocaleString("pt-BR")} kg
                  </Text>
                </View>
              ) : null}
              <Text style={styles.progressValue}>{Math.floor(progressoBarra)}%</Text>
            </View>
          </View>
          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${progressoBarra}%`,
                  backgroundColor: progressoBarra === 100 ? "#00E676" : "#FF6B00",
                },
              ]}
            />
          </View>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {exercicios.map((ex, index) => {
            const isExpanded = expandedIndex === index;
            const isCompleted = ex.series.length > 0 && ex.series.every((s: any) => s.concluida);
            const temTecnicaEspecial = ex.tecnica && ex.tecnica !== "Normal";
            const analise = ex.historicoAnalise;
            const sugestao = analise?.sugestaoProximaSessao;
            const volEx = volumesAoVivo.porExercicio[ex.id] || 0;
            const jaAplicou = Boolean(sugestaoAplicadaMapa[ex.id]);

            return (
              <View
                key={ex.id}
                style={[
                  styles.cardContainer,
                  isExpanded && styles.cardContainerExpanded,
                  isCompleted && !isExpanded && styles.cardContainerCompleted,
                ]}
              >
                <TouchableOpacity style={styles.cardHeader} activeOpacity={0.75} onPress={() => toggleExpand(index)}>
                  <View style={styles.thumbnailContainer}>
                    {ex.imagem_url && isYouTubeUrl(ex.imagem_url) ? (
                      <YouTubeThumbnail url={ex.imagem_url} style={styles.thumbnail} />
                    ) : ex.imagem_url ? (
                      <>
                        <Image source={{ uri: ex.imagem_url }} style={styles.thumbnail} />
                        <View style={styles.thumbnailPlayOverlay}>
                          <Ionicons name="play" size={14} color="#FFF" style={{ marginLeft: 2 }} />
                        </View>
                      </>
                    ) : (
                      <MaterialCommunityIcons name="weight-lifter" size={26} color="#52525B" />
                    )}
                  </View>

                  <View style={styles.cardInfo}>
                    <Text
                      style={[
                        styles.cardTitle,
                        isCompleted && !isExpanded && { textDecorationLine: "line-through", color: "#888" },
                      ]}
                      numberOfLines={1}
                    >
                      {ex.nome}
                    </Text>
                    <Text style={styles.cardSubtitle} numberOfLines={1}>
                      {ex.series.length} séries • {ex.grupo_muscular}
                      {volEx > 0 ? ` • ${volEx.toLocaleString("pt-BR")} kg` : ""}
                      {temTecnicaEspecial ? (
                        <Text style={{ color: "#FF6B00", fontWeight: "bold" }}> • {ex.tecnica}</Text>
                      ) : null}
                    </Text>
                  </View>

                  <View style={styles.cardIconBox}>
                    {isCompleted && !isExpanded ? (
                      <Ionicons name="checkmark-circle" size={26} color="#00E676" />
                    ) : (
                      <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={22} color="#8E8E93" />
                    )}
                  </View>
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.cardBody}>
                    <View style={styles.divider} />

                    {ex.imagem_url ? (
                      <TouchableOpacity
                        style={styles.expandedMediaContainer}
                        activeOpacity={0.85}
                        onPress={() => setFullScreenMedia(ex.imagem_url)}
                      >
                        <Image source={{ uri: ex.imagem_url }} style={styles.expandedMedia} />
                        <View style={styles.expandedPlayOverlay}>
                          <Ionicons name="play" size={28} color="#FFF" style={{ marginLeft: 3 }} />
                        </View>
                      </TouchableOpacity>
                    ) : null}

                    {ex.observacao_personal ? (
                      <View style={styles.obsPersonalBox}>
                        <Ionicons name="chatbubble-ellipses" size={15} color="#FF6B00" style={{ marginTop: 2 }} />
                        <View style={{ flex: 1, marginLeft: 8 }}>
                          <Text style={styles.obsPersonalLabel}>Orientação do Personal</Text>
                          <Text style={styles.obsPersonalText}>{ex.observacao_personal}</Text>
                        </View>
                      </View>
                    ) : null}

                    <View style={styles.smartLoadCard}>
                      <View style={styles.smartLoadTopRow}>
                        <View style={styles.smartLoadKickerRow}>
                            <Text style={styles.smartLoadKicker}>INTELIGÊNCIA DE CARGA</Text>
                        </View>
                        <View style={styles.smartBadgesRow}>
                          {analise?.prCargaKg > 0 ? (
                            <View style={styles.smartPrPill}>
                              <Text style={styles.smartPrText}>PR {analise.prCargaKg} kg</Text>
                            </View>
                          ) : null}
                          <View style={styles.smartVolPill}>
                            <Text style={styles.smartVolText}>Vol {volEx.toLocaleString("pt-BR")} kg</Text>
                          </View>
                        </View>
                      </View>

                      {sugestao?.disponivel ? (
                        <View style={styles.smartLoadBody}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.smartLoadTitle}>{sugestao.tituloCurto}</Text>
                            <Text style={styles.smartLoadSub} numberOfLines={2}>
                              {sugestao.explicacao}
                            </Text>
                          </View>

                          <TouchableOpacity
                            style={[styles.btnAplicarSugestao, jaAplicou && styles.btnAplicarSugestaoAplicado]}
                            onPress={() => aplicarSugestaoExercicio(index)}
                            activeOpacity={0.8}
                          >
                            <Ionicons
                              name={jaAplicou ? "checkmark" : "flash"}
                              size={13}
                              color={jaAplicou ? "#00E676" : "#FF6B00"}
                            />
                            <Text style={[styles.btnAplicarText, jaAplicou && { color: "#00E676" }]}>
                              {jaAplicou ? "Aplicado" : "Aplicar"}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <Text style={styles.smartLoadSub}>
                          Registre carga e repetições exatas hoje para liberar sugestões automáticas na próxima sessão.
                        </Text>
                      )}
                    </View>

                    <View style={styles.seriesHeaderTitles}>
                      <Text style={styles.seriesHeaderNum}>#</Text>
                      <Text style={styles.seriesHeaderTempo}>DESC.</Text>
                      <Text style={styles.seriesHeaderInput}>REPS</Text>
                      <Text style={styles.seriesHeaderInput}>CARGA (KG)</Text>
                      <Text style={styles.seriesHeaderCheck}>OK</Text>
                    </View>

                    {ex.series.map((serie: any, sIndex: number) => {
                      const isAtiva = !serie.concluida && (sIndex === 0 || ex.series[sIndex - 1].concluida);
                      return (
                        <View
                          key={serie.id}
                          style={[
                            styles.serieRow,
                            serie.concluida && styles.serieRowConcluido,
                            isAtiva && styles.serieRowAtiva,
                          ]}
                        >
                          <View style={styles.serieColNumber}>
                            <Text style={[styles.serieNumberText, serie.concluida && { color: "#00E676" }]}>
                              {serie.numero}
                            </Text>
                          </View>

                          <View style={styles.serieColTempo}>
                            <Text style={[styles.serieTempoText, serie.concluida && styles.textDimmed]}>
                              {serie.tempo_alvo}
                            </Text>
                            <Text style={styles.serieAlvoMini} numberOfLines={1}>
                              {serie.reps_alvo}
                            </Text>
                          </View>

                          <View style={styles.serieColInput}>
                            <TextInput
                              style={[styles.inputSerie, serie.concluida && styles.inputSerieConcluida]}
                              keyboardType="number-pad"
                              keyboardAppearance="dark"
                              value={String(serie.reps_feitas ?? "")}
                              onChangeText={(val) => atualizarExecucaoSerie(index, sIndex, "reps_feitas", val)}
                              editable={!serie.concluida}
                              placeholder="reps"
                              placeholderTextColor="#4B4B58"
                              maxLength={4}
                            />
                          </View>

                          <View style={styles.serieColInput}>
                            <TextInput
                              style={[styles.inputSerie, serie.concluida && styles.inputSerieConcluida]}
                              keyboardType="decimal-pad"
                              keyboardAppearance="dark"
                              value={String(serie.carga_feita ?? "")}
                              onChangeText={(val) => atualizarExecucaoSerie(index, sIndex, "carga_feita", val)}
                              editable={!serie.concluida}
                              placeholder="kg"
                              placeholderTextColor="#4B4B58"
                              maxLength={6}
                            />
                          </View>

                          <View style={styles.serieColCheck}>
                            <TouchableOpacity
                              style={[
                                styles.btnCheckSerie,
                                serie.concluida
                                  ? styles.btnCheckSerieConcluido
                                  : isAtiva
                                    ? styles.btnCheckSerieAtivo
                                    : styles.btnCheckSerieInativo,
                              ]}
                              onPress={() => concluirSerie(index, sIndex)}
                              activeOpacity={0.78}
                            >
                              <Ionicons
                                name="checkmark"
                                size={18}
                                color={serie.concluida ? "#000" : isAtiva ? "#FFF" : "#71717A"}
                              />
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}

                    <View style={styles.divider} />

                    <View style={styles.alunoAcoesContainer}>
                      <Text style={styles.alunoAcoesTitle}>Detalhes da Execução (Opcional)</Text>
                      <TextInput
                        style={styles.alunoObsInput}
                        placeholder="Deixe um comentário sobre esse exercício..."
                        placeholderTextColor="#555"
                        keyboardAppearance="dark"
                        value={ex.observacao_aluno}
                        onChangeText={(val) => atualizarObservacaoAluno(index, val)}
                        multiline
                      />

                      <TouchableOpacity
                        style={styles.btnRelatarDor}
                        onPress={() => abrirModalDor(ex.id, ex.nome)}
                        activeOpacity={0.75}
                      >
                        <View style={styles.btnRelatarDorIconBox}>
                          <Ionicons name="warning" size={15} color="#EF4444" />
                        </View>
                        <Text style={styles.btnRelatarDorText}>
                          {ex.relato_dor ? "Desconforto Registrado neste Exercício" : "Relatar Dor ou Desconforto"}
                        </Text>
                        <Ionicons name="chevron-forward" size={17} color="rgba(239, 68, 68, 0.6)" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            );
          })}

          <TouchableOpacity style={styles.btnFinalizarOutline} onPress={finalizarParaRevisao} activeOpacity={0.82}>
            <Text style={styles.btnFinalizarOutlineText}>FINALIZAR TREINO</Text>
            <Ionicons name="flag" size={18} color="#FF6B00" />
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={emDescanso} transparent animationType="fade" onRequestClose={pularDescanso}>
        <View style={styles.restModalContainer}>
          <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.restModalBox}>
            <MaterialCommunityIcons name="timer-sand" size={44} color="#00E676" style={{ marginBottom: 10 }} />
            <Text style={styles.restModalTitle}>Tempo de Descanso</Text>
            <Text style={styles.restModalTime}>{formatarTempo(tempoDescansoRestante)}</Text>

            <TouchableOpacity style={styles.restModalBtn} onPress={pularDescanso} activeOpacity={0.82}>
              <Text style={styles.restModalBtnText}>PULAR DESCANSO</Text>
              <Ionicons name="play-skip-forward" size={18} color="#FFF" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={modalCancelarVisivel} transparent animationType="fade" onRequestClose={fecharModalCancelar}>
        <View style={styles.cancelModalOverlay}>
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.cancelModalCard}>
            <View style={styles.cancelIconRing}>
              <Ionicons name="close-circle-outline" size={34} color="#FF453A" />
            </View>
            <Text style={styles.cancelKicker}>ENCERRAR SESSÃO</Text>
            <Text style={styles.cancelTitle}>Cancelar treino?</Text>
            <Text style={styles.cancelSubtitle}>
              As séries registradas nesta sessão serão descartadas e não entrarão no seu histórico de evolução.
            </Text>

            <View style={styles.cancelBtnsRow}>
              <TouchableOpacity
                style={styles.btnContinuarTreino}
                onPress={fecharModalCancelar}
                activeOpacity={0.8}
              >
                <Text style={styles.btnContinuarText}>Continuar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnConfirmarCancelar}
                onPress={confirmarCancelamentoTreino}
                activeOpacity={0.8}
              >
                <Text style={styles.btnConfirmarCancelarText}>Sair</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(fullScreenMedia)}
        transparent
        animationType="fade"
        onRequestClose={() => setFullScreenMedia(null)}
      >
        <View style={styles.fullScreenModalContainer}>
          <TouchableOpacity style={styles.btnCloseFullScreen} onPress={() => setFullScreenMedia(null)}>
            <Ionicons name="close" size={24} color="#FFF" />
          </TouchableOpacity>
          {fullScreenMedia ? <Image source={{ uri: fullScreenMedia }} style={styles.fullScreenMedia} /> : null}
        </View>
      </Modal>

      <PainModal
        isVisible={modalDorVisivel}
        onClose={fecharModalDor}
        session_id={treinoInfo.id}
        session_exercise_id={exercicioDorId}
        exercicioNome={exercicioDorNome}
        onSaveSuccess={handleDorRegistradaSucesso}
      />
    </SafeAreaView>
  );
}