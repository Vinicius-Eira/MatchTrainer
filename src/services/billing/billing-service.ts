export type PlanCode =
  | "personal_free"
  | "personal_pro"
  | "personal_elite"
  | "aluno_free"
  | "aluno_pro";

export interface BillingResult {
  ok: boolean;
  pendenteIntegracao?: boolean;
  mensagem?: string;
}

export async function comprarPlano(_planCode: PlanCode): Promise<BillingResult> {
  return {
    ok: false,
    pendenteIntegracao: true,
    mensagem: "A integração com pagamentos será ativada em breve. Você será notificado quando estiver disponível.",
  };
}

export async function comprarBoost7Dias(): Promise<BillingResult> {
  return {
    ok: false,
    pendenteIntegracao: true,
    mensagem: "O Boost será ativado assim que a integração com pagamentos estiver pronta. Fique ligado!",
  };
}

export async function restaurarCompras(): Promise<BillingResult> {
  return {
    ok: false,
    pendenteIntegracao: true,
    mensagem: "Assinaturas via loja serão ativadas na próxima atualização. Suas compras serão restauradas automaticamente.",
  };
}
