import React from "react";
import { Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "./text";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { BlurView } from "expo-blur";
import { useEntitlements } from "../../contexts/entitlements-context";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";
import { Botao } from "./botao";
import { CadeadoNeon } from "./pro-badge";

export type UpgradeTier = "pro" | "elite";

export interface UpgradeModalProps {
  visible: boolean;
  tier?: UpgradeTier;
  audience?: "personal" | "aluno";
  title: string;
  description: string;
  origin?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onClose: () => void;
  onConfirm?: () => void;
}

const TIER_VISUAL: Record<
  UpgradeTier,
  { badge: string; color: string; bg: string; border: string; priceHint: string }
> = {
  pro: {
    badge: "Recurso Pro",
    color: "#FFB830",
    bg: "rgba(255, 132, 0, 0.16)",
    border: "rgba(255, 158, 28, 0.55)",
    priceHint: "Personal Pro a partir de R$ 39,90/mês",
  },
  elite: {
    badge: "Recurso Elite",
    color: "#C4B5FD",
    bg: "rgba(139, 92, 246, 0.16)",
    border: "rgba(167, 139, 250, 0.55)",
    priceHint: "Personal Elite por R$ 79,90/mês",
  },
};

export function UpgradeModal({
  visible,
  tier = "pro",
  audience,
  title,
  description,
  origin = "upgrade_modal",
  confirmLabel = "Ver planos",
  cancelLabel = "Agora não",
  onClose,
  onConfirm,
}: UpgradeModalProps) {
  const navigation = useNavigation<any>();
  const { role } = useEntitlements();
  const isAluno = audience ? audience === "aluno" : role === "aluno";
  const baseCfg = TIER_VISUAL[tier];
  const cfg =
    isAluno && tier === "pro"
      ? {
          ...baseCfg,
          badge: "Aluno Pro",
          priceHint: "Aluno Pro por R$ 14,90/mês (ou R$ 99,90/ano)",
        }
      : baseCfg;

  const handleVerPlanos = () => {
    onClose();
    if (onConfirm) {
      onConfirm();
      return;
    }
    navigation.navigate("PlanosScreen", { foco: "planos", origem: origin });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[s.card, { borderColor: cfg.border, shadowColor: cfg.color }]}>
          <ScrollView style={s.cardScroll} contentContainerStyle={s.cardContent} bounces={false} showsVerticalScrollIndicator={false}>
          <CadeadoNeon tier={tier} size={22} style={s.lockRing} />

          <View style={[s.badge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
            <Text style={[s.badgeText, { color: cfg.color }]}>{cfg.badge}</Text>
          </View>

          <Text style={s.title}>{title}</Text>
          <Text style={s.description}>{description}</Text>

          <View style={s.pricePill}>
            <Ionicons name={tier === "elite" ? "diamond" : "ribbon"} size={13} color={cfg.color} />
            <Text style={s.priceHint}>{cfg.priceHint}</Text>
          </View>

          <View style={s.actionsRow}>
            <Botao title={cancelLabel} variant="secondary" onPress={onClose} fullWidth={false} style={s.actionBtn} />
            <Botao title={confirmLabel} variant="primary" onPress={handleVerPlanos} fullWidth={false} style={s.actionBtn} />
          </View>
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
    borderRadius: moderateScale(24),
    borderWidth: 1.4,
    maxHeight: "90%",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
  },
  cardScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  cardContent: {
    padding: scale(24),
    alignItems: "center",
  },
  lockRing: {
    width: scale(52),
    height: scale(52),
    borderRadius: scale(26),
    marginBottom: verticalScale(12),
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(4),
    marginBottom: verticalScale(12),
  },
  badgeText: {
    fontSize: moderateScale(10.5),
    fontWeight: "900",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  title: {
    color: "#FFFFFF",
    fontSize: moderateScale(20),
    fontWeight: "900",
    textAlign: "center",
    marginBottom: verticalScale(8),
  },
  description: {
    color: "#A1A1AA",
    fontSize: moderateScale(13.5),
    lineHeight: moderateScale(20),
    textAlign: "center",
    marginBottom: verticalScale(14),
  },
  pricePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#14141E",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#242434",
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(7),
    marginBottom: verticalScale(20),
  },
  priceHint: {
    color: "#E4E4E7",
    fontSize: moderateScale(11.5),
    fontWeight: "700",
  },
  actionsRow: {
    flexDirection: "row",
    gap: scale(10),
    width: "100%",
  },
  actionBtn: {
    flex: 1,
    minWidth: 0,
  },
});
