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
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { ALUNO_STEP_TITLES } from "../../../shared/match-schema";
import { supabase } from "../../../services/supabase";
import { theme } from "../../../theme/theme";
import { Profile } from "./steps/health/profile";
import { Logistics } from "./steps/logistics";
import { Health } from "./steps/health";
import { Match } from "./steps/match";
import { styles } from "./styles";
import { useClientSetup } from "./use-aluno-setup";
import { sairDaConta } from "../../../services/auth/sair-da-conta";

export function AlunoSetup({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { state, actions } = useClientSetup(navigation, route);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [confirmarSaida, setConfirmarSaida] = useState(false);

  const sairETrocarConta = async () => {
    setConfirmarSaida(false);
    await sairDaConta().catch(() => {});
    navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [state.currentStep]);

  const isEtapaBasica = state.etapaMode === "basico";
  const isEtapaMatch = state.etapaMode === "match";
  const visibleSteps = isEtapaBasica ? [1, 2] : isEtapaMatch ? [2, 3, 4] : [1, 2, 3, 4];
  const minStep = isEtapaMatch ? 2 : 1;
  const maxStep = isEtapaBasica ? 1 : 4;
  const podeVoltarParaEscolha = isEtapaMatch && !state.isEditing;
  const mostrarBotaoVoltarTopo = navigation.canGoBack() || podeVoltarParaEscolha;
  const mostrarSair = state.currentStep === minStep && !mostrarBotaoVoltarTopo;
  const stepCounterLabel = isEtapaBasica
    ? "Etapa 1 de 2"
    : isEtapaMatch
      ? `Passo ${state.currentStep - 1} de 3`
      : `Passo ${state.currentStep} de 4`;

  const handleVoltarTopo = async () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    if (podeVoltarParaEscolha) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("usuarios").update({ modo_uso: "indefinido" }).eq("id", user.id);
        }
      } catch {
      }
      navigation.replace("AlunoModoEscolha");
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
          {mostrarBotaoVoltarTopo ? (
            <BotaoVoltar
              onPress={handleVoltarTopo}
              style={{ marginRight: 12 }}
              accessibilityLabel="Voltar"
            />
          ) : null}

          <View style={styles.headerTextCol}>
            <Text style={styles.stepCounterText} numberOfLines={1}>
              {stepCounterLabel}
            </Text>
            <Text
              style={styles.stepTitleText}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {ALUNO_STEP_TITLES[state.currentStep - 1]}
            </Text>
          </View>

          {mostrarSair ? (
            <TouchableOpacity
              onPress={() => setConfirmarSaida(true)}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.btnSair}
              accessibilityRole="button"
              accessibilityLabel="Sair / Trocar conta"
            >
              <Ionicons name="log-out-outline" size={16} color={styles.btnSairText.color} />
              <Text style={styles.btnSairText} numberOfLines={1}>
                Sair
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.stepDotsRow}>
          {visibleSteps.map((stepNum) => {
            const ativo = state.currentStep === stepNum;
            const concluido = state.currentStep > stepNum;
            return (
              <TouchableOpacity
                key={stepNum}
                style={[
                  styles.stepDotTrack,
                  concluido && styles.stepDotDone,
                  ativo && styles.stepDotActive,
                ]}
                onPress={() => !isEtapaBasica && actions.irParaPasso(stepNum)}
                disabled={isEtapaBasica || (!state.isEditing && stepNum > state.currentStep)}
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
        {state.currentStep === 1 && <Profile state={state} actions={actions} />}
        {state.currentStep === 2 && <Logistics state={state} actions={actions} />}
        {state.currentStep === 3 && <Health state={state} actions={actions} />}
        {state.currentStep === 4 && <Match state={state} actions={actions} />}
      </ScrollView>

      <BlurView
        intensity={90}
        tint="dark"
        style={[styles.footerBlur, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}
      >
        <View style={styles.stepperControls}>
          {state.currentStep > minStep ? (
            <TouchableOpacity style={styles.btnVoltarStep} onPress={actions.passoAnterior} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={20} color="#FF6B00" />
              <Text style={[styles.btnVoltarStepText, { color: "#FF6B00" }]}>Voltar</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ flex: 1 }} />
          )}

          {isEtapaBasica ? (
            <TouchableOpacity
              style={styles.btnAvancarStep}
              onPress={actions.handleSalvarBasico}
              disabled={state.loading}
              activeOpacity={0.8}
            >
              {state.loading ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <>
                  <LinearGradient
                    colors={["rgba(255, 107, 0, 0.15)", "rgba(255, 107, 0, 0.02)"]}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text style={styles.btnAvancarStepText}>Continuar</Text>
                  <Ionicons name="arrow-forward" size={18} color={theme.colors.primary} style={{ marginLeft: 6 }} />
                </>
              )}
            </TouchableOpacity>
          ) : state.currentStep < maxStep ? (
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
              onPress={actions.handleFinalizar}
              disabled={state.loading}
              activeOpacity={0.8}
            >
              {state.loading ? (
                <ActivityIndicator size="small" color={theme.colors.success} />
              ) : (
                <>
                  <LinearGradient colors={["rgba(0, 230, 118, 0.15)", "transparent"]} style={StyleSheet.absoluteFill} />
                  <Text style={[styles.btnAvancarStepText, { color: theme.colors.success }]}>
                    {state.isEditing ? "Salvar Preferências" : "Ver Meus Matches"}
                  </Text>
                  <Ionicons name="checkmark-done" size={18} color={theme.colors.success} style={{ marginLeft: 6 }} />
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </BlurView>

      <FeedbackModal
        visible={state.feedbackModal.visible}
        variant={state.feedbackModal.variant}
        title={state.feedbackModal.title}
        message={state.feedbackModal.message}
        onConfirm={actions.fecharFeedback}
      />

      <FeedbackModal
        visible={confirmarSaida}
        variant="danger"
        kicker="TROCAR CONTA"
        title="Sair desta conta?"
        message="Você volta para a tela inicial. O que ainda não foi salvo nesta etapa será perdido."
        confirmText="Sair"
        cancelText="Cancelar"
        onConfirm={sairETrocarConta}
        onCancel={() => setConfirmarSaida(false)}
      />
    </KeyboardAvoidingView>
  );
}
