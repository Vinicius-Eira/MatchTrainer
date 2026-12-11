import React from "react";
import { Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../ui/text";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useEntitlements } from "../../contexts/entitlements-context";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";
import { Botao } from "../ui/botao";

interface WelcomeTrialModalProps {
  visible: boolean;
  onEnterDashboard: () => void;
  onViewPlans: () => void;
}

export function WelcomeTrialModal({
  visible,
  onEnterDashboard,
  onViewPlans,
}: WelcomeTrialModalProps) {
  const ent = useEntitlements();

  const diasTrial = ent.trialDaysRemaining;
  const maxAlunos = ent.maxAlunos;
  const aiCredits = ent.aiCreditsRemaining > 0 ? ent.aiCreditsRemaining : ent.aiCreditsMonthly;
  const pdfRestantes = ent.pdfExportsRemaining;
  const bloqueado = ent.freeGrantBlocked;

  const vagasTexto =
    maxAlunos === null || maxAlunos >= 999
      ? "Vagas ilimitadas de alunos"
      : `Até ${maxAlunos} ${maxAlunos === 1 ? "vaga" : "vagas"} de alunos`;

  const pdfTexto =
    pdfRestantes === null
      ? "Exportações de PDF ilimitadas"
      : pdfRestantes > 0
        ? `${pdfRestantes} ${pdfRestantes === 1 ? "exportação" : "exportações"} de PDF disponíveis`
        : null;

  const tituloDias =
    diasTrial !== null && diasTrial > 0
      ? `${diasTrial} ${diasTrial === 1 ? "dia" : "dias"} de acesso ao Teste Limitado`
      : "Acesso liberado ao seu plano atual";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onEnterDashboard}>
      <View style={s.overlay}>
        <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={s.card}>
          <ScrollView style={s.cardScroll} contentContainerStyle={s.cardContent} bounces={false} showsVerticalScrollIndicator={false}>
          <View style={[s.iconRing, bloqueado && s.iconRingInfo]}>
            <Ionicons
              name={bloqueado ? "shield-checkmark-outline" : "trophy-outline"}
              size={30}
              color={bloqueado ? "#FF6B00" : "#00E676"}
            />
          </View>

          <Text style={[s.kicker, bloqueado && { color: "#FF6B00" }]}>
            {bloqueado ? "CONTA PRONTA NO PLANO GRÁTIS" : "TESTE LIMITADO ATIVADO"}
          </Text>
          <Text style={s.title}>Bem-vindo ao MatchTrainer!</Text>
          <Text style={s.subtitle}>
            {bloqueado
              ? "Seu perfil está ativo no Plano Grátis. Identificamos que o benefício de teste já foi utilizado anteriormente neste dispositivo ou dados cadastrais."
              : diasTrial !== null && diasTrial > 0
                ? `Seu Teste Limitado de ${diasTrial} ${diasTrial === 1 ? "dia" : "dias"} já está ativo sem necessidade de cartão. Explore seu painel completo agora mesmo.`
                : "Sua conta já está ativa e pronta para uso. Explore seu painel completo agora mesmo."}
          </Text>

          <View style={s.perksBox}>
            {!bloqueado ? (
              <View style={s.perkRow}>
                <Ionicons name="checkmark-circle" size={18} color="#00E676" />
                <Text style={s.perkText}>{tituloDias}</Text>
              </View>
            ) : null}

            <View style={s.perkRow}>
              <Ionicons name="checkmark-circle" size={18} color="#00E676" />
              <Text style={s.perkText}>
                {aiCredits > 0
                  ? `${aiCredits} ${aiCredits === 1 ? "crédito" : "créditos"} de IA disponíveis para fichas e análises`
                  : "Criação manual completa de fichas e acompanhamento de alunos"}
              </Text>
            </View>

            <View style={s.perkRow}>
              <Ionicons name="checkmark-circle" size={18} color="#00E676" />
              <Text style={s.perkText}>{vagasTexto}</Text>
            </View>

            {pdfTexto ? (
              <View style={s.perkRow}>
                <Ionicons name="checkmark-circle" size={18} color="#00E676" />
                <Text style={s.perkText}>{pdfTexto}</Text>
              </View>
            ) : null}
          </View>

          <Botao
            title="Entrar no painel"
            variant="primary"
            onPress={onEnterDashboard}
            iconRight={<Ionicons name="arrow-forward" size={16} color="#FF6B00" />}
          />

          <Botao
            title="Conhecer planos Pro e Elite"
            variant="ghost"
            size="sm"
            onPress={onViewPlans}
            style={s.secondaryLink}
            textStyle={s.secondaryLinkText}
          />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.84)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: scale(22),
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#0B0B11",
    borderRadius: moderateScale(26),
    borderWidth: 1.4,
    borderColor: "rgba(255, 107, 0, 0.45)",
    maxHeight: "90%",
    overflow: "hidden",
  },
  cardScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  cardContent: {
    padding: scale(24),
    alignItems: "center",
  },
  iconRing: {
    width: scale(64),
    height: scale(64),
    borderRadius: scale(32),
    backgroundColor: "rgba(0, 230, 118, 0.14)",
    borderWidth: 1.4,
    borderColor: "rgba(0, 230, 118, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: verticalScale(14),
  },
  iconRingInfo: {
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderColor: "rgba(255, 107, 0, 0.48)",
  },
  kicker: {
    color: "#00E676",
    fontSize: moderateScale(10.5),
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: verticalScale(6),
    textAlign: "center",
  },
  title: {
    color: "#FFFFFF",
    fontSize: moderateScale(22),
    fontWeight: "900",
    textAlign: "center",
    marginBottom: verticalScale(8),
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: moderateScale(13),
    lineHeight: moderateScale(19),
    textAlign: "center",
    marginBottom: verticalScale(18),
  },
  perksBox: {
    width: "100%",
    backgroundColor: "#111119",
    borderRadius: moderateScale(14),
    borderWidth: 1,
    borderColor: "#1E1E2B",
    padding: scale(14),
    gap: verticalScale(10),
    marginBottom: verticalScale(20),
  },
  perkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(8),
  },
  perkText: {
    color: "#E4E4E7",
    fontSize: moderateScale(12.5),
    fontWeight: "700",
    flex: 1,
  },
  secondaryLink: {
    marginTop: verticalScale(10),
  },
  secondaryLinkText: {
    color: "#A1A1AA",
    fontSize: moderateScale(12.5),
    fontWeight: "700",
  },
});
