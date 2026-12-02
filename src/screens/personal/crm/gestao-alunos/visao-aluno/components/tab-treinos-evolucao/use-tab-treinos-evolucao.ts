import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import * as WebBrowser from "expo-web-browser";
import {
  calcularIMC,
  calcularRCQ,
  compararAvaliacoes,
  formatarDataCurtaBR,
  formatarNumeroBR,
  getAnaliseEsforcoRpe,
  normalizarSexoBiologico,
  obterDobras,
  obterMassaGorda,
  obterMassaMagra,
  obterMassaMuscularEsqueletica,
  obterMetadata,
  obterPerimetria,
  obterSegmentar,
  parseNumeroBr,
} from "../../../../../../../domain/avaliacao-fisica/calculations";
import { AvaliacaoFisicaRecord } from "../../../../../../../domain/avaliacao-fisica/types";
import { obterUrlAssinadaBio } from "../../../../../../../services/biopedancia/bioimpedancia-ia";
import { supabase } from "../../../../../../../services/supabase";

export const formatarNumero = formatarNumeroBR;
export const formatarDataCurta = formatarDataCurtaBR;
export const getAnaliseIntensidade = getAnaliseEsforcoRpe;

export function useTabTreinosEvolucao({ aluno, conexaoId, navigation }: any) {
  const [abaVisualizacao, setAbaVisualizacao] = useState<"evolucao" | "corpo">("evolucao");
  const [tipoSegmentar, setTipoSegmentar] = useState<"gordura" | "massa">("massa");
  const [ocultarAlertaDor, setOcultarAlertaDor] = useState(false);

  const [idConexaoReal, setIdConexaoReal] = useState<string | null>(conexaoId || null);
  const [recadoAtualSalvo, setRecadoAtualSalvo] = useState<string>("");
  const [novoRecadoInput, setNovoRecadoInput] = useState<string>("");
  const [dataUltimoRecado, setDataUltimoRecado] = useState<string | null>(null);
  const [editorFeedbackAberto, setEditorFeedbackAberto] = useState(false);
  const [salvandoRecado, setSalvandoRecado] = useState(false);

  const [avaliacoesBio, setAvaliacoesBio] = useState<AvaliacaoFisicaRecord[]>([]);
  const [indiceBioSelecionada, setIndiceBioSelecionada] = useState<number>(0);
  const [loadingBio, setLoadingBio] = useState<boolean>(false);

  const [modalTipoAvaliacaoVisivel, setModalTipoAvaliacaoVisivel] = useState(false);

  const [treinoSelecionado, setTreinoSelecionado] = useState<any | null>(null);
  const [exercicioExpandidoId, setExercicioExpandidoId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const carregarRecadoExistente = async () => {
      try {
        let query = supabase.from("conexoes").select("id, recado_evolucao, data_recado");
        if (conexaoId) {
          query = query.eq("id", conexaoId);
        } else if (aluno?.id) {
          query = query.eq("usuario_id", aluno.id).in("status", ["aluno_ativo", "aguardando_assinatura", "pendente"]);
        } else {
          return;
        }

        const { data } = await query.maybeSingle();
        if (data && isMounted) {
          setIdConexaoReal(data.id);
          setRecadoAtualSalvo(data.recado_evolucao || "");
          if (data.data_recado) {
            setDataUltimoRecado(new Date(data.data_recado).toLocaleDateString("pt-BR"));
          }
        }
      } catch (err) {
        console.log("Erro ao carregar recado do personal:", err);
      }
    };

    carregarRecadoExistente();
    return () => {
      isMounted = false;
    };
  }, [conexaoId, aluno?.id]);

  const carregarBioimpedancias = useCallback(async () => {
    if (!idConexaoReal) return;

    setLoadingBio(true);
    try {
      const { data, error } = await supabase
        .from("aluno_evolucao")
        .select(
          "id, conexao_id, data_registro, created_at, peso, percentual_gordura, massa_magra, massa_muscular_esqueletica, massa_de_gordura, agua_corporal, gordura_visceral, taxa_metabolica_basal, analise_segmentar, tipo_avaliacao, origem_leitura, dobras_cutaneas, perimetria, metadata_avaliacao, observacoes, arquivo_bioimpedancia_url"
        )
        .eq("conexao_id", idConexaoReal)
        .order("data_registro", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;

      setAvaliacoesBio((data || []) as AvaliacaoFisicaRecord[]);
      setIndiceBioSelecionada(0);
    } catch (err) {
      console.log("Erro ao buscar histórico de avaliação física:", err);
    } finally {
      setLoadingBio(false);
    }
  }, [idConexaoReal]);

  useFocusEffect(
    useCallback(() => {
      carregarBioimpedancias();
    }, [carregarBioimpedancias])
  );

  const abrirNovaAvaliacao = () => {
    if (!idConexaoReal) {
      Alert.alert("Aguarde", "Ainda estamos carregando o vínculo deste aluno. Tente novamente em instantes.");
      return;
    }
    setModalTipoAvaliacaoVisivel(true);
  };

  const irParaBioimpedancia = () => {
    setModalTipoAvaliacaoVisivel(false);
    navigation.navigate("Bioimpedancia", { conexaoId: idConexaoReal, aluno });
  };

  const irParaAdipometria = () => {
    setModalTipoAvaliacaoVisivel(false);
    navigation.navigate("Adipometria", { conexaoId: idConexaoReal, aluno });
  };

  const irParaImportarCsv = () => {
    setModalTipoAvaliacaoVisivel(false);
    navigation.navigate("ImportarAvaliacaoCsv", { conexaoId: idConexaoReal, aluno });
  };

  const abrirLaudoOriginal = async (storagePath?: string | null) => {
    if (!storagePath) return;
    try {
      const signed = await obterUrlAssinadaBio(storagePath);
      if (signed) {
        await WebBrowser.openBrowserAsync(signed);
      } else {
        Alert.alert("Indisponível", "Não foi possível abrir o documento original agora.");
      }
    } catch {
      Alert.alert("Erro", "Falha ao abrir o laudo original.");
    }
  };

  const abrirEditorNovoFeedback = () => {
    setNovoRecadoInput("");
    setEditorFeedbackAberto(true);
  };

  const salvarFeedbackEvolucao = async () => {
    if (!idConexaoReal) {
      return Alert.alert("Erro", "Vínculo do aluno não localizado.");
    }
    const textoLimpo = novoRecadoInput.trim();
    if (!textoLimpo) {
      return Alert.alert("Campo vazio", "Escreva uma mensagem antes de enviar para o aluno.");
    }

    setSalvandoRecado(true);
    try {
      const agoraIso = new Date().toISOString();
      const { error } = await supabase
        .from("conexoes")
        .update({ recado_evolucao: textoLimpo, data_recado: agoraIso })
        .eq("id", idConexaoReal);

      if (error) throw error;

      setRecadoAtualSalvo(textoLimpo);
      setDataUltimoRecado(new Date(agoraIso).toLocaleDateString("pt-BR"));
      setNovoRecadoInput("");
      setEditorFeedbackAberto(false);
    } catch (err) {
      console.log("Erro ao salvar feedback:", err);
      Alert.alert("Erro", "Não foi possível enviar o feedback.");
    } finally {
      setSalvandoRecado(false);
    }
  };

  const abrirDetalhesExecucao = (log: any) => {
    setTreinoSelecionado(log);
    const primeiroExId = log?.exerciciosDetalhados?.[0]?.id || null;
    setExercicioExpandidoId(primeiroExId);
  };

  const fecharDetalhesExecucao = () => {
    setTreinoSelecionado(null);
    setExercicioExpandidoId(null);
  };

  const alternarExercicioExpandido = (exId: string) => {
    setExercicioExpandidoId((prev) => (prev === exId ? null : exId));
  };

  let prefs: any = {};
  try {
    prefs = typeof aluno?.preferencias === "string" ? JSON.parse(aluno.preferencias) : aluno?.preferencias || {};
  } catch {}
  const metaPesoNum = parseNumeroBr(prefs?.meta_peso);
  const metaDePeso = metaPesoNum !== null ? formatarNumeroBR(metaPesoNum, 1) : "--";

  const bioMaisRecente = avaliacoesBio[0] || null;
  const bioAtual = avaliacoesBio[indiceBioSelecionada] || null;
  const bioAnterior = avaliacoesBio[indiceBioSelecionada + 1] || null;

  const comparacaoAtual = useMemo(
    () => compararAvaliacoes(bioAtual, bioAnterior, avaliacoesBio, metaPesoNum),
    [bioAtual, bioAnterior, avaliacoesBio, metaPesoNum]
  );

  const comparacaoResumo = useMemo(
    () => compararAvaliacoes(bioMaisRecente, avaliacoesBio[1] || null, avaliacoesBio, metaPesoNum),
    [bioMaisRecente, avaliacoesBio, metaPesoNum]
  );

  const metadataAtual = useMemo(() => obterMetadata(bioAtual), [bioAtual]);
  const segmentarAtual = useMemo(() => obterSegmentar(bioAtual), [bioAtual]);
  const segmentarAnterior = useMemo(() => obterSegmentar(bioAnterior), [bioAnterior]);
  const dobrasAtuais = useMemo(() => obterDobras(bioAtual), [bioAtual]);
  const perimetriaAtual = useMemo(() => obterPerimetria(bioAtual), [bioAtual]);

  const mmeAtual = useMemo(() => obterMassaMuscularEsqueletica(bioAtual), [bioAtual]);
  const massaMagraAtual = useMemo(() => obterMassaMagra(bioAtual), [bioAtual]);
  const massaGordaAtual = useMemo(() => obterMassaGorda(bioAtual), [bioAtual]);

  const imcAtual = useMemo(() => {
    const altura = metadataAtual.altura_cm ?? parseNumeroBr(aluno?.altura);
    return calcularIMC(bioAtual?.peso, altura);
  }, [bioAtual?.peso, metadataAtual.altura_cm, aluno?.altura]);

  const rcqAtual = useMemo(
    () =>
      calcularRCQ({
        cinturaCm: perimetriaAtual.cintura,
        quadrilCm: perimetriaAtual.quadril,
        rcqMedido: metadataAtual.rcq_medido,
        sexo: metadataAtual.sexo_calculo || normalizarSexoBiologico(aluno?.genero),
      }),
    [perimetriaAtual.cintura, perimetriaAtual.quadril, metadataAtual.rcq_medido, metadataAtual.sexo_calculo, aluno?.genero]
  );

  const deltas = {
    pesoResumo: { texto: comparacaoResumo.peso.texto, cor: comparacaoResumo.peso.cor },
    gordura: { texto: comparacaoAtual.gorduraPct.texto, cor: comparacaoAtual.gorduraPct.cor },
    massa: { texto: comparacaoAtual.massaMuscular.texto, cor: comparacaoAtual.massaMuscular.cor },
    agua: { texto: comparacaoAtual.aguaCorporal.texto, cor: comparacaoAtual.aguaCorporal.cor },
    visceral: { texto: comparacaoAtual.gorduraVisceral.texto, cor: comparacaoAtual.gorduraVisceral.cor },
    tmb: { texto: comparacaoAtual.tmb.texto, cor: comparacaoAtual.tmb.cor },
  };

  const pesoExibirResumo =
    bioMaisRecente?.peso !== undefined && bioMaisRecente?.peso !== null
      ? formatarNumeroBR(bioMaisRecente.peso)
      : formatarNumeroBR(aluno?.peso);

  return {
    state: {
      abaVisualizacao,
      tipoSegmentar,
      ocultarAlertaDor,
      recadoAtualSalvo,
      novoRecadoInput,
      dataUltimoRecado,
      editorFeedbackAberto,
      salvandoRecado,
      avaliacoesBio,
      indiceBioSelecionada,
      loadingBio,
      modalTipoAvaliacaoVisivel,
      treinoSelecionado,
      exercicioExpandidoId,
      metaDePeso,
      metaPesoNum,
      bioMaisRecente,
      bioAtual,
      bioAnterior,
      comparacaoAtual,
      metadataAtual,
      segmentarAtual,
      segmentarAnterior,
      dobrasAtuais,
      perimetriaAtual,
      mmeAtual,
      massaMagraAtual,
      massaGordaAtual,
      imcAtual,
      rcqAtual,
      deltas,
      pesoExibirResumo,
    },
    actions: {
      setAbaVisualizacao,
      setTipoSegmentar,
      setOcultarAlertaDor,
      setNovoRecadoInput,
      setEditorFeedbackAberto,
      setIndiceBioSelecionada,
      setModalTipoAvaliacaoVisivel,
      abrirNovaAvaliacao,
      irParaBioimpedancia,
      irParaAdipometria,
      irParaImportarCsv,
      abrirLaudoOriginal,
      abrirEditorNovoFeedback,
      salvarFeedbackEvolucao,
      abrirDetalhesExecucao,
      fecharDetalhesExecucao,
      alternarExercicioExpandido,
    },
  };
}