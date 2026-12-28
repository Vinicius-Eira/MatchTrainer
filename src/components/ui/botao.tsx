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
import { usePlanAccent } from "../../theme/plan-accent";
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
  const planAccent = usePlanAccent();
  const brand = planAccent.isCustomAlunoAccent ? planAccent : null;
  const brandPrimary = brand?.primary ?? theme.colors.primary;
  const brandStrong = brand?.primaryStrong ?? theme.colors.primaryHover;
  const brandPressed = brand?.pressed ?? theme.colors.primaryPressed;
  const brandOnPrimary = brand?.onPrimary ?? tokens.brand.onPrimary;
  const brandGlow = brand?.glow ?? "rgba(255, 107, 0, 0.35)";

  const isDisabled = disabled || loading;
  const isDestructive = variant === "danger" || variant === "destrutivo";
  const sizeCfg = SIZE_STYLES[size];

  const textColor =
    variant === "solid"
      ? brandOnPrimary
      : variant === "primary"
        ? brandPrimary
        : variant === "secondary"
          ? tokens.text.body
          : variant === "ghost"
            ? tokens.text.secondary
            : tokens.semantic.destrutivo.text;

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
        variant === "solid" && [
          styles.solid,
          {
            backgroundColor: brandPrimary,
            ...iosShadow({ color: brandPrimary, opacity: 0.34, radius: 14, offsetY: 4 }),
          },
        ],
        variant === "primary" && [
          styles.primary,
          {
            borderColor: brandPrimary,
            ...iosShadow({ color: brandPrimary, opacity: 0.3, radius: 10 }),
          },
        ],
        variant === "secondary" && styles.secondary,
        variant === "ghost" && styles.ghost,
        isDestructive && styles.danger,
        pressed && !isDisabled && variant === "solid" && [styles.solidPressed, { backgroundColor: brandStrong }],
        pressed && !isDisabled && variant === "primary" && [
          styles.primaryPressed,
          { backgroundColor: brandPressed, borderColor: brandStrong },
        ],
        pressed && !isDisabled && variant === "secondary" && styles.secondaryPressed,
        pressed && !isDisabled && variant === "ghost" && styles.ghostPressed,
        pressed && !isDisabled && isDestructive && styles.dangerPressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <View style={styles.contentRow}>
          {iconLeft ? <View style={styles.iconSlot}>{iconLeft}</View> : null}
          <Text
            variant="button"
            style={[
              styles.label,
              { fontSize: sizeCfg.fontSize, color: textColor },
              variant === "solid" && styles.labelSolid,
              variant === "primary" && [styles.labelPrimary, { textShadowColor: brandGlow }],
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
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  solidPressed: {
    transform: [{ scale: 0.985 }],
  },
  primary: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
  },
  primaryPressed: {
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
    letterSpacing: 0.35,
    textAlign: "center",
  },
  labelSolid: {
    letterSpacing: 0.45,
  },
  labelPrimary: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
});
