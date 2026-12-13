import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

export const ELITE_APP_ICON_NAME = "Elite";

export type AppIconVariant = "default" | "elite";

export interface AppIconChangeResult {
  ok: boolean;
  supported: boolean;
  activeIcon: AppIconVariant;
  reason?: "unsupported" | "error";
}

interface AlternateAppIconsNativeModule {
  supportsAlternateIcons?: boolean;
  setAlternateAppIcon: (name: string | null) => Promise<string | null>;
  getAppIconName: () => string | null;
  resetAppIcon?: () => Promise<void>;
}

const STORAGE_KEY = "@matchtrainer:app_icon_variant";

let cachedModule: AlternateAppIconsNativeModule | null | undefined;

function isExpoGoRuntime(): boolean {
  try {
    return (
      Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
      Constants.appOwnership === "expo"
    );
  } catch {
    return false;
  }
}

function getNativeModule(): AlternateAppIconsNativeModule | null {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return null;
  if (isExpoGoRuntime()) return null;
  if (cachedModule !== undefined) return cachedModule;
  try {
    const mod = require("expo-alternate-app-icons") as AlternateAppIconsNativeModule;
    if (mod && typeof mod.setAlternateAppIcon === "function" && typeof mod.getAppIconName === "function") {
      cachedModule = mod;
      return cachedModule;
    }
    cachedModule = null;
    return null;
  } catch {
    cachedModule = null;
    return null;
  }
}

export function isAlternateAppIconSupported(): boolean {
  const mod = getNativeModule();
  if (!mod) return false;
  try {
    return Boolean(mod.supportsAlternateIcons);
  } catch {
    return false;
  }
}

export async function getActiveAppIcon(): Promise<AppIconVariant> {
  const mod = getNativeModule();
  if (mod) {
    try {
      const current = mod.getAppIconName();
      if (current === ELITE_APP_ICON_NAME) {
        return "elite";
      }
      return "default";
    } catch {}
  }
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    return saved === "elite" ? "elite" : "default";
  } catch {
    return "default";
  }
}

export async function setEliteAppIcon(enabled: boolean): Promise<AppIconChangeResult> {
  const mod = getNativeModule();
  if (!mod || !isAlternateAppIconSupported()) {
    return {
      ok: false,
      supported: false,
      activeIcon: "default",
      reason: "unsupported",
    };
  }

  const target: AppIconVariant = enabled ? "elite" : "default";

  try {
    const current = await getActiveAppIcon();
    if (current === target) {
      await AsyncStorage.setItem(STORAGE_KEY, target).catch(() => {});
      return { ok: true, supported: true, activeIcon: target };
    }

    if (enabled) {
      await mod.setAlternateAppIcon(ELITE_APP_ICON_NAME);
      await AsyncStorage.setItem(STORAGE_KEY, "elite").catch(() => {});
      return { ok: true, supported: true, activeIcon: "elite" };
    }

    if (typeof mod.resetAppIcon === "function") {
      await mod.resetAppIcon();
    } else {
      await mod.setAlternateAppIcon(null);
    }
    await AsyncStorage.setItem(STORAGE_KEY, "default").catch(() => {});
    return { ok: true, supported: true, activeIcon: "default" };
  } catch {
    const current = await getActiveAppIcon();
    return { ok: false, supported: true, activeIcon: current, reason: "error" };
  }
}

export async function syncAppIconWithPlan(isPersonalElite: boolean): Promise<void> {
  if (isPersonalElite) return;

  try {
    const current = await getActiveAppIcon();
    if (current !== "elite") return;

    const mod = getNativeModule();
    if (mod && isAlternateAppIconSupported()) {
      if (typeof mod.resetAppIcon === "function") {
        await mod.resetAppIcon();
      } else {
        await mod.setAlternateAppIcon(null);
      }
    }
    await AsyncStorage.setItem(STORAGE_KEY, "default").catch(() => {});
  } catch {}
}
