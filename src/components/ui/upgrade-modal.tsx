import React from "react";
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { BlurView } from "expo-blur";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";

export type UpgradeTier = "pro" | "elite";

export interface UpgradeModalProps {
  visible: boolean;
  tier?: UpgradeTier;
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
    color: "#FFD700",
    bg: "rgba(255, 215, 0, 0.14)",
    border: "rgba(255, 215, 0, 0.45)",
    priceHint: "Personal Pro a partir de R$ 39,90/mês",
  },
  elite: {
    badge: "Recurso Elite",
    color: "#8B5CF6",
    bg: "rgba(139, 92, 246, 0.14)",
    border: "rgba(139, 92, 246, 0.5)",
    priceHint: "Personal Elite por R$ 79,90/mês",
  },
};

export function UpgradeModal({
  visible,
  tier = "pro",
  title,
  description,
  origin = "upgrade_modal",
  confirmLabel = "Ver planos",
  cancelLabel = "Agora não",
  onClose,
  onConfirm,
}: UpgradeModalProps) {
  const navigation = useNavigation<any>();
  const cfg = TIER_VISUAL[tier];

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
          <View style={[s.badge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
            <Ionicons name="lock-closed" size={12} color={cfg.color} />
            <Text style={[s.badgeText, { color: cfg.color }]}>{cfg.badge}</Text>
          </View>

          <Text style={s.title}>{title}</Text>
          <Text style={s.description}>{description}</Text>

          <View style={s.pricePill}>
            <Ionicons name="sparkles" size={13} color={cfg.color} />
            <Text style={s.priceHint}>{cfg.priceHint}</Text>
          </View>

          <View style={s.actionsRow}>
            <TouchableOpacity style={s.btnSecondary} onPress={onClose} activeOpacity={0.8}>
              <Text style={s.btnSecondaryText}>{cancelLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[s.btnPrimary, { backgroundColor: cfg.bg, borderColor: cfg.color }]}
              onPress={handleVerPlanos}
              activeOpacity={0.85}
            >
              <Text style={[s.btnPrimaryText, { color: cfg.color }]}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.82)",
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
    padding: scale(24),
    alignItems: "center",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 10,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(5),
    marginBottom: verticalScale(14),
  },
  badgeText: {
    fontSize: moderateScale(11),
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
  btnSecondary: {
    flex: 1,
    height: verticalScale(46),
    borderRadius: moderateScale(12),
    backgroundColor: "#151520",
    borderWidth: 1,
    borderColor: "#282838",
    justifyContent: "center",
    alignItems: "center",
  },
  btnSecondaryText: {
    color: "#A1A1AA",
    fontSize: moderateScale(12.5),
    fontWeight: "800",
  },
  btnPrimary: {
    flex: 1,
    height: verticalScale(46),
    borderRadius: moderateScale(12),
    borderWidth: 1.4,
    justifyContent: "center",
    alignItems: "center",
  },
  btnPrimaryText: {
    fontSize: moderateScale(12.5),
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
