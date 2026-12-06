import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../services/supabase";
import { initBilling, logoutBilling } from "../services/billing/billing-service";
import { registrarDispositivo } from "../services/auth/dispositivo";

export type FeatureKey =
  | "vitrine_pro"
  | "vitrine_video_pitch"
  | "video_pitch_vitrine"
  | "vitrine_redes_sociais"
  | "vitrine_fotos_extras"
  | "vitrine_personalizacao"
  | "recebimento_pdf"
  | "congelar_plano"
  | "estrategista_ia"
  | "estudio_cards"
  | "match_boost"
  | "lembretes_automaticos"
  | "treino_ia"
  | "importar_pdf_ia"
  | "bioimpedancia_ia"
  | "marca_propria_pdf"
  | "elegivel_boost"
  | "libera_aluno_pro"
  | "treino_livre_manual"
  | "smartwatch_sync";

export type SimulatedPlan =
  | null
  | "personal_free"
  | "personal_trial"
  | "personal_pro"
  | "personal_elite"
  | "aluno_free"
  | "aluno_pro";

/** Nível do plano calculado no servidor (get_my_entitlements.plan_state). */
export type PlanTier = "trial" | "free" | "pro" | "elite";

/**
 * Estado exposto às telas: o nível do plano, ou o modo do admin
 * (admin_livre = admin sem simulação, tudo liberado; simulacao_admin = admin simulando um plano).
 */
export type PlanState = PlanTier | "admin_livre" | "simulacao_admin";

/** Por que o anti-abuso zerou o bônus gratuito (get_my_entitlements.free_grant_motivo). */
export type FreeGrantMotivo = "email_reutilizado" | "telefone_reutilizado" | "limite_dispositivo";

const FREE_GRANT_MOTIVOS: FreeGrantMotivo[] = ["email_reutilizado", "telefone_reutilizado", "limite_dispositivo"];

interface EntitlementsData {
  role: string | null;
  planCode: string | null;
  planName: string | null;
  planTier: PlanTier | null;
  isTrial: boolean;
  trialEndsAt: string | null;
  /** Trial de 14 dias terminou e a conta caiu no Grátis (get_my_entitlements.trial_expired). */
  trialExpired: boolean;
  isRealAdmin: boolean;
  unlockedByPersonalElite: boolean;
  alunosAtivos: number;
  /** null = ilimitado */
  maxAlunos: number | null;
  leadsMes: number;
  maxLeadsMes: number;
  boostAtivo: boolean;
  boostExpiresAt: string | null;
  aiCreditsRemaining: number;
  aiCreditsMonthly: number;
  /** null = ilimitado */
  pdfExportsMax: number | null;
  pdfExportsUsed: number;
  /** null = ilimitado */
  pdfExportsRemaining: number | null;
  accountCreatedAt: string | null;
  /**
   * Anti-abuso: conta sem trial automático e com 0 créditos IA no Free
   * (e-mail/telefone já usado em outra conta ou 3ª conta no mesmo aparelho).
   * Quando true, trialExpired vem false: a UI deve mostrar o aviso de bloqueio,
   * não o TrialExpiredModal.
   */
  freeGrantBlocked: boolean;
  freeGrantMotivo: FreeGrantMotivo | null;
  features: FeatureKey[];
}

interface EntitlementsContext extends EntitlementsData {
  loading: boolean;
  planState: PlanState | null;
  /** Dias restantes do trial (arredondado para cima); null fora do trial. */
  trialDaysRemaining: number | null;
  /** Primeiras 48h da conta (gatilho do Downsell). */
  isWithin48hWelcome: boolean;
  hasFeature: (key: FeatureKey) => boolean;
  canAddAluno: () => boolean;
  refreshEntitlements: () => Promise<void>;
  simulatedPlan: SimulatedPlan;
  setSimulatedPlan: (plan: SimulatedPlan) => void;
}

const FEATURES_TRIAL: FeatureKey[] = [
  "treino_livre_manual",
  "treino_ia",
  "importar_pdf_ia",
  "bioimpedancia_ia",
  "vitrine_redes_sociais",
  "vitrine_fotos_extras",
];

