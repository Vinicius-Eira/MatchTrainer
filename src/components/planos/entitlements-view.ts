import { useEntitlements } from "../../contexts/entitlements-context";

export function useEntitlementsView() {
  const ent = useEntitlements();

  const isPaidPlan =
    ent.planTier === "pro" ||
    ent.planTier === "elite" ||
    ent.planState === "pro" ||
    ent.planState === "elite";

  return {
    ...ent,
    isPaidPlan,
    trialDaysSafe: ent.trialDaysRemaining ?? 0,
  };
}
