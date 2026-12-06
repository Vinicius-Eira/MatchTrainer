import React from "react";
import { Platform, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../theme/theme";
import { moderateScale, scale } from "../../utils/responsive";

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
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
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
        size={moderateScale(comTexto ? 18 : 22)}
        color={theme.colors.primary}
        style={styles.iconGlow}
      />
      {comTexto ? (
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: scale(40),
    height: scale(40),
    borderRadius: moderateScale(12),
    backgroundColor: "rgba(255, 107, 0, 0.11)",
    borderWidth: 1.25,
    borderColor: "rgba(255, 107, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: Platform.OS === "ios" ? 0.28 : 0.18,
    shadowRadius: 8,
    elevation: 3,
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
