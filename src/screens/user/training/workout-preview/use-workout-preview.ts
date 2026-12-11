import { useEffect, useState } from "react";
import { useFeedbackModal } from "../../../../hooks/use-feedback-modal";
import { supabase } from "../../../../services/supabase";
import { listarExecucoesDoAluno, resolverEscopoAluno } from "../../../../services/treino/aluno-treinos-service";

export function useWorkoutPreview(navigation: any, route: any) {
  const feedback = useFeedbackModal();
  const { treinoId, conexaoId } = route?.params || {};

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [treino, setTreino] = useState<any>(null);
  const [exercicios, setExercicios] = useState<any[]>([]);
  const [realConexaoId, setRealConexaoId] = useState<string | null>(
    conexaoId && conexaoId !== "1" ? conexaoId : null
  );

  const extrairNumeroCarga = (val: any): number => {
    if (val === null || val === undefined) return 0;
    const limpo = String(val).replace(",", ".").replace(/[^0-9.]/g, "");
    const num = parseFloat(limpo);
    return isNaN(num) ? 0 : num;
  };

  const buscarDetalhesDoTreino = async () => {
    if (!treinoId) throw new Error("ID do dia do treino não fornecido.");

    let cid = realConexaoId;
    if (!cid) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: con } = await supabase
          .from("conexoes")
          .select("id")
          .eq("usuario_id", user.id)
          .in("status", ["aluno_ativo", "aguardando_assinatura", "pendente"])
          .order("criado_em", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (con) {
          cid = con.id;
        }
      }
    }

    const { data: diaTreino, error: errDia } = await supabase
      .from('workout_days')
      .select(`
        id,
        name,
        training_programs (
          name,
          objective,
          general_observation
        ),
        planned_exercises (
          *,
          global_exercises (
            name,
            muscle_group,
            gif_url
          )
        )
      `)
      .eq('id', treinoId)
      .single();

    if (errDia) throw errDia;

    const listaPlanejados = Array.isArray(diaTreino?.planned_exercises)
      ? diaTreino.planned_exercises.filter(Boolean)
      : [];
    const exerciseIds = listaPlanejados.map((pe: any) => pe.exercise_id).filter(Boolean);

    let dicionarioCustom: any[] = [];
    if (exerciseIds.length > 0) {
      const { data: exData } = await supabase.from('exercises').select('*').in('id', exerciseIds);
      if (exData) dicionarioCustom = exData;
    }

    let historicoExecucoes: any[] = [];
    let ultimaData: string | null = null;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user?.id) {
      const { data: execs } = await listarExecucoesDoAluno(resolverEscopoAluno(user.id, cid), {
        select: "treino_id, dados_execucao, data_inicio",
        limit: 20,
      });

      if (execs && execs.length > 0) {
        historicoExecucoes = execs;
        const execDesteTreino = execs.find((e: any) => String(e.treino_id) === String(treinoId));
        if (execDesteTreino) {
          ultimaData = execDesteTreino.data_inicio;
        }
      }
    }

    return { cid, diaTreino, dicionarioCustom, historicoExecucoes, ultimaData };
  };

  const formatarDadosDoTreino = (
    diaSupabase: any,
    dicionarioCustom: any[],
    historicoExecucoes: any[],
    ultimaData: string | null
  ) => {
    let totalSeriesGlobais = 0;
    const listaOriginal = Array.isArray(diaSupabase?.planned_exercises)
      ? diaSupabase.planned_exercises.filter(Boolean)
      : [];
    const safeDicionario = Array.isArray(dicionarioCustom) ? dicionarioCustom.filter(Boolean) : [];
    const safeHistorico = Array.isArray(historicoExecucoes) ? historicoExecucoes.filter(Boolean) : [];

    const exerciciosFormatados = listaOriginal.map((ex: any, idxEx: number) => {
      const rawSets = Number(ex?.sets);
      const numSeries = Number.isFinite(rawSets) ? Math.max(0, Math.min(50, Math.floor(rawSets))) : 0;
      totalSeriesGlobais += numSeries;

      const customData = safeDicionario.find((d: any) => d.id === ex.exercise_id) || {};
      const globalData = ex.global_exercises || {};

      const nomeExercicio =
        globalData.name || customData.name || customData.nome || customData.title ||
        ex.exercise_name || ex.name || "Exercício Customizado";

      const mediaUrl =
        ex.custom_media_url || globalData.gif_url || customData.gif_url || customData.video_url ||
        customData.thumbnail_url || customData.media_url || customData.image_url || null;

      const grupoMuscular =
        globalData.muscle_group || customData.muscle_group || ex.group_code || "";

      let maiorCargaHistorico = 0;
      let seriesUltimaExecucao: { numero: number; carga: string; isMax: boolean }[] = [];

      for (const exec of safeHistorico) {
        if (!exec.dados_execucao || !Array.isArray(exec.dados_execucao)) continue;

        const exHist = exec.dados_execucao.find(
          (he: any) =>
            he &&
            (String(he.id) === String(ex.id) ||
              (he.nome && String(he.nome).toLowerCase().trim() === String(nomeExercicio).toLowerCase().trim()))
        );

        if (exHist && Array.isArray(exHist.series) && exHist.series.length > 0) {
          const seriesValidas = exHist.series
            .filter(Boolean)
            .map((s: any, idx: number) => ({
              numero: s.numero || idx + 1,
              cargaNum: extrairNumeroCarga(s.carga_feita),
            }))
            .filter((s: any) => Number.isFinite(s.cargaNum) && s.cargaNum > 0);

          seriesValidas.forEach((s: any) => {
            if (s.cargaNum > maiorCargaHistorico) {
              maiorCargaHistorico = s.cargaNum;
            }
          });

          if (seriesUltimaExecucao.length === 0 && seriesValidas.length > 0) {
            const maxDaSessao = Math.max(...seriesValidas.map((s: any) => s.cargaNum));
            seriesUltimaExecucao = seriesValidas.map((s: any) => ({
              numero: s.numero,
              carga: String(s.cargaNum),
              isMax: s.cargaNum === maxDaSessao && seriesValidas.length > 1
            }));
          }
        }
      }

      if (seriesUltimaExecucao.length === 0 && ex.weight_target && extrairNumeroCarga(ex.weight_target) > 0 && numSeries > 0) {
        const cargaAlvoNum = extrairNumeroCarga(ex.weight_target);
        seriesUltimaExecucao = Array.from({ length: numSeries }).map((_, idx) => ({
          numero: idx + 1,
          carga: String(cargaAlvoNum),
          isMax: false
        }));
      }

      let cargaFinal = "--";
      if (maiorCargaHistorico > 0) {
        cargaFinal = `${maiorCargaHistorico} kg`;
      } else if (ex.weight_target && String(ex.weight_target).trim() !== "" && String(ex.weight_target) !== "0") {
        const wt = String(ex.weight_target).trim();
        cargaFinal = wt.toLowerCase().includes("kg") ? wt : `${wt} kg`;
      }

      const rawThumb = customData.thumbnail_url || customData.image_url || null;
      const thumbnailUrl =
        typeof rawThumb === "string" &&
        rawThumb.trim() &&
        !/\.(mp4|mov|m4v|webm|mkv|3gp)(\?.*)?$/i.test(rawThumb.trim())
          ? rawThumb.trim()
          : null;

      return {
        id: ex.id ?? `ex-preview-${idxEx}`,
        nome: nomeExercicio,
        grupo_muscular: grupoMuscular,
        tecnica: ex.technique || "Normal",
        imagem_url: typeof mediaUrl === "string" ? mediaUrl.trim() : null,
        thumbnail_url: thumbnailUrl,
        series: numSeries,
        reps_alvo: ex.reps_target || "--",
        carga_alvo: cargaFinal,
        series_historico: seriesUltimaExecucao,
        descanso: Number(ex.rest_seconds) || 60,
        observacao: ex.public_note || null
      };
    });

    let mensagemHype = "Novo treino! Estabeleça suas primeiras marcas.";
    if (ultimaData) {
      const dataUltima = new Date(ultimaData);
      if (!Number.isNaN(dataUltima.getTime())) {
        const hoje = new Date();
        dataUltima.setHours(0, 0, 0, 0);
        hoje.setHours(0, 0, 0, 0);

        const diffTime = Math.abs(hoje.getTime() - dataUltima.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
          mensagemHype = "Você já treinou esta ficha hoje! Modo insano ativado 🔥";
        } else if (Number.isFinite(diffDays)) {
          mensagemHype = `Você fez este treino há ${diffDays} dias. Tente bater suas cargas!`;
        }
      }
    }

    const programaBase = Array.isArray(diaSupabase?.training_programs)
      ? diaSupabase.training_programs[0]
      : diaSupabase?.training_programs;

    const treinoFormatado = {
      nome: diaSupabase?.name || "Treino",
      objetivo: programaBase?.objective || "Treino Personalizado",
      observacao_geral: programaBase?.general_observation || null,
      total_series: totalSeriesGlobais,
      mensagem_hype: mensagemHype,
      duracao: `${Math.max(30, exerciciosFormatados.length * 8)} min` 
    };

    return { treinoFormatado, exerciciosFormatados };
  };

  useEffect(() => {
    let isMounted = true;

    buscarDetalhesDoTreino()
      .then(({ cid, diaTreino, dicionarioCustom, historicoExecucoes, ultimaData }) => {
        if (!isMounted || !diaTreino) return;
        if (cid) setRealConexaoId(cid);
        const { treinoFormatado, exerciciosFormatados } = formatarDadosDoTreino(
          diaTreino,
          dicionarioCustom,
          historicoExecucoes,
          ultimaData
        );
        setTreino(treinoFormatado);
        setExercicios(exerciciosFormatados);
      })
      .catch((error: any) => {
        console.log("Erro ao buscar detalhes do treino:", error);
        if (isMounted) {
          feedback.mostrar({
            variant: "danger",
            title: "Treino indisponível",
            message: "Não foi possível carregar os detalhes do treino.",
            onConfirm: () => navigation.goBack(),
          });
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [treinoId]);

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      const { cid, diaTreino, dicionarioCustom, historicoExecucoes, ultimaData } = await buscarDetalhesDoTreino();
      if (cid) setRealConexaoId(cid);
      if (diaTreino) {
        const { treinoFormatado, exerciciosFormatados } = formatarDadosDoTreino(
          diaTreino,
          dicionarioCustom,
          historicoExecucoes,
          ultimaData
        );
        setTreino(treinoFormatado);
        setExercicios(exerciciosFormatados);
      }
    } catch (error) {
      console.log("Erro no refresh do preview:", error);
    } finally {
      setRefreshing(false);
    }
  };

  const iniciarTreino = () => {
    navigation.navigate("WorkoutSession", { treinoId, conexaoId: realConexaoId || conexaoId });
  };

  const voltar = () => {
    navigation.goBack();
  };

  return { loading, refreshing, onRefresh, treino, exercicios, iniciarTreino, voltar, feedbackModal: feedback.props };
}