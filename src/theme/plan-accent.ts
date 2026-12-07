import { useMemo } from "react";
import { useEntitlements, type PlanTier } from "../contexts/entitlements-context";

export type PlanAccentTier = PlanTier;

export interface PlanAccent {
  tier: PlanAccentTier;
  isElite: boolean;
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

const ORANGE_ACCENT: Omit<PlanAccent, "tier" | "isElite"> = {
  primary: "#FF6B00",
  primaryStrong: "#FF8533",
  soft: "rgba(255, 107, 0, 0.12)",
  pressed: "rgba(255, 107, 0, 0.18)",
  border: "rgba(255, 107, 0, 0.42)",
  borderStrong: "rgba(255, 107, 0, 0.7)",
  glow: "rgba(255, 107, 0, 0.35)",
  gradient: ["#FF8C00", "#FF6B00"],
  onPrimary: "#FFFFFF",
};

const ELITE_ACCENT: Omit<PlanAccent, "tier" | "isElite"> = {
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

export function getPlanAccent(tier: PlanAccentTier): PlanAccent {
  const isElite = tier === "elite";
  return { tier, isElite, ...(isElite ? ELITE_ACCENT : ORANGE_ACCENT) };
}

export function usePlanAccent(tierOverride?: PlanAccentTier): PlanAccent {
  const { planTier } = useEntitlements();
  const tier: PlanAccentTier = tierOverride ?? planTier ?? "free";
  return useMemo(() => getPlanAccent(tier), [tier]);
}