const FEATURES_PRO: FeatureKey[] = [
  ...FEATURES_TRIAL,
  "vitrine_pro",
  "vitrine_personalizacao",
  "recebimento_pdf",
  "lembretes_automaticos",
  "elegivel_boost",
];

const FEATURES_ELITE: FeatureKey[] = [
  ...FEATURES_PRO,
  "congelar_plano",
  "estrategista_ia",
  "estudio_cards",
  "match_boost",
  "video_pitch_vitrine",
  "vitrine_video_pitch",
  "marca_propria_pdf",
  "libera_aluno_pro",
  "smartwatch_sync",
];

/**
 * Espelho da matriz do banco (get_my_entitlements / ai_cota_mensal / limite_alunos_personal / pdf_cota),
 * usado SÓ na simulação de plano do admin. A regra que vale é a do servidor.
 */
const PLAN_MATRIX: Record<
  Exclude<SimulatedPlan, null>,
  {
    planCode: string;
    planName: string;
    planTier: PlanTier;
    isTrial: boolean;
    maxAlunos: number | null;
    maxLeadsMes: number;
    aiCreditsMonthly: number;
    pdfExportsMax: number | null;
    features: FeatureKey[];
  }
> = {
  personal_free: {
    planCode: "personal_free",
    planName: "Grátis",
    planTier: "free",
    isTrial: false,
    maxAlunos: 3,
    maxLeadsMes: 2,
    aiCreditsMonthly: 3,
    pdfExportsMax: 0,
    features: ["treino_livre_manual"],
  },
  personal_trial: {
    planCode: "personal_pro",
    planName: "Pro",
    planTier: "trial",
    isTrial: true,
    maxAlunos: 5,
    maxLeadsMes: 10,
    aiCreditsMonthly: 12,
    pdfExportsMax: 5,
    features: FEATURES_TRIAL,
  },
  personal_pro: {
    planCode: "personal_pro",
    planName: "Pro",
    planTier: "pro",
    isTrial: false,
    maxAlunos: 20,
    maxLeadsMes: 10,
    aiCreditsMonthly: 80,
    pdfExportsMax: null,
    features: FEATURES_PRO,
  },
  personal_elite: {
    planCode: "personal_elite",
    planName: "Elite",
    planTier: "elite",
    isTrial: false,
    maxAlunos: null,
    maxLeadsMes: 999,
    aiCreditsMonthly: 250,
    pdfExportsMax: null,
    features: FEATURES_ELITE,
  },
  aluno_free: {
    planCode: "aluno_free",
    planName: "Aluno Grátis",
    planTier: "free",
    isTrial: false,
    maxAlunos: 0,
    maxLeadsMes: 0,
    aiCreditsMonthly: 0,
    pdfExportsMax: null,
    features: [],
  },
  aluno_pro: {
    planCode: "aluno_pro",
    planName: "Aluno Pro",
    planTier: "pro",
    isTrial: false,
    maxAlunos: 0,
    maxLeadsMes: 0,
    aiCreditsMonthly: 15,
    pdfExportsMax: null,
    features: ["treino_ia", "importar_pdf_ia", "bioimpedancia_ia", "smartwatch_sync"],
  },
};

const DEFAULT_DATA: EntitlementsData = {
  role: null,
  planCode: null,
  planName: null,
  planTier: null,
  isTrial: false,
  trialEndsAt: null,
  trialExpired: false,
  isRealAdmin: false,
  unlockedByPersonalElite: false,
  alunosAtivos: 0,
  maxAlunos: 0,
  leadsMes: 0,
  maxLeadsMes: 0,
  boostAtivo: false,
  boostExpiresAt: null,
  aiCreditsRemaining: 0,
  aiCreditsMonthly: 0,
  // Falha fechada: sem dados do servidor (carregando, erro, troca de conta) o PDF fica bloqueado na UI.
  pdfExportsMax: 0,
  pdfExportsUsed: 0,
  pdfExportsRemaining: 0,
  accountCreatedAt: null,
  freeGrantBlocked: false,
  freeGrantMotivo: null,
  features: [],
};

const DIA_MS = 24 * 60 * 60 * 1000;

