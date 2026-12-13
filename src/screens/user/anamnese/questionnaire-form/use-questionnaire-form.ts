import { useCallback, useEffect, useMemo, useState } from "react";
import type { FeedbackModalVariant } from "../../../../components/ui/feedback-modal";
import { supabase } from "../../../../services/supabase";
import {
  calcularProgressoAnamnese,
  filtrarPerguntasAtivas,
  obterChavePergunta,
  obterRespostaPergunta,
  temRespostaValida,
} from "./anamnese-progress";

export interface QuestionnaireFeedbackState {
  visible: boolean;
  variant: FeedbackModalVariant;
  kicker?: string;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirmAction?: () => void;
}

const FEEDBACK_INICIAL: QuestionnaireFeedbackState = {
  visible: false,
  variant: "success",
  title: "",
  message: "",
};

export function useQuestionnaireForm(navigation: any, route: any) {
  const { id: questionarioIdUrl, titulo: tituloRoute, conexaoId, leituraModoPersonal, alunoNome } = route.params || {};

  const [titulo, setTitulo] = useState(tituloRoute || "Carregando...");
  const [perguntas, setPerguntas] = useState<any[]>([]);
  const [respostas, setRespostas] = useState<Record<string, any>>({});
  const [enviando, setEnviando] = useState(false);
  const [questionarioId, setQuestionarioId] = useState<string | null>(questionarioIdUrl || null);
  const [statusQuestionario, setStatusQuestionario] = useState<string | null>(null);
  const [enviadoEm, setEnviadoEm] = useState<string | null>(null);
  const [respondidoEm, setRespondidoEm] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [semQuestionario, setSemQuestionario] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState<QuestionnaireFeedbackState>(FEEDBACK_INICIAL);

  const fecharFeedback = useCallback(() => {
    setFeedbackModal((prev) => ({ ...prev, visible: false, onConfirmAction: undefined }));
  }, []);

  const abrirFeedback = useCallback((cfg: Omit<QuestionnaireFeedbackState, "visible">) => {
    setFeedbackModal({ ...cfg, visible: true });
  }, []);

  useEffect(() => {
    let isMounted = true;

    const carregarDados = async () => {
      try {
        let queryId = questionarioIdUrl || null;

        if (leituraModoPersonal) {
          if (!conexaoId) {
            if (isMounted) {
              setSemQuestionario(true);
              setCarregando(false);
            }
            return;
          }

          const { data: questPersonal, error: errQuestPersonal } = await supabase
            .from("questionarios")
            .select("id")
            .eq("conexao_id", conexaoId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (errQuestPersonal || !questPersonal) {
            if (isMounted) {
              setSemQuestionario(true);
              setCarregando(false);
            }
            return;
          }

          queryId = questPersonal.id;
          if (isMounted) setQuestionarioId(questPersonal.id);
        }

        if (!queryId) {
          if (isMounted) setCarregando(false);
          return;
        }

        const { data, error } = await supabase
          .from("questionarios")
          .select("titulo, perguntas, respostas, status, created_at, respondido_em")
          .eq("id", queryId)
          .maybeSingle();

        if (!error && data && isMounted) {
          setTitulo(data.titulo || "Anamnese");
          setPerguntas(filtrarPerguntasAtivas(data.perguntas));
          setStatusQuestionario(data.status || null);
          setEnviadoEm(data.created_at || null);
          setRespondidoEm(data.respondido_em || null);

          if (data.respostas && typeof data.respostas === "object") {
            setRespostas(data.respostas);
          }
        } else if (leituraModoPersonal && isMounted) {
          setSemQuestionario(true);
        }
      } finally {
        if (isMounted) setCarregando(false);
      }
    };

    carregarDados();
    return () => {
      isMounted = false;
    };
  }, [questionarioIdUrl, conexaoId, leituraModoPersonal]);

  const resumoProgresso = useMemo(
    () => calcularProgressoAnamnese(perguntas, respostas),
    [perguntas, respostas]
  );

  const atualizarResposta = useCallback(
    (idPergunta: string, valor: any) => {
      if (leituraModoPersonal) return;
      setRespostas((prev) => ({ ...prev, [String(idPergunta)]: valor }));
    },
    [leituraModoPersonal]
  );

  const validarEEnviar = async () => {
    if (leituraModoPersonal) return navigation.goBack();

    const perguntasAtivas = filtrarPerguntasAtivas(perguntas);
    const faltam = perguntasAtivas.filter((p, idx) => {
      if (!p.obrigatorio) return false;
      const val = obterRespostaPergunta(respostas, p, idx);
      return !temRespostaValida(val);
    });

    if (faltam.length > 0) {
      abrirFeedback({
        variant: "warning",
        kicker: "CAMPOS OBRIGATÓRIOS",
        title: "Faltam respostas",
        message: `Responda ${faltam.length === 1 ? "a pergunta obrigatória pendente" : `as ${faltam.length} perguntas obrigatórias pendentes`} antes de finalizar.`,
        confirmText: "Revisar",
      });
      return;
    }

    const respostasLimpas: Record<string, any> = {};
    perguntasAtivas.forEach((p, idx) => {
      const chave = obterChavePergunta(p, idx);
      const val = obterRespostaPergunta(respostas, p, idx);
      if (temRespostaValida(val)) {
        respostasLimpas[chave] = typeof val === "string" ? val.trim() : val;
      }
    });

    setEnviando(true);
    try {
      const { error: updateError } = await supabase
        .from("questionarios")
        .update({
          status: "respondido",
          respondido_em: new Date().toISOString(),
          respostas: respostasLimpas,
        })
        .eq("id", questionarioId);

      if (updateError) throw updateError;

      const resumoFinal = calcularProgressoAnamnese(perguntasAtivas, respostasLimpas);
      setRespostas(respostasLimpas);
      setStatusQuestionario("respondido");

      abrirFeedback({
        variant: "success",
        kicker: resumoFinal.progresso === 100 ? "CONCLUÍDO · 100%" : "ANAMNESE CONCLUÍDA",
        title: "Anamnese enviada com sucesso",
        message:
          "Suas respostas foram salvas e enviadas ao seu personal para montar ou ajustar o seu planejamento.",
        confirmText: "Voltar ao Check-in",
        onConfirmAction: () => {
          fecharFeedback();
          navigation.goBack();
        },
      });
    } catch {
      abrirFeedback({
        variant: "danger",
        kicker: "ERRO NO ENVIO",
        title: "Não foi possível enviar",
        message: "Verifique sua conexão com a internet e tente novamente.",
        confirmText: "Entendi",
      });
    } finally {
      setEnviando(false);
    }
  };

  const voltar = useCallback(() => {
    if (leituraModoPersonal || resumoProgresso.respondidas === 0) {
      navigation.goBack();
      return;
    }

    abrirFeedback({
      variant: "danger",
      kicker: "SAIR SEM ENVIAR",
      title: "Cancelar preenchimento?",
      message: "As respostas preenchidas até agora ainda não foram enviadas e serão descartadas.",
      cancelText: "Continuar",
      confirmText: "Sair",
      onConfirmAction: () => {
        fecharFeedback();
        navigation.goBack();
      },
    });
  }, [leituraModoPersonal, resumoProgresso.respondidas, navigation, abrirFeedback, fecharFeedback]);

  const confirmarFeedback = useCallback(() => {
    if (feedbackModal.onConfirmAction) {
      feedbackModal.onConfirmAction();
      return;
    }
    fecharFeedback();
  }, [feedbackModal, fecharFeedback]);

  const cancelarFeedback = useCallback(() => {
    if (feedbackModal.variant === "success" && feedbackModal.onConfirmAction) {
      feedbackModal.onConfirmAction();
      return;
    }
    fecharFeedback();
  }, [feedbackModal, fecharFeedback]);

  return {
    titulo,
    perguntas,
    respostas,
    atualizarResposta,
    validarEEnviar,
    voltar,
    enviando,
    leituraModoPersonal,
    alunoNome: alunoNome as string | undefined,
    statusQuestionario,
    enviadoEm,
    respondidoEm,
    carregando,
    semQuestionario,
    totalPerguntas: resumoProgresso.total,
    respondidasCount: resumoProgresso.respondidas,
    progressoPct: resumoProgresso.progresso,
    feedbackModal,
    confirmarFeedback,
    cancelarFeedback,
  };
}
