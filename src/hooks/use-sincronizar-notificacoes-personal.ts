import { useEffect, useRef } from "react";
import { assinarNotificacoesPersonal } from "../services/notificacoes/notificacoes-personal-service";
import { useNotificacoesPersonalStore } from "../store/use-notificacoes-personal-store";

export function useSincronizarNotificacoesPersonal(
  navigation: any,
  personalId: string | null | undefined,
  aoReceberNova: () => void
) {
  const aoReceberNovaRef = useRef(aoReceberNova);

  useEffect(() => {
    aoReceberNovaRef.current = aoReceberNova;
  }, [aoReceberNova]);

  useEffect(() => {
    if (!personalId) return;

    const { iniciar, carregar, aplicar, limpar } = useNotificacoesPersonalStore.getState();
    iniciar(personalId);
    void carregar();

    const cancelarAssinatura = assinarNotificacoesPersonal(
      personalId,
      (notificacao, nova) => {
        aplicar(notificacao);
        if (nova) aoReceberNovaRef.current();
      },
      () => {
        void carregar();
      }
    );
    const cancelarFoco = navigation.addListener("focus", () => {
      void carregar();
    });

    return () => {
      cancelarAssinatura();
      cancelarFoco();
      limpar();
    };
  }, [navigation, personalId]);
}
