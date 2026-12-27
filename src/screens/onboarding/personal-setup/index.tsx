import React, { ComponentRef, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../../components/ui/text";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WelcomeTrialModal } from "../../../components/planos/welcome-trial-modal";
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { theme } from "../../../theme/theme";
import { ExcluirContaPersonal } from "./components/excluir-conta-personal";
import { SetupModals } from "./components/setup-modals";
import { STEP_TITLES } from "./constants";
import { Identity } from "./steps/identity";
import { Match } from "./steps/match";
import { Public } from "./steps/public";
import { Services } from "./steps/services";
import { Vitrine } from "./steps/vitrine";
import { styles } from "./styles";
import { usePersonalSetup } from "./use-personal-setup";
import { sairDaConta } from "../../../services/auth/sair-da-conta";

export function PersonalSetup({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { state, actions } = usePersonalSetup(navigation);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const [saindoConta, setSaindoConta] = useState(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [state.currentStep]);

  const handleVoltarTopo = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    if (state.isEditing) {
      navigation.replace("PersonalDashboard");
      return;
    }
    setConfirmarSaida(true);
  };

  const confirmarSairParaInicio = async () => {
    setSaindoConta(true);
    try {
      await sairDaConta().catch(() => {});
      setConfirmarSaida(false);
      navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
    } finally {
      setSaindoConta(false);
    }
  };

  if (state.loadingDados) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <StatusBar style="light" />
      <View style={styles.glowTopLeft} />
      <View style={styles.glowBottomRight} />

      <BlurView
        intensity={Platform.OS === "ios" ? 80 : 100}
        tint="dark"
        experimentalBlurMethod="dimezisBlurView"
        style={[styles.headerAbsolute, { paddingTop: Math.max(insets.top, 18) + 8 }]}
      >
        <View style={styles.stepperHeader}>
          <View style={styles.headerBackCol}>
            <BotaoVoltar onPress={handleVoltarTopo} accessibilityLabel="Voltar" />
          </View>

          <View style={styles.headerStepCol}>
            <Text style={styles.stepCounterText} numberOfLines={1}>
              Passo {state.currentStep} de 5
            </Text>
          </View>

          <View style={styles.headerTitleCol}>
            <Text style={styles.stepTitleText} numberOfLines={1} adjustsFontSizeToFit>
              {STEP_TITLES[state.currentStep - 1]}
            </Text>
          </View>
        </View>

        <View style={styles.stepDotsRow}>
          {[1, 2, 3, 4, 5].map((stepNum) => {
            const ativo = state.currentStep === stepNum;
            const concluido = state.currentStep > stepNum;
            return (
              <TouchableOpacity
                key={stepNum}
                style={[styles.stepDotTrack, concluido && styles.stepDotDone, ativo && styles.stepDotActive]}
                onPress={() => actions.irParaPasso(stepNum)}
                disabled={!state.isEditing && stepNum > state.currentStep}
                activeOpacity={0.7}
              />
            );
          })}
        </View>
      </BlurView>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.content,
          { flexGrow: 1, paddingBottom: Math.max(insets.bottom, 14) + 104 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {state.currentStep === 1 && <Identity state={state} actions={actions} />}
        {state.currentStep === 2 && <Services state={state} actions={actions} />}
        {state.currentStep === 3 && <Public state={state} actions={actions} />}
        {state.currentStep === 4 && <Match state={state} actions={actions} />}
        {state.currentStep === 5 && <Vitrine state={state} actions={actions} />}
        {state.isEditing ? <ExcluirContaPersonal navigation={navigation} /> : null}
      </ScrollView>

      <BlurView
        intensity={90}
        tint="dark"
        style={[styles.footerBlur, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}
      >
        <View style={styles.stepperControls}>
          {state.currentStep > 1 ? (
            <TouchableOpacity style={styles.btnVoltarStep} onPress={actions.passoAnterior} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={20} color="#FF6B00" />
              <Text style={[styles.btnVoltarStepText, { color: "#FF6B00" }]}>Voltar</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ flex: 1 }} />
          )}

          {state.currentStep < 5 ? (
            <TouchableOpacity style={styles.btnAvancarStep} onPress={actions.proximoPasso} activeOpacity={0.8}>
              <LinearGradient
                colors={["rgba(255, 107, 0, 0.15)", "rgba(255, 107, 0, 0.02)"]}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.btnAvancarStepText}>Avançar</Text>
              <Ionicons name="arrow-forward" size={18} color={theme.colors.primary} style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.btnAvancarStep, { borderColor: theme.colors.success }]}
              onPress={actions.handleSalvar}
              disabled={state.loading}
              activeOpacity={0.8}
            >
              {state.loading ? (
                <ActivityIndicator size="small" color={theme.colors.success} />
              ) : (
                <>
                  <LinearGradient
                    colors={["rgba(0, 230, 118, 0.15)", "transparent"]}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text style={[styles.btnAvancarStepText, { color: theme.colors.success }]}>Salvar Tudo</Text>
                  <Ionicons name="checkmark-done" size={18} color={theme.colors.success} style={{ marginLeft: 6 }} />
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </BlurView>

      <SetupModals
        feedback={state.feedbackModal}
        onFecharFeedback={actions.fecharFeedback}
        modalSalvoVisivel={state.modalSalvoVisivel}
        onFecharSalvo={() => actions.setModalSalvoVisivel(false)}
        onIrParaPainel={actions.irParaPainelPosSalvar}
        onVerVitrine={actions.verVitrinePosSalvar}
      />

      <WelcomeTrialModal
        visible={state.modalBoasVindasTrialVisivel}
        onEnterDashboard={actions.irParaPainelPosSalvar}
        onViewPlans={actions.irParaPlanosPosSalvar}
      />

      <FeedbackModal
        visible={confirmarSaida}
        variant="danger"
        kicker="SAIR DO CADASTRO"
        title="Voltar para a tela inicial?"
        message="Seu perfil profissional ainda não foi salvo. Se sair agora, você precisará entrar novamente para concluir o cadastro."
        confirmText="Sair"
        cancelText="Continuar aqui"
        loading={saindoConta}
        onConfirm={confirmarSairParaInicio}
        onCancel={() => !saindoConta && setConfirmarSaida(false)}
      />
    </KeyboardAvoidingView>
  );
}
