import { useCallback, useMemo, useState } from "react";
import type { FeedbackModalProps, FeedbackModalVariant } from "../components/ui/feedback-modal";

/**
 * Substituto do Alert.alert nativo seguindo o Design System (FeedbackModal).
 *
 * Uso:
 *   const feedback = useFeedbackModal();
 *   feedback.mostrar({ variant: "danger", title: "Erro", message: "..." });
 *   <FeedbackModal {...feedback.props} />
 *
 * Com dois botões, passe cancelText (e opcionalmente onCancel). O modal sempre fecha antes
 * de executar o callback, então o callback pode abrir outro modal ou navegar.
 */
export interface FeedbackConfig {
  variant?: FeedbackModalVariant;
  kicker?: string;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export function useFeedbackModal() {
  const [config, setConfig] = useState<FeedbackConfig | null>(null);

  const mostrar = useCallback((cfg: FeedbackConfig) => setConfig(cfg), []);
  const fechar = useCallback(() => setConfig(null), []);

  const props = useMemo<FeedbackModalProps>(
    () => ({
      visible: config !== null,
      variant: config?.variant ?? "danger",
      kicker: config?.kicker,
      title: config?.title ?? "",
      message: config?.message ?? "",
      confirmText: config?.confirmText ?? "Entendi",
      cancelText: config?.cancelText,
      onConfirm: () => {
        const acao = config?.onConfirm;
        setConfig(null);
        acao?.();
      },
      onCancel: config?.cancelText
        ? () => {
            const acao = config?.onCancel;
            setConfig(null);
            acao?.();
          }
        : undefined,
    }),
    [config]
  );

  return { mostrar, fechar, props };
}
