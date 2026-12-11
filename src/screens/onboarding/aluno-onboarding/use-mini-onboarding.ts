import { useEffect, useState } from "react";
import { LayoutAnimation, Platform, UIManager } from "react-native";
import * as ImagePicker from "expo-image-picker";
import type { FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { uploadImageToStorage } from "../../../services/storage/media-service";
import { supabase } from "../../../services/supabase";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

async function carregarContextoMiniOnboarding(conexaoId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: conexao } = await supabase
    .from("conexoes")
    .select("personal_id")
    .eq("id", conexaoId)
    .maybeSingle();

  let personal = null;
  if (conexao?.personal_id) {
    const { data: pData } = await supabase
      .from("personals")
      .select("id, nome, foto_url")
      .eq("id", conexao.personal_id)
      .maybeSingle();
    personal = pData;
  }

  return {
    alunoId: user?.id || null,
    personalId: conexao?.personal_id || null,
    personal,
  };
}

export function useMiniOnboarding(route: any, navigation: any) {
  const { conexaoId } = route.params || {};

  const totalPassos = 3;
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [personalInfo, setPersonalInfo] = useState<any>(null);
  const [personalId, setPersonalId] = useState<string | null>(null);
  const [alunoIdAuth, setAlunoIdAuth] = useState<string | null>(null);

  const [telefone, setTelefone] = useState("");
  const [cidade, setCidade] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [peso, setPeso] = useState("");
  const [altura, setAltura] = useState("");

  const [temRestricao, setTemRestricao] = useState<boolean | null>(null);
  const [detalhes, setDetalhes] = useState("");

  const [fotoAluno, setFotoAluno] = useState<string | null>(null);
  const [fotoAlterada, setFotoAlterada] = useState(false);
  const [inputFocado, setInputFocado] = useState<string | null>(null);

  const [feedbackModal, setFeedbackModal] = useState({
    visible: !conexaoId,
    variant: (conexaoId ? "warning" : "danger") as FeedbackModalVariant,
    title: conexaoId ? "" : "Erro",
    message: conexaoId ? "" : "Conexão não encontrada. Tente validar o convite novamente.",
  });

  const mostrarFeedback = (variant: FeedbackModalVariant, title: string, message: string) => {
    setFeedbackModal({ visible: true, variant, title, message });
  };

  const fecharFeedback = () => {
    setFeedbackModal((prev) => ({ ...prev, visible: false }));
  };

  useEffect(() => {
    let ativo = true;

    if (!conexaoId) {
      navigation.goBack();
      return;
    }

    carregarContextoMiniOnboarding(conexaoId)
      .then((res) => {
        if (!ativo) return;
        if (res.alunoId) setAlunoIdAuth(res.alunoId);
        if (res.personalId) setPersonalId(res.personalId);
        if (res.personal) setPersonalInfo(res.personal);
      })
      .catch((error) => {
        console.log("Erro ao buscar dados do MiniOnboarding:", error);
      });

    return () => {
      ativo = false;
    };
  }, [conexaoId, navigation]);

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        mostrarFeedback("warning", "Permissão Negada", "Precisamos de acesso à galeria para selecionar a foto.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setFotoAluno(result.assets[0].uri);
        setFotoAlterada(true);
      }
    } catch {
      mostrarFeedback("danger", "Erro", "Não foi possível carregar a foto.");
    }
  };

  const formatarWhatsApp = (t: string) => {
    let v = t.replace(/\D/g, "");
    if (v.length > 2) v = v.replace(/^(\d{2})(\d)/g, "($1) $2");
    if (v.length > 7) v = v.replace(/(\d{5})(\d)/, "$1-$2");
    setTelefone(v.substring(0, 15));
  };

  const formatarData = (t: string) => {
    let v = t.replace(/\D/g, "");
    if (v.length > 2) v = v.replace(/^(\d{2})(\d)/g, "$1/$2");
    if (v.length > 5) v = v.replace(/^(\d{2})\/(\d{2})(\d)/g, "$1/$2/$3");
    setDataNascimento(v);
  };

  const formatarPeso = (t: string) => setPeso(t.replace(/[^0-9.,]/g, "").replace(",", "."));
  const formatarAltura = (t: string) => setAltura(t.replace(/[^0-9]/g, ""));

  const handleNext = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (!telefone || !dataNascimento || !peso || !altura || !cidade) {
        mostrarFeedback("warning", "Atenção", "Preencha cidade, data de nascimento, WhatsApp, altura e peso para continuar.");
        return;
      }
      setStep(3);
    }
  };

  const handleFinalizar = async () => {
    if (temRestricao === null) {
      mostrarFeedback("warning", "Atenção", "Informe se possui alguma restrição física ou médica.");
      return;
    }
    if (temRestricao && detalhes.trim() === "") {
      mostrarFeedback("warning", "Atenção", "Por favor, detalhe sua restrição para a sua segurança.");
      return;
    }
    if (!alunoIdAuth) {
      mostrarFeedback("danger", "Sessão Inválida", "Faça login novamente para concluir seu perfil.");
      return;
    }

    setLoading(true);
    try {
      let dataBanco = null;
      if (dataNascimento.length === 10) {
        const parts = dataNascimento.split("/");
        dataBanco = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }

      let fotoUrlPublica: string | null = null;
      if (fotoAlterada && fotoAluno) {
        try {
          fotoUrlPublica = await uploadImageToStorage(fotoAluno, alunoIdAuth, "avatar");
        } catch (upErr) {
          console.log("Aviso upload avatar:", upErr);
        }
      }

      const { data: userAtual } = await supabase
        .from("usuarios")
        .select("preferencias")
        .eq("id", alunoIdAuth)
        .maybeSingle();

      const preferenciasAntigas = userAtual?.preferencias || {};

      const payloadUsuario: any = {
        telefone: telefone.trim(),
        cidade: cidade.trim(),
        data_nascimento: dataBanco,
        peso: peso ? parseFloat(peso) : null,
        altura: altura ? parseFloat(altura) : null,
        setup_completo: true,
        preferencias: {
          ...preferenciasAntigas,
          origem_setup: "convite_direto",
        },
      };

      if (fotoUrlPublica) payloadUsuario.foto_url = fotoUrlPublica;

      const { error: errorUser } = await supabase
        .from("usuarios")
        .update(payloadUsuario)
        .eq("id", alunoIdAuth);
      if (errorUser) throw errorUser;

      const idPersonalFinal = personalInfo?.id || personalId;
      if (idPersonalFinal) {
        const { error: errorAnamnese } = await supabase.from("anamneses").insert([
          {
            usuario_id: alunoIdAuth,
            personal_id: idPersonalFinal,
            objetivo: "Alinhado com o Personal",
            nivel_experiencia: "Definido pelo Personal",
            tem_restricao: temRestricao,
            detalhes_restricao: temRestricao ? detalhes.trim() : null,
          },
        ]);
        if (errorAnamnese) throw errorAnamnese;
      }

      navigation.navigate("PropostaAluno", { conexaoId });
    } catch (error: any) {
      console.log(error);
      mostrarFeedback("danger", "Erro", error.message || "Falha ao salvar seus dados. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return {
    state: {
      step,
      totalPassos,
      loading,
      personalInfo,
      telefone,
      cidade,
      dataNascimento,
      peso,
      altura,
      temRestricao,
      detalhes,
      fotoAluno,
      inputFocado,
      feedbackModal,
    },
    actions: {
      setStep,
      setCidade,
      setTemRestricao,
      setDetalhes,
      setInputFocado,
      handlePickImage,
      formatarWhatsApp,
      formatarData,
      formatarPeso,
      formatarAltura,
      handleNext,
      handleFinalizar,
      fecharFeedback,
    },
  };
}