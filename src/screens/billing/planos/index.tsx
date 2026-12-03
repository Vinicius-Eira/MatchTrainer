import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { comprarBoost7Dias, comprarPlano, PlanCode } from "../../../services/billing/billing-service";
import { moderateScale, scale, verticalScale } from "../../../utils/responsive";

interface PlanoCard {
  code: PlanCode;
  nome: string;
  preco: string;
  periodo: string;
  destaque?: boolean;
  badge?: string;
  features: string[];
}

const PLANOS_PERSONAL: PlanoCard[] = [
  {
    code: "personal_free",
    nome: "Grátis",
    preco: "R$ 0",
    periodo: "",
    features: [
      "Até 5 alunos ativos",
      "3 leads/mês no Match",
      "Vitrine básica",
      "Treino livre manual",
    ],
  },
  {
    code: "personal_pro",
    nome: "Pro",
    preco: "R$ 49,90",
    periodo: "/mês",
    destaque: true,
    badge: "MAIS ESCOLHIDO",
    features: [
      "Até 30 alunos ativos",
      "15 leads/mês no Match",
      "Vitrine completa com cor e capa",
      "50 créditos IA/mês",
      "Treino IA + Importar PDF",
      "Extrato financeiro PDF",
      "Lembretes automáticos",
      "Elegível ao Boost",
    ],
  },
  {
    code: "personal_elite",
    nome: "Elite",
    preco: "R$ 99,90",
    periodo: "/mês",
    features: [
      "Alunos ilimitados",
      "Leads ilimitados no Match",
      "Tudo do Pro +",
      "200 créditos IA/mês",
      "Vídeo pitch na vitrine",
      "Bioimpedância com IA",
      "Marca própria nos PDFs",
      "Congelar plano do aluno",
      "Alunos ganham Aluno Pro grátis",
      "Smartwatch sync",
    ],
  },
];

const PLANOS_ALUNO: PlanoCard[] = [
  {
    code: "aluno_free",
    nome: "Aluno Grátis",
    preco: "R$ 0",
    periodo: "",
    features: [
      "Acesso ao Match",
      "Treinos com Personal",
      "Chat e mensagens",
      "Acompanhamento básico",
    ],
  },
  {
    code: "aluno_pro",
    nome: "Aluno Pro",
    preco: "R$ 14,90",
    periodo: "/mês",
    destaque: true,
    badge: "RECOMENDADO",
    features: [
      "Tudo do Grátis +",
      "30 créditos IA/mês",
      "Treino IA personalizado",
      "Bioimpedância com IA",
      "Smartwatch sync",
      "Grátis para alunos de Personal Elite",
    ],
  },
];

