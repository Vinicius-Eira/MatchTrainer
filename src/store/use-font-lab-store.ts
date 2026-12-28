import { create } from "zustand";
import { DEFAULT_FONT_PRESET, type FontPresetId } from "../theme/typography";

interface FontLabState {
  presetId: FontPresetId;
  setPresetId: (presetId: FontPresetId) => void;
  resetPreset: () => void;
}

export const useFontLabStore = create<FontLabState>((set) => ({
  presetId: DEFAULT_FONT_PRESET,
  setPresetId: (presetId) => set({ presetId }),
  resetPreset: () => set({ presetId: DEFAULT_FONT_PRESET }),
}));
