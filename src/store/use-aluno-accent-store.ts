import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

export type AlunoAccentKey = "laranja" | "dourado" | "esmeralda" | "azul";

const STORAGE_KEY = "@matchtrainer:aluno-accent";
const VALID_KEYS = new Set<AlunoAccentKey>(["laranja", "dourado", "esmeralda", "azul"]);

interface AlunoAccentState {
  accentKey: AlunoAccentKey;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setAccentKey: (key: AlunoAccentKey) => Promise<void>;
  resetAccent: () => Promise<void>;
}

export const useAlunoAccentStore = create<AlunoAccentState>((set, get) => ({
  accentKey: "laranja",
  hydrated: false,
  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved && VALID_KEYS.has(saved as AlunoAccentKey)) {
        set({ accentKey: saved as AlunoAccentKey, hydrated: true });
        return;
      }
    } catch {}
    set({ hydrated: true });
  },
  setAccentKey: async (key) => {
    const safeKey: AlunoAccentKey = VALID_KEYS.has(key) ? key : "laranja";
    set({ accentKey: safeKey, hydrated: true });
    try {
      await AsyncStorage.setItem(STORAGE_KEY, safeKey);
    } catch {}
  },
  resetAccent: async () => {
    set({ accentKey: "laranja", hydrated: true });
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {}
  },
}));
