import { useEntitlements } from "../../contexts/entitlements-context";

export function useEntitlementsView() {
  const ent = useEntitlements();

  const isPaidPlan =
    ent.planTier === "pro" ||
    ent.planTier === "elite" ||
    ent.planState === "pro" ||
    ent.planState === "elite";

  const limiteAlunosAtingido =
    ent.planState !== "admin_livre" &&
    ent.maxAlunos !== null &&
    (ent.alunosAtivos >= ent.maxAlunos || !ent.canAddAluno());

  const limiteAlunosTexto = ent.maxAlunos === null ? "∞" : String(ent.maxAlunos);

  const mensagemLimiteAlunos =
    ent.maxAlunos !== null
      ? `Você já atingiu o limite de ${ent.alunosAtivos}/${ent.maxAlunos} vagas ocupadas (ativos + convites) do seu plano atual. Assine o Personal Pro (R$ 39,90/mês) para até 20 vagas ou Elite (R$ 79,90/mês) para vagas ilimitadas.`
      : "Assine o Personal Pro (R$ 39,90/mês) ou Elite (R$ 79,90/mês) para ampliar suas vagas disponíveis.";

  return {
    ...ent,
    isPaidPlan,
    trialDaysSafe: ent.trialDaysRemaining ?? 0,
    limiteAlunosAtingido,
    limiteAlunosTexto,
    mensagemLimiteAlunos,
  };
}
