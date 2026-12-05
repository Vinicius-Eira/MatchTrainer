import { Platform } from "react-native";

export const RC_API_KEY =
  Platform.OS === "ios"
    ? (process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? "")
    : (process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? "");

export type InternalPlanCode =
  | "personal_pro"
  | "personal_pro_anual_oferta"
  | "personal_elite"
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
    offeringId: "default",
    packageId: "$rc_monthly",
  },
  // Downsell de boas-vindas (48h): Personal Pro anual R$ 238,80. Produto precisa existir
  // na App Store Connect, no Google Play e no RevenueCat com este identificador.
  personal_pro_anual_oferta: {
    rcProductId: "rc_personal_pro_anual_oferta",
    rcEntitlement: "personal_pro",
    offeringId: "default",
    packageId: "$rc_annual",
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
  // Aluno Pro anual R$ 149,90 (paywall do aluno autônomo)
  aluno_pro_anual: {
    rcProductId: "rc_aluno_pro_anual",
    rcEntitlement: "aluno_pro",
    offeringId: "default",
    packageId: "$rc_annual",
  },
  // Downsell do aluno: Aluno Pro anual R$ 99,90
  aluno_pro_anual_oferta: {
    rcProductId: "rc_aluno_pro_anual_oferta",
    rcEntitlement: "aluno_pro",
    offeringId: "default",
    packageId: "$rc_annual",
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
    planCode === "personal_pro_anual_oferta" ||
    planCode === "personal_elite" ||
    planCode === "aluno_pro" ||
    planCode === "aluno_pro_anual" ||
    planCode === "aluno_pro_anual_oferta"
  ) {
    return planCode;
  }
  return null;
}
