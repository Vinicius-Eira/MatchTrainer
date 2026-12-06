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
 * Hoje a fonte é um UUID aleatório persistido no AsyncStorage (nativo) ou no
 * localStorage (web), sem dependência nativa nova. Quando houver build nativo,
 * basta colocar SecureStore / androidId / idForVendor no início de FONTES_IDENTIFICADOR:
 * a primeira fonte que responder vence e as demais não são consultadas.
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

/** Ordem de preferência. Build nativo: inserir fontes mais estáveis antes da semente local. */
const FONTES_IDENTIFICADOR: FonteIdentificadorAparelho[] = [fonteSementeLocal];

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
