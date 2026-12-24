import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { LayoutAnimation, Platform, UIManager } from "react-native";
import { useFeedbackModal } from "../../../../../hooks/use-feedback-modal";
import {
    abrirDocumentoContrato,
    analisarDocumentoComIA,
    DocumentoContratoAnexo,
    organizarTextoContratoComIA,
    removerDocumentoContrato,
    ResultadoAnaliseIA,
    uploadDocumentoContrato,
} from "../../../../../services/contrato/contrato-documentos";
import { useEntitlements } from "../../../../../contexts/entitlements-context";
import { supabase } from "../../../../../services/supabase";
import { getAiCreditFeedback } from "../../../../../utils/ai-credits";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type ModalidadeEfetiva = "Consultoria" | "Presencial";
type Frequencia = "Avulso" | "Mensal" | "Trimestral" | "Semestral" | "Anual" | string;

export interface ConviteGeradoInfo {
  nome: string;
  email: string;
  codigo: string;
  expiraEm: string;
}

async function carregarRegraModalidadePersonal() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { exibirSeletor: false, padrao: "Consultoria" as ModalidadeEfetiva };
  }

  const { data: personal } = await supabase
    .from("personals")
    .select("servicos_oferecidos")
    .eq("id", user.id)
    .maybeSingle();

  const raw = personal?.servicos_oferecidos;
  let lista: string[] = [];
  if (Array.isArray(raw)) {
    lista = raw;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) lista = parsed;
    } catch {}
  }

  const normalizados = lista.map((s) => String(s).toLowerCase());
  const temConsultoria = normalizados.some((s) => s.includes("consultoria") || s.includes("online"));
  const temPresencial = normalizados.some((s) => s.includes("presencial"));
  const temAmbos = normalizados.some((s) => s.includes("ambos") || s.includes("hibrid") || s.includes("híbrid"));

  if ((temConsultoria && temPresencial) || temAmbos) {
    return { exibirSeletor: true, padrao: "Consultoria" as ModalidadeEfetiva };
  }

  if (temPresencial && !temConsultoria) {
    return { exibirSeletor: false, padrao: "Presencial" as ModalidadeEfetiva };
  }

  return { exibirSeletor: false, padrao: "Consultoria" as ModalidadeEfetiva };
}