export function PlanosScreen({ route, navigation }: any) {
  const params = route?.params || {};
  const focoInicial = params.foco || "planos";

  const {
    role, planCode, planName, isTrial, trialEndsAt, alunosAtivos, maxAlunos,
    aiCreditsRemaining, aiCreditsMonthly, boostAtivo, boostExpiresAt,
    unlockedByPersonalElite,
  } = useEntitlements();

  const isPersonal = role === "personal";
  const planos = isPersonal ? PLANOS_PERSONAL : PLANOS_ALUNO;

  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [feedbackTitle, setFeedbackTitle] = useState("");

  const diasTrialRestantes = (() => {
    if (!isTrial || !trialEndsAt) return 0;
    const diff = new Date(trialEndsAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  })();

  const handleComprarPlano = async (code: PlanCode) => {
    const result = await comprarPlano(code);
    if (!result.ok) {
      setFeedbackTitle("Pagamentos em Breve");
      setFeedbackMsg(result.mensagem || "Integração com pagamentos será ativada em breve.");
      setFeedbackVisible(true);
    }
  };

  const handleComprarBoost = async () => {
    const result = await comprarBoost7Dias();
    if (!result.ok) {
      setFeedbackTitle("Boost em Breve");
      setFeedbackMsg(result.mensagem || "O Boost será ativado em breve.");
      setFeedbackVisible(true);
    }
  };

  const boostExpiresFormatted = (() => {
    if (!boostExpiresAt) return "";
    const d = new Date(boostExpiresAt);
    return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
  })();

  return (
    <View style={s.container}>
      <StatusBar style="light" />

      <View style={s.header}>
        <TouchableOpacity style={s.btnVoltar} onPress={() => navigation.goBack()} activeOpacity={0.75}>
          <Ionicons name="chevron-back" size={moderateScale(20)} color="#FFF" />
        </TouchableOpacity>
        <View>
          <Text style={s.headerKicker}>MATCHTRAINER</Text>
          <Text style={s.headerTitle}>Planos & Boost</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        <View style={s.statusCard}>
          <LinearGradient colors={["rgba(255, 107, 0, 0.1)", "transparent"]} style={StyleSheet.absoluteFill} />
          <View style={s.statusRow}>
            <View style={s.statusIconBox}>
              <MaterialCommunityIcons name="shield-crown-outline" size={moderateScale(22)} color="#FF6B00" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.statusLabel}>SEU PLANO ATUAL</Text>
              <Text style={s.statusValue}>{planName || "Grátis"}</Text>
            </View>
            {isTrial && (
              <View style={s.trialBadge}>
                <Ionicons name="time-outline" size={12} color="#FFD700" />
                <Text style={s.trialBadgeText}>{diasTrialRestantes}d TRIAL</Text>
              </View>
            )}
          </View>

          <View style={s.statusMetrics}>
            {isPersonal && (
              <View style={s.metricItem}>
                <Text style={s.metricValue}>{alunosAtivos}/{maxAlunos === 999 ? "∞" : maxAlunos}</Text>
                <Text style={s.metricLabel}>Alunos</Text>
              </View>
            )}
            <View style={s.metricItem}>
              <Text style={s.metricValue}>{aiCreditsRemaining}/{aiCreditsMonthly === 0 ? "0" : aiCreditsMonthly}</Text>
              <Text style={s.metricLabel}>Créditos IA</Text>
            </View>
            {isPersonal && (
              <View style={s.metricItem}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  {boostAtivo ? (
                    <Ionicons name="rocket" size={14} color="#00E676" />
                  ) : (
                    <Ionicons name="rocket-outline" size={14} color="#71717A" />
                  )}
                  <Text style={[s.metricValue, { marginLeft: 4 }]}>
                    {boostAtivo ? "Ativo" : "Inativo"}
                  </Text>
                </View>
                <Text style={s.metricLabel}>Boost</Text>
              </View>
            )}
            {!isPersonal && unlockedByPersonalElite && (
              <View style={s.metricItem}>
                <Ionicons name="gift-outline" size={14} color="#00E676" />
                <Text style={[s.metricLabel, { color: "#00E676", marginTop: 2 }]}>Elite Gift</Text>
              </View>
            )}
          </View>
        </View>

        <Text style={s.sectionTitle}>
          {isPersonal ? "PLANOS PARA PERSONAL" : "PLANOS PARA ALUNO"}
        </Text>

        {planos.map((plano) => {
          const isAtual = planCode === plano.code;
          const accent = plano.destaque ? "#FF6B00" : "#71717A";
          const bgCard = plano.destaque ? "rgba(255, 107, 0, 0.06)" : "#0B0B11";
          const borderCard = plano.destaque ? "rgba(255, 107, 0, 0.35)" : "#1E1E2B";

          return (
            <View key={plano.code} style={[s.planoCard, { backgroundColor: bgCard, borderColor: borderCard }]}>
              {plano.badge && (
                <View style={[s.planoBadge, { backgroundColor: "rgba(255, 107, 0, 0.14)", borderColor: "rgba(255, 107, 0, 0.5)" }]}>
                  <Ionicons name="star" size={10} color="#FF6B00" />
                  <Text style={s.planoBadgeText}>{plano.badge}</Text>
                </View>
              )}

              <View style={s.planoHeader}>
                <Text style={[s.planoNome, plano.destaque && { color: "#FF6B00" }]}>{plano.nome}</Text>
                <View style={{ flexDirection: "row", alignItems: "baseline" }}>
                  <Text style={s.planoPreco}>{plano.preco}</Text>
                  {plano.periodo ? <Text style={s.planoPeriodo}>{plano.periodo}</Text> : null}
                </View>
              </View>

              <View style={s.planoFeatures}>
                {plano.features.map((feat, i) => (
                  <View key={i} style={s.featureRow}>
                    <Ionicons name="checkmark-circle" size={16} color={accent} />
                    <Text style={s.featureText}>{feat}</Text>
                  </View>
                ))}
              </View>

              {isAtual ? (
                <View style={s.planoAtualBadge}>
                  <Ionicons name="checkmark-done" size={16} color="#00E676" />
                  <Text style={s.planoAtualText}>SEU PLANO ATUAL</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    s.planoBtn,
                    plano.destaque
                      ? { backgroundColor: "rgba(255, 107, 0, 0.14)", borderColor: "#FF6B00" }
                      : { backgroundColor: "rgba(113, 113, 122, 0.08)", borderColor: "#3F3F46" },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => handleComprarPlano(plano.code)}
                >
                  <Text style={[s.planoBtnText, plano.destaque && { color: "#FF6B00" }]}>
                    {plano.preco === "R$ 0" ? "SELECIONAR" : "ASSINAR"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {isPersonal && (
          <>
            <Text style={s.sectionTitle}>BOOST 7 DIAS</Text>
            <View style={[s.boostCard, boostAtivo && { borderColor: "rgba(0, 230, 118, 0.4)" }]}>
              <LinearGradient
                colors={boostAtivo ? ["rgba(0, 230, 118, 0.08)", "transparent"] : ["rgba(255, 107, 0, 0.08)", "transparent"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={s.boostHeader}>
                <View style={[s.boostIconBox, boostAtivo && { backgroundColor: "rgba(0, 230, 118, 0.14)", borderColor: "rgba(0, 230, 118, 0.4)" }]}>
                  <Ionicons name="rocket" size={moderateScale(22)} color={boostAtivo ? "#00E676" : "#FF6B00"} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.boostTitle}>Boost Destaque</Text>
                  <Text style={s.boostPreco}>R$ 24,90 por 7 dias</Text>
                </View>
                {boostAtivo && (
                  <View style={[s.trialBadge, { backgroundColor: "rgba(0, 230, 118, 0.14)", borderColor: "rgba(0, 230, 118, 0.4)" }]}>
                    <Ionicons name="checkmark-circle" size={12} color="#00E676" />
                    <Text style={[s.trialBadgeText, { color: "#00E676" }]}>ATÉ {boostExpiresFormatted}</Text>
                  </View>
                )}
              </View>
              <Text style={s.boostDesc}>
                Seu perfil aparece no topo do Match com selo "Destaque" por 7 dias. Mais visibilidade, mais alunos.
              </Text>
              {!boostAtivo && (
                <TouchableOpacity style={s.boostBtn} activeOpacity={0.85} onPress={handleComprarBoost}>
                  <Ionicons name="flash" size={16} color="#FF6B00" />
                  <Text style={s.boostBtnText}>ATIVAR BOOST</Text>
                </TouchableOpacity>
              )}
            </View>
          </>
        )}

        <View style={{ height: verticalScale(40) }} />
      </ScrollView>

      <FeedbackModal
        visible={feedbackVisible}
        variant="info"
        title={feedbackTitle}
        message={feedbackMsg}
        confirmText="ENTENDI"
        onConfirm={() => setFeedbackVisible(false)}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#040406",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: verticalScale(54),
    paddingHorizontal: scale(16),
    paddingBottom: verticalScale(14),
    backgroundColor: "#0B0B11",
    borderBottomWidth: 1,
    borderBottomColor: "#1E1E2B",
  },
  btnVoltar: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(18),
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: scale(12),
  },
  headerKicker: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: moderateScale(10),
    color: "#FF6B00",
    letterSpacing: 1.2,
  },
  headerTitle: {
    fontFamily: "BebasNeue_400Regular",
    fontSize: moderateScale(24),
    color: "#FFFFFF",
    marginTop: 2,
  },
  scroll: {
    paddingHorizontal: scale(16),
    paddingTop: verticalScale(16),
  },
  statusCard: {
    backgroundColor: "#0B0B11",
    borderRadius: moderateScale(14),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
    padding: moderateScale(16),
    marginBottom: verticalScale(20),
    overflow: "hidden",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusIconBox: {
    width: moderateScale(42),
    height: moderateScale(42),
    borderRadius: moderateScale(12),
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: scale(12),
  },
  statusLabel: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: moderateScale(10),
    color: "#A1A1AA",
    letterSpacing: 1,
  },
  statusValue: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(17),
    color: "#FFFFFF",
    marginTop: 2,
  },
  trialBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 215, 0, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.45)",
    borderRadius: moderateScale(8),
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(4),
  },
  trialBadgeText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(10),
    color: "#FFD700",
    letterSpacing: 0.5,
  },
  statusMetrics: {
    flexDirection: "row",
    marginTop: verticalScale(14),
    paddingTop: verticalScale(12),
    borderTopWidth: 1,
    borderTopColor: "#1E1E2B",
    gap: scale(16),
  },
  metricItem: {
    flex: 1,
    alignItems: "center",
  },
  metricValue: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(15),
    color: "#FFFFFF",
  },
  metricLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: moderateScale(10.5),
    color: "#71717A",
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(11),
    color: "#A1A1AA",
    letterSpacing: 1.2,
    marginBottom: verticalScale(12),
    marginTop: verticalScale(4),
  },
  planoCard: {
    borderRadius: moderateScale(14),
    borderWidth: 1,
    padding: moderateScale(18),
    marginBottom: verticalScale(14),
  },
  planoBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    borderWidth: 1,
    borderRadius: moderateScale(6),
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(3),
    marginBottom: verticalScale(10),
  },
  planoBadgeText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(9.5),
    color: "#FF6B00",
    letterSpacing: 0.5,
  },
  planoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: verticalScale(14),
  },
  planoNome: {
    fontFamily: "BebasNeue_400Regular",
    fontSize: moderateScale(26),
    color: "#FFFFFF",
  },
  planoPreco: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(20),
    color: "#FFFFFF",
  },
  planoPeriodo: {
    fontFamily: "DMSans_400Regular",
    fontSize: moderateScale(12),
    color: "#71717A",
  },
  planoFeatures: {
    marginBottom: verticalScale(14),
    gap: verticalScale(8),
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(8),
  },
  featureText: {
    fontFamily: "DMSans_400Regular",
    fontSize: moderateScale(13),
    color: "#E4E4E7",
    flex: 1,
  },
  planoBtn: {
    borderWidth: 1.5,
    borderRadius: moderateScale(10),
    paddingVertical: moderateScale(12),
    alignItems: "center",
  },
  planoBtnText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(13),
    color: "#A1A1AA",
    letterSpacing: 0.8,
  },
  planoAtualBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: moderateScale(10),
    backgroundColor: "rgba(0, 230, 118, 0.08)",
    borderRadius: moderateScale(10),
    borderWidth: 1,
    borderColor: "rgba(0, 230, 118, 0.3)",
  },
  planoAtualText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(12),
    color: "#00E676",
    letterSpacing: 0.5,
  },
  boostCard: {
    borderRadius: moderateScale(14),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
    backgroundColor: "#0B0B11",
    padding: moderateScale(18),
    overflow: "hidden",
  },
  boostHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: verticalScale(10),
  },
  boostIconBox: {
    width: moderateScale(42),
    height: moderateScale(42),
    borderRadius: moderateScale(12),
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: scale(12),
  },
  boostTitle: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(16),
    color: "#FFFFFF",
  },
  boostPreco: {
    fontFamily: "DMSans_500Medium",
    fontSize: moderateScale(13),
    color: "#A1A1AA",
    marginTop: 2,
  },
  boostDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: moderateScale(13),
    color: "#A1A1AA",
    lineHeight: moderateScale(19),
    marginBottom: verticalScale(14),
  },
  boostBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderWidth: 1.5,
    borderColor: "#FF6B00",
    borderRadius: moderateScale(10),
    paddingVertical: moderateScale(12),
  },
  boostBtnText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(13),
    color: "#FF6B00",
    letterSpacing: 0.8,
  },
});
