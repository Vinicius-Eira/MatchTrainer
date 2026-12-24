import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { useEntitlements } from "../../../../../contexts/entitlements-context";
import { MetadataAvaliacao } from "../../../../../domain/avaliacao-fisica/types";
import {
  enviarEAnalisarBioimpedanciaIA,
  obterUrlAssinadaBio,
  removerArquivoBioStorage,
} from "../../../../../services/biopedancia/bioimpedancia-ia";
import { supabase } from "../../../../../services/supabase";
import { getAiCreditFeedback } from "../../../../../utils/ai-credits";
import {
  BioHistoricoItem,
  brParaIso,
  formatarMascaraData,
  hojeFormatadoBR,
  isoParaBR,
  numParaInput,
  parseNumeroOpcional,
  REVISAO_INICIAL,
  RevisaoIAState,
} from "./bio-helpers";
import { BioFeedbackState, BioFeedbackTipo } from "./components/modal";

export function useBioimpedancia(route: any, navigation: any) {
  const { conexaoId, autonomo } = route.params || {};
  const { role, hasFeature, refreshEntitlements } = useEntitlements();
  const isAluno = Boolean(autonomo) || role === "aluno";
  const iaBloqueada = !hasFeature("bioimpedancia_ia");

  const [modoTela, setModoTela] = useState<"resumo" | "formulario">("resumo");
  const [modalEscolhaVisivel, setModalEscolhaVisivel] = useState(false);
  const [upgradeIAVisivel, setUpgradeIAVisivel] = useState(false);
  const [medicaoSelecionada, setMedicaoSelecionada] = useState<BioHistoricoItem | null>(null);
  const [historicoBio, setHistoricoBio] = useState<BioHistoricoItem[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(true);

  const [loading, setLoading] = useState(false);
  const [analisandoIA, setAnalisandoIA] = useState(false);
  const [etapaIATexto, setEtapaIATexto] = useState("");
  const [modalOrigemVisivel, setModalOrigemVisivel] = useState(false);
  const [previewImagemUri, setPreviewImagemUri] = useState<string | null>(null);
  const [revisaoIA, setRevisaoIA] = useState<RevisaoIAState>(REVISAO_INICIAL);

  const [modalSucessoVisivel, setModalSucessoVisivel] = useState(false);
  const [resumoSalvo, setResumoSalvo] = useState<{
    peso: string;
    gordura: string;
    mme: string;
    data: string;
    viaIA: boolean;
  } | null>(null);

  const [feedback, setFeedback] = useState<BioFeedbackState>({
    visivel: false,
    tipo: "warning",
    titulo: "",
    mensagem: "",
  });

  const [dataAvaliacao, setDataAvaliacao] = useState(hojeFormatadoBR());
  const [peso, setPeso] = useState("");
  const [gorduraPercentual, setGorduraPercentual] = useState("");
  const [massaMuscular, setMassaMuscular] = useState("");
  const [massaMagra, setMassaMagra] = useState("");
  const [massaGordura, setMassaGordura] = useState("");
  const [aguaCorporal, setAguaCorporal] = useState("");
  const [visceral, setVisceral] = useState("");
  const [tmb, setTmb] = useState("");
  const [gordBracoEsq, setGordBracoEsq] = useState("");
  const [gordBracoDir, setGordBracoDir] = useState("");
  const [gordTronco, setGordTronco] = useState("");
  const [gordPernaEsq, setGordPernaEsq] = useState("");
  const [gordPernaDir, setGordPernaDir] = useState("");
  const [massaBracoEsq, setMassaBracoEsq] = useState("");
  const [massaBracoDir, setMassaBracoDir] = useState("");
  const [massaTronco, setMassaTronco] = useState("");
  const [massaPernaEsq, setMassaPernaEsq] = useState("");
  const [massaPernaDir, setMassaPernaDir] = useState("");

  const mostrarFeedback = (tipo: BioFeedbackTipo, titulo: string, mensagem: string, kicker?: string) => {
    setFeedback({ visivel: true, tipo, titulo, mensagem, kicker });
  };
  const fecharFeedback = () => setFeedback((prev) => ({ ...prev, visivel: false }));

  const carregarHistorico = useCallback(async () => {
    setCarregandoHistorico(true);
    try {
      const query = supabase
        .from("aluno_evolucao")
        .select(
          "id, data_registro, origem_leitura, arquivo_bioimpedancia_url, peso, percentual_gordura, massa_muscular_esqueletica, massa_magra, massa_de_gordura, agua_corporal, gordura_visceral, taxa_metabolica_basal, analise_segmentar, metadata_avaliacao"
        )
        .eq("tipo_avaliacao", "bioimpedancia")
        .order("data_registro", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(25);

      if (conexaoId) {
        query.eq("conexao_id", conexaoId);
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setHistoricoBio([]);
          return;
        }
        query.eq("user_id", user.id);
      }

      const { data } = await query;
      setHistoricoBio((data || []) as BioHistoricoItem[]);
    } catch {
      setHistoricoBio([]);
    } finally {
      setCarregandoHistorico(false);
    }
  }, [conexaoId]);

  useEffect(() => {
    const run = async () => {
      await carregarHistorico();
    };
    run();
  }, [carregarHistorico]);

  const limparCamposFormulario = () => {
    setDataAvaliacao(hojeFormatadoBR());
    setPeso("");
    setGorduraPercentual("");
    setMassaMuscular("");
    setMassaMagra("");
    setMassaGordura("");
    setAguaCorporal("");
    setVisceral("");
    setTmb("");
    setGordBracoEsq("");
    setGordBracoDir("");
    setGordTronco("");
    setGordPernaEsq("");
    setGordPernaDir("");
    setMassaBracoEsq("");
    setMassaBracoDir("");
    setMassaTronco("");
    setMassaPernaEsq("");
    setMassaPernaDir("");
    setRevisaoIA(REVISAO_INICIAL);
  };

  const iniciarFluxoIA = () => {
    setModalEscolhaVisivel(false);
    if (iaBloqueada) {
      setUpgradeIAVisivel(true);
      return;
    }
    setTimeout(() => setModalOrigemVisivel(true), 220);
  };

  const iniciarFluxoManual = () => {
    setModalEscolhaVisivel(false);
    limparCamposFormulario();
    setModoTela("formulario");
  };

  const processarArquivoIA = async (payload: {
    uri: string;
    nomeArquivo?: string | null;
    mimeType?: string | null;
    tamanhoBytes?: number | null;
    base64?: string | null;
  }) => {
    if (!conexaoId && !autonomo) {
      mostrarFeedback("error", "Vínculo Ausente", "Volte para a ficha do aluno e abra a avaliação novamente.");
      return;
    }
    if (revisaoIA.storagePath) removerArquivoBioStorage(revisaoIA.storagePath);

    setAnalisandoIA(true);
    setEtapaIATexto("Preparando arquivo...");

    try {
      const res = await enviarEAnalisarBioimpedanciaIA({
        conexaoId: conexaoId || null,
        ...payload,
        onProgresso: (texto) => setEtapaIATexto(texto),
      });

      if (!res.eh_bioimpedancia) {
        refreshEntitlements().catch(() => {});
        mostrarFeedback(
          "error",
          "Documento Não Reconhecido",
          res.motivo_invalido ||
            "Este arquivo não parece ser um exame de bioimpedância legível. Envie o PDF original ou uma foto nítida do laudo.",
          "LEITURA IA"
        );
        return;
      }

      const ind = res.indicadores || {};
      const seg = res.segmentar || {};

      if (res.data_exame) setDataAvaliacao(isoParaBR(res.data_exame));
      if (ind.peso !== undefined && ind.peso !== null) setPeso(numParaInput(ind.peso));
      if (ind.percentual_gordura !== undefined && ind.percentual_gordura !== null) {
        setGorduraPercentual(numParaInput(ind.percentual_gordura));
      }
      setMassaMuscular(numParaInput(ind.massa_muscular_esqueletica));
      setMassaMagra(numParaInput(ind.massa_magra));
      setMassaGordura(numParaInput(ind.massa_de_gordura));
      setAguaCorporal(numParaInput(ind.agua_corporal));
      setVisceral(numParaInput(ind.gordura_visceral));
      setTmb(numParaInput(ind.taxa_metabolica_basal));

      setGordBracoEsq(numParaInput(seg.gord_braco_esq));
      setGordBracoDir(numParaInput(seg.gord_braco_dir));
      setGordTronco(numParaInput(seg.gord_tronco));
      setGordPernaEsq(numParaInput(seg.gord_perna_esq));
      setGordPernaDir(numParaInput(seg.gord_perna_dir));

      setMassaBracoEsq(numParaInput(seg.massa_braco_esq));
      setMassaBracoDir(numParaInput(seg.massa_braco_dir));
      setMassaTronco(numParaInput(seg.massa_tronco));
      setMassaPernaEsq(numParaInput(seg.massa_perna_esq));
      setMassaPernaDir(numParaInput(seg.massa_perna_dir));

      setRevisaoIA({
        ativa: true,
        storagePath: res.storage_path,
        mimeType: res.mime_type,
        uriLocal: res.uri_local,
        nomeArquivo: res.nome_arquivo,
        origemLeitura: res.origem_leitura,
        fabricante: res.fabricante || null,
        confiancaGeral: res.confianca_geral,
        confiancaCampos: res.confianca_campos || {},
        valoresOriginais: res.valores_originais || {},
        avisos: res.avisos || [],
        camposNaoReconhecidos: res.campos_nao_reconhecidos || [],
        extras: {
          imc: ind.imc ?? null,
          rcq: ind.rcq ?? null,
          proteina_kg: ind.proteina_kg ?? null,
          minerais_kg: ind.minerais_kg ?? null,
          pontuacao_equipamento: ind.pontuacao_equipamento ?? null,
        },
      });
      setModoTela("formulario");
      refreshEntitlements().catch(() => {});
    } catch (err: any) {
      if (err?.aiCreditError) {
        refreshEntitlements().catch(() => {});
        const fb = getAiCreditFeedback(err.aiCreditError);
        mostrarFeedback("warning", fb.title, fb.message, "CRÉDITOS DE IA");
      } else {
        mostrarFeedback(
          "error",
          "Falha na Leitura IA",
          err?.message || "Não foi possível interpretar o laudo agora. Você pode tentar novamente ou preencher manualmente.",
          "ERRO NA LEITURA"
        );
      }
    } finally {
      setAnalisandoIA(false);
      setEtapaIATexto("");
    }
  };

  const escolherPdf = async () => {
    setModalOrigemVisivel(false);
    setTimeout(async () => {
      try {
        const res = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
        if (!res.canceled && res.assets?.[0]) {
          const a = res.assets[0];
          await processarArquivoIA({ uri: a.uri, nomeArquivo: a.name, mimeType: a.mimeType || "application/pdf", tamanhoBytes: a.size });
        }
      } catch {
        mostrarFeedback("error", "Erro ao Selecionar PDF", "Não foi possível abrir o seletor de documentos.");
      }
    }, 350);
  };

  const escolherGaleria = async () => {
    setModalOrigemVisivel(false);
    setTimeout(async () => {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        mostrarFeedback("warning", "Permissão Necessária", "Libere o acesso à galeria para importar o laudo.");
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85, base64: true });
      if (!res.canceled && res.assets?.[0]) {
        const a = res.assets[0];
        await processarArquivoIA({ uri: a.uri, nomeArquivo: a.fileName || `bio_${Date.now()}.jpg`, mimeType: a.mimeType || "image/jpeg", tamanhoBytes: a.fileSize, base64: a.base64 });
      }
    }, 350);
  };

  const escolherCamera = async () => {
    setModalOrigemVisivel(false);
    setTimeout(async () => {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        mostrarFeedback("warning", "Permissão Necessária", "Libere a câmera para fotografar o exame.");
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ quality: 0.85, base64: true });
      if (!res.canceled && res.assets?.[0]) {
        const a = res.assets[0];
        await processarArquivoIA({ uri: a.uri, nomeArquivo: a.fileName || `bio_${Date.now()}.jpg`, mimeType: a.mimeType || "image/jpeg", tamanhoBytes: a.fileSize, base64: a.base64 });
      }
    }, 350);
  };

  const abrirLaudoPorPath = async (storagePath: string) => {
    const signed = await obterUrlAssinadaBio(storagePath);
    if (signed) {
      await WebBrowser.openBrowserAsync(signed);
      return;
    }
    mostrarFeedback("warning", "Visualização Indisponível", "Não foi possível abrir o arquivo original agora.");
  };

  const abrirDocumentoOriginal = async () => {
    if (!revisaoIA.ativa) return;
    if (revisaoIA.mimeType !== "application/pdf" && revisaoIA.uriLocal) {
      setPreviewImagemUri(revisaoIA.uriLocal);
      return;
    }
    if (revisaoIA.storagePath) {
      await abrirLaudoPorPath(revisaoIA.storagePath);
      return;
    }
    mostrarFeedback("warning", "Visualização Indisponível", "Não foi possível abrir o arquivo original agora.");
  };

  const limparRevisaoIA = async () => {
    if (revisaoIA.storagePath) await removerArquivoBioStorage(revisaoIA.storagePath);
    setRevisaoIA(REVISAO_INICIAL);
  };

  const salvarAvaliacao = async () => {
    if (!conexaoId && !autonomo) {
      mostrarFeedback("error", "Vínculo não encontrado", "Volte para a ficha do aluno e tente novamente.");
      return;
    }
    const dataIso = brParaIso(dataAvaliacao);
    if (!dataIso) {
      mostrarFeedback("warning", "Data Inválida", "Informe a data da avaliação no formato DD/MM/AAAA.");
      return;
    }
    if (!peso.trim() || !gorduraPercentual.trim()) {
      mostrarFeedback("warning", "Campos Obrigatórios", "Preencha pelo menos o Peso Total e o Percentual de Gordura.");
      return;
    }

    setLoading(true);
    try {
      const pesoNum = parseNumeroOpcional(peso, "Peso Total");
      const gorduraNum = parseNumeroOpcional(gorduraPercentual, "Gordura %");
      const mmeNum = parseNumeroOpcional(massaMuscular, "Massa Muscular Esquelética");
      const massaMagraNum = parseNumeroOpcional(massaMagra, "Massa Magra");

      if (pesoNum === null || pesoNum < 20 || pesoNum > 350) {
        throw new Error("Informe um Peso Total válido entre 20 kg e 350 kg.");
      }
      if (gorduraNum === null || gorduraNum < 2 || gorduraNum > 75) {
        throw new Error("Informe um Percentual de Gordura válido entre 2% e 75%.");
      }

      const jsonSegmentar = {
        gord_braco_esq: parseNumeroOpcional(gordBracoEsq, "Gordura Braço Esq."),
        gord_braco_dir: parseNumeroOpcional(gordBracoDir, "Gordura Braço Dir."),
        gord_tronco: parseNumeroOpcional(gordTronco, "Gordura Tronco"),
        gord_perna_esq: parseNumeroOpcional(gordPernaEsq, "Gordura Perna Esq."),
        gord_perna_dir: parseNumeroOpcional(gordPernaDir, "Gordura Perna Dir."),
        massa_braco_esq: parseNumeroOpcional(massaBracoEsq, "Massa Magra Braço Esq."),
        massa_braco_dir: parseNumeroOpcional(massaBracoDir, "Massa Magra Braço Dir."),
        massa_tronco: parseNumeroOpcional(massaTronco, "Massa Magra Tronco"),
        massa_perna_esq: parseNumeroOpcional(massaPernaEsq, "Massa Magra Perna Esq."),
        massa_perna_dir: parseNumeroOpcional(massaPernaDir, "Massa Magra Perna Dir."),
      };

      const metadata: MetadataAvaliacao = {
        separacao_mme_v2: true,
        fabricante: revisaoIA.fabricante,
        imc_medido: revisaoIA.extras.imc ?? null,
        rcq_medido: revisaoIA.extras.rcq ?? null,
        proteina_kg: revisaoIA.extras.proteina_kg ?? null,
        minerais_kg: revisaoIA.extras.minerais_kg ?? null,
        pontuacao_equipamento: revisaoIA.extras.pontuacao_equipamento ?? null,
        confianca_geral_ia: revisaoIA.ativa ? revisaoIA.confiancaGeral : null,
        confianca_campos: revisaoIA.ativa ? revisaoIA.confiancaCampos : undefined,
        valores_originais_ia: revisaoIA.ativa ? revisaoIA.valoresOriginais : undefined,
        avisos_ia: revisaoIA.ativa ? revisaoIA.avisos : undefined,
        campos_nao_reconhecidos: revisaoIA.ativa ? revisaoIA.camposNaoReconhecidos : undefined,
      };

      const { data: { user: currentUser } } = await supabase.auth.getUser();
      const insertPayload: Record<string, any> = { data_registro: dataIso };
      if (conexaoId) insertPayload.conexao_id = conexaoId;
      else if (currentUser) insertPayload.user_id = currentUser.id;

      const { error } = await supabase.from("aluno_evolucao").insert([
        {
          ...insertPayload,
          tipo_avaliacao: "bioimpedancia",
          origem_leitura: revisaoIA.ativa ? revisaoIA.origemLeitura : "manual",
          arquivo_bioimpedancia_url: revisaoIA.storagePath || null,
          peso: pesoNum,
          percentual_gordura: gorduraNum,
          massa_muscular_esqueletica: mmeNum,
          massa_magra: massaMagraNum,
          massa_de_gordura: parseNumeroOpcional(massaGordura, "Massa Gordura"),
          agua_corporal: parseNumeroOpcional(aguaCorporal, "Água Corporal"),
          gordura_visceral: parseNumeroOpcional(visceral, "Gordura Visceral"),
          taxa_metabolica_basal: parseNumeroOpcional(tmb, "Taxa Metabólica Basal"),
          analise_segmentar: jsonSegmentar,
          metadata_avaliacao: metadata,
        },
      ]);

      if (error) throw error;

      setResumoSalvo({
        peso: `${pesoNum.toFixed(1).replace(".", ",")} kg`,
        gordura: `${gorduraNum.toFixed(1).replace(".", ",")}%`,
        mme: mmeNum !== null ? `${mmeNum.toFixed(1).replace(".", ",")} kg` : "--",
        data: dataAvaliacao,
        viaIA: revisaoIA.ativa,
      });
      setModalSucessoVisivel(true);
      carregarHistorico().catch(() => {});
    } catch (error: any) {
      mostrarFeedback("error", "Erro ao Salvar", error?.message || "Não foi possível salvar a bioimpedância agora.", "FALHA AO SALVAR");
    } finally {
      setLoading(false);
    }
  };

  const concluirESair = () => {
    setModalSucessoVisivel(false);
    limparCamposFormulario();
    setModoTela("resumo");
  };

  const voltar = async () => {
    if (modoTela === "formulario") {
      if (revisaoIA.storagePath && !modalSucessoVisivel) {
        await removerArquivoBioStorage(revisaoIA.storagePath);
      }
      limparCamposFormulario();
      setModoTela("resumo");
      return;
    }
    navigation.goBack();
  };

  return {
    modoTela,
    isAluno,
    iaBloqueada,
    modalEscolhaVisivel,
    setModalEscolhaVisivel,
    upgradeIAVisivel,
    setUpgradeIAVisivel,
    medicaoSelecionada,
    setMedicaoSelecionada,
    historicoBio,
    ultimaMedicao: historicoBio[0] || null,
    carregandoHistorico,
    iniciarFluxoIA,
    iniciarFluxoManual,
    abrirLaudoPorPath,
    loading,
    analisandoIA,
    etapaIATexto,
    modalOrigemVisivel,
    setModalOrigemVisivel,
    previewImagemUri,
    setPreviewImagemUri,
    revisaoIA,
    feedback,
    fecharFeedback,
    modalSucessoVisivel,
    resumoSalvo,
    concluirESair,
    salvarAvaliacao,
    voltar,
    escolherPdf,
    escolherGaleria,
    escolherCamera,
    abrirDocumentoOriginal,
    limparRevisaoIA,
    dataAvaliacao,
    setDataAvaliacao: (txt: string) => setDataAvaliacao(formatarMascaraData(txt)),
    peso, setPeso,
    gorduraPercentual, setGorduraPercentual,
    massaMuscular, setMassaMuscular,
    massaMagra, setMassaMagra,
    massaGordura, setMassaGordura,
    aguaCorporal, setAguaCorporal,
    visceral, setVisceral,
    tmb, setTmb,
    gordBracoEsq, setGordBracoEsq,
    gordBracoDir, setGordBracoDir,
    gordTronco, setGordTronco,
    gordPernaEsq, setGordPernaEsq,
    gordPernaDir, setGordPernaDir,
    massaBracoEsq, setMassaBracoEsq,
    massaBracoDir, setMassaBracoDir,
    massaTronco, setMassaTronco,
    massaPernaEsq, setMassaPernaEsq,
    massaPernaDir, setMassaPernaDir,
  };
}
