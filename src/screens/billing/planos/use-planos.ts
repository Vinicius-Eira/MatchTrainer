import { useMemo, useState } from "react";
import { useEntitlements } from "../../../contexts/entitlements-context";
import {
  comprarBoost7Dias,
  comprarPlano,
  PlanCode,
  restaurarCompras,
} from "../../../services/billing/billing-service";
import { PLANOS_ALUNO, PLANOS_PERSONAL } from "./constants";

type FeedbackVariant = "info" | "success" | "warning";

export function usePlanos(navigation: any, focoInicial: string) {
  const ent = useEntitlements();
  const isPersonal = ent.role === "personal";
  const planos = isPersonal ? PLANOS_PERSONAL : PLANOS_ALUNO;

  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [feedbackTitle, setFeedbackTitle] = useState("");
  const [feedbackVariant, setFeedbackVariant] = useState<FeedbackVariant>("info");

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

  const showFeedback = (variant: FeedbackVariant, title: string, msg: string) => {
    setFeedbackVariant(variant);
    setFeedbackTitle(title);
    setFeedbackMsg(msg);
    setFeedbackVisible(true);
  };

  const handleComprarPlano = async (code: PlanCode) => {
    const result = await comprarPlano(code);
    if (result.ok) {
      await ent.refreshEntitlements();
      showFeedback("success", "Assinatura Ativada", result.mensagem || "Seu plano foi atualizado!");
      return;
    }
    if (result.canceled) return;
    showFeedback(
      result.fallback ? "info" : "warning",
      result.fallback ? "Em Breve" : "Erro",
      result.mensagem || "Não foi possível concluir a compra.",
    );
  };

  const [boostConfirmVisible, setBoostConfirmVisible] = useState(false);
  const [boostLoading, setBoostLoading] = useState(false);

  const handleComprarBoost = () => {
    if (!ent.hasFeature("elegivel_boost")) {
      showFeedback("warning", "Plano Necessário", "O Boost está disponível para planos Pro e Elite.");
      return;
    }
    if (ent.boostAtivo) {
      showFeedback("info", "Boost Ativo", `Seu Boost já está ativo até ${boostExpiresFormatted}.`);
      return;
    }
    setBoostConfirmVisible(true);
  };

  const handleConfirmarBoost = async () => {
    setBoostLoading(true);
    const result = await comprarBoost7Dias();
    setBoostLoading(false);
    setBoostConfirmVisible(false);
    if (result.ok) {
      await ent.refreshEntitlements();
      showFeedback("success", "Boost Ativado!", result.mensagem || "Seu perfil está em destaque por 7 dias!");
      return;
    }
    if (result.canceled) return;
    showFeedback(
      result.fallback ? "info" : "warning",
      result.fallback ? "Em Breve" : "Erro",
      result.mensagem || "Não foi possível ativar o Boost.",
    );
  };

  const handleCancelarBoost = () => setBoostConfirmVisible(false);

  const handleRestaurar = async () => {
    const result = await restaurarCompras();
    if (result.ok) {
      await ent.refreshEntitlements();
      showFeedback("success", "Compras Restauradas", result.mensagem || "Tudo certo!");
      return;
    }
    showFeedback(
      result.fallback ? "info" : "warning",
      result.fallback ? "Em Breve" : "Restaurar Compras",
      result.mensagem || "Verificação concluída.",
    );
  };

  const closeFeedback = () => setFeedbackVisible(false);

  return {
    ent,
    isPersonal,
    planos,
    feedbackVisible,
    feedbackMsg,
    feedbackTitle,
    feedbackVariant,
    diasTrialRestantes,
    boostExpiresFormatted,
    boostConfirmVisible,
    boostLoading,
    handleComprarPlano,
    handleComprarBoost,
    handleConfirmarBoost,
    handleCancelarBoost,
    handleRestaurar,
    closeFeedback,
  };
}
