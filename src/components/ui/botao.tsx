import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { Text } from "./text";
import { iosShadow } from "../../theme/shadows";
import { theme } from "../../theme/theme";
import {
  clamp,
  CTA_FONT_SIZE,
  CTA_HEIGHT,
  MAX_FONT_SCALE,
  moderateScale,
  scale,
  verticalScale,
} from "../../utils/responsive";

export type BotaoVariante = "primary" | "secondary" | "ghost" | "danger";
export type BotaoTamanho = "sm" | "md" | "lg";

export interface BotaoProps {
  title: string;
  onPress: () => void;
  variant?: BotaoVariante;
  size?: BotaoTamanho;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

const SIZE_STYLES: Record<BotaoTamanho, { minHeight: number; paddingHorizontal: number; fontSize: number }> = {
  sm: {
    minHeight: clamp(verticalScale(36), 34, 38),
    paddingHorizontal: scale(12),
    fontSize: clamp(moderateScale(12, 0.3), 11.5, 12.5),
  },
  md: {
    minHeight: clamp(CTA_HEIGHT - 2, 44, 46),
    paddingHorizontal: scale(14),
    fontSize: clamp(CTA_FONT_SIZE - 0.5, 13, 14),
  },
  lg: {
    minHeight: clamp(CTA_HEIGHT, 46, 48),
    paddingHorizontal: scale(16),
    fontSize: clamp(CTA_FONT_SIZE, 13.5, 14.5),
  },
};

const TEXT_COLORS: Record<BotaoVariante, string> = {
  primary: theme.colors.primary,
  secondary: "#E4E4E7",
  ghost: "#A1A1AA",
  danger: "#FF453A",
};

export function Botao({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = true,
  iconLeft,
  iconRight,
  style,
  textStyle,
  accessibilityLabel,
}: BotaoProps) {
  const isDisabled = disabled || loading;
  const sizeCfg = SIZE_STYLES[size];
  const spinnerColor = TEXT_COLORS[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      android_ripple={undefined}
      style={({ pressed }) => [
        styles.base,
        { minHeight: sizeCfg.minHeight, paddingHorizontal: sizeCfg.paddingHorizontal },
        fullWidth && styles.fullWidth,
        variant === "primary" && styles.primary,
        variant === "secondary" && styles.secondary,
        variant === "ghost" && styles.ghost,
        variant === "danger" && styles.danger,
        pressed && !isDisabled && variant === "primary" && styles.primaryPressed,
        pressed && !isDisabled && variant === "secondary" && styles.secondaryPressed,
        pressed && !isDisabled && variant === "ghost" && styles.ghostPressed,
        pressed && !isDisabled && variant === "danger" && styles.dangerPressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <View style={styles.contentRow}>
          {iconLeft ? <View style={styles.iconSlot}>{iconLeft}</View> : null}
          <Text
            style={[
              styles.label,
              { fontSize: sizeCfg.fontSize, color: TEXT_COLORS[variant] },
              variant === "primary" && styles.labelPrimary,
              textStyle,
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
          >
            {title}
          </Text>
          {iconRight ? <View style={styles.iconSlot}>{iconRight}</View> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: moderateScale(14),
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    maxWidth: "100%",
    overflow: "hidden",
  },
  fullWidth: {
    width: "100%",
    maxWidth: "100%",
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(8),
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "100%",
  },
  iconSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    ...iosShadow({ color: theme.colors.primary, opacity: 0.32, radius: 10 }),
  },
  primaryPressed: {
    backgroundColor: theme.colors.primaryPressed,
    borderColor: theme.colors.primaryHover,
    transform: [{ scale: 0.988 }],
  },
  secondary: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "#2C2C3A",
  },
  secondaryPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.11)",
    borderColor: "#3F3F52",
  },
  ghost: {
    backgroundColor: "transparent",
    borderWidth: 0,
  },
  ghostPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  danger: {
    backgroundColor: theme.colors.dangerLight,
    borderWidth: 1.2,
    borderColor: "rgba(255, 59, 48, 0.45)",
  },
  dangerPressed: {
    backgroundColor: theme.colors.dangerPressed,
    borderColor: theme.colors.danger,
  },
  disabled: {
    opacity: 0.48,
  },
  label: {
    flexShrink: 1,
    fontFamily: "DMSans_700Bold",
    fontWeight: "800",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  labelPrimary: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
    textShadowColor: "rgba(255, 107, 0, 0.35)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
});
