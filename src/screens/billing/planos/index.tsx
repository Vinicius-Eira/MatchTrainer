import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { DownsellOfferModal } from "../../../components/planos/downsell-offer-modal";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { moderateScale, verticalScale } from "../../../utils/responsive";
import { styles } from "./styles";
import { usePlanos } from "./use-planos";
import type { PlanCode } from "../../../services/billing/billing-service";

export function PlanosScreen({ route, navigation }: any) {
  const params = route?.params || {};
  const focoInicial = params.foco || "planos";
  const isOnboardingAutonomo = focoInicial === "onboarding_autonomo";

  const {
    ent,
    isPersonal,
    planos,
    assinouNestaSessao,
    feedbackVisible,
    feedbackMsg,
    feedbackTitle,
    feedbackVariant,
    diasTrialRestantes,
    boostExpiresFormatted,
    boostConfirmVisible,
    boostLoading,
    handleComprarPlano,
    handleComprarBoost,
    handleConfirmarBoost,
    handleCancelarBoost,
    handleRestaurar,
    closeFeedback,
  } = usePlanos(navigation, focoInicial);

  const [downsellVisivel, setDownsellVisivel] = useState(false);
  // Ciclo dos cards do Personal: cada ciclo tem SKU próprio (mensal ou anual), nunca troca o produto na compra.
  const [cicloPersonal, setCicloPersonal] = useState<"mensal" | "anual">("mensal");
  const mostrarSeletorCiclo = isPersonal && planos.some((p) => p.anual);
  const [downsellExibido, setDownsellExibido] = useState(false);

  // Downsell de boas-vindas (48h) para os dois públicos: aparece 1 vez ao sair da tela sem assinar.
  // Personal escolhe Pro ou Elite anual; aluno recebe o Aluno Pro anual com desconto.
  const podeMostrarDownsell =
    ent.isWithin48hWelcome && !ent.isPaidPlan && !ent.isRealAdmin && !assinouNestaSessao;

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

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        {!isOnboardingAutonomo ? (
          <TouchableOpacity style={styles.btnVoltar} onPress={handleVoltar} activeOpacity={0.75}>
            <Ionicons name="chevron-back" size={moderateScale(20)} color="#FFF" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: moderateScale(36) }} />
        )}
        <Text style={styles.headerTitle}>
          {isOnboardingAutonomo ? "Escolha seu Plano" : "Planos"}
        </Text>
        <View style={{ width: moderateScale(36) }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {isPersonal && podeMostrarDownsell ? (
          <View style={styles.onboardingBanner}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.16)", "transparent"]} style={StyleSheet.absoluteFill} />
            <Ionicons name="time-outline" size={moderateScale(20)} color="#FF6B00" />
            <Text style={styles.onboardingText}>
              Janela de boas-vindas (48h) ativa: condições especiais no plano anual • {diasTrialRestantes}d restantes de teste.
            </Text>
          </View>
        ) : null}

        {isOnboardingAutonomo && (
          <View style={styles.onboardingBanner}>
            <LinearGradient colors={["rgba(0, 230, 118, 0.1)", "transparent"]} style={StyleSheet.absoluteFill} />
            <Ionicons name="sparkles" size={moderateScale(20)} color="#00E676" />
            <Text style={styles.onboardingText}>
              Comece gratis e desbloqueie recursos de IA quando quiser.
            </Text>
          </View>
        )}

        {!isOnboardingAutonomo && (
          <View style={styles.statusCard}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.1)", "transparent"]} style={StyleSheet.absoluteFill} />
            <View style={styles.statusRow}>
              <View style={styles.statusIconBox}>
                <MaterialCommunityIcons name="shield-crown-outline" size={moderateScale(22)} color="#FF6B00" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.statusLabel}>SEU PLANO ATUAL</Text>
                <Text style={styles.statusValue}>{ent.planName || "Grátis"}</Text>
              </View>
              {ent.isTrial && (
                <View style={styles.trialBadge}>
                  <Ionicons name="time-outline" size={12} color="#FFD700" />
                  <Text style={styles.trialBadgeText}>{diasTrialRestantes}d TRIAL</Text>
                </View>
              )}
            </View>

            <View style={styles.statusMetrics}>
              {isPersonal && (
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>
                    {ent.alunosAtivos}/{ent.maxAlunos === null || ent.maxAlunos === 999 ? "∞" : ent.maxAlunos}
                  </Text>
                  <Text style={styles.metricLabel}>Vagas</Text>
                </View>
              )}
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>{ent.aiCreditsRemaining}/{ent.aiCreditsMonthly === 0 ? "0" : ent.aiCreditsMonthly}</Text>
                <Text style={styles.metricLabel}>Créditos IA</Text>
              </View>
              {isPersonal && (
                <View style={styles.metricItem}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    {ent.boostAtivo ? (
                      <Ionicons name="rocket" size={14} color="#00E676" />
                    ) : (
                      <Ionicons name="rocket-outline" size={14} color="#71717A" />
                    )}
                    <Text style={[styles.metricValue, { marginLeft: 4 }]}>
                      {ent.boostAtivo ? "Ativo" : "Inativo"}
                    </Text>
                  </View>
                  <Text style={styles.metricLabel}>Boost</Text>
                </View>
              )}
              {!isPersonal && ent.unlockedByPersonalElite && (
                <View style={styles.metricItem}>
                  <Ionicons name="gift-outline" size={14} color="#00E676" />
                  <Text style={[styles.metricLabel, { color: "#00E676", marginTop: 2 }]}>Elite Gift</Text>
                </View>
              )}
            </View>
          </View>
        )}

        <Text style={styles.sectionTitle}>
          {isPersonal ? "PLANOS PARA PERSONAL" : "PLANOS PARA ALUNO"}
        </Text>

        {mostrarSeletorCiclo ? (
          <View style={styles.cicloToggle} accessibilityRole="radiogroup">
            {(["mensal", "anual"] as const).map((ciclo) => {
              const ativo = cicloPersonal === ciclo;
              return (
                <TouchableOpacity
                  key={ciclo}
                  style={[styles.cicloOpcao, ativo && styles.cicloOpcaoAtiva]}
                  onPress={() => setCicloPersonal(ciclo)}
                  activeOpacity={0.85}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: ativo }}
                >
                  <Text style={[styles.cicloOpcaoText, ativo && styles.cicloOpcaoTextAtiva]}>
                    {ciclo === "mensal" ? "Mensal" : "Anual"}
                  </Text>
                  {ciclo === "anual" ? (
                    <View style={styles.cicloEconomiaPill}>
                      <Text style={styles.cicloEconomiaText}>ATÉ 58% OFF</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {planos.map((plano) => {
          const isAtual = ent.planCode === plano.code;
          const usarAnual = isPersonal && cicloPersonal === "anual" && !!plano.anual;
          const precoExibido = usarAnual && plano.anual ? plano.anual.preco : plano.preco;
          const periodoExibido = usarAnual ? "/ano" : plano.periodo;
          const codeCompra: PlanCode = usarAnual && plano.anual ? plano.anual.code : plano.code;
          const isAlunoPro = plano.code === "aluno_pro";
          const accent = plano.destaque ? "#FF6B00" : "#71717A";
          const bgCard = plano.destaque ? "rgba(255, 107, 0, 0.06)" : "#0B0B11";
          const borderCard = plano.destaque ? "rgba(255, 107, 0, 0.35)" : "#1E1E2B";

          return (
            <View key={plano.code} style={[styles.planoCard, { backgroundColor: bgCard, borderColor: borderCard }]}>
              {plano.badge && (
                <View style={[styles.planoBadge, { backgroundColor: "rgba(255, 107, 0, 0.14)", borderColor: "rgba(255, 107, 0, 0.5)" }]}>
                  <Ionicons name="star" size={10} color="#FF6B00" />
                  <Text style={styles.planoBadgeText}>{plano.badge}</Text>
                </View>
              )}

              {isAlunoPro && (
                <View style={styles.trialHighlight}>
                  <Ionicons name="gift-outline" size={12} color="#FFD700" />
                  <Text style={styles.trialHighlightText}>14 DIAS GRATIS PARA TESTAR</Text>
                </View>
              )}

              <View style={styles.planoHeader}>
                <Text style={[styles.planoNome, plano.destaque && { color: "#FF6B00" }]}>{plano.nome}</Text>
                <View style={{ flexDirection: "row", alignItems: "baseline" }}>
                  <Text style={styles.planoPreco}>{precoExibido}</Text>
                  {periodoExibido ? <Text style={styles.planoPeriodo}>{periodoExibido}</Text> : null}
                </View>
              </View>
              {usarAnual && plano.anual ? (
                <Text style={styles.planoAnualSub}>
                  {plano.anual.mensalEquivalente} • {plano.anual.desconto} sobre 12 × {plano.preco}
                </Text>
              ) : null}

              {!isPersonal && plano.code === "aluno_free" && (
                <Text style={styles.alunoFreeSubtitle}>Incluso para todos os alunos:</Text>
              )}

              {!isPersonal && isAlunoPro && (
                <Text style={styles.alunoProSubtitle}>Tudo do Gratis, mais recursos com IA:</Text>
              )}

              <View style={styles.planoFeatures}>
                {plano.features.map((feat, i) => (
                  <View key={i} style={styles.featureRow}>
                    <Ionicons name="checkmark-circle" size={16} color={accent} />
                    <Text style={styles.featureText}>{feat}</Text>
                  </View>
                ))}
              </View>

              {isAtual && !isOnboardingAutonomo ? (
                <View style={styles.planoAtualBadge}>
                  <Ionicons name="checkmark-done" size={16} color="#00E676" />
                  <Text style={styles.planoAtualText}>SEU PLANO ATUAL</Text>
                </View>
              ) : isOnboardingAutonomo && plano.preco === "R$ 0" ? (
                <TouchableOpacity
                  style={[styles.planoBtn, { backgroundColor: "rgba(0, 230, 118, 0.1)", borderColor: "#00E676" }]}
                  activeOpacity={0.85}
                  onPress={handleVoltar}
                >
                  <Text style={[styles.planoBtnText, { color: "#00E676" }]}>COMEÇAR COM PLANO GRÁTIS</Text>
                </TouchableOpacity>
              ) : isOnboardingAutonomo && isAlunoPro ? (
                <TouchableOpacity
                  style={[styles.planoBtn, { backgroundColor: "rgba(255, 107, 0, 0.14)", borderColor: "#FF6B00" }]}
                  activeOpacity={0.85}
                  onPress={() => handleComprarPlano(plano.code)}
                >
                  <Ionicons name="flash" size={14} color="#FF6B00" />
                  <Text style={[styles.planoBtnText, { color: "#FF6B00", marginLeft: 6 }]}>TESTAR ALUNO PRO (14 DIAS GRÁTIS)</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.planoBtn,
                    plano.destaque
                      ? { backgroundColor: "rgba(255, 107, 0, 0.14)", borderColor: "#FF6B00" }
                      : { backgroundColor: "rgba(113, 113, 122, 0.08)", borderColor: "#3F3F46" },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => handleComprarPlano(codeCompra)}
                >
                  <Text style={[styles.planoBtnText, plano.destaque && { color: "#FF6B00" }]}>
                    {plano.preco === "R$ 0" ? "SELECIONAR" : "ASSINAR"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {isPersonal && (
          <>
            <Text style={styles.sectionTitle}>BOOST 7 DIAS</Text>
            <View style={[styles.boostCard, ent.boostAtivo && { borderColor: "rgba(0, 230, 118, 0.4)" }]}>
              <LinearGradient
                colors={ent.boostAtivo ? ["rgba(0, 230, 118, 0.08)", "transparent"] : ["rgba(255, 107, 0, 0.08)", "transparent"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.boostHeader}>
                <View style={[styles.boostIconBox, ent.boostAtivo && { backgroundColor: "rgba(0, 230, 118, 0.14)", borderColor: "rgba(0, 230, 118, 0.4)" }]}>
                  <Ionicons name="rocket" size={moderateScale(22)} color={ent.boostAtivo ? "#00E676" : "#FF6B00"} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.boostTitle}>Boost Destaque</Text>
                  <Text style={styles.boostPreco}>R$ 24,90 por 7 dias</Text>
                </View>
                {ent.boostAtivo && (
                  <View style={[styles.trialBadge, { backgroundColor: "rgba(0, 230, 118, 0.14)", borderColor: "rgba(0, 230, 118, 0.4)" }]}>
                    <Ionicons name="checkmark-circle" size={12} color="#00E676" />
                    <Text style={[styles.trialBadgeText, { color: "#00E676" }]}>ATÉ {boostExpiresFormatted}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.boostDesc}>
                Seu perfil aparece no topo do Match com selo Destaque por 7 dias. Mais visibilidade, mais alunos.
              </Text>
              {!ent.boostAtivo && (
                <TouchableOpacity style={styles.boostBtn} activeOpacity={0.85} onPress={handleComprarBoost}>
                  <Ionicons name="flash" size={16} color="#FF6B00" />
                  <Text style={styles.boostBtnText}>ATIVAR BOOST</Text>
                </TouchableOpacity>
              )}
            </View>
          </>
        )}

        <TouchableOpacity style={styles.restaurarBtn} activeOpacity={0.7} onPress={handleRestaurar}>
          <Text style={styles.restaurarText}>Restaurar compras anteriores</Text>
        </TouchableOpacity>

        <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10, marginTop: 10 }}>
          <TouchableOpacity
            onPress={() => navigation.navigate("TermosDeUso", { somenteLeitura: true, origem: "PlanosScreen" })}
          >
            <Text style={{ color: "#71717A", fontSize: 11.5, textDecorationLine: "underline" }}>Termos de Uso</Text>
          </TouchableOpacity>
          <Text style={{ color: "#52525B", fontSize: 11 }}>•</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate("TermosDeUso", { somenteLeitura: true, origem: "PlanosScreen" })}
          >
            <Text style={{ color: "#71717A", fontSize: 11.5, textDecorationLine: "underline" }}>
              Política de Privacidade
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={{ color: "#52525B", fontSize: 10.5, textAlign: "center", marginTop: 8, lineHeight: 15 }}>
          Assinaturas renovam automaticamente pela App Store ou Google Play. Cancele quando quiser nas configurações da
          sua conta até 24h antes do término do período atual.
        </Text>

        <View style={{ height: verticalScale(40) }} />
      </ScrollView>

      <DownsellOfferModal
        visible={downsellVisivel}
        audience={isPersonal ? "personal" : "aluno"}
        onDismiss={() => {
          setDownsellVisivel(false);
          sairDaTela();
        }}
        onSuccess={() => {
          setDownsellVisivel(false);
          sairDaTela();
        }}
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
        message="Seu perfil aparecerá no topo do Match com selo Destaque por 7 dias. Deseja confirmar?"
        confirmText="ATIVAR BOOST"
        cancelText="CANCELAR"
        loading={boostLoading}
        onConfirm={handleConfirmarBoost}
        onCancel={handleCancelarBoost}
      />
    </View>
  );
}
