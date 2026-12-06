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

// Estrutura no RevenueCat (uma offering por plano, para não repetir $rc_monthly/$rc_annual,
// que só pode existir 1 vez por offering):
//   personal_pro   ($rc_monthly, $rc_annual)   personal_elite ($rc_monthly, $rc_annual)
//   aluno_pro      ($rc_monthly, $rc_annual)   boost          ($rc_lifetime)
//   downsell_48h   (pacotes custom: personal_pro_anual_oferta, personal_elite_anual_oferta,
//                   aluno_pro_anual_oferta)
// A compra procura o produto EXATO (rcProductId) primeiro na offering indicada e depois em
// todas as outras: a estrutura evita conflito na loja, mas nunca muda o produto cobrado.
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
  // Personal Pro anual R$ 299,90 (R$ 24,99/mês, 37% OFF sobre 12 × R$ 39,90)
  personal_pro_anual: {
    rcProductId: "rc_personal_pro_anual",
    rcEntitlement: "personal_pro",
    offeringId: "personal_pro",
    packageId: "$rc_annual",
  },
  // Downsell de boas-vindas (48h): Personal Pro anual R$ 199,90 (R$ 16,66/mês). Produto precisa
  // existir na App Store Connect, no Google Play e no RevenueCat com este identificador.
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
  // Personal Elite anual R$ 399,90 (R$ 33,32/mês, 58% OFF sobre 12 × R$ 79,90)
  personal_elite_anual: {
    rcProductId: "rc_personal_elite_anual",
    rcEntitlement: "personal_elite",
    offeringId: "personal_elite",
    packageId: "$rc_annual",
  },
  // Downsell de boas-vindas (48h): Personal Elite anual R$ 299,90 (R$ 24,99/mês)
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
  // Aluno Pro anual R$ 99,90 (R$ 8,32/mês, paywall do aluno autônomo)
  aluno_pro_anual: {
    rcProductId: "rc_aluno_pro_anual",
    rcEntitlement: "aluno_pro",
    offeringId: "aluno_pro",
    packageId: "$rc_annual",
  },
  // Downsell do aluno (48h): Aluno Pro anual R$ 59,90 (R$ 4,99/mês)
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
