import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../services/supabase";
import { initBilling, logoutBilling } from "../services/billing/billing-service";

export type FeatureKey =
  | "vitrine_pro"
  | "vitrine_video_pitch"
  | "recebimento_pdf"
  | "congelar_plano"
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
  | "personal_pro"
  | "personal_elite"
  | "aluno_free"
  | "aluno_pro";

interface EntitlementsData {
  role: string | null;
  planCode: string | null;
  planName: string | null;
  isTrial: boolean;
  trialEndsAt: string | null;
  isRealAdmin: boolean;
  unlockedByPersonalElite: boolean;
  alunosAtivos: number;
  maxAlunos: number;
  leadsMes: number;
  maxLeadsMes: number;
  boostAtivo: boolean;
  boostExpiresAt: string | null;
  aiCreditsRemaining: number;
  aiCreditsMonthly: number;
  features: FeatureKey[];
}

interface EntitlementsContext extends EntitlementsData {
  loading: boolean;
  hasFeature: (key: FeatureKey) => boolean;
  canAddAluno: () => boolean;
  refreshEntitlements: () => Promise<void>;
  simulatedPlan: SimulatedPlan;
  setSimulatedPlan: (plan: SimulatedPlan) => void;
}

const PLAN_MATRIX: Record<
  string,
  {
    planName: string;
    maxAlunos: number;
    maxLeadsMes: number;
    aiCreditsRemaining: number;
    aiCreditsMonthly: number;
    features: FeatureKey[];
  }
> = {
  personal_free: {
    planName: "Grátis",
    maxAlunos: 3,
    maxLeadsMes: 2,
    aiCreditsRemaining: 10,
    aiCreditsMonthly: 10,
    features: ["treino_livre_manual"],
  },
  personal_pro: {
    planName: "Pro",
    maxAlunos: 25,
    maxLeadsMes: 10,
    aiCreditsRemaining: 100,
    aiCreditsMonthly: 100,
    features: [
      "vitrine_pro",
      "recebimento_pdf",
      "lembretes_automaticos",
      "treino_ia",
      "importar_pdf_ia",
      "treino_livre_manual",
      "elegivel_boost",
    ],
  },
  personal_elite: {
    planName: "Elite",
    maxAlunos: 999,
    maxLeadsMes: 999,
    aiCreditsRemaining: 350,
    aiCreditsMonthly: 350,
    features: [
      "vitrine_pro",
      "vitrine_video_pitch",
      "recebimento_pdf",
      "congelar_plano",
      "lembretes_automaticos",
      "treino_ia",
      "importar_pdf_ia",
      "bioimpedancia_ia",
      "marca_propria_pdf",
      "elegivel_boost",
      "libera_aluno_pro",
      "treino_livre_manual",
      "smartwatch_sync",
    ],
  },
  aluno_free: {
    planName: "Aluno Grátis",
    maxAlunos: 0,
    maxLeadsMes: 0,
    aiCreditsRemaining: 0,
    aiCreditsMonthly: 0,
    features: [],
  },
  aluno_pro: {
    planName: "Aluno Pro",
    maxAlunos: 0,
    maxLeadsMes: 0,
    aiCreditsRemaining: 15,
    aiCreditsMonthly: 15,
    features: ["treino_ia", "importar_pdf_ia", "bioimpedancia_ia", "smartwatch_sync"],
  },
};

const DEFAULT_DATA: EntitlementsData = {
  role: null,
  planCode: null,
  planName: null,
  isTrial: false,
  trialEndsAt: null,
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
  features: [],
};

const EntitlementsCtx = createContext<EntitlementsContext>({
  ...DEFAULT_DATA,
  loading: true,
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
        setData(DEFAULT_DATA);
        setLoading(false);
        return;
      }

      const userMeta = user.user_metadata || {};
      const rawRole = (userMeta.role as string) || null;
      const role = await detectRole(user.id, rawRole);

      const { data: rpcData, error } = await supabase.rpc("get_my_entitlements", {
        p_role: role,
      });

      if (error) {
        console.log("Erro ao buscar entitlements:", error.message);
        setData({ ...DEFAULT_DATA, role });
        setLoading(false);
        return;
      }

      const row = rpcData;
      setData({
        role,
        planCode: row.plan_code ?? null,
        planName: row.plan_name ?? null,
        isTrial: Boolean(row.is_trial),
        trialEndsAt: row.trial_ends_at ?? null,
        isRealAdmin: Boolean(row.is_real_admin),
        unlockedByPersonalElite: Boolean(row.unlocked_by_personal_elite),
        alunosAtivos: Number(row.alunos_ativos ?? 0),
        maxAlunos: Number(row.max_alunos ?? 0),
        leadsMes: Number(row.leads_mes ?? 0),
        maxLeadsMes: Number(row.max_leads_mes ?? 0),
        boostAtivo: Boolean(row.boost_ativo),
        boostExpiresAt: row.boost_expires_at ?? null,
        aiCreditsRemaining: Number(row.ai_credits_remaining ?? 0),
        aiCreditsMonthly: Number(row.ai_credits_monthly ?? 0),
        features: Array.isArray(row.features) ? row.features : [],
      });
    } catch (err) {
      console.log("Erro inesperado em entitlements:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEntitlements();

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        fetchEntitlements();
        if (event === "SIGNED_IN" && session?.user?.id) {
          initBilling(session.user.id).catch(() => {});
        }
      }
      if (event === "SIGNED_OUT") {
        logoutBilling().catch(() => {});
        setData(DEFAULT_DATA);
        setSimulatedPlan(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [fetchEntitlements]);

  const effective = useMemo<EntitlementsData>(() => {
    if (!simulatedPlan || !data.isRealAdmin) return data;

    const matrix = PLAN_MATRIX[simulatedPlan];
    if (!matrix) return data;

    return {
      ...data,
      planCode: simulatedPlan,
      planName: matrix.planName,
      maxAlunos: matrix.maxAlunos,
      maxLeadsMes: matrix.maxLeadsMes,
      aiCreditsRemaining: matrix.aiCreditsRemaining,
      aiCreditsMonthly: matrix.aiCreditsMonthly,
      features: matrix.features,
    };
  }, [data, simulatedPlan]);

  const hasFeature = useCallback(
    (key: FeatureKey): boolean => {
      if (effective.isRealAdmin && !simulatedPlan) return true;
      return effective.features.includes(key);
    },
    [effective, simulatedPlan]
  );

  const canAddAluno = useCallback((): boolean => {
    if (effective.isRealAdmin && !simulatedPlan) return true;
    return effective.alunosAtivos < effective.maxAlunos;
  }, [effective, simulatedPlan]);

  const value = useMemo<EntitlementsContext>(
    () => ({
      ...effective,
      loading,
      hasFeature,
      canAddAluno,
      refreshEntitlements: fetchEntitlements,
      simulatedPlan,
      setSimulatedPlan,
    }),
    [effective, loading, hasFeature, canAddAluno, fetchEntitlements, simulatedPlan]
  );

  return <EntitlementsCtx.Provider value={value}>{children}</EntitlementsCtx.Provider>;
}

export function useEntitlements() {
  return useContext(EntitlementsCtx);
}
