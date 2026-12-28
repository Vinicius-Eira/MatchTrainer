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
import { tokens } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";
import {
  clamp,
  CTA_FONT_SIZE,
  CTA_HEIGHT,
  moderateScale,
  scale,
  verticalScale,
} from "../../utils/responsive";

export type BotaoVariante = "solid" | "primary" | "secondary" | "ghost" | "danger" | "destrutivo";
export type BotaoTamanho = "sm" | "md" | "lg";

export interface BotaoProps {
  title: string;
  onPress: () => void;
  variant?: BotaoVariante;
  size?: BotaoTamanho;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  haptic?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

const SIZE_STYLES: Record<BotaoTamanho, { minHeight: number; paddingHorizontal: number; fontSize: number }> = {
  sm: {
    minHeight: clamp(verticalScale(38), 36, 40),
    paddingHorizontal: scale(12),
    fontSize: clamp(moderateScale(12, 0.3), 11.5, 13),
  },
  md: {
    minHeight: clamp(CTA_HEIGHT, 46, 48),
    paddingHorizontal: scale(16),
    fontSize: clamp(CTA_FONT_SIZE - 0.5, 13, 14.5),
  },
  lg: {
    minHeight: Math.max(tokens.touchTarget.critical, clamp(CTA_HEIGHT + 2, 48, 52)),
    paddingHorizontal: scale(18),
    fontSize: clamp(CTA_FONT_SIZE, 14, 15.5),
  },
};

const TEXT_COLORS: Record<BotaoVariante, string> = {
  solid: tokens.brand.onPrimary,
  primary: theme.colors.primary,
  secondary: tokens.text.body,
  ghost: tokens.text.secondary,
  danger: tokens.semantic.destrutivo.text,
  destrutivo: tokens.semantic.destrutivo.text,
};

export function Botao({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = true,
  haptic = true,
  iconLeft,
  iconRight,
  style,
  textStyle,
  accessibilityLabel,
}: BotaoProps) {
  const isDisabled = disabled || loading;
  const isDestructive = variant === "danger" || variant === "destrutivo";
  const sizeCfg = SIZE_STYLES[size];
  const spinnerColor = TEXT_COLORS[variant];

  const handlePress = () => {
    if (haptic) {
      if (isDestructive) tatil.aviso();
      else tatil.leve();
    }
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      android_ripple={undefined}
      style={({ pressed }) => [
        styles.base,
        { minHeight: sizeCfg.minHeight, paddingHorizontal: sizeCfg.paddingHorizontal },
        fullWidth && styles.fullWidth,
        variant === "solid" && styles.solid,
        variant === "primary" && styles.primary,
        variant === "secondary" && styles.secondary,
        variant === "ghost" && styles.ghost,
        isDestructive && styles.danger,
        pressed && !isDisabled && variant === "solid" && styles.solidPressed,
        pressed && !isDisabled && variant === "primary" && styles.primaryPressed,
        pressed && !isDisabled && variant === "secondary" && styles.secondaryPressed,
        pressed && !isDisabled && variant === "ghost" && styles.ghostPressed,
        pressed && !isDisabled && isDestructive && styles.dangerPressed,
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
            variant="button"
            style={[
              styles.label,
              { fontSize: sizeCfg.fontSize, color: TEXT_COLORS[variant] },
              variant === "solid" && styles.labelSolid,
              variant === "primary" && styles.labelPrimary,
              textStyle,
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
            maxFontSizeMultiplier={tokens.fontScaleLimits.button}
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
  solid: {
    backgroundColor: tokens.brand.primary,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    ...iosShadow({ color: tokens.brand.primary, opacity: 0.36, radius: 14, offsetY: 4 }),
  },
  solidPressed: {
    backgroundColor: tokens.brand.primaryHover,
    transform: [{ scale: 0.985 }],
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
    backgroundColor: tokens.surfaces.surface2,
    borderWidth: 1,
    borderColor: tokens.borders.default,
  },
  secondaryPressed: {
    backgroundColor: tokens.surfaces.surface3,
    borderColor: tokens.borders.strong,
  },
  ghost: {
    backgroundColor: "transparent",
    borderWidth: 0,
  },
  ghostPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  danger: {
    backgroundColor: tokens.semantic.destrutivo.soft,
    borderWidth: 1.2,
    borderColor: tokens.semantic.destrutivo.border,
  },
  dangerPressed: {
    backgroundColor: theme.colors.dangerPressed,
    borderColor: tokens.semantic.destrutivo.color,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    flexShrink: 1,
    letterSpacing: 0.4,
    textAlign: "center",
  },
  labelSolid: {
    letterSpacing: 0.5,
  },
  labelPrimary: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
    textShadowColor: "rgba(255, 107, 0, 0.35)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
});
