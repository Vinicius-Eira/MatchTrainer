import { Platform } from "react-native";
import { PRODUCT_MAP, RC_API_KEY, planCodeToInternal } from "./billing-config";

export type PlanCode =
  | "personal_free"
  | "personal_pro"
  | "personal_elite"
  | "aluno_free"
  | "aluno_pro";

export interface BillingResult {
  ok: boolean;
  canceled?: boolean;
  fallback?: boolean;
  mensagem?: string;
}

let Purchases: any = null;
let billingReady = false;

function loadPurchasesModule(): any {
  try {
    return require("react-native-purchases").default;
  } catch {
    return null;
  }
}

const FALLBACK_RESULT: BillingResult = {
  ok: false,
  fallback: true,
  mensagem:
    "Configure as chaves do RevenueCat e gere um build nativo para concluir compras reais.",
};

export async function initBilling(userId: string): Promise<void> {
  if (billingReady) return;
  if (!RC_API_KEY) {
    console.log("[Billing] Sem chave RevenueCat, modo fallback ativo");
    return;
  }

  const mod = loadPurchasesModule();
  if (!mod) {
    console.log("[Billing] Modulo nativo indisponivel (Expo Go?), modo fallback");
    return;
  }

  try {
    Purchases = mod;
    Purchases.configure({ apiKey: RC_API_KEY });
    await Purchases.logIn(userId);
    billingReady = true;
    console.log("[Billing] RevenueCat inicializado para", userId);
  } catch (err) {
    console.log("[Billing] Erro ao inicializar RevenueCat:", err);
    Purchases = null;
    billingReady = false;
  }
}

export async function logoutBilling(): Promise<void> {
  if (!billingReady || !Purchases) return;
  try {
    await Purchases.logOut();
  } catch (err) {
    console.log("[Billing] Erro ao deslogar RevenueCat:", err);
  } finally {
    billingReady = false;
  }
}

export async function comprarPlano(planCode: PlanCode): Promise<BillingResult> {
  if (!billingReady || !Purchases) return FALLBACK_RESULT;

  const internal = planCodeToInternal(planCode);
  if (!internal) {
    return { ok: false, mensagem: "Plano gratuito não requer compra." };
  }

  const mapping = PRODUCT_MAP[internal];

  try {
    const offerings = await Purchases.getOfferings();
    const offering = offerings.current ?? offerings.all[mapping.offeringId];
    if (!offering) {
      return { ok: false, mensagem: "Oferta não encontrada. Tente novamente." };
    }

    const pkg = offering.availablePackages.find(
      (p: any) => p.product.identifier === mapping.rcProductId
    ) ?? offering.availablePackages[0];

    if (!pkg) {
      return { ok: false, mensagem: "Pacote não disponível. Tente novamente." };
    }

    await Purchases.purchasePackage(pkg);
    return { ok: true, mensagem: "Assinatura ativada com sucesso!" };
  } catch (err: any) {
    if (err.userCancelled) {
      return { ok: false, canceled: true, mensagem: "Compra cancelada." };
    }
    console.log("[Billing] Erro na compra:", err);
    return { ok: false, mensagem: err.message || "Erro ao processar compra." };
  }
}

export async function comprarBoost7Dias(): Promise<BillingResult> {
  if (!billingReady || !Purchases) return FALLBACK_RESULT;

  const mapping = PRODUCT_MAP.boost_7d;

  try {
    const offerings = await Purchases.getOfferings();
    const offering = offerings.all[mapping.offeringId] ?? offerings.current;
    if (!offering) {
      return { ok: false, mensagem: "Oferta do Boost não encontrada." };
    }

    const pkg = offering.availablePackages.find(
      (p: any) => p.product.identifier === mapping.rcProductId
    ) ?? offering.availablePackages[0];

    if (!pkg) {
      return { ok: false, mensagem: "Pacote Boost não disponível." };
    }

    await Purchases.purchasePackage(pkg);
    return { ok: true, mensagem: "Boost ativado! Seu perfil já está em destaque." };
  } catch (err: any) {
    if (err.userCancelled) {
      return { ok: false, canceled: true, mensagem: "Compra cancelada." };
    }
    console.log("[Billing] Erro no Boost:", err);
    return { ok: false, mensagem: err.message || "Erro ao ativar Boost." };
  }
}

export async function restaurarCompras(): Promise<BillingResult> {
  if (!billingReady || !Purchases) return FALLBACK_RESULT;

  try {
    const customerInfo = await Purchases.restorePurchases();
    const hasActive = Object.keys(customerInfo.entitlements.active).length > 0;
    return {
      ok: hasActive,
      mensagem: hasActive
        ? "Compras restauradas com sucesso!"
        : "Nenhuma compra anterior encontrada nesta conta.",
    };
  } catch (err: any) {
    console.log("[Billing] Erro ao restaurar:", err);
    return { ok: false, mensagem: err.message || "Erro ao restaurar compras." };
  }
}
