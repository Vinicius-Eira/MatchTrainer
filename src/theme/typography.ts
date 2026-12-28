import { StyleSheet, type StyleProp, type TextStyle } from "react-native";
import { tokens, type TextTone } from "./tokens";

export type FontPresetId = "fitfolio" | "strava" | "hevy" | "sora" | "sistema";

export interface FontFamilySet {
  id: FontPresetId;
  code: string;
  label: string;
  subtitle: string;
  recommended?: boolean;
  display: {
    semiBold?: string;
    bold?: string;
    extraBold?: string;
  };
  body: {
    regular?: string;
    medium?: string;
    semiBold?: string;
    bold?: string;
  };
}

export const FONT_PRESETS: Record<FontPresetId, FontFamilySet> = {
  fitfolio: {
    id: "fitfolio",
    code: "Combo A",
    label: "Outfit + Plus Jakarta Sans",
    subtitle: "Geométrica moderna estilo FitFolio",
    recommended: true,
    display: {
      semiBold: "Outfit_600SemiBold",
      bold: "Outfit_700Bold",
      extraBold: "Outfit_800ExtraBold",
    },
    body: {
      regular: "PlusJakartaSans_400Regular",
      medium: "PlusJakartaSans_500Medium",
      semiBold: "PlusJakartaSans_600SemiBold",
      bold: "PlusJakartaSans_700Bold",
    },
  },
  strava: {
    id: "strava",
    code: "Combo B",
    label: "Barlow Condensed + DM Sans",
    subtitle: "Atlética e veloz estilo Strava",
    display: {
      semiBold: "BarlowCondensed_600SemiBold",
      bold: "BarlowCondensed_700Bold",
      extraBold: "BarlowCondensed_800ExtraBold",
    },
    body: {
      regular: "DMSans_400Regular",
      medium: "DMSans_500Medium",
      semiBold: "DMSans_600SemiBold",
      bold: "DMSans_700Bold",
    },
  },
  hevy: {
    id: "hevy",
    code: "Combo C",
    label: "Space Grotesk + Inter",
    subtitle: "Precisão técnica e tabelas densas",
    display: {
      semiBold: "SpaceGrotesk_600SemiBold",
      bold: "SpaceGrotesk_700Bold",
      extraBold: "SpaceGrotesk_700Bold",
    },
    body: {
      regular: "Inter_400Regular",
      medium: "Inter_500Medium",
      semiBold: "Inter_600SemiBold",
      bold: "Inter_700Bold",
    },
  },
  sora: {
    id: "sora",
    code: "Combo D",
    label: "Sora + DM Sans",
    subtitle: "Neo-premium geométrica compacta",
    display: {
      semiBold: "Sora_600SemiBold",
      bold: "Sora_700Bold",
      extraBold: "Sora_800ExtraBold",
    },
    body: {
      regular: "DMSans_400Regular",
      medium: "DMSans_500Medium",
      semiBold: "DMSans_600SemiBold",
      bold: "DMSans_700Bold",
    },
  },
  sistema: {
    id: "sistema",
    code: "Base",
    label: "Padrão do Sistema",
    subtitle: "Comparação A/B com fonte nativa",
    display: {},
    body: {},
  },
};

export const FONT_PRESET_LIST: FontFamilySet[] = [
  FONT_PRESETS.fitfolio,
  FONT_PRESETS.strava,
  FONT_PRESETS.hevy,
  FONT_PRESETS.sora,
  FONT_PRESETS.sistema,
];

