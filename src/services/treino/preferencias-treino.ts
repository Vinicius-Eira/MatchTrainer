import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface PreferenciasTreinoState {
  manterTelaAcesa: boolean;
  descansoPorExercicio: Record<string, number>;
  definirManterTelaAcesa: (valor: boolean) => void;
  salvarDescansoPadrao: (chave: string, segundos: number) => void;
}

export const usePreferenciasTreino = create<PreferenciasTreinoState>()(
  persist(
    (set) => ({
      manterTelaAcesa: true,
      descansoPorExercicio: {},
      definirManterTelaAcesa: (valor) => set({ manterTelaAcesa: valor }),
      salvarDescansoPadrao: (chave, segundos) =>
        set((prev) => ({
          descansoPorExercicio: {
            ...prev.descansoPorExercicio,
            [chave]: Math.max(15, Math.min(600, Math.round(segundos))),
          },
        })),
    }),
    {
      name: "@matchtrainer:preferencias-treino",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (estado) => ({
        manterTelaAcesa: estado.manterTelaAcesa,
        descansoPorExercicio: estado.descansoPorExercicio,
      }),
    }
  )
);
