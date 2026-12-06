import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { supabase } from "../supabase";

/**
 * Anti-abuso do bônus gratuito (trial e créditos IA do Free): identifica o aparelho
 * sem coletar dado pessoal.
 *
 * O app só envia um SHA-256 (hex) de um identificador de instalação. O servidor
 * (RPC `registrar_dispositivo`) ainda aplica HMAC com pepper secreto antes de gravar,
 * e libera bônus para no máximo 2 contas por aparelho.
 *
 * Fontes, da mais estável para a menos estável (a primeira que responder vence):
 *   Android: androidId (expo-application) -> sobrevive à desinstalação (muda só com
 *            reset de fábrica ou outra chave de assinatura)
 *   iOS:     semente no Keychain (expo-secure-store) -> sobrevive à desinstalação;
 *            idForVendor como reserva
 *   Todos:   semente no AsyncStorage (nativo) / localStorage (web) como último recurso
 *
 * Os módulos nativos são carregados sob demanda (require dentro de try/catch): um dev
 * client antigo, sem esses módulos compilados, cai na semente local em vez de travar.
 */

export interface FonteIdentificadorAparelho {
  nome: string;
  obter: () => Promise<string | null>;
}

const CHAVE_SEMENTE = "mt.device_seed.v1";
const PREFIXO_HASH = "matchtrainer:device:v1:";

function lerWeb(chave: string): string | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage.getItem(chave) : null;
  } catch {
    return null;
  }
}

function gravarWeb(chave: string, valor: string): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) window.localStorage.setItem(chave, valor);
  } catch {
    // Navegação privada ou storage cheio: segue sem persistir (gera nova semente na próxima sessão)
  }
}

/** Semente de instalação: UUID aleatório criado uma única vez e reaproveitado depois. */
export const fonteSementeLocal: FonteIdentificadorAparelho = {
  nome: Platform.OS === "web" ? "localStorage" : "asyncStorage",
  obter: async () => {
    const existente = Platform.OS === "web" ? lerWeb(CHAVE_SEMENTE) : await AsyncStorage.getItem(CHAVE_SEMENTE);
    if (existente) return existente;

    const nova = Crypto.randomUUID();
    if (Platform.OS === "web") gravarWeb(CHAVE_SEMENTE, nova);
    else await AsyncStorage.setItem(CHAVE_SEMENTE, nova);
    return nova;
  },
};

type ModuloSecureStore = typeof import("expo-secure-store");
type ModuloApplication = typeof import("expo-application");

function carregarSecureStore(): ModuloSecureStore | null {
  if (Platform.OS === "web") return null;
  try {
    return require("expo-secure-store") as ModuloSecureStore;
  } catch {
    return null;
  }
}

function carregarApplication(): ModuloApplication | null {
  if (Platform.OS === "web") return null;
  try {
    return require("expo-application") as ModuloApplication;
  } catch {
    return null;
  }
}

/** Android: ANDROID_ID (por app + usuário do aparelho), estável entre reinstalações. */
export const fonteAndroidId: FonteIdentificadorAparelho = {
  nome: "androidId",
  obter: async () => {
    if (Platform.OS !== "android") return null;
    const id = carregarApplication()?.getAndroidId();
    return id && id.length >= 8 ? id : null;
  },
};

/** iOS/Android: semente no Keychain (iOS mantém após desinstalar) / Keystore (Android). */
export const fonteSecureStore: FonteIdentificadorAparelho = {
  nome: "secureStore",
  obter: async () => {
    const SecureStore = carregarSecureStore();
    if (!SecureStore || !(await SecureStore.isAvailableAsync())) return null;
    const opcoes = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

    const existente = await SecureStore.getItemAsync(CHAVE_SEMENTE, opcoes);
    if (existente) return existente;

    const nova = Crypto.randomUUID();
    await SecureStore.setItemAsync(CHAVE_SEMENTE, nova, opcoes);
    return nova;
  },
};

/** iOS: identificador do fornecedor (reseta se todos os apps do fornecedor forem removidos). */
export const fonteIdForVendor: FonteIdentificadorAparelho = {
  nome: "idForVendor",
  obter: async () => {
    if (Platform.OS !== "ios") return null;
    return (await carregarApplication()?.getIosIdForVendorAsync()) ?? null;
  },
};

/** Ordem de preferência por plataforma (a primeira fonte que responder vence). */
const FONTES_IDENTIFICADOR: FonteIdentificadorAparelho[] =
  Platform.OS === "android"
    ? [fonteAndroidId, fonteSecureStore, fonteSementeLocal]
    : Platform.OS === "ios"
      ? [fonteSecureStore, fonteIdForVendor, fonteSementeLocal]
      : [fonteSementeLocal];

let hashEmCache: string | null = null;

/** SHA-256 (hex, 64 caracteres) do identificador do aparelho. null se nenhuma fonte responder. */
export async function obterDeviceHash(): Promise<string | null> {
  if (hashEmCache) return hashEmCache;

  for (const fonte of FONTES_IDENTIFICADOR) {
    try {
      const bruto = await fonte.obter();
      if (!bruto) continue;
      hashEmCache = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        `${PREFIXO_HASH}${fonte.nome}:${bruto}`
      );
      return hashEmCache;
    } catch (erro) {
      console.log(`[dispositivo] fonte ${fonte.nome} falhou:`, erro);
    }
  }
  return null;
}

export interface ResultadoRegistroDispositivo {
  ok: boolean;
  bonusGratuitoBloqueado: boolean;
}

/** Usuários já registrados nesta execução do app: evita uma RPC por refresh de entitlements. */
const registradosNaSessao = new Set<string>();

/**
 * Registra o aparelho da conta logada no servidor. Idempotente e tolerante a falha:
 * nunca lança erro e nunca bloqueia o fluxo do app (a decisão de bloqueio é do servidor).
 */
export async function registrarDispositivo(userId: string): Promise<ResultadoRegistroDispositivo> {
  if (!userId) return { ok: false, bonusGratuitoBloqueado: false };
  if (registradosNaSessao.has(userId)) return { ok: true, bonusGratuitoBloqueado: false };

  try {
    const deviceHash = await obterDeviceHash();
    if (!deviceHash) return { ok: false, bonusGratuitoBloqueado: false };

    const { data, error } = await supabase.rpc("registrar_dispositivo", { p_device_hash: deviceHash });
    if (error || !data?.ok) {
      console.log("[dispositivo] registro recusado:", error?.message || data?.erro);
      return { ok: false, bonusGratuitoBloqueado: false };
    }

    registradosNaSessao.add(userId);
    return { ok: true, bonusGratuitoBloqueado: Boolean(data.bonus_gratuito_bloqueado) };
  } catch (erro) {
    console.log("[dispositivo] erro inesperado:", erro);
    return { ok: false, bonusGratuitoBloqueado: false };
  }
}
