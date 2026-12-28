export const tokens = {
  surfaces: {
    canvas: "#050505",
    surface1: "#0C0C11",
    surface2: "#13131B",
    surface3: "#1B1B26",
    overlay: "rgba(0, 0, 0, 0.80)",
    glass: "rgba(14, 14, 18, 0.90)",
  },
  borders: {
    subtle: "rgba(255, 255, 255, 0.07)",
    default: "rgba(255, 255, 255, 0.12)",
    strong: "rgba(255, 255, 255, 0.20)",
    accent: "rgba(255, 107, 0, 0.45)",
  },
  brand: {
    primary: "#FF6B00",
    primaryHover: "#FF8533",
    primarySoft: "rgba(255, 107, 0, 0.14)",
    primaryPressed: "rgba(255, 107, 0, 0.22)",
    primaryBorder: "rgba(255, 107, 0, 0.50)",
    onPrimary: "#09090B",
    onPrimaryLight: "#FFFFFF",
  },
  semantic: {
    pr: {
      color: "#FFB020",
      soft: "rgba(255, 176, 32, 0.16)",
      border: "rgba(255, 176, 32, 0.50)",
      text: "#FFD166",
    },
    sucesso: {
      color: "#00E676",
      soft: "rgba(0, 230, 118, 0.14)",
      border: "rgba(0, 230, 118, 0.45)",
      text: "#4ADE80",
    },
    aviso: {
      color: "#F59E0B",
      soft: "rgba(245, 158, 11, 0.15)",
      border: "rgba(245, 158, 11, 0.48)",
      text: "#FBBF24",
    },
    destrutivo: {
      color: "#FF3B30",
      soft: "rgba(255, 59, 48, 0.13)",
      border: "rgba(255, 59, 48, 0.48)",
      text: "#FF453A",
    },
    info: {
      color: "#38BDF8",
      soft: "rgba(56, 189, 248, 0.14)",
      border: "rgba(56, 189, 248, 0.44)",
      text: "#7DD3FC",
    },
    elite: {
      color: "#8B5CF6",
      soft: "rgba(139, 92, 246, 0.18)",
      border: "rgba(167, 139, 250, 0.52)",
      text: "#C4B5FD",
    },
  },
  text: {
    primary: "#FFFFFF",
    body: "#E4E4E7",
    secondary: "#A1A1AA",
    muted: "#71717A",
    disabled: "#52525B",
  },
  spacing: {
    xxs: 4,
    xs: 6,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  radius: {
    xs: 6,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    pill: 999,
  },
  touchTarget: {
    min: 44,
    critical: 48,
  },
  fontScaleLimits: {
    body: 1.2,
    table: 1.2,
    heading: 1.12,
    button: 1.12,
    badge: 1.08,
    tabBar: 1.05,
    fixed: 1,
  },
} as const;

export type SurfaceLevel = 1 | 2 | 3;
export type SemanticTone = keyof typeof tokens.semantic;
export type TextTone = "primary" | "body" | "secondary" | "muted" | "accent" | "pr" | "sucesso" | "aviso" | "destrutivo";
