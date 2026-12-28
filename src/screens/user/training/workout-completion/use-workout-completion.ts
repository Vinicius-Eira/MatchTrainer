import { useEffect, useMemo, useState } from "react";
import {
  calcularResumoSessao,
  parseCargaKg,
  parseRepsRealizadas,
} from "../../../../domain/training-engine/volume-engine";
import { cancelarLembretesDaSessao } from "../../../../services/notificacoes/lembretes-locais";
import { supabase } from "../../../../services/supabase";
import { resolverEscopoAluno, salvarExecucaoTreino } from "../../../../services/treino/aluno-treinos-service";
import { useSessaoAtiva } from "../../../../services/treino/sessao-ativa";

const formatarTempo = (segundos: number) => {
  const mins = Math.floor(segundos / 60);
  const segs = segundos % 60;
  return `${mins}m ${segs}s`;
};

export function useFinalizacaoTreino(navigation: any, route: any) {
  const {
    tempoTotal = 0,
    conexaoId,
    treinoId,
    treinoNome: treinoNomeParam,
    exercicios = [],
    pesoCorporalAluno = null,
    dataInicio,
    dataFim,
    sentiuDor,
  } = route.params || {};

  const nomeInicial =
    typeof treinoNomeParam === "string" && treinoNomeParam.trim() ? treinoNomeParam.trim() : null;
  const [treinoNome, setTreinoNome] = useState<string>(nomeInicial || "Sessão de Treino");
  const [treinoNomeConfirmado, setTreinoNomeConfirmado] = useState<string | null>(nomeInicial);
  const [salvando, setSalvando] = useState(false);
  const [realConexaoId, setRealConexaoId] = useState<string | null>(
    conexaoId && conexaoId !== "1" ? conexaoId : null
  );

  const [intensidade, setIntensidade] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [alertaModal, setAlertaModal] = useState<{
    visivel: boolean;
    tipo: "warning" | "error";
    titulo: string;
    mensagem: string;
  }>({ visivel: false, tipo: "warning", titulo: "", mensagem: "" });

  const mostrarAlerta = (tipo: "warning" | "error", titulo: string, mensagem: string) => {
    setAlertaModal({ visivel: true, tipo, titulo, mensagem });
  };

  const fecharAlerta = () => setAlertaModal((prev) => ({ ...prev, visivel: false }));

  const exerciciosNormalizados = useMemo(() => {
    const lista = Array.isArray(exercicios) ? exercicios : [];
    return lista.map((ex: any) => ({
      ...ex,
      observacao_aluno: ex.observacao_aluno ? String(ex.observacao_aluno).trim() : "",
      series: (Array.isArray(ex.series) ? ex.series : []).map((s: any) => {
        const { reps } = parseRepsRealizadas(s.reps_feitas || s.reps_alvo);
        return {
          ...s,
          reps_feitas: reps > 0 ? String(reps) : String(s.reps_feitas || "0"),
          concluida: Boolean(s.concluida),
        };
      }),
    }));
  }, [exercicios]);

const metricasCalculadas = useMemo(() => {
    const resumoSessao = calcularResumoSessao(
      {
        id: "preview",
        data_inicio: dataInicio || new Date().toISOString(),
        sentiu_dor: Boolean(sentiuDor),
        tempo_total_segundos: tempoTotal,
        dados_execucao: exerciciosNormalizados,
      },
      pesoCorporalAluno
    );

    const resumoExercicios = exerciciosNormalizados.map((ex: any) => {
      const listaSeries = Array.isArray(ex.series) ? ex.series : [];
      const calcEx = resumoSessao.exercicios.find(
        (item) => (ex.id && item.exercicioId === ex.id) || item.nome === ex.nome
      );

      const concluidasEx = listaSeries.filter((s: any) => s.concluida).length;
      const maiorCargaEx = calcEx?.maiorCargaKg || 0;

      const partesSeries = listaSeries
        .filter((s: any) => s.concluida)
        .map((s: any, idx: number) => {
          const c = parseCargaKg(s.carga_feita);
          const { reps } = parseRepsRealizadas(s.reps_feitas || s.reps_alvo);
          if (c > 0 && reps > 0) return `S${s.numero || idx + 1}: ${c}kg×${reps}`;
          if (reps > 0) return `S${s.numero || idx + 1}: ${reps} reps`;
          return null;
        })
        .filter(Boolean);

      return {
        id: ex.id,
        nome: ex.nome || "Exercício",
        maiorCarga: maiorCargaEx,
        volumeEx: Math.round(calcEx?.volumeTotalKg || 0),
        e1rm: calcEx?.melhorE1rmKg || null,
        seriesPlanejadas: listaSeries.length,
        seriesFeitas: concluidasEx,
        cargasPorSerieTexto: partesSeries.length > 0 ? partesSeries.join("  •  ") : null,
        observacaoAluno: ex.observacao_aluno || null,
        relatoDor: Boolean(ex.relato_dor),
      };
    });

    const totalPlanejadas = resumoExercicios.reduce((acc, item) => acc + item.seriesPlanejadas, 0);
    const totalConcluidas = resumoExercicios.reduce((acc, item) => acc + item.seriesFeitas, 0);
    const maiorCargaGlobal = resumoExercicios.reduce(
      (max, item) => (item.maiorCarga > max ? item.maiorCarga : max),
      0
    );

    return {
      resumoExercicios,
      volumeCalculado: Math.round(resumoSessao.volumeTotalKg),
      maiorCargaGlobal,
      totalReps: resumoSessao.totalReps,
      seriesResumo: `${totalConcluidas}/${totalPlanejadas}`,
      teveAlgumRelatoDor: resumoSessao.sentiuDor,
    };
  }, [exerciciosNormalizados, pesoCorporalAluno, dataInicio, sentiuDor, tempoTotal]);

  useEffect(() => {
    let isMounted = true;

    const buscarDadosIniciais = async () => {
      let cidEncontrado: string | null = null;

      if (!conexaoId || conexaoId === "1") {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: con } = await supabase
            .from("conexoes")
            .select("id")
            .eq("usuario_id", user.id)
            .in("status", ["aluno_ativo", "aguardando_assinatura", "pendente"])
            .order("criado_em", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (con) cidEncontrado = con.id;
        }
      }

      let nomeEncontrado: string | null = null;
      if (treinoId) {
        const { data } = await supabase
          .from("workout_days")
          .select("name")
          .eq("id", treinoId)
          .maybeSingle();
        if (data?.name) nomeEncontrado = data.name;
      }

      return { cidEncontrado, nomeEncontrado };
    };

    buscarDadosIniciais()
      .then(({ cidEncontrado, nomeEncontrado }) => {
        if (!isMounted) return;
        if (cidEncontrado) setRealConexaoId(cidEncontrado);
        if (nomeEncontrado) {
          setTreinoNome(nomeEncontrado);
          setTreinoNomeConfirmado(nomeEncontrado);
        }
      })
      .catch((err) => console.log("Erro ao carregar finalização:", err));

    return () => {
      isMounted = false;
    };
  }, [treinoId, conexaoId]);

  const finalizarESalvar = async () => {
    if (!intensidade) {
      mostrarAlerta(
        "warning",
        "Selecione a intensidade",
        "Escolha como você sentiu o esforço do treino (Leve, Moderado, Intenso ou Máximo) antes de finalizar."
      );
      return;
    }

    const cidFinal =
      realConexaoId && realConexaoId !== "1"
        ? realConexaoId
        : conexaoId && conexaoId !== "1"
          ? conexaoId
          : null;

    const mapaIntensidade: Record<string, number> = {
      Leve: 4,
      Moderado: 7,
      Intenso: 8,
      Máximo: 10,
    };
    const rpeValorBanco = mapaIntensidade[intensidade] || 7;

    setSalvando(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada. Faça login novamente para salvar seu treino.");

      const res = await salvarExecucaoTreino(resolverEscopoAluno(user.id, cidFinal), {
        treino_id: treinoId,
        treino_nome: treinoNomeConfirmado,
        origem: "app",
        tempo_total_segundos: tempoTotal,
        volume_total_kg: metricasCalculadas.volumeCalculado,
        dados_execucao: exerciciosNormalizados,
        esforco_rpe: rpeValorBanco,
        sentiu_dor: metricasCalculadas.teveAlgumRelatoDor,
        observacao_geral: feedback.trim() || null,
        data_inicio: dataInicio || new Date().toISOString(),
        data_fim: typeof dataFim === "string" && dataFim ? dataFim : new Date().toISOString(),
      });

      if (!res.ok) throw new Error(res.error);
      const rascunho = useSessaoAtiva.getState().rascunho;
      if (rascunho && String(rascunho.treinoId) === String(treinoId)) {
        await cancelarLembretesDaSessao();
        await useSessaoAtiva.getState().descartar();
      }
      navigation.popToTop();
    } catch (err: any) {
      console.error("Erro ao finalizar treino:", err);
      mostrarAlerta("error", "Erro ao Salvar", err?.message || "Não foi possível salvar o treino agora.");
      setSalvando(false);
    }
  };

  return {
    treinoNome,
    salvando,
    tempoTotal: formatarTempo(tempoTotal),
    seriesResumo: metricasCalculadas.seriesResumo,
    maiorCargaTreino:
      metricasCalculadas.maiorCargaGlobal > 0 ? `${metricasCalculadas.maiorCargaGlobal} kg` : "--",
    volumeTotalFormatado: `${metricasCalculadas.volumeCalculado.toLocaleString("pt-BR")} kg`,
    totalReps: metricasCalculadas.totalReps,
    resumoExercicios: metricasCalculadas.resumoExercicios,
    intensidade,
    setIntensidade,
    feedback,
    setFeedback,
    alertaModal,
    fecharAlerta,
    finalizarESalvar,
  };
}