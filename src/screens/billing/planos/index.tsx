import React, { useCallback, useState } from "react";
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Text } from "../../../components/ui/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { DownsellOfferModal } from "../../../components/planos/downsell-offer-modal";
import { WelcomeEliteModal } from "../../../components/planos/welcome-elite-modal";
import { Botao } from "../../../components/ui/botao";
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { abrirDocumentoLegal } from "../../../services/legal/links-legais";
import { usePlanAccent } from "../../../theme/plan-accent";
import { moderateScale, verticalScale } from "../../../utils/responsive";
import { PlanoCardItem } from "./components/plano-card";
import { styles } from "./styles";
import { usePlanos } from "./use-planos";

export function PlanosScreen({ route, navigation }: any) {
  const params = route?.params || {};
  const focoInicial = params.foco || "planos";
  const isOnboardingAutonomo = focoInicial === "onboarding_autonomo";

  const {
    ent, isPersonal, planos, assinouNestaSessao,
    feedbackVisible, feedbackMsg, feedbackTitle, feedbackVariant,
    diasTrialRestantes, boostExpiresFormatted, boostIncluso, boostsInclusosMes, boostsInclusosUsados,
    inclusosEsgotados, boostConfirmVisible, boostLoading,
    handleComprarPlano, handleComprarBoost, handleConfirmarBoost, handleCancelarBoost,
    handleRestaurar, closeFeedback,
  } = usePlanos(navigation, focoInicial);

  const [downsellVisivel, setDownsellVisivel] = useState(false);
  const [eliteWelcomeVisivel, setEliteWelcomeVisivel] = useState(false);
  const [cicloSelecionado, setCicloSelecionado] = useState<"mensal" | "anual">("mensal");
  const mostrarSeletorCiclo = planos.some((p) => p.anual);
  const [downsellExibido, setDownsellExibido] = useState(false);
  const planAccent = usePlanAccent(isPersonal ? undefined : "free");

  const podeMostrarDownsell =
    ent.isWithin48hWelcome && !ent.isPaidPlan && !ent.isRealAdmin && !assinouNestaSessao;

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return undefined;
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (isOnboardingAutonomo || !podeMostrarDownsell || downsellExibido) return false;
        setDownsellExibido(true);
        setDownsellVisivel(true);
        return true;
      });
      return () => sub.remove();
    }, [isOnboardingAutonomo, podeMostrarDownsell, downsellExibido])
  );

  const sairDaTela = () => {
    if (isOnboardingAutonomo) {
      navigation.replace("AlunoDashboard", { modoAutonomo: true });
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace(isPersonal ? "PersonalDashboard" : "AlunoDashboard");
    }
  };

  const handleVoltar = () => {
    if (podeMostrarDownsell && !downsellExibido) {
      setDownsellExibido(true);
      setDownsellVisivel(true);
      return;
    }
    sairDaTela();
  };

  const maxAlunosLabel = ent.maxAlunos === null || ent.maxAlunos >= 999 ? "∞" : String(ent.maxAlunos);
  const pdfLabel = ent.pdfExportsRemaining === null ? "∞" : String(ent.pdfExportsRemaining);

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        {!isOnboardingAutonomo ? <BotaoVoltar onPress={handleVoltar} /> : <View style={styles.headerPlaceholder} />}
        <Text
          style={styles.headerTitle}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {isOnboardingAutonomo ? "Escolha seu Plano" : "Planos"}
        </Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {isPersonal && podeMostrarDownsell && !ent.freeGrantBlocked ? (
          <View style={styles.onboardingBanner}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.16)", "transparent"]} style={StyleSheet.absoluteFill} />
            <Ionicons name="time-outline" size={moderateScale(20)} color="#FF6B00" />
            <Text style={styles.onboardingText}>
              {diasTrialRestantes > 0
                ? `Janela de boas-vindas ativa: condições especiais no plano anual • ${diasTrialRestantes}d restantes de teste.`
                : "Janela de boas-vindas ativa: confira as condições especiais do plano anual."}
            </Text>
          </View>
        ) : null}

        {isPersonal && ent.freeGrantBlocked && !ent.isPaidPlan ? (
          <View style={styles.onboardingBanner}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.12)", "transparent"]} style={StyleSheet.absoluteFill} />
            <Ionicons name="information-circle-outline" size={moderateScale(20)} color="#FF6B00" />
            <Text style={styles.onboardingText}>
              Conta ativa no Plano Grátis. O período de teste gratuito já foi utilizado anteriormente neste aparelho ou dados cadastrais.
            </Text>
          </View>
        ) : null}

        {isOnboardingAutonomo ? (
          <View style={styles.onboardingBannerGreen}>
            <LinearGradient colors={["rgba(0, 230, 118, 0.1)", "transparent"]} style={StyleSheet.absoluteFill} />
            <Ionicons name="trending-up" size={moderateScale(20)} color="#00E676" />
            <Text style={styles.onboardingText}>
              Comece grátis e desbloqueie recursos de IA quando quiser.
            </Text>
          </View>
        ) : null}

        {!isOnboardingAutonomo ? (
          <View style={[styles.statusCard, { borderColor: planAccent.border }]}>
            <LinearGradient colors={[planAccent.soft, "transparent"]} style={StyleSheet.absoluteFill} />
            <View style={styles.statusRow}>
              <View style={[styles.statusIconBox, { backgroundColor: planAccent.soft }]}>
                <MaterialCommunityIcons
                  name="shield-crown-outline"
                  size={moderateScale(22)}
                  color={planAccent.primary}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.statusLabel}>SEU PLANO ATUAL</Text>
                <Text style={styles.statusValue}>{ent.planName || "Grátis"}</Text>
              </View>
              {ent.isTrial && diasTrialRestantes > 0 ? (
                <View style={styles.trialBadge}>
                  <Ionicons name="time-outline" size={12} color="#FFD700" />
                  <Text style={styles.trialBadgeText}>{diasTrialRestantes}d TRIAL</Text>
                </View>
              ) : planAccent.isElite ? (
                <View
                  style={[
                    styles.eliteStatusBadge,
                    { backgroundColor: planAccent.soft, borderColor: planAccent.border },
                  ]}
                >
                  <Ionicons name="diamond" size={12} color={planAccent.primaryStrong} />
                  <Text style={[styles.eliteStatusBadgeText, { color: planAccent.primaryStrong }]}>ELITE</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.statusMetrics}>
              {isPersonal ? (
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>
                    {ent.alunosAtivos}/{maxAlunosLabel}
                  </Text>
                  <Text style={styles.metricLabel}>Vagas</Text>
                </View>
              ) : null}
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>
                  {ent.aiCreditsRemaining}/{ent.aiCreditsMonthly}
                </Text>
                <Text style={styles.metricLabel}>Créditos IA</Text>
              </View>
              {isPersonal ? (
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{pdfLabel}</Text>
                  <Text style={styles.metricLabel}>PDFs</Text>
                </View>
              ) : null}
              {!isPersonal && ent.unlockedByPersonalElite ? (
                <View style={styles.metricItem}>
                  <Ionicons name="gift-outline" size={14} color="#00E676" />
                  <Text style={[styles.metricLabel, { color: "#00E676", marginTop: 2 }]}>Elite Gift</Text>
                </View>
              ) : null}
            </View>

            {isPersonal && planAccent.isElite ? (
              <TouchableOpacity
                style={{
                  marginTop: verticalScale(12),
                  minHeight: verticalScale(40),
                  borderRadius: moderateScale(10),
                  borderWidth: 1.4,
                  borderColor: planAccent.border,
                  backgroundColor: "transparent",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingHorizontal: 12,
                  shadowOpacity: 0,
                  elevation: 0,
                }}
                activeOpacity={0.82}
                onPress={() => setEliteWelcomeVisivel(true)}
              >
                <Ionicons name="diamond-outline" size={14} color={planAccent.primaryStrong} />
                <Text
                  style={{
                    color: planAccent.primaryStrong,
                    fontSize: moderateScale(12.5),
                    fontWeight: "900",
                    flexShrink: 1,
                  }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  Ver benefícios Elite
                </Text>
                <Ionicons name="chevron-forward" size={14} color={planAccent.primaryStrong} />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>
          {isPersonal ? "PLANOS PARA PERSONAL" : "PLANOS PARA ALUNO"}
        </Text>

        {mostrarSeletorCiclo ? (
          <View style={styles.cicloToggle} accessibilityRole="radiogroup">
            {(["mensal", "anual"] as const).map((ciclo) => {
              const ativo = cicloSelecionado === ciclo;
              return (
                <Pressable
                  key={ciclo}
                  style={[styles.cicloOpcao, ativo && styles.cicloOpcaoAtiva]}
                  onPress={() => setCicloSelecionado(ciclo)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: ativo }}
                >
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.cicloOpcaoText, ativo && styles.cicloOpcaoTextAtiva]}>
                    {ciclo === "mensal" ? "Mensal" : "Anual"}
                  </Text>
                  {ciclo === "anual" ? (
                    <View style={styles.cicloEconomiaPill}>
                      <Text style={styles.cicloEconomiaText}>{isPersonal ? "ATÉ 62% OFF" : "44% OFF"}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {planos.map((plano) => (
          <PlanoCardItem
            key={plano.code}
            plano={plano}
            isAtual={ent.planCode === plano.code || (Boolean(plano.anual) && ent.planCode === plano.anual?.code)}
            isPersonal={isPersonal}
            isOnboardingAutonomo={isOnboardingAutonomo}
            cicloSelecionado={cicloSelecionado}
            planAccent={planAccent}
            onComprar={handleComprarPlano}
            onContinuarGratis={handleVoltar}
          />
        ))}

        {isPersonal ? (
          <>
            <Text style={styles.sectionTitle}>BOOST 7 DIAS</Text>
            <View style={[styles.boostCard, ent.boostAtivo && styles.boostCardAtivo]}>
              <LinearGradient
                colors={
                  ent.boostAtivo
                    ? ["rgba(0, 230, 118, 0.08)", "transparent"]
                    : ["rgba(255, 107, 0, 0.08)", "transparent"]
                }
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.boostHeader}>
                <View style={[styles.boostIconBox, ent.boostAtivo && styles.boostIconBoxAtivo]}>
                  <Ionicons name="rocket" size={moderateScale(22)} color={ent.boostAtivo ? "#00E676" : "#FF6B00"} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.boostTitle}>Boost Destaque</Text>
                  <Text style={styles.boostPreco}>
                    {boostIncluso
                      ? `Boost incluso (${boostsInclusosUsados} de ${boostsInclusosMes} usados no mês)`
                      : "R$ 24,90 por 7 dias"}
                  </Text>
                </View>
                {ent.boostAtivo ? (
                  <View style={styles.boostActivePill}>
                    <Ionicons name="checkmark-circle" size={12} color="#00E676" />
                    <Text style={styles.boostActivePillText}>ATÉ {boostExpiresFormatted}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.boostDesc}>
                Seu perfil aparece no topo do Match com selo Destaque por 7 dias. Mais visibilidade, mais alunos.
              </Text>
              {inclusosEsgotados ? (
                <Text style={styles.boostDesc}>
                  Você já usou os {boostsInclusosMes} Boosts inclusos deste mês. Ative um Boost avulso para destacar de novo.
                </Text>
              ) : null}
              {!ent.boostAtivo ? (
                <Botao
                  title={boostIncluso ? "Ativar Boost incluso" : "Comprar Boost avulso"}
                  variant="primary"
                  onPress={handleComprarBoost}
                  iconLeft={<Ionicons name="trending-up" size={16} color="#FF6B00" />}
                />
              ) : null}
            </View>
          </>
        ) : null}

        <Botao
          title="Restaurar compras anteriores"
          variant="ghost"
          size="sm"
          onPress={handleRestaurar}
          style={styles.restaurarBtn}
          textStyle={styles.restaurarText}
        />

        <View style={styles.legalLinksRow}>
          <TouchableOpacity onPress={() => abrirDocumentoLegal("termos", navigation, "PlanosScreen")}>
            <Text style={styles.legalLinkText}>Termos de Uso</Text>
          </TouchableOpacity>
          <Text style={styles.legalDot}>•</Text>
          <TouchableOpacity onPress={() => abrirDocumentoLegal("privacidade", navigation, "PlanosScreen")}>
            <Text style={styles.legalLinkText}>Política de Privacidade</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.legalDisclaimer}>
          Assinaturas renovam automaticamente pela App Store ou Google Play. Cancele quando quiser nas configurações da sua conta até 24h antes do término do período atual.
        </Text>

        <View style={{ height: verticalScale(32) }} />
      </ScrollView>

      <DownsellOfferModal
        visible={downsellVisivel}
        audience={isPersonal ? "personal" : "aluno"}
        onDismiss={() => { setDownsellVisivel(false); sairDaTela(); }}
        onSuccess={() => { setDownsellVisivel(false); sairDaTela(); }}
      />
      <FeedbackModal
        visible={feedbackVisible}
        variant={feedbackVariant}
        title={feedbackTitle}
        message={feedbackMsg}
        confirmText="ENTENDI"
        onConfirm={closeFeedback}
      />
      <FeedbackModal
        visible={boostConfirmVisible}
        variant="warning"
        kicker="BOOST DESTAQUE"
        title="Ativar Boost por 7 dias?"
        message={
          boostIncluso
            ? `Seu perfil aparecerá no topo do Match com selo Destaque por 7 dias. Este é o Boost ${boostsInclusosUsados + 1} de ${boostsInclusosMes} inclusos no seu plano neste mês, sem custo extra.`
            : inclusosEsgotados
              ? `Você já usou os ${boostsInclusosMes} Boosts inclusos deste mês. Este é um Boost avulso de R$ 24,90 por 7 dias, cobrado pela loja. Deseja confirmar?`
              : "Boost avulso de R$ 24,90 por 7 dias, cobrado pela loja. Seu perfil aparecerá no topo do Match com selo Destaque. Deseja confirmar?"
        }
        confirmText="ATIVAR BOOST"
        cancelText="CANCELAR"
        loading={boostLoading}
        onConfirm={handleConfirmarBoost}
        onCancel={handleCancelarBoost}
      />
      <WelcomeEliteModal
        visible={eliteWelcomeVisivel}
        onClose={() => setEliteWelcomeVisivel(false)}
        onOpenEliteIcon={() => {
          setEliteWelcomeVisivel(false);
          navigation.navigate("PersonalPerfil");
        }}
      />
    </SafeAreaView>
  );
}
