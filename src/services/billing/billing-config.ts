import { Platform } from "react-native";

export const RC_API_KEY =
  Platform.OS === "ios"
    ? (process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? "")
    : (process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? "");

export type InternalPlanCode =
  | "personal_pro"
  | "personal_elite"
  | "aluno_pro"
  | "boost_7d";

export interface ProductMapping {
  rcProductId: string;
  rcEntitlement: string;
  offeringId: string;
  packageId: string;
}

export const PRODUCT_MAP: Record<InternalPlanCode, ProductMapping> = {
  personal_pro: {
    rcProductId: "rc_personal_pro_mensal",
    rcEntitlement: "personal_pro",
    offeringId: "default",
    packageId: "$rc_monthly",
  },
  personal_elite: {
    rcProductId: "rc_personal_elite_mensal",
    rcEntitlement: "personal_elite",
    offeringId: "default",
    packageId: "$rc_monthly",
  },
  aluno_pro: {
    rcProductId: "rc_aluno_pro_mensal",
    rcEntitlement: "aluno_pro",
    offeringId: "default",
    packageId: "$rc_monthly",
  },
  boost_7d: {
    rcProductId: "rc_boost_7_dias",
    rcEntitlement: "boost",
    offeringId: "boost",
    packageId: "$rc_lifetime",
  },
};

export function planCodeToInternal(planCode: string): InternalPlanCode | null {
  if (planCode === "personal_pro" || planCode === "personal_elite" || planCode === "aluno_pro") {
    return planCode;
  }
  return null;
}
