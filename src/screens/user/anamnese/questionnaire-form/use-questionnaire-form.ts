import { useState, useEffect } from "react";
import { Alert } from "react-native";
import { supabase } from "../../../../services/supabase";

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
          setPerguntas(Array.isArray(data.perguntas) ? data.perguntas : []);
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

  const atualizarResposta = (idPergunta: string, valor: any) => {
    if (leituraModoPersonal) return; 
    setRespostas(prev => ({ ...prev, [idPergunta]: valor }));
  };

  const validarEEnviar = async () => {
    if (leituraModoPersonal) return navigation.goBack();

    const faltam = perguntas.filter((p) => {
      if (!p.obrigatorio) return false;
      const val = respostas[p.id];
      if (val === undefined || val === null) return true;
      if (Array.isArray(val)) return val.length === 0;
      return String(val).trim() === "";
    });
    if (faltam.length > 0) return Alert.alert("Atenção", "Responda todas as perguntas obrigatórias antes de enviar.");

    setEnviando(true);
    try {
      const { error: updateError } = await supabase
        .from('questionarios')
        .update({ 
          status: 'respondido', 
          respondido_em: new Date().toISOString(),
          respostas: respostas 
        })
        .eq('id', questionarioId);

      if (updateError) throw updateError;
      Alert.alert("Check-in Enviado! ✅", "Respostas salvas.", [{ text: "OK", onPress: () => navigation.goBack() }]);
    } catch {
      Alert.alert("Erro", "Problema ao enviar. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  const voltar = () => {
    if (leituraModoPersonal) return navigation.goBack();
    Alert.alert("Cancelar Check-in?", "Suas respostas não serão salvas.", [
      { text: "Continuar", style: "cancel" },
      { text: "Sair", style: "destructive", onPress: () => navigation.goBack() }
    ]);
  };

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
  };
}