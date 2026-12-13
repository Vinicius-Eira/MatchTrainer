import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../services/supabase";
import { calcularProgressoAnamnese } from "./questionnaire-form/anamnese-progress";

export interface AnamnesePendenteItem {
  id: string;
  titulo: string;
  descricao: string;
  dataEnvio: string;
  qtdPerguntas: number;
  respondidas: number;
  progresso: number;
}

export interface AnamneseHistoricoItem {
  id: string;
  titulo: string;
  dataEnvio: string;
  dataResposta: string;
  qtdPerguntas: number;
  respondidas: number;
  progresso: number;
  status: string;
}

const formatarDataBr = (iso?: string | null): string => {
  if (!iso) return "Recente";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "Recente";
  return data.toLocaleDateString("pt-BR");
};

export function useAnamnese(navigation: any) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [temPendente, setTemPendente] = useState(false);
  const [pendente, setPendente] = useState<AnamnesePendenteItem | null>(null);
  const [historico, setHistorico] = useState<AnamneseHistoricoItem[]>([]);

  const carregarQuestionarios = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: conexao, error: errConexao } = await supabase
        .from("conexoes")
        .select("id")
        .eq("usuario_id", user.id)
        .in("status", ["aluno_ativo", "aguardando_assinatura"])
        .order("atualizado_em", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (errConexao || !conexao) {
        setTemPendente(false);
        setPendente(null);
        setHistorico([]);
        return;
      }

      const { data: forms, error: errForms } = await supabase
        .from("questionarios")
        .select(
          `
          *,
          questionario_perguntas (id)
        `
        )
        .eq("conexao_id", conexao.id)
        .order("created_at", { ascending: false });

      if (errForms) throw errForms;

      const lista = Array.isArray(forms) ? forms : [];
      const pendentes = lista.filter((f) => f.status === "pendente");

      if (pendentes.length > 0) {
        const atual = pendentes[0];
        const prog = calcularProgressoAnamnese(atual.perguntas, atual.respostas);
        const qtd = prog.total || atual.questionario_perguntas?.length || 0;

        setTemPendente(true);
        setPendente({
          id: atual.id,
          titulo: atual.titulo || "Questionário Inicial",
          descricao:
            atual.descricao ||
            "Responda às perguntas do seu treinador para alinhar seu planejamento.",
          dataEnvio: formatarDataBr(atual.created_at),
          qtdPerguntas: qtd,
          respondidas: prog.respondidas,
          progresso: prog.progresso,
        });
      } else {
        setTemPendente(false);
        setPendente(null);
      }

      const respondidos = lista.filter(
        (f) => f.status === "respondido" || f.status === "concluido"
      );
      setHistorico(
        respondidos.map((f) => {
          const prog = calcularProgressoAnamnese(f.perguntas, f.respostas);
          const total = prog.total || f.questionario_perguntas?.length || 0;
          const pct = prog.total > 0 ? prog.progresso : 100;
          return {
            id: f.id,
            titulo: f.titulo || "Anamnese",
            dataEnvio: formatarDataBr(f.created_at),
            dataResposta: f.respondido_em ? formatarDataBr(f.respondido_em) : "Concluído",
            qtdPerguntas: total,
            respondidas: prog.total > 0 ? prog.respondidas : total,
            progresso: pct,
            status: "Respondida",
          };
        })
      );
    } catch (error) {
      console.log("Erro ao carregar questionários:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      carregarQuestionarios();
    });

    const unsubscribe = navigation?.addListener?.("focus", () => {
      carregarQuestionarios();
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [navigation, carregarQuestionarios]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    carregarQuestionarios();
  }, [carregarQuestionarios]);

  const abrirQuestionario = useCallback(
    (id: string, titulo: string) => {
      navigation.navigate("QuestionnaireForm", { id, titulo });
    },
    [navigation]
  );

  const voltar = useCallback(() => navigation.goBack(), [navigation]);

  return {
    loading,
    refreshing,
    onRefresh,
    temPendente,
    pendente,
    historico,
    abrirQuestionario,
    voltar,
  };
}
