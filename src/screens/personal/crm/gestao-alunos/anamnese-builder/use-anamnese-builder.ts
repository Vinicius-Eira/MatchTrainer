import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { type TextInputRef } from "../../../../../components/ui/text";
import { supabase } from "../../../../../services/supabase";
import {
  normalizarPerguntas,
  normalizarTipoPergunta,
  OPCOES_INICIAIS,
  PerguntaAnamnese,
  TipoPergunta,
} from "./types";

type CampoOpcao = TextInputRef;

export type StatusSalvamento = "ocioso" | "salvando" | "salvo" | "erro";

export function useAnamneseBuilder(route: any, navigation: any) {
  const conexaoIdTarget = route?.params?.conexaoIdTarget as string | undefined;

  const [title, setTitle] = useState("Questionário Inicial VIP");
  const [questions, setQuestions] = useState<PerguntaAnamnese[]>([]);
  const [loading, setLoading] = useState(false);
  const [carregandoInicial, setCarregandoInicial] = useState(true);
  const [statusSalvamento, setStatusSalvamento] = useState<StatusSalvamento>("ocioso");

  const [modalVisible, setModalVisible] = useState(false);
  const [modalSucessoVisivel, setModalSucessoVisivel] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newQuestionType, setNewQuestionType] = useState<TipoPergunta>("texto");
  const [newQuestionOptions, setNewQuestionOptions] = useState<string[]>(OPCOES_INICIAIS);
  const [isRequired, setIsRequired] = useState(true);

  const templateIdRef = useRef<string | null>(null);
  const titleRef = useRef(title);
  const questionsRef = useRef<PerguntaAnamnese[]>(questions);
  const saveQueueRef = useRef<Promise<{ ok: boolean; error?: string }>>(Promise.resolve({ ok: true }));
  const opcaoRefs = useRef<(CampoOpcao | null)[]>([]);
  const focarOpcaoRef = useRef<number | null>(null);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  useEffect(() => {
    let ativo = true;
    const carregarTemplate = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.user || !ativo) return;

        const { data, error } = await supabase
          .from("anamnesis_templates")
          .select("*")
          .eq("personal_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1);

        if (error) {
          console.log("Erro ao carregar template de anamnese:", error.message);
          return;
        }

        const registro = Array.isArray(data) ? data[0] : null;
        if (registro && ativo) {
          templateIdRef.current = String(registro.id);
          const tituloCarregado = registro.title || "Questionário Inicial VIP";
          const perguntasCarregadas = normalizarPerguntas(registro.questions);
          setTitle(tituloCarregado);
          setQuestions(perguntasCarregadas);
        }
      } finally {
        if (ativo) setCarregandoInicial(false);
      }
    };
    carregarTemplate();
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (focarOpcaoRef.current === null) return;
    const alvo = opcaoRefs.current[focarOpcaoRef.current];
    focarOpcaoRef.current = null;
    alvo?.focus();
  }, [newQuestionOptions.length]);

  const persistirTemplate = useCallback(
    (perguntasAlvo: PerguntaAnamnese[], tituloAlvo: string) => {
      const tituloLimpo = tituloAlvo.trim() || "Questionário Inicial VIP";
      const tarefa = async (): Promise<{ ok: boolean; error?: string }> => {
        setStatusSalvamento("salvando");
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (!session?.user) {
            setStatusSalvamento("erro");
            return { ok: false, error: "Sessão expirada. Faça login novamente." };
          }

          const { data: atualizados, error: errUpdate } = await supabase
            .from("anamnesis_templates")
            .update({ title: tituloLimpo, questions: perguntasAlvo })
            .eq("personal_id", session.user.id)
            .select("id");

          if (errUpdate) {
            setStatusSalvamento("erro");
            return { ok: false, error: errUpdate.message };
          }

          if (Array.isArray(atualizados) && atualizados.length > 0) {
            templateIdRef.current = String(atualizados[0].id);
            setStatusSalvamento("salvo");
            return { ok: true };
          }

          const { data: criado, error: errInsert } = await supabase
            .from("anamnesis_templates")
            .insert([{ personal_id: session.user.id, title: tituloLimpo, questions: perguntasAlvo }])
            .select("id")
            .single();

          if (errInsert || !criado?.id) {
            setStatusSalvamento("erro");
            return { ok: false, error: errInsert?.message || "Não foi possível salvar o formulário." };
          }

          templateIdRef.current = String(criado.id);
          setStatusSalvamento("salvo");
          return { ok: true };
        } catch (err: any) {
          setStatusSalvamento("erro");
          return { ok: false, error: err?.message || "Erro inesperado ao salvar formulário." };
        }
      };

      const proxima = saveQueueRef.current.then(tarefa, tarefa);
      saveQueueRef.current = proxima;
      return proxima;
    },
    []
  );

  const resetarFormulario = () => {
    setEditingId(null);
    setNewQuestionText("");
    setNewQuestionType("texto");
    setNewQuestionOptions(OPCOES_INICIAIS);
    setIsRequired(true);
  };

  const abrirNovaPergunta = () => {
    resetarFormulario();
    setModalVisible(true);
  };

  const abrirEdicao = useCallback((q: PerguntaAnamnese) => {
    setEditingId(q.id);
    setNewQuestionText(q.pergunta || "");
    setNewQuestionType(normalizarTipoPergunta(q.tipo));
    const opcoes = Array.isArray(q.opcoes) && q.opcoes.length > 0 ? [...q.opcoes] : OPCOES_INICIAIS;
    setNewQuestionOptions(opcoes.length >= 2 ? opcoes : [...opcoes, ""]);
    setIsRequired(q.obrigatorio !== false);
    setModalVisible(true);
  }, []);

  const fecharModal = () => {
    setModalVisible(false);
    resetarFormulario();
  };

  const atualizarOpcao = (index: number, valor: string) => {
    setNewQuestionOptions((prev) => prev.map((op, i) => (i === index ? valor : op)));
  };

  const adicionarOpcao = () => {
    focarOpcaoRef.current = newQuestionOptions.length;
    setNewQuestionOptions((prev) => [...prev, ""]);
  };

  const removerOpcao = (index: number) => {
    setNewQuestionOptions((prev) => (prev.length <= 1 ? [""] : prev.filter((_, i) => i !== index)));
  };

  const handleAddQuestion = async () => {
    if (newQuestionText.trim() === "") {
      Alert.alert("Atenção", "Digite a pergunta antes de adicionar.");
      return;
    }
    const opcoesValidas = newQuestionOptions.map((op) => op.trim()).filter(Boolean);
    if (newQuestionType === "multipla" && opcoesValidas.length < 2) {
      Alert.alert("Atenção", "Adicione pelo menos duas alternativas para perguntas de opções.");
      return;
    }
    const dados = {
      pergunta: newQuestionText.trim(),
      tipo: newQuestionType,
      obrigatorio: isRequired,
      opcoes: newQuestionType === "multipla" ? opcoesValidas : [],
    };

    const proximas = editingId
      ? questionsRef.current.map((q) => (q.id === editingId ? { ...q, ...dados } : q))
      : [...questionsRef.current, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...dados }];

    setQuestions(proximas);
    fecharModal();

    const resultado = await persistirTemplate(proximas, titleRef.current);
    if (!resultado.ok) {
      Alert.alert("Erro ao salvar", resultado.error || "Não foi possível salvar a alteração no servidor.");
    }
  };

  const reordenarPerguntas = useCallback(
    async (novaOrdem: PerguntaAnamnese[]) => {
      setQuestions(novaOrdem);
      const resultado = await persistirTemplate(novaOrdem, titleRef.current);
      if (!resultado.ok) {
        Alert.alert("Erro ao salvar ordem", resultado.error || "Não foi possível salvar a nova ordem.");
      }
    },
    [persistirTemplate]
  );

  const removerPergunta = useCallback(
    async (id: string) => {
      const proximas = questionsRef.current.filter((q) => q.id !== id);
      setQuestions(proximas);
      const resultado = await persistirTemplate(proximas, titleRef.current);
      if (!resultado.ok) {
        Alert.alert("Erro ao excluir", resultado.error || "Não foi possível remover a pergunta no servidor.");
      }
    },
    [persistirTemplate]
  );

  const confirmarRemocao = useCallback(
    (q: PerguntaAnamnese) => {
      Alert.alert("Excluir pergunta?", `"${q.pergunta}" será removida do formulário.`, [
        { text: "Cancelar", style: "cancel" },
        { text: "Excluir", style: "destructive", onPress: () => removerPergunta(q.id) },
      ]);
    },
    [removerPergunta]
  );

  const confirmarLimparTudo = useCallback(() => {
    if (questionsRef.current.length === 0) return;
    Alert.alert(
      "Limpar formulário?",
      "Todas as perguntas deste modelo serão removidas e a alteração será salva imediatamente.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Limpar tudo",
          style: "destructive",
          onPress: async () => {
            setQuestions([]);
            const resultado = await persistirTemplate([], titleRef.current);
            if (!resultado.ok) {
              Alert.alert("Erro ao limpar", resultado.error || "Não foi possível limpar o formulário.");
            }
          },
        },
      ]
    );
  }, [persistirTemplate]);

  const salvarTitulo = useCallback(async () => {
    await persistirTemplate(questionsRef.current, titleRef.current);
  }, [persistirTemplate]);

  const voltar = useCallback(async () => {
    await persistirTemplate(questionsRef.current, titleRef.current);
    navigation.goBack();
  }, [navigation, persistirTemplate]);

  const enviarParaOAluno = async () => {
    setLoading(true);
    try {
      const resTemplate = await persistirTemplate(questionsRef.current, titleRef.current);
      if (!resTemplate.ok) {
        Alert.alert("Erro", resTemplate.error || "Falha ao salvar o formulário. Tente novamente.");
        return;
      }

      if (questionsRef.current.length === 0) {
        Alert.alert(
          "Formulário vazio salvo",
          "O modelo sem perguntas foi salvo. Adicione ao menos uma pergunta antes de enviar ao aluno."
        );
        return;
      }

      if (!conexaoIdTarget) {
        Alert.alert(
          "Modelo salvo",
          "O formulário foi salvo, mas não foi possível identificar o vínculo do aluno. Volte à ficha e tente novamente."
        );
        return;
      }

      const tituloFinal = titleRef.current.trim() || "Questionário Inicial VIP";
      const payloadQuestionario = {
        conexao_id: conexaoIdTarget,
        titulo: tituloFinal,
        descricao: "Seu treinador enviou um questionário. Por favor, responda para alinhar seu planejamento.",
        perguntas: questionsRef.current,
        respostas: {},
        status: "pendente",
      };

      const { data: existente, error: errBusca } = await supabase
        .from("questionarios")
        .select("id")
        .eq("conexao_id", conexaoIdTarget)
        .eq("status", "pendente")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (errBusca) throw errBusca;

      if (existente?.id) {
        const { data: updated, error } = await supabase
          .from("questionarios")
          .update(payloadQuestionario)
          .eq("id", existente.id)
          .select("id")
          .single();
        if (error || !updated?.id) throw error || new Error("Falha ao atualizar questionário do aluno.");
      } else {
        const { data: inserted, error } = await supabase
          .from("questionarios")
          .insert([payloadQuestionario])
          .select("id")
          .single();
        if (error || !inserted?.id) throw error || new Error("Falha ao criar questionário do aluno.");
      }

      setModalSucessoVisivel(true);
    } catch (error: any) {
      console.log("Erro ao enviar anamnese:", error?.message || error);
      Alert.alert("Erro", "Falha ao enviar anamnese para o aluno. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return {
    title,
    setTitle,
    questions,
    loading,
    carregandoInicial,
    statusSalvamento,
    modalVisible,
    modalSucessoVisivel,
    setModalSucessoVisivel,
    editingId,
    newQuestionText,
    setNewQuestionText,
    newQuestionType,
    setNewQuestionType,
    newQuestionOptions,
    isRequired,
    setIsRequired,
    opcaoRefs,
    abrirNovaPergunta,
    abrirEdicao,
    fecharModal,
    atualizarOpcao,
    adicionarOpcao,
    removerOpcao,
    handleAddQuestion,
    reordenarPerguntas,
    confirmarRemocao,
    confirmarLimparTudo,
    salvarTitulo,
    voltar,
    enviarParaOAluno,
  };
}