export function useAdicionarAluno(route: any, navigation: any) {
  const { canAddAluno, refreshEntitlements } = useEntitlements();
  const feedback = useFeedbackModal();
  const { leadInjetado, planoAtivo } = route?.params || {};

  let prefs: any = {};
  try {
    prefs =
      typeof leadInjetado?.preferencias === "string"
        ? JSON.parse(leadInjetado.preferencias)
        : leadInjetado?.preferencias || {};
  } catch {}

  let servicoInicial: ModalidadeEfetiva = "Consultoria";
  const modalidadeSalva = planoAtivo?.modalidade || planoAtivo?.servicos_inclusos?.[0];
  if (modalidadeSalva && String(modalidadeSalva).toLowerCase().includes("presencial")) {
    servicoInicial = "Presencial";
  } else if (prefs?.servicos_buscados?.some((s: string) => String(s).toLowerCase().includes("presencial"))) {
    servicoInicial = "Presencial";
  }

  const diaInicial = planoAtivo?.dia_vencimento?.toString() || "10";
  const diaFormatado = diaInicial.length === 1 ? `0${diaInicial}` : diaInicial;
  const isDiaPadrao = ["05", "10", "20"].includes(diaFormatado);

  const valorInicial = planoAtivo?.valor_mensal
    ? Number(planoAtivo.valor_mensal).toFixed(2).replace(".", ",")
    : "";

  const termosIniciais =
    planoAtivo?.termos_contrato ||
    (planoAtivo?.observacoes && !String(planoAtivo.observacoes).startsWith("[CONGELADO]")
      ? planoAtivo.observacoes
      : "");

  const anexoInicial: DocumentoContratoAnexo | null = planoAtivo?.documento_original_url
    ? {
        storagePath: planoAtivo.documento_original_url,
        nomeArquivo: planoAtivo.documento_original_url.split("/").pop() || "Contrato anexado",
        mimeType: planoAtivo.documento_original_url.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : "image/jpeg",
        tamanhoBytes: 0,
      }
    : null;

  const [limiteLockVisible, setLimiteLockVisible] = useState(false);
  const [creditFeedbackVisible, setCreditFeedbackVisible] = useState(false);
  const [creditFeedbackData, setCreditFeedbackData] = useState({ title: "", message: "", confirmText: "" });
  const [modalUploadVisivel, setModalUploadVisivel] = useState(false);
  const [modalConviteVisivel, setModalConviteVisivel] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [conviteGerado, setConviteGerado] = useState<ConviteGeradoInfo | null>(null);

  const [documentoAnexo, setDocumentoAnexo] = useState<DocumentoContratoAnexo | null>(anexoInicial);
  const [resultadoIA, setResultadoIA] = useState<ResultadoAnaliseIA | null>(null);
  const [modalRevisaoIAVisivel, setModalRevisaoIAVisivel] = useState(false);

  const [exibirSeletorModalidade, setExibirSeletorModalidade] = useState(false);
  const [nome, setNome] = useState(leadInjetado?.nome || "");
  const [email, setEmail] = useState(leadInjetado?.email || "");
  const [modalidade, setModalidade] = useState<ModalidadeEfetiva>(servicoInicial);
  const [frequencia, setFrequencia] = useState<Frequencia>(planoAtivo?.frequencia || "Mensal");
  const [mensalidade, setMensalidade] = useState(valorInicial);
  const [vencimento, setVencimento] = useState(isDiaPadrao ? diaFormatado : "Outro");
  const [vencimentoOutro, setVencimentoOutro] = useState(isDiaPadrao ? "" : diaFormatado);
  const [observacoes, setObservacoes] = useState(termosIniciais);

  const [inputFocado, setInputFocado] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isProcessandoTexto, setIsProcessandoTexto] = useState(false);
  const [statusProcessamento, setStatusProcessamento] = useState("");

  useEffect(() => {
    let ativo = true;

    carregarRegraModalidadePersonal()
      .then((res) => {
        if (!ativo) return;
        setExibirSeletorModalidade(res.exibirSeletor);
        if (!res.exibirSeletor) {
          setModalidade(res.padrao);
        }
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, []);

  const handleMoneyChange = (text: string) => {
    const numericValue = text.replace(/[^0-9]/g, "");
    if (numericValue) {
      const parsedValue = (parseInt(numericValue, 10) / 100).toFixed(2);
      setMensalidade(parsedValue.replace(".", ","));
    } else {
      setMensalidade("");
    }
  };

  const handleVencimentoSelect = (val: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setVencimento(val);
  };

  const mostrarAjudaFinanceiro = () => {
    feedback.mostrar({
      variant: "info",
      kicker: "FECHAMENTO",
      title: "Como funciona o Fechamento?",
      message:
        "O valor definido aqui será a base do seu contrato.\n\nO aluno só terá acesso às planilhas de treino após aceitar formalmente os termos no aplicativo.\nO ciclo de cobrança determina a periodicidade das renovações.",
    });
  };

  const executarAnaliseDocumento = async (anexo: DocumentoContratoAnexo) => {
    setIsProcessandoTexto(true);
    setStatusProcessamento("Analisando documento com IA (preservando original)...");
    try {
      const resultado = await analisarDocumentoComIA(anexo);
      refreshEntitlements().catch(() => {});
      setResultadoIA(resultado);
      setModalRevisaoIAVisivel(true);
    } catch (err: any) {
      if (err.aiCreditError) {
        refreshEntitlements();
        setCreditFeedbackData(getAiCreditFeedback(err.aiCreditError));
        setCreditFeedbackVisible(true);
      } else {
        feedback.mostrar({
          variant: "danger",
          title: "Falha na Leitura por IA",
          message: `${err.message}\n\nSeu arquivo original permanece anexado com segurança e você pode editar os termos manualmente.`,
        });
      }
    } finally {
      setIsProcessandoTexto(false);
      setStatusProcessamento("");
    }
  };

  const processarUploadEAnalise = async (
    payload: { uri: string; nomeArquivo?: string | null; mimeType?: string | null; tamanhoBytes?: number | null; base64?: string | null },
    perguntarIA: boolean
  ) => {
    setIsProcessandoTexto(true);
    setStatusProcessamento("Enviando arquivo para armazenamento seguro...");
    try {
      const anexoAnterior = documentoAnexo;
      const novoAnexo = await uploadDocumentoContrato(payload);
      setDocumentoAnexo(novoAnexo);

      if (anexoAnterior?.storagePath && anexoAnterior.storagePath !== planoAtivo?.documento_original_url) {
        removerDocumentoContrato(anexoAnterior.storagePath).catch(() => {});
      }

      if (perguntarIA) {
        setIsProcessandoTexto(false);
        setStatusProcessamento("");
        feedback.mostrar({
          variant: "success",
          kicker: "DOCUMENTO ANEXADO",
          title: "Documento Anexado!",
          message: `"${novoAnexo.nomeArquivo}" foi salvo com segurança.\n\nDeseja que a IA leia e organize as cláusulas para sua revisão?`,
          confirmText: "Analisar com IA",
          cancelText: "Apenas anexar",
          onConfirm: () => executarAnaliseDocumento(novoAnexo),
        });
      } else {
        await executarAnaliseDocumento(novoAnexo);
      }
    } catch (err: any) {
      feedback.mostrar({ variant: "danger", title: "Erro ao Importar", message: err.message || "Não foi possível salvar o documento." });
      setIsProcessandoTexto(false);
      setStatusProcessamento("");
    }
  };

  const handlePickDocument = async () => {
    setModalUploadVisivel(false);
    setTimeout(async () => {
      try {
        const result = await DocumentPicker.getDocumentAsync({
          type: "application/pdf",
          copyToCacheDirectory: true,
        });
        if (!result.canceled && result.assets && result.assets.length > 0) {
          const asset = result.assets[0];
          await processarUploadEAnalise(
            {
              uri: asset.uri,
              nomeArquivo: asset.name,
              mimeType: asset.mimeType || "application/pdf",
              tamanhoBytes: asset.size,
            },
            true
          );
        }
      } catch (err: any) {
        feedback.mostrar({ variant: "danger", title: "Erro no Documento", message: err.message });
      }
    }, 400);
  };

  const handlePickImage = async () => {
    setModalUploadVisivel(false);
    setTimeout(async () => {
      try {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          return feedback.mostrar({ variant: "warning", title: "Permissão Bloqueada", message: "Precisamos de acesso à Galeria." });
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.75,
          base64: true,
        });
        if (!result.canceled && result.assets && result.assets.length > 0) {
          const asset = result.assets[0];
          await processarUploadEAnalise(
            {
              uri: asset.uri,
              nomeArquivo: asset.fileName || `contrato_galeria_${Date.now()}.jpg`,
              mimeType: asset.mimeType || "image/jpeg",
              tamanhoBytes: asset.fileSize,
              base64: asset.base64,
            },
            false
          );
        }
      } catch (err: any) {
        feedback.mostrar({ variant: "danger", title: "Erro na Galeria", message: err.message });
      }
    }, 400);
  };

  const handleTakePicture = async () => {
    setModalUploadVisivel(false);
    setTimeout(async () => {
      try {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          return feedback.mostrar({ variant: "warning", title: "Permissão Bloqueada", message: "Precisamos de acesso à Câmera." });
        }
        const result = await ImagePicker.launchCameraAsync({
          quality: 0.75,
          base64: true,
        });
        if (!result.canceled && result.assets && result.assets.length > 0) {
          const asset = result.assets[0];
          await processarUploadEAnalise(
            {
              uri: asset.uri,
              nomeArquivo: asset.fileName || `contrato_foto_${Date.now()}.jpg`,
              mimeType: asset.mimeType || "image/jpeg",
              tamanhoBytes: asset.fileSize,
              base64: asset.base64,
            },
            false
          );
        }
      } catch (err: any) {
        feedback.mostrar({ variant: "danger", title: "Erro na Câmera", message: err.message });
      }
    }, 400);
  };

  const handleRemoverDocumento = async () => {
    if (!documentoAnexo) return;
    const path = documentoAnexo.storagePath;
    setDocumentoAnexo(null);
    if (path !== planoAtivo?.documento_original_url) {
      removerDocumentoContrato(path).catch(() => {});
    }
  };

  const handleVisualizarDocumento = async () => {
    if (!documentoAnexo) return;
    try {
      await abrirDocumentoContrato(documentoAnexo.storagePath);
    } catch (err: any) {
      feedback.mostrar({ variant: "danger", title: "Erro", message: err.message || "Não foi possível abrir o arquivo." });
    }
  };

  const handleAnalisarDocumentoAnexo = async () => {
    if (!documentoAnexo) return;
    await executarAnaliseDocumento(documentoAnexo);
  };

  const handleMelhorarTextoManual = async () => {
    if (observacoes.trim().length < 15) {
      return feedback.mostrar({
        variant: "warning",
        title: "Atenção",
        message: "Escreva pelo menos algumas condições no editor ou importe um PDF/imagem antes de usar a IA.",
      });
    }

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsProcessandoTexto(true);
    setStatusProcessamento("Organizando suas cláusulas com IA (sem inventar regras)...");

    try {
      const resultado = await organizarTextoContratoComIA(observacoes.trim());
      refreshEntitlements().catch(() => {});
      setResultadoIA(resultado);
      setModalRevisaoIAVisivel(true);
    } catch (err: any) {
      if (err.aiCreditError) {
        refreshEntitlements();
        setCreditFeedbackData(getAiCreditFeedback(err.aiCreditError));
        setCreditFeedbackVisible(true);
      } else {
        feedback.mostrar({ variant: "danger", title: "Erro na IA", message: err.message || "Não foi possível organizar o texto agora." });
      }
    } finally {
      setIsProcessandoTexto(false);
      setStatusProcessamento("");
    }
  };

  const handleAplicarTextoIA = (textoOrganizado: string) => {
    setObservacoes(textoOrganizado);
    setModalRevisaoIAVisivel(false);
  };

  const handleCopiarCodigo = async () => {
    if (!conviteGerado?.codigo) return;
    await Clipboard.setStringAsync(conviteGerado.codigo);
    setCodigoCopiado(true);
  };

  const handleFecharModalConvite = () => {
    setModalConviteVisivel(false);
    navigation.goBack();
  };

  const handleAdicionarAluno = async () => {
    if (!leadInjetado && !canAddAluno()) {
      setLimiteLockVisible(true);
      return;
    }

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();

    if (!nomeLimpo || !emailLimpo || !mensalidade) {
      return feedback.mostrar({ variant: "warning", title: "Atenção", message: "Nome, e-mail e valor são obrigatórios para continuar." });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailLimpo)) {
      return feedback.mostrar({ variant: "warning", title: "E-mail Inválido", message: "Digite um e-mail válido para vincular o convite." });
    }

    const valorFloat = parseFloat(mensalidade.replace(",", "."));
    if (isNaN(valorFloat) || valorFloat <= 0) {
      return feedback.mostrar({ variant: "warning", title: "Atenção", message: "Informe um valor maior que zero." });
    }

    const diaFinal = vencimento === "Outro" ? vencimentoOutro : vencimento;
    const diaInt = parseInt(diaFinal, 10);
    if (isNaN(diaInt) || diaInt < 1 || diaInt > 31) {
      return feedback.mostrar({ variant: "warning", title: "Atenção", message: "Insira um dia de vencimento válido (1 a 31)." });
    }

    if (leadInjetado && planoAtivo && planoAtivo.status !== "aguardando_assinatura") {
      return feedback.mostrar({
        variant: "info",
        title: "Contrato já assinado",
        message: "Depois que o aluno assina, valor, ciclo, vencimento e termos não podem mais ser alterados. Para mudar as condições, encerre a parceria e envie uma nova proposta.",
      });
    }

    setLoading(true);
    try {
      if (leadInjetado && planoAtivo) {
        const { error: errUpdate } = await supabase
          .from("planos")
          .update({
            modalidade,
            servicos_inclusos: [modalidade],
            frequencia,
            valor_mensal: valorFloat,
            dia_vencimento: diaInt,
            termos_contrato: observacoes.trim() || null,
            documento_original_url: documentoAnexo?.storagePath || null,
          })
          .eq("id", planoAtivo.id);

        if (errUpdate) throw errUpdate;

        feedback.mostrar({
          variant: "success",
          title: "Contrato atualizado",
          message: "O contrato do aluno foi atualizado.",
          confirmText: "Concluir",
          onConfirm: () => navigation.goBack(),
        });
      } else {
        const { data: conviteRes, error: rpcError } = await supabase.rpc("gerar_convite_aluno", {
          p_nome: nomeLimpo,
          p_email: emailLimpo,
          p_valor: valorFloat,
          p_frequencia: frequencia,
          p_dia_vencimento: diaInt,
          p_modalidade: modalidade,
          p_termos_contrato: observacoes.trim() || null,
          p_documento_original_url: documentoAnexo?.storagePath || null,
        });

        if (rpcError) throw rpcError;

        const codigoGerado = conviteRes?.codigo_convite;
        const expiraEm = conviteRes?.expires_at
          ? new Date(conviteRes.expires_at).toLocaleDateString("pt-BR")
          : "7 dias";

        setCodigoCopiado(false);
        setConviteGerado({
          nome: nomeLimpo,
          email: emailLimpo,
          codigo: codigoGerado,
          expiraEm,
        });
        setModalConviteVisivel(true);
      }
    } catch (error: any) {
      if (error?.hint === "LIMITE_ALUNOS") {
        refreshEntitlements().catch(() => {});
        setLimiteLockVisible(true);
      } else {
        feedback.mostrar({
          variant: "danger",
          title: "Erro",
          message: error.message || "Não foi possível concluir a operação.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return {
    state: {
      nome,
      email,
      modalidade,
      exibirSeletorModalidade,
      frequencia,
      mensalidade,
      vencimento,
      vencimentoOutro,
      observacoes,
      documentoAnexo,
      resultadoIA,
      modalRevisaoIAVisivel,
      inputFocado,
      loading,
      isProcessandoTexto,
      statusProcessamento,
      modalUploadVisivel,
      modalConviteVisivel,
      conviteGerado,
      codigoCopiado,
      leadInjetado,
      planoAtivo,
      limiteLockVisible,
      creditFeedbackVisible,
      creditFeedbackData,
    },
    feedbackModal: feedback.props,
    actions: {
      setNome,
      setEmail,
      setModalidade,
      setFrequencia,
      setObservacoes,
      setVencimentoOutro,
      setInputFocado,
      setModalUploadVisivel,
      setModalRevisaoIAVisivel,
      setLimiteLockVisible,
      setCreditFeedbackVisible,
      handleMoneyChange,
      handleVencimentoSelect,
      handlePickDocument,
      handlePickImage,
      handleTakePicture,
      handleRemoverDocumento,
      handleVisualizarDocumento,
      handleAnalisarDocumentoAnexo,
      handleMelhorarTextoManual,
      handleAplicarTextoIA,
      handleAdicionarAluno,
      handleCopiarCodigo,
      handleFecharModalConvite,
      mostrarAjudaFinanceiro,
    },
  };
}