function numeroOuNulo(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

function calcularTrialDaysRemaining(isTrial: boolean, trialEndsAt: string | null): number | null {
  if (!isTrial || !trialEndsAt) return null;
  const fim = new Date(trialEndsAt).getTime();
  if (!Number.isFinite(fim)) return null;
  return Math.max(0, Math.ceil((fim - Date.now()) / DIA_MS));
}

function calcularDentroDe48h(accountCreatedAt: string | null): boolean {
  if (!accountCreatedAt) return false;
  const criado = new Date(accountCreatedAt).getTime();
  if (!Number.isFinite(criado)) return false;
  return Date.now() - criado < 2 * DIA_MS;
}

const EntitlementsCtx = createContext<EntitlementsContext>({
  ...DEFAULT_DATA,
  loading: true,
  planState: null,
  trialDaysRemaining: null,
  isWithin48hWelcome: false,
  hasFeature: () => false,
  canAddAluno: () => false,
  refreshEntitlements: async () => {},
  simulatedPlan: null,
  setSimulatedPlan: () => {},
});

export function EntitlementsProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<EntitlementsData>(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);
  const [simulatedPlan, setSimulatedPlan] = useState<SimulatedPlan>(null);
  /** Dono dos dados em `data`. Troca de conta = reset imediato (zero vazamento da sessão anterior). */
  const userIdAtualRef = useRef<string | null>(null);

  const resetarEstado = useCallback(() => {
    setData(DEFAULT_DATA);
    setSimulatedPlan(null);
  }, []);

  const detectRole = useCallback(async (userId: string, metaRole: string | null): Promise<string> => {
    if (metaRole === "personal" || metaRole === "aluno") return metaRole;
    const { data } = await supabase.from("personals").select("id").eq("id", userId).maybeSingle();
    return data ? "personal" : "aluno";
  }, []);

  const fetchEntitlements = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        userIdAtualRef.current = null;
        resetarEstado();
        return;
      }

      // Outra conta: descarta dados, admin e simulação da anterior antes de buscar os novos
      if (userIdAtualRef.current !== user.id) {
        userIdAtualRef.current = user.id;
        resetarEstado();
      }
      const userIdDaBusca = user.id;

      // Cadastro grava `tipo`; `role` fica como alternativa
      const userMeta = user.user_metadata || {};
      const rawRole = ((userMeta.tipo as string) || (userMeta.role as string) || null)?.toLowerCase() ?? null;
      const role = await detectRole(user.id, rawRole);

      // Anti-abuso: registra o aparelho antes de ler o plano (1x por conta por execução, nunca lança erro)
      await registrarDispositivo(user.id);

      const { data: rpcData, error } = await supabase.rpc("get_my_entitlements", {
        p_role: role,
      });

      // Resposta de uma conta que já não é a logada: ignora
      if (userIdAtualRef.current !== userIdDaBusca) return;

      if (error || !rpcData || rpcData.error) {
        console.log("Erro ao buscar entitlements:", error?.message || rpcData?.error);
        setData({ ...DEFAULT_DATA, role });
        setSimulatedPlan(null);
        return;
      }

      const row = rpcData;
      const planTier = ["trial", "free", "pro", "elite"].includes(row.plan_state)
        ? (row.plan_state as PlanTier)
        : null;
      setData({
        role,
        planCode: row.plan_code ?? null,
        planName: row.plan_name ?? null,
        planTier,
        isTrial: Boolean(row.is_trial),
        trialEndsAt: row.trial_ends_at ?? null,
        trialExpired: Boolean(row.trial_expired),
        isRealAdmin: Boolean(row.is_real_admin),
        unlockedByPersonalElite: Boolean(row.unlocked_by_personal_elite),
        alunosAtivos: Number(row.alunos_ativos ?? 0),
        maxAlunos: numeroOuNulo(row.max_alunos),
        leadsMes: Number(row.leads_mes ?? 0),
        maxLeadsMes: Number(row.max_leads_mes ?? 0),
        boostAtivo: Boolean(row.boost_ativo),
        boostExpiresAt: row.boost_expires_at ?? null,
        aiCreditsRemaining: Number(row.ai_credits_remaining ?? 0),
        aiCreditsMonthly: Number(row.ai_credits_monthly ?? 0),
        pdfExportsMax: numeroOuNulo(row.pdf_exports_max),
        pdfExportsUsed: Number(row.pdf_exports_used ?? 0),
        pdfExportsRemaining: numeroOuNulo(row.pdf_exports_remaining),
        accountCreatedAt: row.account_created_at ?? user.created_at ?? null,
        freeGrantBlocked: Boolean(row.free_grant_blocked),
        freeGrantMotivo: FREE_GRANT_MOTIVOS.includes(row.free_grant_motivo) ? row.free_grant_motivo : null,
        features: Array.isArray(row.features) ? row.features : [],
      });
    } catch (err) {
      console.log("Erro inesperado em entitlements:", err);
      resetarEstado();
    } finally {
      setLoading(false);
    }
  }, [detectRole, resetarEstado]);

  useEffect(() => {
    fetchEntitlements();

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        const novoUserId = session?.user?.id ?? null;
        if (novoUserId && userIdAtualRef.current !== novoUserId) {
          userIdAtualRef.current = novoUserId;
          resetarEstado();
        }
        fetchEntitlements();
        if (event === "SIGNED_IN" && session?.user?.id) {
          initBilling(session.user.id).catch(() => {});
        }
      }
      if (event === "SIGNED_OUT") {
        logoutBilling().catch(() => {});
        userIdAtualRef.current = null;
        resetarEstado();
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [fetchEntitlements, resetarEstado]);

  const effective = useMemo<EntitlementsData>(() => {
    if (!simulatedPlan || !data.isRealAdmin) return data;

    const matrix = PLAN_MATRIX[simulatedPlan];
    if (!matrix) return data;

    const trialEndsAt = matrix.isTrial ? new Date(Date.now() + 14 * DIA_MS).toISOString() : null;

    return {
      ...data,
      planCode: matrix.planCode,
      planName: matrix.planName,
      planTier: matrix.planTier,
      isTrial: matrix.isTrial,
      trialEndsAt,
      trialExpired: false,
      maxAlunos: matrix.maxAlunos,
      maxLeadsMes: matrix.maxLeadsMes,
      aiCreditsRemaining: matrix.aiCreditsMonthly,
      aiCreditsMonthly: matrix.aiCreditsMonthly,
      pdfExportsMax: matrix.pdfExportsMax,
      pdfExportsUsed: 0,
      pdfExportsRemaining: matrix.pdfExportsMax,
      freeGrantBlocked: false,
      freeGrantMotivo: null,
      features: matrix.features,
    };
  }, [data, simulatedPlan]);

  const adminLivre = effective.isRealAdmin && !simulatedPlan;

  const planState = useMemo<PlanState | null>(() => {
    if (data.isRealAdmin) return simulatedPlan ? "simulacao_admin" : "admin_livre";
    return effective.planTier;
  }, [data.isRealAdmin, simulatedPlan, effective.planTier]);

  const trialDaysRemaining = useMemo(
    () => calcularTrialDaysRemaining(effective.isTrial, effective.trialEndsAt),
    [effective.isTrial, effective.trialEndsAt]
  );

  const isWithin48hWelcome = useMemo(
    () => calcularDentroDe48h(effective.accountCreatedAt),
    [effective.accountCreatedAt]
  );

  const hasFeature = useCallback(
    (key: FeatureKey): boolean => {
      if (adminLivre) return true;
      return effective.features.includes(key);
    },
    [effective, adminLivre]
  );

  const canAddAluno = useCallback((): boolean => {
    if (adminLivre) return true;
    if (effective.maxAlunos === null) return true; // ilimitado
    return effective.alunosAtivos < effective.maxAlunos;
  }, [effective, adminLivre]);

  const value = useMemo<EntitlementsContext>(
    () => ({
      ...effective,
      loading,
      planState,
      trialDaysRemaining,
      isWithin48hWelcome,
      hasFeature,
      canAddAluno,
      refreshEntitlements: fetchEntitlements,
      simulatedPlan,
      setSimulatedPlan,
    }),
    [
      effective,
      loading,
      planState,
      trialDaysRemaining,
      isWithin48hWelcome,
      hasFeature,
      canAddAluno,
      fetchEntitlements,
      simulatedPlan,
    ]
  );

  return <EntitlementsCtx.Provider value={value}>{children}</EntitlementsCtx.Provider>;
}

export function useEntitlements() {
  return useContext(EntitlementsCtx);
}