export const DEFAULT_FONT_PRESET: FontPresetId = "fitfolio";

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
    weight: "extraBold",
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.6,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  h1: {
    role: "display",
    weight: "bold",
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  h2: {
    role: "display",
    weight: "bold",
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  h3: {
    role: "display",
    weight: "semiBold",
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
    letterSpacing: 0.4,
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
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.3,
    tabular: true,
    scaleLimit: tokens.fontScaleLimits.heading,
  },
  timer: {
    role: "display",
    weight: "extraBold",
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: 0.5,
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

const WEIGHT_SLOT_TO_NATIVE: Record<WeightSlot, TextStyle["fontWeight"]> = {
  regular: "400",
  medium: "500",
  semiBold: "600",
  bold: "700",
  extraBold: "800",
};

const LEGACY_DISPLAY_FAMILIES = new Set([
  "BebasNeue_400Regular",
  "Outfit_600SemiBold",
  "Outfit_700Bold",
  "Outfit_800ExtraBold",
  "BarlowCondensed_600SemiBold",
  "BarlowCondensed_700Bold",
  "BarlowCondensed_800ExtraBold",
  "SpaceGrotesk_600SemiBold",
  "SpaceGrotesk_700Bold",
  "Sora_600SemiBold",
  "Sora_700Bold",
  "Sora_800ExtraBold",
]);

const LEGACY_BODY_WEIGHTS: Record<string, WeightSlot> = {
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

function pickFontFamily(preset: FontFamilySet, role: "display" | "body", slot: WeightSlot): string | undefined {
  if (preset.id === "sistema") return undefined;
  if (role === "display") {
    if (slot === "extraBold") return preset.display.extraBold ?? preset.display.bold ?? preset.body.bold;
    if (slot === "bold") return preset.display.bold ?? preset.display.semiBold ?? preset.body.bold;
    if (slot === "semiBold") return preset.display.semiBold ?? preset.display.bold ?? preset.body.semiBold;
    return preset.body[slot] ?? preset.body.regular;
  }
  if (slot === "extraBold") return preset.body.bold ?? preset.body.semiBold ?? preset.body.regular;
  return preset.body[slot] ?? preset.body.regular;
}

export function getFontScaleLimit(variant?: TypographyVariant, fixedScale?: boolean): number {
  if (fixedScale) return tokens.fontScaleLimits.fixed;
  if (variant) return TYPOGRAPHY_VARIANTS[variant].scaleLimit;
  return tokens.fontScaleLimits.heading;
}

export function resolveTypographyStyle(
  style: StyleProp<TextStyle>,
  presetId: FontPresetId,
  variant?: TypographyVariant,
  tabular?: boolean,
  tone?: TextTone
): TextStyle {
  const preset = FONT_PRESETS[presetId] ?? FONT_PRESETS[DEFAULT_FONT_PRESET];
  const spec = variant ? TYPOGRAPHY_VARIANTS[variant] : undefined;
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;

  const merged: TextStyle = {
    ...(spec
      ? {
          fontSize: spec.fontSize,
          lineHeight: spec.lineHeight,
          ...(spec.letterSpacing !== undefined ? { letterSpacing: spec.letterSpacing } : null),
          ...(spec.textTransform !== undefined ? { textTransform: spec.textTransform } : null),
        }
      : null),
    ...(tone ? { color: TONE_COLORS[tone] } : null),
    ...flat,
  };

  const callerFamily = merged.fontFamily;
  const callerWeightSlot = parseWeightSlot(merged.fontWeight);

  let role: "display" | "body" = spec?.role ?? "body";
  let weightSlot: WeightSlot = callerWeightSlot ?? spec?.weight ?? "regular";

  if (callerFamily) {
    if (LEGACY_DISPLAY_FAMILIES.has(callerFamily)) {
      role = "display";
      if (!callerWeightSlot) {
        weightSlot = callerFamily.includes("ExtraBold")
          ? "extraBold"
          : callerFamily.includes("SemiBold")
            ? "semiBold"
            : "bold";
      }
    } else if (LEGACY_BODY_WEIGHTS[callerFamily]) {
      role = "body";
      if (!callerWeightSlot) {
        weightSlot = LEGACY_BODY_WEIGHTS[callerFamily];
      }
    }
  } else if (!spec) {
    const size = merged.fontSize ?? 14;
    if (size >= 21 && (weightSlot === "bold" || weightSlot === "extraBold")) {
      role = "display";
    }
  }

  const resolvedFamily = pickFontFamily(preset, role, weightSlot);
  const fontPatch: TextStyle = resolvedFamily
    ? { fontFamily: resolvedFamily, fontWeight: undefined }
    : preset.id === "sistema"
      ? {
          fontFamily: undefined,
          ...(!merged.fontWeight && spec ? { fontWeight: WEIGHT_SLOT_TO_NATIVE[spec.weight] } : null),
        }
      : {};

  const shouldTabular = tabular === true || (tabular !== false && Boolean(spec?.tabular));
  const existingVariants = Array.isArray(merged.fontVariant) ? merged.fontVariant : [];
  const variantPatch: TextStyle =
    shouldTabular && !existingVariants.includes("tabular-nums")
      ? { fontVariant: [...existingVariants, "tabular-nums"] }
      : {};

  return {
    ...merged,
    ...fontPatch,
    ...variantPatch,
  };
}
