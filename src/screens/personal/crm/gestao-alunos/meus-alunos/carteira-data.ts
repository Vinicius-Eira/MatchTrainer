import type { FeedbackModalVariant } from "../../../../../components/ui/feedback-modal";
import { supabase } from "../../../../../services/supabase";

export interface MeusAlunosFeedbackState {
  visible: boolean;
  variant: FeedbackModalVariant;
  kicker?: string;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirmAction?: () => Promise<void> | void;
}

export interface AlunoAtivoItem {
  id: string;
  conexao_id: string;
  nome: string;
  email: string | null;
  foto_url: string | null;
  modalidade: string;
  origem: "convite" | "match";
  dia_vencimento: number | null;
  valor_mensal: number | null;
  frequencia: string | null;
  status_plano: string | null;
  usuarioCompleto: any;
}

export interface ConviteItem {
  id: string;
  nome: string;
  email: string;
  modalidade: string;
  frequencia_pagamento: string;
  valor_mensalidade: number;
  dia_vencimento: number;
  status: "pendente" | "utilizado" | "aceito" | "expirado" | "revogado" | string;
  expires_at: string | null;
  usado_em: string | null;
  revogado_em: string | null;
  tentativas_falhas: number;
  max_tentativas: number;
  possui_documento: boolean;
}

export interface ConviteReemitidoInfo {
  nome: string;
  email: string;
  codigo: string;
  expiraEm: string;
}

export async function buscarDadosCarteira() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ativos: [] as AlunoAtivoItem[], convites: [] as ConviteItem[] };
  }

  const [{ data: conexoesData, error: errConn }, { data: convitesData, error: errConvites }] = await Promise.all([
    supabase
      .from("conexoes")
      .select("id, usuario_id, modalidade, status")
      .eq("personal_id", user.id)
      .eq("status", "aluno_ativo"),
    supabase.rpc("listar_convites_personal"),
  ]);

  if (errConn) throw errConn;
  if (errConvites) throw errConvites;

  const convites: ConviteItem[] = Array.isArray(convitesData) ? convitesData : [];
  const emailsConvite = new Set(convites.map((c) => c.email?.toLowerCase().trim()).filter(Boolean));

  const conexoes = conexoesData || [];
  let ativos: AlunoAtivoItem[] = [];

  if (conexoes.length > 0) {
    const alunoIds = conexoes.map((c) => c.usuario_id).filter(Boolean);
    const conexaoIds = conexoes.map((c) => c.id);

    const [{ data: usuariosData, error: errUsuarios }, { data: planosData, error: errPlanos }] = await Promise.all([
      supabase.from("usuarios").select("*").in("id", alunoIds),
      supabase
        .from("planos")
        .select("conexao_id, modalidade, valor_mensal, dia_vencimento, frequencia, status, origem_contrato")
        .in("conexao_id", conexaoIds)
        .in("status", ["ativo", "congelado"]),
    ]);

    if (errUsuarios) throw errUsuarios;
    if (errPlanos) throw errPlanos;

    const usuariosMap = new Map((usuariosData || []).map((u) => [u.id, u]));
    const planosMap = new Map((planosData || []).map((p) => [p.conexao_id, p]));

    ativos = conexoes
      .map((conn) => {
        const userRow = usuariosMap.get(conn.usuario_id);
        if (!userRow) return null;
        const plano = planosMap.get(conn.id);

        const emailNorm = userRow.email?.toLowerCase().trim() || "";
        const prefs =
          typeof userRow.preferencias === "string"
            ? (() => {
                try {
                  return JSON.parse(userRow.preferencias);
                } catch {
                  return {};
                }
              })()
            : userRow.preferencias || {};

        const isConvite =
          plano?.origem_contrato === "convite" ||
          prefs?.criado_pelo_personal === true ||
          (emailNorm.length > 0 && emailsConvite.has(emailNorm));

        return {
          id: userRow.id,
          conexao_id: conn.id,
          nome: userRow.nome || "Aluno",
          email: userRow.email || null,
          foto_url: userRow.foto_url || null,
          modalidade: plano?.modalidade || conn.modalidade || "Consultoria",
          origem: isConvite ? "convite" : "match",
          dia_vencimento: plano?.dia_vencimento ?? null,
          valor_mensal: plano?.valor_mensal ?? null,
          frequencia: plano?.frequencia ?? null,
          status_plano: plano?.status ?? "ativo",
          usuarioCompleto: userRow,
        };
      })
      .filter(Boolean) as AlunoAtivoItem[];
  }

  return { ativos, convites };
}
