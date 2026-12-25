import { useCallback, useMemo, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import * as WebBrowser from "expo-web-browser";
import type { FeedbackModalVariant } from "../../../../components/ui/feedback-modal";
import { useEntitlements } from "../../../../contexts/entitlements-context";
import {
  calcularIMC,
  calcularRCQ,
  compararAvaliacoes,
  formatarDataBR,
  formatarNumeroBR,
  obterDobras,
  obterMassaGorda,
  obterMassaMagra,
  obterMassaMuscularEsqueletica,
  obterMetadata,
  obterPerimetria,
  obterSegmentar,
  parseNumeroBr,
} from "../../../../domain/avaliacao-fisica/calculations";
import { AvaliacaoFisicaRecord } from "../../../../domain/avaliacao-fisica/types";
import { analisarEvolucaoTreinos } from "../../../../domain/training-engine/analytics-engine";
import { SessaoTreinoRecord } from "../../../../domain/training-engine/types";
import { obterUrlAssinadaBio } from "../../../../services/biopedancia/bioimpedancia-ia";
import { supabase } from "../../../../services/supabase";

const formatarTempo = (segundosTotais: number) => {
  const horas = Math.floor(segundosTotais / 3600);
  const minutos = Math.floor((segundosTotais % 3600) / 60);
  if (horas > 0) return `${horas}h ${minutos}m`;
  return `${minutos} min`;
};

const formatarKGs = (pesoTotal: number) => pesoTotal.toLocaleString("pt-BR");

const calcularStreak = (execucoes: any[]) => {
  if (!Array.isArray(execucoes) || execucoes.length === 0) return 0;
  const datasUnicas = Array.from(
    new Set(
      execucoes
        .filter(Boolean)
        .map((e) => {
          const rawDate = e.data_inicio || e.criado_em || e.created_at;
          if (!rawDate) return null;
          const d = new Date(rawDate);
          if (Number.isNaN(d.getTime())) return null;
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        })
        .filter((d): d is string => Boolean(d))
    )
  )
    .sort()
    .reverse();

  if (datasUnicas.length === 0) return 0;

  let streakCount = 1;
  for (let i = 0; i < datasUnicas.length - 1; i++) {
    const atual = new Date(datasUnicas[i]);
    const anterior = new Date(datasUnicas[i + 1]);
    const diffDias = Math.round((atual.getTime() - anterior.getTime()) / (1000 * 3600 * 24));
    if (Number.isFinite(diffDias) && diffDias <= 3) streakCount++;
    else break;
  }
  return streakCount;
};

export function useProgress(navigation: any, routeConexaoId?: string) {
  const { role, hasFeature } = useEntitlements();
  const [loading, setLoading] = useState(true);
  const [upgradeBioVisivel, setUpgradeBioVisivel] = useState(false);
  const [conexaoIdReal, setConexaoIdReal] = useState<string | null>(
    routeConexaoId && routeConexaoId !== "1" ? routeConexaoId : null
  );
  const [feedbackModal, setFeedbackModal] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
  }>({ visible: false, variant: "info", title: "", message: "" });
  const fecharFeedback = () => setFeedbackModal((prev) => ({ ...prev, visible: false }));

  const [abaAtiva, setAbaAtiva] = useState<"evolucao" | "corpo" | "cargas">("evolucao");
  const [tipoSegmentar, setTipoSegmentar] = useState<"gordura" | "massa">("massa");

  const [mensagemPersonal, setMensagemPersonal] = useState({
    texto: "Seu personal ainda não enviou nenhuma observação de evolução.",
    data: "Aguardando",
    temRecado: false,
  });

  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoFisicaRecord[]>([]);
  const [indiceSelecionado, setIndiceSelecionado] = useState<number>(0);
  const [execucoesBrutas, setExecucoesBrutas] = useState<SessaoTreinoRecord[]>([]);

  const [dadosBaseUsuario, setDadosBaseUsuario] = useState<{
    pesoSetup: number | null;
    alturaSetup: number | null;
    metaPeso: number | null;
  }>({ pesoSetup: null, alturaSetup: null, metaPeso: null });

  const [resumoTreinos, setResumoTreinos] = useState({
    concluidos: 0,
    streak: 0,
    ultimos30Dias: 0,
    volume: "0",
    tempo: "0h 0m",
  });
  const [historico, setHistorico] = useState<any[]>([]);

  const carregarDados = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      let connId = routeConexaoId && routeConexaoId !== "1" ? routeConexaoId : null;
      const { data: conexao } = await supabase
        .from("conexoes")
        .select("id, recado_evolucao, data_recado")
        .eq("usuario_id", user.id)
        .in("status", ["aluno_ativo", "aguardando_assinatura", "pendente"])
        .maybeSingle();

      if (conexao) {
        if (!connId) connId = conexao.id;
        if (conexao.recado_evolucao) {
          setMensagemPersonal({
            texto: conexao.recado_evolucao,
            data: conexao.data_recado ? formatarDataBR(conexao.data_recado) : "Recente",
            temRecado: true,
          });
        }
      }

      setConexaoIdReal(connId);

      const { data: userData } = await supabase
        .from("usuarios")
        .select("peso, altura, preferencias, criado_em")
        .eq("id", user.id)
        .maybeSingle();

      let prefsObj: any = {};
      try {
        prefsObj =
          typeof userData?.preferencias === "string"
            ? JSON.parse(userData.preferencias)
            : userData?.preferencias || {};
      } catch {
        prefsObj = {};
      }

      setDadosBaseUsuario({
        pesoSetup: parseNumeroBr(userData?.peso),
        alturaSetup: parseNumeroBr(userData?.altura),
        metaPeso: parseNumeroBr(prefsObj?.meta_peso),
      });

      const avaliacoesQuery = supabase
        .from("aluno_evolucao")
        .select(
          "id, conexao_id, user_id, data_registro, created_at, peso, percentual_gordura, massa_magra, massa_muscular_esqueletica, massa_de_gordura, agua_corporal, gordura_visceral, taxa_metabolica_basal, analise_segmentar, tipo_avaliacao, origem_leitura, dobras_cutaneas, perimetria, metadata_avaliacao, observacoes, arquivo_bioimpedancia_url"
        )
        .order("data_registro", { ascending: false })
        .order("created_at", { ascending: false });

      if (connId) {
        avaliacoesQuery.eq("conexao_id", connId);
      } else {
        avaliacoesQuery.eq("user_id", user.id);
      }

      const execucoesQuery = supabase
        .from("treinos_execucoes")
        .select("*")
        .order("data_inicio", { ascending: false });

      if (connId) {
        execucoesQuery.eq("conexao_id", connId);
      } else {
        execucoesQuery.eq("user_id", user.id);
      }

      const [{ data: avaliacoesData }, { data: workoutDaysData }, { data: weeksData }, { data: execucoes }] =
        await Promise.all([
          avaliacoesQuery,
          supabase.from("workout_days").select("id, name, week_id"),
          supabase.from("training_weeks").select("id, name"),
          execucoesQuery,
        ]);

      setAvaliacoes((avaliacoesData || []) as AvaliacaoFisicaRecord[]);
      setIndiceSelecionado(0);
      setExecucoesBrutas((execucoes || []) as SessaoTreinoRecord[]);

      if (execucoes && execucoes.length > 0) {
        let tempoTotalSegundosGeral = 0;
        let volumeTotalKgGeral = 0;

        const trintaDiasAtras = new Date();
        trintaDiasAtras.setDate(trintaDiasAtras.getDate() - 30);
        let contUltimos30Dias = 0;

        const historicoProcessado = execucoes.map((exec: any) => {
          const diaEncontrado = workoutDaysData?.find((wd: any) => wd.id === exec.treino_id);
          let nomeTreino = diaEncontrado?.name || (exec.origem === "registro_rapido" ? "Treino Livre" : "Treino Concluído");

          if (diaEncontrado?.week_id) {
            const semanaEncontrada = weeksData?.find((w: any) => w.id === diaEncontrado.week_id);
            if (semanaEncontrada?.name) {
              nomeTreino = `${semanaEncontrada.name} • ${diaEncontrado.name}`;
            }
          }

          const rawDate = exec.data_inicio || exec.criado_em || exec.created_at;
          const dateObj = rawDate ? new Date(rawDate) : new Date(NaN);
          const dataValida = !Number.isNaN(dateObj.getTime());
          if (dataValida && dateObj >= trintaDiasAtras) contUltimos30Dias++;

          const dataExec = dataValida
            ? dateObj.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "--/--/----";

          const duracaoSecs = Number(exec.tempo_total_segundos) || 0;
          tempoTotalSegundosGeral += duracaoSecs;
          const mins = Math.floor(duracaoSecs / 60);

          const volumeDoTreino = Number(exec.volume_total_kg) || 0;
          volumeTotalKgGeral += volumeDoTreino;

          return {
            id: exec.id,
            treino: nomeTreino,
            data: dataExec,
            duracaoReal: mins > 0 ? `${mins} min` : null,
            volumeReal: volumeDoTreino > 0 ? `${formatarKGs(volumeDoTreino)} kg` : null,
            rpe: exec.esforco_rpe || null,
            comentarioAluno: typeof exec.observacao_geral === "string" && exec.observacao_geral.trim() ? exec.observacao_geral.trim() : null,
          };
        });

        setResumoTreinos({
          concluidos: execucoes.length,
          streak: calcularStreak(execucoes),
          ultimos30Dias: contUltimos30Dias,
          volume: formatarKGs(volumeTotalKgGeral),
          tempo: formatarTempo(tempoTotalSegundosGeral),
        });
        setHistorico(historicoProcessado.slice(0, 8));
      } else {
        setResumoTreinos({ concluidos: 0, streak: 0, ultimos30Dias: 0, volume: "0", tempo: "0h 0m" });
        setHistorico([]);
      }
    } catch (error) {
      console.log("Erro ao carregar progresso:", error);
    } finally {
      setLoading(false);
    }
  }, [routeConexaoId]);

  useFocusEffect(
    useCallback(() => {
      carregarDados();
    }, [carregarDados])
  );

  const bioMaisRecente = avaliacoes[0] || null;
  const bioAtual = avaliacoes[indiceSelecionado] || null;
  const bioAnterior = avaliacoes[indiceSelecionado + 1] || null;

  const comparacaoResumo = useMemo(
    () => compararAvaliacoes(bioMaisRecente, avaliacoes[1] || null, avaliacoes, dadosBaseUsuario.metaPeso),
    [bioMaisRecente, avaliacoes, dadosBaseUsuario.metaPeso]
  );

  const comparacaoAtual = useMemo(
    () => compararAvaliacoes(bioAtual, bioAnterior, avaliacoes, dadosBaseUsuario.metaPeso),
    [bioAtual, bioAnterior, avaliacoes, dadosBaseUsuario.metaPeso]
  );

  const metadataAtual = useMemo(() => obterMetadata(bioAtual), [bioAtual]);
  const segmentarAtual = useMemo(() => obterSegmentar(bioAtual), [bioAtual]);
  const segmentarAnterior = useMemo(() => obterSegmentar(bioAnterior), [bioAnterior]);
  const dobrasAtuais = useMemo(() => obterDobras(bioAtual), [bioAtual]);
  const perimetriaAtual = useMemo(() => obterPerimetria(bioAtual), [bioAtual]);

  const mmeAtual = useMemo(() => obterMassaMuscularEsqueletica(bioAtual), [bioAtual]);
  const massaMagraAtual = useMemo(() => obterMassaMagra(bioAtual), [bioAtual]);
  const massaGordaAtual = useMemo(() => obterMassaGorda(bioAtual), [bioAtual]);

  const pesoAtualResumo = parseNumeroBr(bioMaisRecente?.peso) ?? dadosBaseUsuario.pesoSetup ?? 0;
  const pesoInicialResumo =
    parseNumeroBr(avaliacoes[avaliacoes.length - 1]?.peso) ?? dadosBaseUsuario.pesoSetup ?? pesoAtualResumo;
  const metaPesoResumo = dadosBaseUsuario.metaPeso ?? 0;

  const analiseCargas = useMemo(
    () => analisarEvolucaoTreinos(execucoesBrutas, pesoAtualResumo > 0 ? pesoAtualResumo : null),
    [execucoesBrutas, pesoAtualResumo]
  );

  const alturaResumo = obterMetadata(bioMaisRecente).altura_cm ?? dadosBaseUsuario.alturaSetup;
  const imcResumo = useMemo(() => calcularIMC(pesoAtualResumo || null, alturaResumo), [pesoAtualResumo, alturaResumo]);

  const imcAtual = useMemo(
    () => calcularIMC(bioAtual?.peso, metadataAtual.altura_cm ?? dadosBaseUsuario.alturaSetup),
    [bioAtual?.peso, metadataAtual.altura_cm, dadosBaseUsuario.alturaSetup]
  );

  const rcqAtual = useMemo(
    () =>
      calcularRCQ({
        cinturaCm: perimetriaAtual.cintura,
        quadrilCm: perimetriaAtual.quadril,
        rcqMedido: metadataAtual.rcq_medido,
        sexo: metadataAtual.sexo_calculo || null,
      }),
    [perimetriaAtual.cintura, perimetriaAtual.quadril, metadataAtual.rcq_medido, metadataAtual.sexo_calculo]
  );

  const abrirImportarBio = () => {
    if (role !== "personal" && !hasFeature("bioimpedancia_ia")) {
      setUpgradeBioVisivel(true);
      return;
    }
    if (conexaoIdReal) {
      navigation.navigate("Bioimpedancia", { conexaoId: conexaoIdReal });
    } else {
      navigation.navigate("Bioimpedancia", { autonomo: true });
    }
  };


  const abrirLaudoOriginal = async (storagePath?: string | null) => {
    if (!storagePath) return;
    try {
      const signed = await obterUrlAssinadaBio(storagePath);
      if (signed) {
        await WebBrowser.openBrowserAsync(signed);
      } else {
        setFeedbackModal({
          visible: true,
          variant: "warning",
          title: "Indisponível",
          message: "Não foi possível abrir o documento original agora.",
        });
      }
    } catch {
      setFeedbackModal({
        visible: true,
        variant: "danger",
        title: "Erro",
        message: "Falha ao abrir o laudo original.",
      });
    }
  };

  const voltar = () => navigation.goBack();

  return {
    loading,
    conexaoIdReal,
    abaAtiva,
    setAbaAtiva,
    tipoSegmentar,
    setTipoSegmentar,
    mensagemPersonal,
    avaliacoes,
    indiceSelecionado,
    setIndiceSelecionado,
    bioMaisRecente,
    bioAtual,
    bioAnterior,
    comparacaoResumo,
    comparacaoAtual,
    metadataAtual,
    segmentarAtual,
    segmentarAnterior,
    dobrasAtuais,
    perimetriaAtual,
    mmeAtual,
    massaMagraAtual,
    massaGordaAtual,
    analiseCargas,
    pesoAtualResumo,
    pesoInicialResumo,
    metaPesoResumo,
    metaPesoNum: dadosBaseUsuario.metaPeso,
    imcResumo,
    imcAtual,
    rcqAtual,
    resumoTreinos,
    historico,
    dataUltimaAvaliacao: bioMaisRecente ? formatarDataBR(bioMaisRecente.data_registro) : "Ponto de Partida",
    pesoAtualFormatado: pesoAtualResumo > 0 ? formatarNumeroBR(pesoAtualResumo) : "--",
    metaPesoFormatada: metaPesoResumo > 0 ? formatarNumeroBR(metaPesoResumo) : "--",
    pesoInicialFormatado: pesoInicialResumo > 0 ? formatarNumeroBR(pesoInicialResumo) : "--",
    abrirImportarBio,
    abrirLaudoOriginal,
    upgradeBioVisivel,
    setUpgradeBioVisivel,
    feedbackModal,
    fecharFeedback,
    voltar,
  };
}