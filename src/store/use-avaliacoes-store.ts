import { create } from "zustand";

export interface ResumoNotaPersonal {
  media: number;
  total: number;
}

interface AvaliacoesState {
  resumos: Record<string, ResumoNotaPersonal>;
  setResumo: (personalId: string, media: number, total: number) => void;
}

export const useAvaliacoesStore = create<AvaliacoesState>()((set) => ({
  resumos: {},
  setResumo: (personalId, media, total) =>
    set((state) => ({
      resumos: { ...state.resumos, [personalId]: { media, total } },
    })),
}));

export function useResumoNotaPersonal(
  personalId: string | null | undefined,
  fallbackMedia: number,
  fallbackTotal: number
): ResumoNotaPersonal {
  const resumo = useAvaliacoesStore((state) => (personalId ? state.resumos[personalId] : undefined));
  return resumo ?? { media: Number(fallbackMedia || 0), total: Number(fallbackTotal || 0) };
}
