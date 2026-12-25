import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { syncAppIconWithPlan } from "../services/app-icon";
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

export type PlanTier = "trial" | "free" | "pro" | "elite";

export type PlanState = PlanTier | "admin_livre" | "simulacao_admin";

export type FreeGrantMotivo = "email_reutilizado" | "telefone_reutilizado" | "limite_dispositivo";

const FREE_GRANT_MOTIVOS: FreeGrantMotivo[] = ["email_reutilizado", "telefone_reutilizado", "limite_dispositivo"];

interface EntitlementsData {
  role: string | null;
  planCode: string | null;
  planName: string | null;
  planTier: PlanTier | null;
  isTrial: boolean;
  trialEndsAt: string | null;
  trialExpired: boolean;
  isRealAdmin: boolean;
  unlockedByPersonalElite: boolean;
  alunosAtivos: number;
  maxAlunos: number | null;
  leadsMes: number;
  maxLeadsMes: number;
  boostAtivo: boolean;
  boostExpiresAt: string | null;
  boostsInclusosMes: number;
  boostsInclusosUsadosMes: number;
  aiCreditsRemaining: number;
  aiCreditsMonthly: number;
  pdfExportsMax: number | null;
  pdfExportsUsed: number;
  pdfExportsRemaining: number | null;
  accountCreatedAt: string | null;
  freeGrantBlocked: boolean;
  freeGrantMotivo: FreeGrantMotivo | null;
  features: FeatureKey[];
}

interface EntitlementsContext extends EntitlementsData {
  loading: boolean;
  planState: PlanState | null;
  trialDaysRemaining: number | null;
  isWithin48hWelcome: boolean;
  hasFeature: (key: FeatureKey) => boolean;
  canAddAluno: () => boolean;
  refreshEntitlements: () => Promise<void>;
  simulatedPlan: SimulatedPlan;
  setSimulatedPlan: (plan: SimulatedPlan) => void;
}

const FEATURES_TRIAL: FeatureKey[] = [
  "treino_livre_manual",
  "estudio_cards",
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
  "match_boost",
  "video_pitch_vitrine",
  "vitrine_video_pitch",
  "marca_propria_pdf",
  "libera_aluno_pro",
  "smartwatch_sync",
];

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
    features: ["treino_livre_manual", "estudio_cards"],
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
  boostsInclusosMes: 0,
  boostsInclusosUsadosMes: 0,
  aiCreditsRemaining: 0,
  aiCreditsMonthly: 0,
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

function calcularTrialDaysRemaining(isTrial: boolean, trialEndsAt: string | null, agoraMs: number): number | null {
  if (!isTrial || !trialEndsAt || agoraMs <= 0) return null;
  const fim = new Date(trialEndsAt).getTime();
  if (!Number.isFinite(fim)) return null;
  return Math.max(0, Math.ceil((fim - agoraMs) / DIA_MS));
}

