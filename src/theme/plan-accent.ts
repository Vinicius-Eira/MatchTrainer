import { useMemo } from "react";
import { useEntitlements, type PlanTier } from "../contexts/entitlements-context";
import { useAlunoAccentStore, type AlunoAccentKey } from "../store/use-aluno-accent-store";

export type PlanAccentTier = PlanTier;
export type { AlunoAccentKey };

export interface PlanAccent {
  tier: PlanAccentTier;
  isElite: boolean;
  isCustomAlunoAccent: boolean;
  alunoAccentKey: AlunoAccentKey;
  canCustomizeAccent: boolean;
  primary: string;
  primaryStrong: string;
  soft: string;
  pressed: string;
  border: string;
  borderStrong: string;
  glow: string;
  gradient: readonly [string, string];
  onPrimary: string;
}

type AccentPalette = Omit<
  PlanAccent,
  "tier" | "isElite" | "isCustomAlunoAccent" | "alunoAccentKey" | "canCustomizeAccent"
>;

export interface AlunoAccentOption {
  key: AlunoAccentKey;
  label: string;
  shortLabel: string;
  hex: string;
  proOnly: boolean;
}

export const ALUNO_ACCENT_OPTIONS: AlunoAccentOption[] = [
  { key: "laranja", label: "Laranja MatchTrainer", shortLabel: "Laranja", hex: "#FF6B00", proOnly: false },
  { key: "dourado", label: "Dourado Pro", shortLabel: "Dourado", hex: "#F59E0B", proOnly: true },
  { key: "esmeralda", label: "Esmeralda", shortLabel: "Esmeralda", hex: "#10B981", proOnly: true },
  { key: "azul", label: "Azul Elétrico", shortLabel: "Azul", hex: "#38BDF8", proOnly: true },
];

const ORANGE_ACCENT: AccentPalette = {
  primary: "#FF6B00",
  primaryStrong: "#FF8533",
  soft: "rgba(255, 107, 0, 0.14)",
  pressed: "rgba(255, 107, 0, 0.22)",
  border: "rgba(255, 107, 0, 0.45)",
  borderStrong: "rgba(255, 107, 0, 0.72)",
  glow: "rgba(255, 107, 0, 0.35)",
  gradient: ["#FF8C00", "#FF6B00"],
  onPrimary: "#09090B",
};

const ALUNO_PALETTES: Record<AlunoAccentKey, AccentPalette> = {
  laranja: ORANGE_ACCENT,
  dourado: {
    primary: "#F59E0B",
    primaryStrong: "#FBBF24",
    soft: "rgba(245, 158, 11, 0.15)",
    pressed: "rgba(245, 158, 11, 0.23)",
    border: "rgba(245, 158, 11, 0.48)",
    borderStrong: "rgba(245, 158, 11, 0.75)",
    glow: "rgba(245, 158, 11, 0.36)",
    gradient: ["#FBBF24", "#F59E0B"],
    onPrimary: "#09090B",
  },
  esmeralda: {
    primary: "#10B981",
    primaryStrong: "#34D399",
    soft: "rgba(16, 185, 129, 0.14)",
    pressed: "rgba(16, 185, 129, 0.22)",
    border: "rgba(16, 185, 129, 0.46)",
    borderStrong: "rgba(16, 185, 129, 0.72)",
    glow: "rgba(16, 185, 129, 0.34)",
    gradient: ["#34D399", "#10B981"],
    onPrimary: "#09090B",
  },
  azul: {
    primary: "#38BDF8",
    primaryStrong: "#7DD3FC",
    soft: "rgba(56, 189, 248, 0.14)",
    pressed: "rgba(56, 189, 248, 0.22)",
    border: "rgba(56, 189, 248, 0.46)",
    borderStrong: "rgba(56, 189, 248, 0.74)",
    glow: "rgba(56, 189, 248, 0.36)",
    gradient: ["#7DD3FC", "#38BDF8"],
    onPrimary: "#09090B",
  },
};

const ELITE_ACCENT: AccentPalette = {
  primary: "#8B5CF6",
  primaryStrong: "#A855F7",
  soft: "rgba(139, 92, 246, 0.14)",
  pressed: "rgba(139, 92, 246, 0.22)",
  border: "rgba(168, 85, 247, 0.45)",
  borderStrong: "rgba(168, 85, 247, 0.75)",
  glow: "rgba(168, 85, 247, 0.38)",
  gradient: ["#A855F7", "#8B5CF6"],
  onPrimary: "#FFFFFF",
};

export function getPlanAccent(
  tier: PlanAccentTier,
  alunoAccentKey: AlunoAccentKey = "laranja"
): PlanAccent {
  const isElite = tier === "elite";
  if (isElite) {
    return {
      tier,
      isElite: true,
      isCustomAlunoAccent: false,
      alunoAccentKey: "laranja",
      canCustomizeAccent: false,
      ...ELITE_ACCENT,
    };
  }
  const palette = ALUNO_PALETTES[alunoAccentKey] ?? ORANGE_ACCENT;
  return {
    tier,
    isElite: false,
    isCustomAlunoAccent: alunoAccentKey !== "laranja",
    alunoAccentKey,
    canCustomizeAccent: false,
    ...palette,
  };
}

export function usePlanAccent(tierOverride?: PlanAccentTier): PlanAccent {
  const { role, planTier, isRealAdmin, simulatedPlan, unlockedByPersonalElite } = useEntitlements();
  const storedAlunoKey = useAlunoAccentStore((state) => state.accentKey);

  return useMemo(() => {
    const isPersonal = role === "personal";
    const isAluno = role === "aluno";
    const adminLivre = isRealAdmin && !simulatedPlan;
    const canCustomizeAccent =
      isAluno &&
      (planTier === "pro" || planTier === "elite" || unlockedByPersonalElite || adminLivre);

    if (tierOverride === "elite") {
      return {
        tier: "elite",
        isElite: true,
        isCustomAlunoAccent: false,
        alunoAccentKey: "laranja",
        canCustomizeAccent: false,
        ...ELITE_ACCENT,
      };
    }

    if (isPersonal) {
      const effectiveTier: PlanAccentTier = tierOverride ?? planTier ?? "free";
      const isElite = effectiveTier === "elite";
      return {
        tier: effectiveTier,
        isElite,
        isCustomAlunoAccent: false,
        alunoAccentKey: "laranja",
        canCustomizeAccent: false,
        ...(isElite ? ELITE_ACCENT : ORANGE_ACCENT),
      };
    }

    if (tierOverride === "free") {
      return {
        tier: "free",
        isElite: false,
        isCustomAlunoAccent: false,
        alunoAccentKey: "laranja",
        canCustomizeAccent,
        ...ORANGE_ACCENT,
      };
    }

    const effectiveKey: AlunoAccentKey = canCustomizeAccent ? storedAlunoKey : "laranja";
    const effectiveTier: PlanAccentTier = tierOverride ?? planTier ?? "free";
    const palette = ALUNO_PALETTES[effectiveKey] ?? ORANGE_ACCENT;

    return {
      tier: effectiveTier,
      isElite: false,
      isCustomAlunoAccent: canCustomizeAccent,
      alunoAccentKey: effectiveKey,
      canCustomizeAccent,
      ...palette,
    };
  }, [role, planTier, isRealAdmin, simulatedPlan, unlockedByPersonalElite, storedAlunoKey, tierOverride]);
}
