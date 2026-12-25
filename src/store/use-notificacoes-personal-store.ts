import { create } from "zustand";
import {
  listarNotificacoesPersonal,
  marcarNotificacoesComoLidas,
  type NotificacaoPersonal,
} from "../services/notificacoes/notificacoes-personal-service";

interface NotificacoesPersonalState {
  personalId: string | null;
  itens: NotificacaoPersonal[];
  carregada: boolean;
  erro: boolean;
  iniciar: (personalId: string) => void;
  limpar: () => void;
  carregar: () => Promise<void>;
  aplicar: (notificacao: NotificacaoPersonal) => void;
  marcarLidas: (ids: string[]) => Promise<void>;
}

const VAZIO = { itens: [] as NotificacaoPersonal[], carregada: false, erro: false };

export const useNotificacoesPersonalStore = create<NotificacoesPersonalState>()((set, get) => ({
  personalId: null,
  ...VAZIO,

  iniciar: (personalId) => {
    if (get().personalId !== personalId) set({ personalId, ...VAZIO });
  },

  limpar: () => set({ personalId: null, ...VAZIO }),

  carregar: async () => {
    const personalId = get().personalId;
    if (!personalId) return;
    try {
      const itens = await listarNotificacoesPersonal(personalId);
      if (get().personalId === personalId) set({ itens, carregada: true, erro: false });
    } catch {
      if (get().personalId === personalId) set({ carregada: true, erro: true });
    }
  },

  aplicar: (notificacao) =>
    set((state) => {
      if (state.personalId !== notificacao.personal_id) return state;
      const existe = state.itens.some((item) => item.id === notificacao.id);
      return {
        itens: existe
          ? state.itens.map((item) => (item.id === notificacao.id ? notificacao : item))
          : [notificacao, ...state.itens],
      };
    }),

  marcarLidas: async (ids) => {
    const alvo = new Set(ids);
    const pendentes = get()
      .itens.filter((item) => alvo.has(item.id) && !item.lida_em)
      .map((item) => item.id);
    if (pendentes.length === 0) return;

    const lidaEm = new Date().toISOString();
    const pendentesSet = new Set(pendentes);
    set((state) => ({
      itens: state.itens.map((item) => (pendentesSet.has(item.id) ? { ...item, lida_em: lidaEm } : item)),
    }));

    try {
      await marcarNotificacoesComoLidas(pendentes, lidaEm);
    } catch (error) {
      set((state) => ({
        itens: state.itens.map((item) =>
          pendentesSet.has(item.id) && item.lida_em === lidaEm ? { ...item, lida_em: null } : item
        ),
      }));
      throw error;
    }
  },
}));

export function useTotalNotificacoesNaoLidas(): number {
  return useNotificacoesPersonalStore((state) => state.itens.filter((item) => !item.lida_em).length);
}
