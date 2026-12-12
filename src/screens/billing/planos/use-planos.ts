import { useMemo, useState } from "react";
import { useEntitlementsView } from "../../../components/planos/entitlements-view";
import {
  comprarBoost7Dias,
  comprarPlano,
  PlanCode,
  restaurarCompras,
} from "../../../services/billing/billing-service";
import { PLANOS_ALUNO, PLANOS_PERSONAL } from "./constants";

type FeedbackVariant = "info" | "success" | "warning";

export function usePlanos(navigation: any, focoInicial: string) {
  const ent = useEntitlementsView();
  const isPersonal = ent.role === "personal";
  const planos = isPersonal ? PLANOS_PERSONAL : PLANOS_ALUNO;

  const [assinouNestaSessao, setAssinouNestaSessao] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [feedbackTitle, setFeedbackTitle] = useState("");
  const [feedbackVariant, setFeedbackVariant] = useState<FeedbackVariant>("info");

  const diasTrialRestantes = ent.trialDaysSafe;
  const planoComBoostIncluso = ent.planState === "elite" || ent.planState === "admin_livre";
  const boostsInclusosMes = planoComBoostIncluso ? ent.boostsInclusosMes : 0;
  const boostsInclusosUsados = Math.min(ent.boostsInclusosUsadosMes, boostsInclusosMes);
  const boostIncluso = boostsInclusosMes > 0 && boostsInclusosUsados < boostsInclusosMes;
  const inclusosEsgotados = boostsInclusosMes > 0 && !boostIncluso;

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
      setAssinouNestaSessao(true);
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
    if (ent.boostAtivo) {
      showFeedback("info", "Boost Ativo", `Seu Boost já está ativo até ${boostExpiresFormatted}.`);
      return;
    }
    setBoostConfirmVisible(true);
  };

  const handleConfirmarBoost = async () => {
    setBoostLoading(true);
    const result = await comprarBoost7Dias(boostIncluso);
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
    assinouNestaSessao,
    feedbackVisible,
    feedbackMsg,
    feedbackTitle,
    feedbackVariant,
    diasTrialRestantes,
    boostExpiresFormatted,
    boostIncluso,
    boostsInclusosMes,
    boostsInclusosUsados,
    inclusosEsgotados,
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