function calcularDentroDe48h(accountCreatedAt: string | null, agoraMs: number): boolean {
  if (!accountCreatedAt || agoraMs <= 0) return false;
  const criado = new Date(accountCreatedAt).getTime();
  if (!Number.isFinite(criado)) return false;
  return agoraMs - criado < 2 * DIA_MS;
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
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [entitlementsConfirmed, setEntitlementsConfirmed] = useState(false);
  const [simulatedPlan, setSimulatedPlanState] = useState<SimulatedPlan>(null);
  const [simulatedTrialEndsAt, setSimulatedTrialEndsAt] = useState<string | null>(null);
  const [agoraMs, setAgoraMs] = useState(0);
  const userIdAtualRef = useRef<string | null>(null);

  const setSimulatedPlan = useCallback((plan: SimulatedPlan) => {
    const agora = Date.now();
    setAgoraMs(agora);
    setSimulatedPlanState(plan);
    setSimulatedTrialEndsAt(plan ? new Date(agora + 14 * DIA_MS).toISOString() : null);
  }, []);

  const resetarEstado = useCallback(() => {
    setData(DEFAULT_DATA);
    setEntitlementsConfirmed(false);
    setSimulatedPlanState(null);
    setSimulatedTrialEndsAt(null);
  }, []);

  const detectRole = useCallback(async (userId: string, metaRole: string | null): Promise<string> => {
    if (metaRole === "personal" || metaRole === "aluno") return metaRole;
    const { data } = await supabase.from("personals").select("id").eq("id", userId).maybeSingle();
    return data ? "personal" : "aluno";
  }, []);

  const fetchEntitlements = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        userIdAtualRef.current = null;
        setIsAuthenticated(false);
        resetarEstado();
        return;
      }

      setIsAuthenticated(true);
      if (userIdAtualRef.current !== user.id) {
        userIdAtualRef.current = user.id;
        resetarEstado();
      }
      const userIdDaBusca = user.id;

      const userMeta = user.user_metadata || {};
      const rawRole = ((userMeta.tipo as string) || (userMeta.role as string) || null)?.toLowerCase() ?? null;
      const role = await detectRole(user.id, rawRole);

      await registrarDispositivo(user.id);

      const { data: rpcData, error } = await supabase.rpc("get_my_entitlements", {
        p_role: role,
      });

      if (userIdAtualRef.current !== userIdDaBusca) return;

      if (error || !rpcData || rpcData.error) {
        console.log("Erro ao buscar entitlements:", error?.message || rpcData?.error);
        setEntitlementsConfirmed(false);
        setData({ ...DEFAULT_DATA, role });
        setSimulatedPlanState(null);
        setSimulatedTrialEndsAt(null);
        setAgoraMs(Date.now());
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
        boostsInclusosMes: Number(row.boosts_inclusos_mes ?? 0),
        boostsInclusosUsadosMes: Number(row.boosts_inclusos_usados_mes ?? 0),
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
      setEntitlementsConfirmed(Boolean(role && planTier));
      setAgoraMs(Date.now());
    } catch (err) {
      console.log("Erro inesperado em entitlements:", err);
      setEntitlementsConfirmed(false);
      resetarEstado();
    } finally {
      setLoading(false);
    }
  }, [detectRole, resetarEstado]);

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "INITIAL_SESSION") {
        fetchEntitlements();
        return;
      }
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        const novoUserId = session?.user?.id ?? null;
        if (novoUserId && userIdAtualRef.current !== novoUserId) {
          userIdAtualRef.current = novoUserId;
          setLoading(true);
          setIsAuthenticated(true);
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
        setIsAuthenticated(false);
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

    const trialEndsAt = matrix.isTrial ? simulatedTrialEndsAt : null;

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
  }, [data, simulatedPlan, simulatedTrialEndsAt]);

  const adminLivre = effective.isRealAdmin && !simulatedPlan;

  const planState = useMemo<PlanState | null>(() => {
    if (data.isRealAdmin) return simulatedPlan ? "simulacao_admin" : "admin_livre";
    return effective.planTier;
  }, [data.isRealAdmin, simulatedPlan, effective.planTier]);

  const trialDaysRemaining = useMemo(
    () => calcularTrialDaysRemaining(effective.isTrial, effective.trialEndsAt, agoraMs),
    [effective.isTrial, effective.trialEndsAt, agoraMs]
  );

  const isWithin48hWelcome = useMemo(
    () => calcularDentroDe48h(effective.accountCreatedAt, agoraMs),
    [effective.accountCreatedAt, agoraMs]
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
    if (effective.maxAlunos === null) return true;
    return effective.alunosAtivos < effective.maxAlunos;
  }, [effective, adminLivre]);

  useEffect(() => {
    if (loading) return;
    if (!entitlementsConfirmed) return;
    if (!isAuthenticated) return;
    if (data.isRealAdmin) return;
    if (simulatedPlan === "personal_elite") return;
    if (!effective.role || !effective.planTier) return;

    const isPersonalElite = effective.role === "personal" && effective.planTier === "elite";
    if (!isPersonalElite) {
      syncAppIconWithPlan(false).catch(() => {});
    }
  }, [
    loading,
    entitlementsConfirmed,
    isAuthenticated,
    data.isRealAdmin,
    simulatedPlan,
    effective.role,
    effective.planTier,
  ]);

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
      setSimulatedPlan,
    ]
  );

  return <EntitlementsCtx.Provider value={value}>{children}</EntitlementsCtx.Provider>;
}

export function useEntitlements() {
  return useContext(EntitlementsCtx);
}
