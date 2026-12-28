import { create } from "zustand";

interface TabBarStoreState {
  accessoryHeight: number;
  setAccessoryHeight: (height: number) => void;
}

export const useTabBarStore = create<TabBarStoreState>((set) => ({
  accessoryHeight: 0,
  setAccessoryHeight: (height) =>
    set((prev) => {
      const normalized = Math.max(0, Math.round(height));
      return prev.accessoryHeight === normalized ? prev : { accessoryHeight: normalized };
    }),
}));
