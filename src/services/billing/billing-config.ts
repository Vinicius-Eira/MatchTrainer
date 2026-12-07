import { Platform } from "react-native";

export const RC_API_KEY =
  Platform.OS === "ios"
    ? (process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? "")
    : (process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? "");

export type InternalPlanCode =
  | "personal_pro"
  | "personal_pro_anual"
  | "personal_pro_anual_oferta"
  | "personal_elite"
  | "personal_elite_anual"
  | "personal_elite_anual_oferta"
  | "aluno_pro"
  | "aluno_pro_anual"
  | "aluno_pro_anual_oferta"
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
    offeringId: "personal_pro",
    packageId: "$rc_monthly",
  },
  personal_pro_anual: {
    rcProductId: "rc_personal_pro_anual",
    rcEntitlement: "personal_pro",
    offeringId: "personal_pro",
    packageId: "$rc_annual",
  },
  personal_pro_anual_oferta: {
    rcProductId: "rc_personal_pro_anual_oferta",
    rcEntitlement: "personal_pro",
    offeringId: "downsell_48h",
    packageId: "personal_pro_anual_oferta",
  },
  personal_elite: {
    rcProductId: "rc_personal_elite_mensal",
    rcEntitlement: "personal_elite",
    offeringId: "personal_elite",
    packageId: "$rc_monthly",
  },
  personal_elite_anual: {
    rcProductId: "rc_personal_elite_anual",
    rcEntitlement: "personal_elite",
    offeringId: "personal_elite",
    packageId: "$rc_annual",
  },
  personal_elite_anual_oferta: {
    rcProductId: "rc_personal_elite_anual_oferta",
    rcEntitlement: "personal_elite",
    offeringId: "downsell_48h",
    packageId: "personal_elite_anual_oferta",
  },
  aluno_pro: {
    rcProductId: "rc_aluno_pro_mensal",
    rcEntitlement: "aluno_pro",
    offeringId: "aluno_pro",
    packageId: "$rc_monthly",
  },
  aluno_pro_anual: {
    rcProductId: "rc_aluno_pro_anual",
    rcEntitlement: "aluno_pro",
    offeringId: "aluno_pro",
    packageId: "$rc_annual",
  },
  aluno_pro_anual_oferta: {
    rcProductId: "rc_aluno_pro_anual_oferta",
    rcEntitlement: "aluno_pro",
    offeringId: "downsell_48h",
    packageId: "aluno_pro_anual_oferta",
  },
  boost_7d: {
    rcProductId: "rc_boost_7_dias",
    rcEntitlement: "boost",
    offeringId: "boost",
    packageId: "$rc_lifetime",
  },
};

export function planCodeToInternal(planCode: string): InternalPlanCode | null {
  if (
    planCode === "personal_pro" ||
    planCode === "personal_pro_anual" ||
    planCode === "personal_pro_anual_oferta" ||
    planCode === "personal_elite" ||
    planCode === "personal_elite_anual" ||
    planCode === "personal_elite_anual_oferta" ||
    planCode === "aluno_pro" ||
    planCode === "aluno_pro_anual" ||
    planCode === "aluno_pro_anual_oferta"
  ) {
    return planCode;
  }
  return null;
}
