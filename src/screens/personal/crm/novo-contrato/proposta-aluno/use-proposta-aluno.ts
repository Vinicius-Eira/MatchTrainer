import { useEffect, useState } from "react";
import { LayoutAnimation, Platform, UIManager } from "react-native";
import { useFeedbackModal } from "../../../../../hooks/use-feedback-modal";
import { abrirDocumentoContrato } from "../../../../../services/contrato/contrato-documentos";
import { limparInteresseFuturoMatch } from "../../../../../services/match/interesse-match";
import { supabase } from "../../../../../services/supabase";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

async function buscarPropostaPorConexao(conexaoId: string) {
  const { data: conexao, error: errConn } = await supabase
    .from("conexoes")
    .select("usuario_id, personal_id, status")
    .eq("id", conexaoId)
    .single();

  if (errConn || !conexao) {
    throw new Error("Não foi possível encontrar este vínculo.");
  }

  const [{ data: personal }, { data: contrato, error: errContrato }] = await Promise.all([
    supabase
      .from("personals")
      .select("nome, foto_url, cref_verificado")
      .eq("id", conexao.personal_id)
      .maybeSingle(),
    supabase
      .from("planos")
      .select("*")
      .eq("conexao_id", conexaoId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (errContrato) {
    throw new Error(errContrato.message);
  }

  if (!contrato) {
    throw new Error("Nenhuma proposta comercial encontrada para esta conexão.");
  }

  return {
    personalNome: personal?.nome || "Treinador",
    personalFoto: personal?.foto_url || null,
    personalVerificado: Boolean(personal?.cref_verificado),
    proposta: contrato,
  };
}

export function usePropostaAluno(route: any, navigation: any) {
  const feedback = useFeedbackModal();
  const conexaoId = route?.params?.conexaoId;

  const [proposta, setProposta] = useState<any>(null);
  const [personalNome, setPersonalNome] = useState<string>("Treinador");
  const [personalFoto, setPersonalFoto] = useState<string | null>(null);
  const [personalVerificado, setPersonalVerificado] = useState<boolean>(false);
  const [regrasExpandidas, setRegrasExpandidas] = useState<boolean>(true);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [abrindoDocumento, setAbrindoDocumento] = useState<boolean>(false);
  const [modalSucessoVisivel, setModalSucessoVisivel] = useState<boolean>(false);

  useEffect(() => {
    let ativo = true;

    if (!conexaoId) {
      setLoadingData(false);
      feedback.mostrar({
        variant: "danger",
        title: "Erro de Rota",
        message: "Nenhuma conexão encontrada.",
        onConfirm: () => {
          if (navigation.canGoBack()) navigation.goBack();
        },
      });
      return;
    }

    const carregar = () => {
      buscarPropostaPorConexao(conexaoId)
        .then((res) => {
          if (!ativo) return;
          setPersonalNome(res.personalNome);
          setPersonalFoto(res.personalFoto);
          setPersonalVerificado(res.personalVerificado);
          setProposta(res.proposta);
        })
        .catch((error: any) => {
          if (!ativo) return;
          feedback.mostrar({
            variant: "danger",
            title: "Proposta Indisponível",
            message: error.message || "Houve um problema ao carregar o contrato.",
            onConfirm: () => {
              if (navigation.canGoBack()) navigation.goBack();
            },
          });
        })
        .finally(() => {
          if (ativo) setLoadingData(false);
        });
    };

    carregar();
    const unsubscribe = navigation.addListener("focus", carregar);

    return () => {
      ativo = false;
      unsubscribe();
    };
  }, [conexaoId, navigation]);

  const toggleRegras = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setRegrasExpandidas((prev) => !prev);
  };

  const handleAbrirDocumentoOriginal = async () => {
    if (!proposta?.documento_original_url || abrindoDocumento) return;

    setAbrindoDocumento(true);
    try {
      await abrirDocumentoContrato(proposta.documento_original_url);
    } catch (error: any) {
      feedback.mostrar({
        variant: "danger",
        title: "Documento Indisponível",
        message: error.message || "Não foi possível abrir o documento anexo.",
      });
    } finally {
      setAbrindoDocumento(false);
    }
  };

  const handleAceitarProposta = async () => {
    if (!proposta?.id || !conexaoId) return;

    setLoading(true);
    try {
      const { error } = await supabase.rpc("aceitar_contrato_aluno", {
        p_conexao_id: conexaoId,
        p_plano_id: proposta.id,
      });

      if (error) throw error;

      await limparInteresseFuturoMatch("match").catch(() => {});

      setProposta((prev: any) => (prev ? { ...prev, status: "ativo" } : prev));
      setModalSucessoVisivel(true);
    } catch (error: any) {
      feedback.mostrar({
        variant: error?.hint === "LIMITE_ALUNOS" ? "warning" : "danger",
        title: error?.hint === "LIMITE_ALUNOS" ? "Vagas esgotadas" : "Erro ao Assinar",
        message: error.message || "Tivemos um problema ao oficializar a assinatura. Tente novamente.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNegociar = () => {
    navigation.navigate("Chat", {
      conexaoId,
      nomeOutro: personalNome,
      fotoOutro: personalFoto,
      tipoUsuarioLogado: "aluno",
    });
  };

  return {
    state: {
      proposta,
      personalNome,
      personalFoto,
      personalVerificado,
      regrasExpandidas,
      loadingData,
      loading,
      abrindoDocumento,
      modalSucessoVisivel,
      conexaoId,
    },
    feedbackModal: feedback.props,
    actions: {
      toggleRegras,
      handleAbrirDocumentoOriginal,
      handleAceitarProposta,
      handleNegociar,
      setModalSucessoVisivel,
      navigation,
    },
  };
}