import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Keyboard,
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
import { PainModal } from "../../../../components/training/pain-modal";
import { ExerciseMediaPlayer } from "../../../../components/exercise/exercise-media-player";
import { ModalScroll } from "../../../../components/ui/modal-scroll";
import { Text } from "../../../../components/ui/text";
import {
  BACK_BUTTON_HIT_SLOP,
  BACK_BUTTON_SIZE,
  BACK_ICON_SIZE,
  getSafeBottomPadding,
  getSafeTopPadding,
} from "../../../../utils/responsive";
import { ExerciseSessionCard } from "./components/exercise-session-card";
import { styles } from "./styles";
import { useWorkoutSession } from "./use-workout-session";

const SessionTimerDisplay = React.memo(function SessionTimerDisplay({
  formatarTempo,
}: {
  formatarTempo: (segundos: number) => string;
}) {
  const [segundos, setSegundos] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSegundos((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return <Text style={styles.globalTimerText}> {formatarTempo(segundos)}</Text>;
});

export function WorkoutSession({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const {
    treinoInfo,
    exercicios,
    progressoBarra,
    volumesAoVivo,
    sugestaoAplicadaMapa,
    emDescanso,
    tempoDescansoRestante,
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
  const [isScreenFocused, setIsScreenFocused] = useState<boolean>(true);
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);
  const [fullScreenMedia, setFullScreenMedia] = useState<string | null>(null);
  const inputBlurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const limparTimerBlur = useCallback(() => {
    if (inputBlurTimerRef.current) {
      clearTimeout(inputBlurTimerRef.current);
      inputBlurTimerRef.current = null;
    }
  }, []);

  const pararTodosVideos = useCallback(() => {
    limparTimerBlur();
    setIsInputFocused(false);
    setIsScreenFocused(false);
    setFullScreenMedia(null);
  }, [limparTimerBlur]);

  useEffect(() => {
    const unsubFocus = navigation.addListener?.("focus", () => setIsScreenFocused(true));
    const unsubBlur = navigation.addListener?.("blur", pararTodosVideos);
    const kbSub = Keyboard.addListener("keyboardDidHide", () => {
      limparTimerBlur();
      setIsInputFocused(false);
    });
    return () => {
      pararTodosVideos();
      kbSub.remove();
      if (typeof unsubFocus === "function") unsubFocus();
      if (typeof unsubBlur === "function") unsubBlur();
    };
  }, [navigation, pararTodosVideos, limparTimerBlur]);

  const toggleExpand = useCallback(
    (index: number) => {
      limparTimerBlur();
      setIsInputFocused(false);
      setExpandedIndex((prev) => (prev === index ? -1 : index));
    },
    [limparTimerBlur]
  );

  const handleOpenFullscreen = useCallback(
    (url: string) => {
      limparTimerBlur();
      setIsInputFocused(false);
      setFullScreenMedia(url);
    },
    [limparTimerBlur]
  );

  const handleInputFocus = useCallback(() => {
    limparTimerBlur();
    setIsInputFocused(true);
  }, [limparTimerBlur]);

  const handleInputBlur = useCallback(() => {
    limparTimerBlur();
    inputBlurTimerRef.current = setTimeout(() => {
      inputBlurTimerRef.current = null;
      setIsInputFocused(false);
    }, 180);
  }, [limparTimerBlur]);

  const handleAbrirCancelar = useCallback(() => {
    setFullScreenMedia(null);
    abrirModalCancelar();
  }, [abrirModalCancelar]);

  const handleAbrirDor = useCallback(
    (exId: string, exNome: string) => {
      setFullScreenMedia(null);
      abrirModalDor(exId, exNome);
    },
    [abrirModalDor]
  );

  const handleFinalizar = useCallback(() => {
    pararTodosVideos();
    finalizarParaRevisao();
  }, [pararTodosVideos, finalizarParaRevisao]);

  const modalBloqueiaVideo =
    !isScreenFocused || emDescanso || modalCancelarVisivel || modalDorVisivel || Boolean(fullScreenMedia);

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 8) }]}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.btnCloseRed}
            onPress={handleAbrirCancelar}
            activeOpacity={0.78}
            hitSlop={BACK_BUTTON_HIT_SLOP}
          >
            <Ionicons name="close" size={BACK_ICON_SIZE} color="#FF453A" />
          </TouchableOpacity>

          <View style={styles.dynamicIsland}>
            <Ionicons name="time-outline" size={15} color="#FF6B00" />
            <SessionTimerDisplay formatarTempo={formatarTempo} />
            <View style={styles.islandDivider} />
            <Text style={styles.treinoTitleText} numberOfLines={1}>
              {treinoInfo.nome}
            </Text>
          </View>
          <View style={{ width: BACK_BUTTON_SIZE }} />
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

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: getSafeBottomPadding(insets.bottom, 28) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {exercicios.map((ex, index) => (
            <ExerciseSessionCard
              key={ex.id}
              ex={ex}
              index={index}
              isExpanded={expandedIndex === index}
              isVideoActive={!modalBloqueiaVideo && expandedIndex === index}
              isVideoPaused={isInputFocused}
              volumeKg={volumesAoVivo.porExercicio[ex.id] || 0}
              jaAplicouSugestao={Boolean(sugestaoAplicadaMapa[ex.id])}
              onToggleExpand={toggleExpand}
              onOpenFullscreen={handleOpenFullscreen}
              onInputFocus={handleInputFocus}
              onInputBlur={handleInputBlur}
              onUpdateSerie={atualizarExecucaoSerie}
              onApplySuggestion={aplicarSugestaoExercicio}
              onUpdateObs={atualizarObservacaoAluno}
              onToggleSerieDone={concluirSerie}
              onOpenPain={handleAbrirDor}
            />
          ))}

          <TouchableOpacity style={styles.btnFinalizarOutline} onPress={handleFinalizar} activeOpacity={0.82}>
            <Text style={styles.btnFinalizarOutlineText}>FINALIZAR TREINO</Text>
            <Ionicons name="flag" size={18} color="#FF6B00" />
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={emDescanso} transparent animationType="fade" onRequestClose={pularDescanso}>
        <View style={styles.restModalContainer}>
          <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.restModalBox}>
            <ModalScroll centered>
              <MaterialCommunityIcons name="timer-sand" size={44} color="#00E676" style={{ marginBottom: 10 }} />
              <Text style={styles.restModalTitle}>Tempo de Descanso</Text>
              <Text style={styles.restModalTime}>{formatarTempo(tempoDescansoRestante)}</Text>

              <TouchableOpacity style={styles.restModalBtn} onPress={pularDescanso} activeOpacity={0.82}>
                <Text style={styles.restModalBtnText}>PULAR DESCANSO</Text>
                <Ionicons name="play-skip-forward" size={18} color="#FFF" style={{ marginLeft: 8 }} />
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <Modal visible={modalCancelarVisivel} transparent animationType="fade" onRequestClose={fecharModalCancelar}>
        <View style={styles.cancelModalOverlay}>
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.cancelModalCard}>
            <ModalScroll centered>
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
                  <Text style={styles.btnContinuarText} numberOfLines={1} adjustsFontSizeToFit>
                    Continuar
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnConfirmarCancelar}
                  onPress={confirmarCancelamentoTreino}
                  activeOpacity={0.8}
                >
                  <Text style={styles.btnConfirmarCancelarText} numberOfLines={1}>
                    Sair
                  </Text>
                </TouchableOpacity>
              </View>
            </ModalScroll>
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
          <TouchableOpacity
            style={[styles.btnCloseFullScreen, { top: getSafeTopPadding(insets.top, 8) }]}
            onPress={() => setFullScreenMedia(null)}
          >
            <Ionicons name="close" size={24} color="#FFF" />
          </TouchableOpacity>
          {fullScreenMedia ? (
            <ExerciseMediaPlayer
              url={fullScreenMedia}
              mode="fullscreen"
              isVideoActive
              style={styles.fullScreenMedia}
            />
          ) : null}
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
