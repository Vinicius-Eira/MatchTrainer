import React from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePlanAccent } from "../../theme/plan-accent";
import { tokens } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";
import { ProBadge, type Tier } from "./pro-badge";
import { Text } from "./text";

export type ChipTone = "brand" | "sucesso" | "aviso" | "destrutivo" | "pr";
export type ChipSize = "sm" | "md";

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  iconLeft?: React.ReactNode;
  pro?: boolean;
  proTier?: Tier;
  tone?: ChipTone;
  size?: ChipSize;
  disabled?: boolean;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const TONE_SELECTED: Record<ChipTone, { bg: string; border: string; text: string }> = {
  brand: {
    bg: tokens.brand.primarySoft,
    border: tokens.brand.primaryBorder,
    text: tokens.brand.primary,
  },
  sucesso: {
    bg: tokens.semantic.sucesso.soft,
    border: tokens.semantic.sucesso.border,
    text: tokens.semantic.sucesso.color,
  },
  aviso: {
    bg: tokens.semantic.aviso.soft,
    border: tokens.semantic.aviso.border,
    text: tokens.semantic.aviso.text,
  },
  destrutivo: {
    bg: tokens.semantic.destrutivo.soft,
    border: tokens.semantic.destrutivo.border,
    text: tokens.semantic.destrutivo.text,
  },
  pr: {
    bg: tokens.semantic.pr.soft,
    border: tokens.semantic.pr.border,
    text: tokens.semantic.pr.text,
  },
};

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  iconLeft,
  pro = false,
  proTier = "pro",
  tone = "brand",
  size = "md",
  disabled = false,
  haptic = true,
  style,
  accessibilityLabel,
}: ChipProps) {
  const planAccent = usePlanAccent();
  const activeStyle =
    tone === "brand" && planAccent.isCustomAlunoAccent
      ? {
          bg: planAccent.soft,
          border: planAccent.border,
          text: planAccent.primary,
        }
      : TONE_SELECTED[tone];
  const textColor = selected ? activeStyle.text : tokens.text.secondary;

  const content = (
    <>
      {iconLeft ? <View style={styles.iconSlot}>{iconLeft}</View> : null}
      {!iconLeft && icon ? (
        <Ionicons name={icon} size={size === "sm" ? 13 : 15} color={textColor} />
      ) : null}
      <Text
        variant="label"
        style={[
          styles.label,
          size === "sm" && styles.labelSm,
          { color: textColor },
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={tokens.fontScaleLimits.badge}
      >
        {label}
      </Text>
      {pro ? <ProBadge tier={proTier} compact /> : null}
    </>
  );

  const chipStyle = [
    styles.base,
    size === "sm" ? styles.sizeSm : styles.sizeMd,
    selected && {
      backgroundColor: activeStyle.bg,
      borderColor: activeStyle.border,
    },
    disabled && styles.disabled,
    style,
  ];

  if (!onPress) {
    return <View style={chipStyle}>{content}</View>;
  }

  return (
    <Pressable
      onPress={() => {
        if (haptic) tatil.selecao();
        onPress();
      }}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [chipStyle, pressed && !disabled && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.surfaces.surface2,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    maxWidth: "100%",
  },
  sizeSm: {
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sizeMd: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  iconSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    flexShrink: 1,
    fontSize: 12.5,
  },
  labelSm: {
    fontSize: 11.5,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.42,
  },
});
