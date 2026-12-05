import React from "react";
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";

interface WelcomeTrialModalProps {
  visible: boolean;
  trialDays?: number;
  maxAlunos?: number;
  aiCredits?: number;
  onEnterDashboard: () => void;
  onViewPlans: () => void;
}

export function WelcomeTrialModal({
  visible,
  trialDays = 14,
  maxAlunos = 5,
  aiCredits = 12,
  onEnterDashboard,
  onViewPlans,
}: WelcomeTrialModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onEnterDashboard}>
      <View style={s.overlay}>
        <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={s.card}>
          <View style={s.iconRing}>
            <Ionicons name="sparkles" size={32} color="#00E676" />
          </View>

          <Text style={s.kicker}>TESTE LIMITADO ATIVADO</Text>
          <Text style={s.title}>Bem-vindo ao MatchTrainer!</Text>
          <Text style={s.subtitle}>
            Seu Teste Limitado de {trialDays} dias já está ativo sem necessidade de cartão. Explore seu painel completo agora mesmo.
          </Text>

          <View style={s.perksBox}>
            <View style={s.perkRow}>
              <Ionicons name="checkmark-circle" size={18} color="#00E676" />
              <Text style={s.perkText}>{trialDays} dias de acesso ao Teste Limitado</Text>
            </View>
            <View style={s.perkRow}>
              <Ionicons name="checkmark-circle" size={18} color="#00E676" />
              <Text style={s.perkText}>{aiCredits} créditos de IA para criar fichas e análises</Text>
            </View>
            <View style={s.perkRow}>
              <Ionicons name="checkmark-circle" size={18} color="#00E676" />
              <Text style={s.perkText}>Até {maxAlunos} vagas de alunos no período de teste</Text>
            </View>
          </View>

          <TouchableOpacity style={s.primaryBtn} onPress={onEnterDashboard} activeOpacity={0.85}>
            <Text style={s.primaryBtnText}>Entrar no painel</Text>
            <Ionicons name="arrow-forward" size={16} color="#000" />
          </TouchableOpacity>

          <TouchableOpacity style={s.secondaryLink} onPress={onViewPlans} activeOpacity={0.75}>
            <Text style={s.secondaryLinkText}>Conhecer planos Pro e Elite</Text>
          </TouchableOpacity>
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
    borderColor: "rgba(0, 230, 118, 0.45)",
    padding: scale(24),
    alignItems: "center",
  },
  iconRing: {
    width: scale(66),
    height: scale(66),
    borderRadius: scale(33),
    backgroundColor: "rgba(0, 230, 118, 0.14)",
    borderWidth: 1.4,
    borderColor: "rgba(0, 230, 118, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: verticalScale(14),
  },
  kicker: {
    color: "#00E676",
    fontSize: moderateScale(10.5),
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: verticalScale(6),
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
  primaryBtn: {
    width: "100%",
    height: verticalScale(48),
    borderRadius: moderateScale(14),
    backgroundColor: "#00E676",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: scale(8),
  },
  primaryBtnText: {
    color: "#000000",
    fontSize: moderateScale(13.5),
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  secondaryLink: {
    marginTop: verticalScale(14),
    paddingVertical: verticalScale(6),
  },
  secondaryLinkText: {
    color: "#FF6B00",
    fontSize: moderateScale(12.5),
    fontWeight: "800",
  },
});
