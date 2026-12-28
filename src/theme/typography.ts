import { StyleSheet, type StyleProp, type TextStyle } from "react-native";
import { tokens, type TextTone } from "./tokens";

export const APP_FONTS = {
  display: {
    regular: "BebasNeue_400Regular",
    semiBold: "BebasNeue_400Regular",
    bold: "BebasNeue_400Regular",
    extraBold: "BebasNeue_400Regular",
  },
  body: {
    regular: "DMSans_400Regular",
    medium: "DMSans_500Medium",
    semiBold: "DMSans_600SemiBold",
    bold: "DMSans_700Bold",
  },
} as const;

export type TypographyVariant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "title"
  | "body"
  | "bodyMedium"
  | "bodySemiBold"
  | "bodyBold"
  | "caption"
  | "kicker"
  | "label"
  | "button"
  | "tableHeader"
  | "tableCell"
  | "metric"
  | "timer";

type WeightSlot = "regular" | "medium" | "semiBold" | "bold" | "extraBold";

interface VariantSpec {
  role: "display" | "body";
  weight: WeightSlot;
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  textTransform?: TextStyle["textTransform"];
  tabular?: boolean;
  scaleLimit: number;
}

export const TYPOGRAPHY_VARIANTS: Record<TypographyVariant, VariantSpec> = {
  display: {
    role: "display",
    weight: "bold",
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: 0.9,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  h1: {
    role: "display",
    weight: "bold",
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: 0.7,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  h2: {
    role: "display",
    weight: "bold",
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: 0.6,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  h3: {
    role: "body",
    weight: "bold",
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.2,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  title: {
    role: "body",
    weight: "bold",
    fontSize: 15,
    lineHeight: 20,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  body: {
    role: "body",
    weight: "regular",
    fontSize: 14,
    lineHeight: 20,
    scaleLimit: tokens.fontScaleLimits.body,
  },
  bodyMedium: {
    role: "body",
    weight: "medium",
    fontSize: 14,
    lineHeight: 20,
    scaleLimit: tokens.fontScaleLimits.body,
  },
  bodySemiBold: {
    role: "body",
    weight: "semiBold",
    fontSize: 14,
    lineHeight: 20,
    scaleLimit: tokens.fontScaleLimits.body,
  },
  bodyBold: {
    role: "body",
    weight: "bold",
    fontSize: 14,
    lineHeight: 20,
    scaleLimit: tokens.fontScaleLimits.body,
  },
  caption: {
    role: "body",
    weight: "regular",
    fontSize: 12,
    lineHeight: 16,
    scaleLimit: tokens.fontScaleLimits.body,
  },
  kicker: {
    role: "body",
    weight: "bold",
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.9,
    textTransform: "uppercase",
    scaleLimit: tokens.fontScaleLimits.badge,
  },
  label: {
    role: "body",
    weight: "semiBold",
    fontSize: 12,
    lineHeight: 16,
    scaleLimit: tokens.fontScaleLimits.button,
  },
  button: {
    role: "body",
    weight: "bold",
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.35,
    scaleLimit: tokens.fontScaleLimits.button,
  },
  tableHeader: {
    role: "body",
    weight: "bold",
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    scaleLimit: tokens.fontScaleLimits.table,
  },
  tableCell: {
    role: "body",
    weight: "semiBold",
    fontSize: 13.5,
    lineHeight: 18,
    tabular: true,
    scaleLimit: tokens.fontScaleLimits.table,
  },
  metric: {
    role: "display",
    weight: "bold",
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: 0.6,
    tabular: true,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  timer: {
    role: "display",
    weight: "bold",
    fontSize: 46,
    lineHeight: 50,
    letterSpacing: 1.2,
    tabular: true,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
};

export const TONE_COLORS: Record<TextTone, string> = {
  primary: tokens.text.primary,
  body: tokens.text.body,
  secondary: tokens.text.secondary,
  muted: tokens.text.muted,
  accent: tokens.brand.primary,
  pr: tokens.semantic.pr.color,
  sucesso: tokens.semantic.sucesso.color,
  aviso: tokens.semantic.aviso.color,
  destrutivo: tokens.semantic.destrutivo.color,
};

const DISPLAY_FAMILIES = new Set([
  "BebasNeue_400Regular",
  "Outfit_600SemiBold",
  "Outfit_700Bold",
  "Outfit_800ExtraBold",
  "SpaceGrotesk_500Medium",
  "SpaceGrotesk_600SemiBold",
  "SpaceGrotesk_700Bold",
]);

const BODY_FAMILY_WEIGHTS: Record<string, WeightSlot> = {
  DMSans_400Regular: "regular",
  DMSans_500Medium: "medium",
  DMSans_600SemiBold: "semiBold",
  DMSans_700Bold: "bold",
  PlusJakartaSans_400Regular: "regular",
  PlusJakartaSans_500Medium: "medium",
  PlusJakartaSans_600SemiBold: "semiBold",
  PlusJakartaSans_700Bold: "bold",
  Inter_400Regular: "regular",
  Inter_500Medium: "medium",
  Inter_600SemiBold: "semiBold",
  Inter_700Bold: "bold",
};

function parseWeightSlot(fontWeight?: TextStyle["fontWeight"]): WeightSlot | null {
  if (!fontWeight) return null;
  const raw = String(fontWeight).toLowerCase();
  if (raw === "normal" || raw === "100" || raw === "200" || raw === "300" || raw === "400") return "regular";
  if (raw === "500") return "medium";
  if (raw === "600") return "semiBold";
  if (raw === "bold" || raw === "700") return "bold";
  if (raw === "800" || raw === "900") return "extraBold";
  return null;
}

function pickFontFamily(role: "display" | "body", slot: WeightSlot): string {
  if (role === "display") {
    return APP_FONTS.display.regular;
  }
  if (slot === "extraBold") return APP_FONTS.body.bold;
  return APP_FONTS.body[slot];
}

export function getFontScaleLimit(variant?: TypographyVariant, fixedScale?: boolean): number {
  if (fixedScale) return tokens.fontScaleLimits.fixed;
  if (variant) return TYPOGRAPHY_VARIANTS[variant].scaleLimit;
  return tokens.fontScaleLimits.heading;
}

export function resolveTypographyStyle(
  style: StyleProp<TextStyle>,
  variant?: TypographyVariant,
  tabular?: boolean,
  tone?: TextTone,
  accentColorOverride?: string
): TextStyle {
  const spec = variant ? TYPOGRAPHY_VARIANTS[variant] : undefined;
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;

  const toneColor =
    tone === "accent" && accentColorOverride
      ? accentColorOverride
      : tone
        ? TONE_COLORS[tone]
        : undefined;

  const merged: TextStyle = {
    ...(spec
      ? {
          fontSize: spec.fontSize,
          lineHeight: spec.lineHeight,
          ...(spec.letterSpacing !== undefined ? { letterSpacing: spec.letterSpacing } : null),
          ...(spec.textTransform !== undefined ? { textTransform: spec.textTransform } : null),
        }
      : null),
    ...(toneColor ? { color: toneColor } : null),
    ...flat,
  };

  const callerFamily = merged.fontFamily;
  const callerWeightSlot = parseWeightSlot(merged.fontWeight);

  let role: "display" | "body" = spec?.role ?? "body";
  let weightSlot: WeightSlot = callerWeightSlot ?? spec?.weight ?? "regular";

  if (callerFamily) {
    if (DISPLAY_FAMILIES.has(callerFamily)) {
      role = "display";
    } else if (BODY_FAMILY_WEIGHTS[callerFamily]) {
      role = "body";
      if (!callerWeightSlot) {
        weightSlot = BODY_FAMILY_WEIGHTS[callerFamily];
      }
    }
  }

  const resolvedFamily = pickFontFamily(role, weightSlot);
  const shouldTabular = tabular === true || (tabular !== false && Boolean(spec?.tabular));
  const existingVariants = Array.isArray(merged.fontVariant) ? merged.fontVariant : [];
  const variantPatch: TextStyle =
    shouldTabular && !existingVariants.includes("tabular-nums")
      ? { fontVariant: [...existingVariants, "tabular-nums"] }
      : {};

  return {
    ...merged,
    fontFamily: resolvedFamily,
    fontWeight: undefined,
    ...variantPatch,
  };
}
