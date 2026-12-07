import React from "react";
import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { Text } from "./text";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../theme/theme";
import { iosShadow } from "../../theme/shadows";
import {
  BACK_BUTTON_HIT_SLOP,
  BACK_BUTTON_SIZE,
  BACK_ICON_SIZE,
  MAX_FONT_SCALE,
  moderateScale,
  scale,
} from "../../utils/responsive";

export interface BotaoVoltarProps {
  onPress: () => void;
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function BotaoVoltar({
  onPress,
  label,
  icon = "chevron-back",
  disabled = false,
  style,
  accessibilityLabel,
}: BotaoVoltarProps) {
  const comTexto = Boolean(label && label.trim().length > 0);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={BACK_BUTTON_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label || "Voltar"}
      style={({ pressed }) => [
        styles.button,
        comTexto && styles.buttonWithLabel,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Ionicons
        name={icon}
        size={comTexto ? Math.max(18, BACK_ICON_SIZE - 1) : BACK_ICON_SIZE}
        color={theme.colors.primary}
        style={styles.iconGlow}
      />
      {comTexto ? (
        <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_SCALE}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: BACK_BUTTON_SIZE,
    height: BACK_BUTTON_SIZE,
    borderRadius: moderateScale(11),
    backgroundColor: "rgba(255, 107, 0, 0.11)",
    borderWidth: 1.25,
    borderColor: "rgba(255, 107, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    ...iosShadow({ color: theme.colors.primary, opacity: 0.28, radius: 8 }),
  },
  buttonWithLabel: {
    width: undefined,
    paddingHorizontal: scale(12),
    gap: scale(4),
  },
  pressed: {
    backgroundColor: "rgba(255, 107, 0, 0.24)",
    borderColor: theme.colors.primary,
    transform: [{ scale: 0.96 }],
  },
  disabled: {
    opacity: 0.45,
  },
  iconGlow: {
    textShadowColor: "rgba(255, 107, 0, 0.45)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  label: {
    color: theme.colors.primary,
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(13),
    fontWeight: "800",
    letterSpacing: 0.3,
  },
});
