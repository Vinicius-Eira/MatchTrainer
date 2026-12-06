import React from "react";
import { Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { moderateScale } from "../../utils/responsive";

export type Tier = "pro" | "elite";

interface ProBadgeProps {
  tier?: Tier;
  label?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

interface CadeadoNeonProps {
  tier?: Tier;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

const TIER_CONFIG: Record<
  Tier,
  { color: string; iconColor: string; bg: string; border: string; glow: string; text: string }
> = {
  pro: {
    color: "#FFB830",
    iconColor: "#FFD166",
    bg: "rgba(255, 132, 0, 0.16)",
    border: "rgba(255, 158, 28, 0.72)",
    glow: "#FF6B00",
    text: "PRO",
  },
  elite: {
    color: "#C4B5FD",
    iconColor: "#DDD6FE",
    bg: "rgba(139, 92, 246, 0.20)",
    border: "rgba(167, 139, 250, 0.75)",
    glow: "#8B5CF6",
    text: "ELITE",
  },
};

export function CadeadoNeon({ tier = "pro", size = 14, style }: CadeadoNeonProps) {
  const cfg = TIER_CONFIG[tier];
  const boxSize = Math.max(24, size + 12);

  return (
    <View
      style={[
        styles.lockCircle,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: boxSize / 2,
          backgroundColor: cfg.bg,
          borderColor: cfg.border,
          shadowColor: cfg.glow,
        },
        style,
      ]}
    >
      <Ionicons
        name="lock-closed"
        size={size}
        color={cfg.iconColor}
        style={{
          textShadowColor: cfg.glow,
          textShadowOffset: { width: 0, height: 0 },
          textShadowRadius: 6,
        }}
      />
    </View>
  );
}

export function ProBadge({ tier = "pro", label, compact = false, style }: ProBadgeProps) {
  const cfg = TIER_CONFIG[tier];

  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        {
          backgroundColor: cfg.bg,
          borderColor: cfg.border,
          shadowColor: cfg.glow,
        },
        style,
      ]}
    >
      <Ionicons
        name="lock-closed"
        size={compact ? 10 : 11}
        color={cfg.iconColor}
        style={{
          textShadowColor: cfg.glow,
          textShadowOffset: { width: 0, height: 0 },
          textShadowRadius: 5,
        }}
      />
      <Text
        style={[
          styles.text,
          compact && styles.textCompact,
          {
            color: cfg.color,
            textShadowColor: cfg.glow,
          },
        ]}
      >
        {label || cfg.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.2,
    borderRadius: moderateScale(8),
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    gap: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: Platform.OS === "ios" ? 0.5 : 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  badgeCompact: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: moderateScale(6),
    gap: 3,
  },
  text: {
    fontSize: 10,
    fontFamily: "DMSans_700Bold",
    fontWeight: "900",
    letterSpacing: 0.7,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
  textCompact: {
    fontSize: 9,
  },
  lockCircle: {
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: Platform.OS === "ios" ? 0.55 : 0.35,
    shadowRadius: 9,
    elevation: 4,
  },
});
