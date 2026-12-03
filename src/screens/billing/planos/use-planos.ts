import { useMemo, useState } from "react";
import { useEntitlements } from "../../../contexts/entitlements-context";
import {
  comprarBoost7Dias,
  comprarPlano,
  PlanCode,
  restaurarCompras,
} from "../../../services/billing/billing-service";
import { PLANOS_ALUNO, PLANOS_PERSONAL } from "./constants";

export function usePlanos(navigation: any, focoInicial: string) {
  const ent = useEntitlements();
  const isPersonal = ent.role === "personal";
  const planos = isPersonal ? PLANOS_PERSONAL : PLANOS_ALUNO;

  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [feedbackTitle, setFeedbackTitle] = useState("");

  const diasTrialRestantes = useMemo(() => {
    if (!ent.isTrial || !ent.trialEndsAt) return 0;
    const diff = new Date(ent.trialEndsAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [ent.isTrial, ent.trialEndsAt]);

  const boostExpiresFormatted = useMemo(() => {
    if (!ent.boostExpiresAt) return "";
    const d = new Date(ent.boostExpiresAt);
    return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
  }, [ent.boostExpiresAt]);

  const handleComprarPlano = async (code: PlanCode) => {
    const result = await comprarPlano(code);
    if (!result.ok) {
      setFeedbackTitle("Pagamentos em Breve");
      setFeedbackMsg(result.mensagem || "Integração com pagamentos será ativada em breve.");
      setFeedbackVisible(true);
    }
  };

  const handleComprarBoost = async () => {
    const result = await comprarBoost7Dias();
    if (!result.ok) {
      setFeedbackTitle("Boost em Breve");
      setFeedbackMsg(result.mensagem || "O Boost será ativado em breve.");
      setFeedbackVisible(true);
    }
  };

  const handleRestaurar = async () => {
    const result = await restaurarCompras();
    setFeedbackTitle(result.ok ? "Compras Restauradas" : "Restaurar Compras");
    setFeedbackMsg(result.mensagem || "Verificação concluída.");
    setFeedbackVisible(true);
  };

  const closeFeedback = () => setFeedbackVisible(false);

  return {
    ent,
    isPersonal,
    planos,
    feedbackVisible,
    feedbackMsg,
    feedbackTitle,
    diasTrialRestantes,
    boostExpiresFormatted,
    handleComprarPlano,
    handleComprarBoost,
    handleRestaurar,
    closeFeedback,
  };
}
