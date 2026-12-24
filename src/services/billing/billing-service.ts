import { PRODUCT_MAP, RC_API_KEY, planCodeToInternal } from "./billing-config";
import { supabase } from "../supabase";

function produtoCorresponde(identifier: unknown, rcProductId: string): boolean {
  if (typeof identifier !== "string") return false;
  return identifier === rcProductId || identifier.startsWith(`${rcProductId}:`);
}

export type PlanCode =
  | "personal_free"
  | "personal_pro"
  | "personal_elite"
  | "aluno_free"
  | "aluno_pro"
  | "personal_pro_anual"
  | "personal_pro_anual_oferta"
  | "personal_elite_anual"
  | "personal_elite_anual_oferta"
  | "aluno_pro_anual"
  | "aluno_pro_anual_oferta";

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
    if (__DEV__) console.log("[Billing] Sem chave RevenueCat, modo fallback ativo");
    return;
  }

  const mod = loadPurchasesModule();
  if (!mod) {
    if (__DEV__) console.log("[Billing] Modulo nativo indisponivel (Expo Go?), modo fallback");
    return;
  }

  try {
    Purchases = mod;
    Purchases.configure({ apiKey: RC_API_KEY });
    await Purchases.logIn(userId);
    billingReady = true;
    if (__DEV__) console.log("[Billing] RevenueCat inicializado para", userId);
  } catch (err) {
    if (__DEV__) console.log("[Billing] Erro ao inicializar RevenueCat:", err);
    Purchases = null;
    billingReady = false;
  }
}

export async function logoutBilling(): Promise<void> {
  if (!billingReady || !Purchases) return;
  try {
    await Purchases.logOut();
  } catch (err) {
    if (__DEV__) console.log("[Billing] Erro ao deslogar RevenueCat:", err);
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
    const ofertas = [offerings.all?.[mapping.offeringId], offerings.current, ...Object.values(offerings.all ?? {})].filter(Boolean);
    let pkg: any = null;
    for (const oferta of ofertas as any[]) {
      pkg = oferta.availablePackages?.find((p: any) => produtoCorresponde(p.product?.identifier, mapping.rcProductId)) ?? null;
      if (pkg) break;
    }

    if (!pkg) {
      return { ok: false, mensagem: "Este plano ainda não está disponível na loja. Tente novamente mais tarde." };
    }

    await Purchases.purchasePackage(pkg);
    return { ok: true, mensagem: "Assinatura ativada com sucesso!" };
  } catch (err: any) {
    if (err.userCancelled) {
      return { ok: false, canceled: true, mensagem: "Compra cancelada." };
    }
    if (__DEV__) console.log("[Billing] Erro na compra:", err);
    return { ok: false, mensagem: err.message || "Erro ao processar compra." };
  }
}

export async function comprarBoost7Dias(boostIncluso: boolean): Promise<BillingResult> {
  if (boostIncluso) return activateBoostViaRpc();

  if (billingReady && Purchases) {
    const mapping = PRODUCT_MAP.boost_7d;
    try {
      const offerings = await Purchases.getOfferings();
      const offering = offerings.all[mapping.offeringId] ?? offerings.current;
      if (!offering) {
        return { ok: false, mensagem: "Oferta do Boost não encontrada." };
      }
      const pkg = offering.availablePackages.find(
        (p: any) => produtoCorresponde(p.product?.identifier, mapping.rcProductId)
      );
      if (!pkg) {
        return { ok: false, mensagem: "Pacote Boost não disponível." };
      }
      await Purchases.purchasePackage(pkg);
      return { ok: true, mensagem: "Boost ativado! Seu perfil já está em destaque." };
    } catch (err: any) {
      if (err.userCancelled) {
        return { ok: false, canceled: true, mensagem: "Compra cancelada." };
      }
      if (__DEV__) console.log("[Billing] Erro no Boost:", err);
      return { ok: false, mensagem: err.message || "Erro ao ativar Boost." };
    }
  }

  return FALLBACK_RESULT;
}

export async function activateBoostViaRpc(): Promise<BillingResult> {
  try {
    const { data, error } = await supabase.rpc("activate_boost");
    if (error) {
      if (__DEV__) console.log("[Billing] Erro RPC activate_boost:", error.message);
      return { ok: false, mensagem: error.message || "Erro ao ativar Boost." };
    }
    if (!data?.ok) {
      return { ok: false, mensagem: data?.message || "Não foi possível ativar o Boost." };
    }
    const expiresAt = data.expires_at ? new Date(data.expires_at) : null;
    const expLabel = expiresAt
      ? `${expiresAt.getDate().toString().padStart(2, "0")}/${(expiresAt.getMonth() + 1).toString().padStart(2, "0")} às ${expiresAt.getHours().toString().padStart(2, "0")}:${expiresAt.getMinutes().toString().padStart(2, "0")}`
      : "";
    const restantes = data.boosts_restantes ?? 0;
    return {
      ok: true,
      mensagem: `Boost ativado até ${expLabel}. ${restantes > 0 ? `Ainda restam ${restantes} Boost(s) este mês.` : "Você usou todos os Boosts do mês."}`,
    };
  } catch (err: any) {
    if (__DEV__) console.log("[Billing] Erro inesperado no Boost:", err);
    return { ok: false, mensagem: "Erro inesperado ao ativar o Boost." };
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
    if (__DEV__) console.log("[Billing] Erro ao restaurar:", err);
    return { ok: false, mensagem: err.message || "Erro ao restaurar compras." };
  }
}
