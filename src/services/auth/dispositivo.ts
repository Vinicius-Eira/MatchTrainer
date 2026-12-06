import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { supabase } from "../supabase";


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
  }
}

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

export const fonteAndroidId: FonteIdentificadorAparelho = {
  nome: "androidId",
  obter: async () => {
    if (Platform.OS !== "android") return null;
    const id = carregarApplication()?.getAndroidId();
    return id && id.length >= 8 ? id : null;
  },
};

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

export const fonteIdForVendor: FonteIdentificadorAparelho = {
  nome: "idForVendor",
  obter: async () => {
    if (Platform.OS !== "ios") return null;
    return (await carregarApplication()?.getIosIdForVendorAsync()) ?? null;
  },
};

const FONTES_IDENTIFICADOR: FonteIdentificadorAparelho[] =
  Platform.OS === "android"
    ? [fonteAndroidId, fonteSecureStore, fonteSementeLocal]
    : Platform.OS === "ios"
      ? [fonteSecureStore, fonteIdForVendor, fonteSementeLocal]
      : [fonteSementeLocal];

let hashEmCache: string | null = null;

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

const registradosNaSessao = new Set<string>();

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
