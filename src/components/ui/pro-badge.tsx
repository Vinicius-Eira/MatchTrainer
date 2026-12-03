import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type Tier = "pro" | "elite";

interface ProBadgeProps {
  tier?: Tier;
  label?: string;
}

const TIER_CONFIG: Record<Tier, { color: string; bg: string; border: string; text: string }> = {
  pro: {
    color: "#FFD700",
    bg: "rgba(255, 215, 0, 0.14)",
    border: "rgba(255, 215, 0, 0.45)",
    text: "PRO",
  },
  elite: {
    color: "#8B5CF6",
    bg: "rgba(139, 92, 246, 0.14)",
    border: "rgba(139, 92, 246, 0.45)",
    text: "ELITE",
  },
};

export function ProBadge({ tier = "pro", label }: ProBadgeProps) {
  const cfg = TIER_CONFIG[tier];

  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
      <Ionicons name="lock-closed" size={9} color={cfg.color} />
      <Text style={[styles.text, { color: cfg.color }]}>{label || cfg.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 3,
  },
  text: {
    fontSize: 9,
    fontFamily: "DMSans_700Bold",
    letterSpacing: 0.5,
  },
});
