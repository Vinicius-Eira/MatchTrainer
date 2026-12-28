import React from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { usePlanAccent } from "../../theme/plan-accent";
import { iosShadow } from "../../theme/shadows";
import { tokens, type SurfaceLevel } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";
import { useResponsive } from "../../utils/responsive";

export type SurfaceCardAccent =
  | "none"
  | "primary"
  | "pr"
  | "sucesso"
  | "aviso"
  | "destrutivo"
  | "info"
  | "elite";

export interface SurfaceCardProps {
  children: React.ReactNode;
  level?: SurfaceLevel;
  accent?: SurfaceCardAccent;
  padded?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const SURFACE_BG: Record<SurfaceLevel, string> = {
  1: tokens.surfaces.surface1,
  2: tokens.surfaces.surface2,
  3: tokens.surfaces.surface3,
};

const ACCENT_BORDER: Record<SurfaceCardAccent, string> = {
  none: tokens.borders.subtle,
  primary: tokens.brand.primaryBorder,
  pr: tokens.semantic.pr.border,
  sucesso: tokens.semantic.sucesso.border,
  aviso: tokens.semantic.aviso.border,
  destrutivo: tokens.semantic.destrutivo.border,
  info: tokens.semantic.info.border,
  elite: tokens.semantic.elite.border,
};

const ACCENT_SHADOW: Partial<Record<SurfaceCardAccent, string>> = {
  primary: tokens.brand.primary,
  pr: tokens.semantic.pr.color,
  sucesso: tokens.semantic.sucesso.color,
  aviso: tokens.semantic.aviso.color,
  destrutivo: tokens.semantic.destrutivo.color,
  elite: tokens.semantic.elite.color,
};

export function SurfaceCard({
  children,
  level = 1,
  accent = "none",
  padded = true,
  onPress,
  disabled = false,
  haptic = true,
  style,
  accessibilityLabel,
}: SurfaceCardProps) {
  const { isCompact } = useResponsive();
  const planAccent = usePlanAccent();
  const useDynamicBrand = accent === "primary" && planAccent.isCustomAlunoAccent;
  const resolvedBorderColor = useDynamicBrand ? planAccent.border : ACCENT_BORDER[accent];
  const shadowColor = useDynamicBrand ? planAccent.primary : ACCENT_SHADOW[accent];

  const cardStyle: StyleProp<ViewStyle> = [
    styles.base,
    {
      backgroundColor: SURFACE_BG[level],
      borderColor: resolvedBorderColor,
      padding: padded ? (isCompact ? tokens.spacing.md : tokens.spacing.lg) : 0,
    },
    shadowColor ? iosShadow({ color: shadowColor, opacity: 0.16, radius: 14, offsetY: 4 }) : null,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          if (haptic) tatil.leve();
          onPress();
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          cardStyle,
          pressed && !disabled && styles.pressed,
          disabled && styles.disabled,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: tokens.radius.xl,
    borderWidth: 1,
    overflow: "hidden",
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.992 }],
  },
  disabled: {
    opacity: 0.5,
  },
});
