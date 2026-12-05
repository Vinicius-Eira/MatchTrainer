import { useEffect, useMemo, useState } from "react";
import { analisarEvolucaoTreinos } from "../../../../domain/training-engine/analytics-engine";
import {
  calcularResumoExercicio,
  incrementoPadraoPorTipo,
  inferirTipoCargaPorNome,
  normalizarTextoChave,
  parseFaixaRepsAlvo,
} from "../../../../domain/training-engine/volume-engine";
import { HistoricoExercicioAnalise, SessaoTreinoRecord } from "../../../../domain/training-engine/types";
import { supabase } from "../../../../services/supabase";
import { listarExecucoesDoAluno, resolverEscopoAluno } from "../../../../services/treino/aluno-treinos-service";

const formatarCargaInput = (val?: number | string | null): string => {
  if (val === null || val === undefined || val === "") return "";
  const num = Number(String(val).replace(",", "."));
  if (Number.isNaN(num) || num <= 0) return "";
  return Number.isInteger(num) ? String(num) : String(num).replace(".", ",");
};

export function useWorkoutSession(navigation: any, route: any) {
  const { treinoId, conexaoId } = route.params || {};

  const [realConexaoId, setRealConexaoId] = useState<string | null>(
    conexaoId && conexaoId !== "1" ? conexaoId : null
  );
  const [pesoCorporalAluno, setPesoCorporalAluno] = useState<number | null>(null);
  const [treinoInfo, setTreinoInfo] = useState({ id: "", nome: "Carregando..." });
  const [exercicios, setExercicios] = useState<any[]>([]);
  const [progressoBarra, setProgressoBarra] = useState(0);
  const [sugestaoAplicadaMapa, setSugestaoAplicadaMapa] = useState<Record<string, boolean>>({});

  const [sentiuDor, setSentiuDor] = useState<boolean>(false);
  const [tempoTotalTreino, setTempoTotalTreino] = useState(0);
  const [emDescanso, setEmDescanso] = useState(false);
  const [tempoDescansoRestante, setTempoDescansoRestante] = useState(0);
  const [dataInicio, setDataInicio] = useState(new Date().toISOString());

  const [modalCancelarVisivel, setModalCancelarVisivel] = useState(false);
  const [modalDorVisivel, setModalDorVisivel] = useState(false);
  const [exercicioDorId, setExercicioDorId] = useState<string>("");
  const [exercicioDorNome, setExercicioDorNome] = useState<string>("");

  const abrirModalDor = (exId: string, exNome: string) => {
    setExercicioDorId(exId);
    setExercicioDorNome(exNome);
    setModalDorVisivel(true);
  };

  const fecharModalDor = () => {
    setModalDorVisivel(false);
    setExercicioDorId("");
    setExercicioDorNome("");
  };

  const handleDorRegistradaSucesso = () => {
    setSentiuDor(true);
    setExercicios((prev) =>
      prev.map((e) => (e.id === exercicioDorId ? { ...e, relato_dor: true } : e))
    );
  };

  const buscarTreinoParaExecucao = async () => {
    let cid = conexaoId && conexaoId !== "1" ? conexaoId : null;
    let pesoAluno: number | null = null;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: uData }, { data: con }] = await Promise.all([
        supabase.from("usuarios").select("peso").eq("id", user.id).maybeSingle(),
        !cid
          ? supabase
              .from("conexoes")
              .select("id")
              .eq("usuario_id", user.id)
              .in("status", ["aluno_ativo", "aguardando_assinatura", "pendente"])
              .order("criado_em", { ascending: false })
              .limit(1)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (uData?.peso) pesoAluno = Number(uData.peso) || null;
      if (!cid && con?.id) cid = con.id;
    }

    const { data: diaTreino, error: errDia } = await supabase
      .from("workout_days")
      .select("id, name, planned_exercises (*)")
      .eq("id", treinoId)
      .single();

    if (errDia) throw errDia;

    const listaPlanejados = diaTreino.planned_exercises || [];
    const exerciseIds = listaPlanejados.map((pe: any) => pe.exercise_id).filter(Boolean);
    const globalExerciseIds = listaPlanejados.map((pe: any) => pe.global_exercise_id).filter(Boolean);

    const [exRes, globalRes, histRes] = await Promise.all([
      exerciseIds.length > 0
        ? supabase.from("exercises").select("*").in("id", exerciseIds)
        : Promise.resolve({ data: [] }),
      globalExerciseIds.length > 0
        ? supabase.from("global_exercises").select("*").in("id", globalExerciseIds)
        : Promise.resolve({ data: [] }),
      user?.id
        ? listarExecucoesDoAluno(resolverEscopoAluno(user.id, cid), {
            select:
              "id, conexao_id, treino_id, data_inicio, criado_em, volume_total_kg, tempo_total_segundos, esforco_rpe, sentiu_dor, origem, dados_execucao",
            limit: 25,
          })
        : Promise.resolve({ data: [] }),
    ]);

    const dicionario = [...(exRes.data || []), ...(globalRes.data || [])];
    const historicoSessoes = (histRes.data || []) as SessaoTreinoRecord[];

    return { cid, pesoAluno, diaTreino, dicionario, historicoSessoes };
  };

  const prepararTreino = ({ cid, pesoAluno, diaTreino, dicionario, historicoSessoes }: any) => {
    if (cid) setRealConexaoId(cid);
    if (pesoAluno) setPesoCorporalAluno(pesoAluno);
    setTreinoInfo({ id: diaTreino.id, nome: diaTreino.name });

    const analiseGeral = analisarEvolucaoTreinos(historicoSessoes || [], pesoAluno);
    const mapaAnaliseEx = new Map<string, HistoricoExercicioAnalise>();
    analiseGeral.exercicios.forEach((item) => mapaAnaliseEx.set(item.chaveNormalizada, item));

    const historicoDesteTreino = (historicoSessoes || []).find(
      (h: any) => String(h.treino_id) === String(diaTreino.id)
    );

    const listaOriginal = diaTreino.planned_exercises || [];

    const formatado = listaOriginal.map((ex: any) => {
      const libData =
        dicionario.find((d: any) => d.id === ex.exercise_id || d.id === ex.global_exercise_id) || {};

      const nomeOriginal =
        libData.name ||
        libData.nome ||
        libData.title ||
        ex.exercise_name ||
        ex.name ||
        ex.nome ||
        ex.title ||
        "Exercício";

      const chaveNorm = normalizarTextoChave(nomeOriginal);
      const analiseEx = mapaAnaliseEx.get(chaveNorm) || null;
      const tipoCarga = ex.tipo_carga || inferirTipoCargaPorNome(nomeOriginal);
      const incrementoKg = incrementoPadraoPorTipo(tipoCarga);

      const mediaUrl =
        libData.gif_url ||
        libData.video_url ||
        libData.thumbnail_url ||
        libData.media_url ||
        libData.image_url ||
        ex.custom_media_url ||
        null;

      let observacaoAluno = "";
      let seriesHistoricoAntigo: any[] = [];

      if (historicoDesteTreino && Array.isArray(historicoDesteTreino.dados_execucao)) {
        const exNoHist = historicoDesteTreino.dados_execucao.find(
          (he: any) =>
            String(he.id) === String(ex.id) || normalizarTextoChave(he.nome) === chaveNorm
        );
        if (exNoHist) {
          if (Array.isArray(exNoHist.series)) seriesHistoricoAntigo = exNoHist.series;
          if (exNoHist.observacao_aluno) observacaoAluno = exNoHist.observacao_aluno;
        }
      }

      const faixaAlvo = parseFaixaRepsAlvo(ex.reps_target);
      const repsPadraoLimpa = faixaAlvo ? String(faixaAlvo.min) : "10";
      const cargaAlvoPadrao = formatarCargaInput(ex.weight_target);

      const numSeries = Number(ex.sets) || 3;
      const arrayDeSeries = Array.from({ length: numSeries }).map((_, sIdx) => {
        let valorTempo = "60s";
        if (ex.rest_seconds) valorTempo = `${ex.rest_seconds}s`;
        else if (ex.time_target) valorTempo = String(ex.time_target);
        else if (ex.tempo) valorTempo = String(ex.tempo);

        const serieAntiga = seriesHistoricoAntigo[sIdx] || seriesHistoricoAntigo[0];
        let cargaInicial = cargaAlvoPadrao;
        if (serieAntiga?.carga_feita && formatarCargaInput(serieAntiga.carga_feita) !== "") {
          cargaInicial = formatarCargaInput(serieAntiga.carga_feita);
        } else if (analiseEx?.ultimaCargaKg && analiseEx.ultimaCargaKg > 0) {
          cargaInicial = formatarCargaInput(analiseEx.ultimaCargaKg);
        }

        return {
          id: `${ex.id}-serie-${sIdx + 1}`,
          numero: sIdx + 1,
          tempo_alvo: valorTempo,
          reps_alvo: ex.reps_target || repsPadraoLimpa,
          carga_alvo: ex.weight_target || "",
          reps_feitas: repsPadraoLimpa,
          carga_feita: cargaInicial,
          concluida: false,
        };
      });

      return {
        id: ex.id,
        nome: nomeOriginal,
        grupo_muscular: libData.muscle_group || ex.group_code || "Geral",
        tipo_carga: tipoCarga,
        incremento_kg: incrementoKg,
        imagem_url: mediaUrl,
        descanso: Number(ex.rest_seconds) || 60,
        tecnica: ex.technique || ex.tecnica || "Normal",
        observacao_personal: ex.public_note || null,
        observacao_aluno: observacaoAluno,
        relato_dor: false,
        series: arrayDeSeries,
        historicoAnalise: analiseEx,
      };
    });

    setExercicios(formatado);
    setDataInicio(new Date().toISOString());
  };

  useEffect(() => {
    let isMounted = true;
    buscarTreinoParaExecucao()
      .then((dados) => {
        if (isMounted && dados) prepararTreino(dados);
      })
      .catch((err) => console.log("Erro ao carregar execução:", err));
    return () => {
      isMounted = false;
    };
  }, [treinoId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTempoTotalTreino((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (emDescanso && tempoDescansoRestante > 0) {
      timer = setInterval(() => {
        setTempoDescansoRestante((prev) => prev - 1);
      }, 1000);
    } else if (emDescanso && tempoDescansoRestante <= 0) {
      setTimeout(() => setEmDescanso(false), 0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [emDescanso, tempoDescansoRestante]);

  const volumesAoVivo = useMemo(() => {
    const resumos = exercicios.map((ex) => ({
      id: ex.id,
      volume: calcularResumoExercicio(ex, pesoCorporalAluno).volumeTotalKg,
    }));
    const porExercicio: Record<string, number> = Object.fromEntries(
      resumos.map((item) => [item.id, Math.round(item.volume)])
    );
    const total = Math.round(resumos.reduce((acc, item) => acc + item.volume, 0));
    return { total, porExercicio };
  }, [exercicios, pesoCorporalAluno]);
  
  const formatarTempo = (segundos: number) => {
    const mins = Math.floor(segundos / 60);
    const segs = segundos % 60;
    return `${mins.toString().padStart(2, "0")}:${segs.toString().padStart(2, "0")}`;
  };

  const recalcularProgresso = (lista: any[]) => {
    let seriesTotais = 0;
    let seriesConcluidas = 0;
    lista.forEach((ex) => {
      seriesTotais += ex.series.length;
      seriesConcluidas += ex.series.filter((s: any) => s.concluida).length;
    });
    setProgressoBarra(seriesTotais > 0 ? (seriesConcluidas / seriesTotais) * 100 : 0);
  };

  const atualizarExecucaoSerie = (
    exIndex: number,
    sIndex: number,
    campo: "reps_feitas" | "carga_feita",
    valor: string
  ) => {
    setExercicios((prev) => {
      const nova = [...prev];
      const exCopy = { ...nova[exIndex], series: [...nova[exIndex].series] };
      exCopy.series[sIndex] = { ...exCopy.series[sIndex], [campo]: valor };
      nova[exIndex] = exCopy;
      return nova;
    });
  };

  const aplicarSugestaoExercicio = (exIndex: number) => {
    const alvo = exercicios[exIndex];
    const sug = alvo?.historicoAnalise?.sugestaoProximaSessao;
    if (!sug?.disponivel) return;

    setExercicios((prev) => {
      const nova = [...prev];
      const exCopy = { ...nova[exIndex] };
      exCopy.series = exCopy.series.map((s: any) => {
        if (s.concluida) return s;
        return {
          ...s,
          carga_feita: sug.cargaSugeridaKg ? formatarCargaInput(sug.cargaSugeridaKg) : s.carga_feita,
          reps_feitas: sug.repsSugeridas ? String(sug.repsSugeridas) : s.reps_feitas,
        };
      });
      nova[exIndex] = exCopy;
      return nova;
    });

    setSugestaoAplicadaMapa((prev) => ({ ...prev, [alvo.id]: true }));
  };

  const atualizarObservacaoAluno = (exIndex: number, valor: string) => {
    setExercicios((prev) => {
      const nova = [...prev];
      nova[exIndex] = { ...nova[exIndex], observacao_aluno: valor };
      return nova;
    });
  };

  const concluirSerie = (exIndex: number, sIndex: number) => {
    setExercicios((prev) => {
      const nova = [...prev];
      const exCopy = { ...nova[exIndex], series: [...nova[exIndex].series] };
      const jaConcluida = Boolean(exCopy.series[sIndex].concluida);
      exCopy.series[sIndex] = { ...exCopy.series[sIndex], concluida: !jaConcluida };
      nova[exIndex] = exCopy;

      recalcularProgresso(nova);

      if (!jaConcluida) {
        setTempoDescansoRestante(exCopy.descanso || 60);
        setEmDescanso(true);
      }

      return nova;
    });
  };

  const pularDescanso = () => setEmDescanso(false);
  const abrirModalCancelar = () => setModalCancelarVisivel(true);
  const fecharModalCancelar = () => setModalCancelarVisivel(false);
  const confirmarCancelamentoTreino = () => {
    setModalCancelarVisivel(false);
    navigation.goBack();
  };

  const finalizarParaRevisao = () => {
    const exerciciosLimpos = exercicios.map(({ historicoAnalise, ...rest }) => rest);
    navigation.replace("WorkoutCompletion", {
      tempoTotal: tempoTotalTreino,
      conexaoId: realConexaoId || conexaoId,
      treinoId: treinoInfo.id,
      exercicios: exerciciosLimpos,
      pesoCorporalAluno,
      dataInicio,
      sentiuDor,
    });
  };

  return {
    conexaoId: realConexaoId || conexaoId,
    treinoInfo,
    exercicios,
    progressoBarra,
    volumesAoVivo,
    sugestaoAplicadaMapa,
    emDescanso,
    tempoDescansoRestante,
    tempoTotalTreino,
    sentiuDor,
    dataInicio,
    modalCancelarVisivel,
    modalDorVisivel,
    exercicioDorId,
    exercicioDorNome,
    abrirModalDor,
    fecharModalDor,
    handleDorRegistradaSucesso,
    abrirModalCancelar,
    fecharModalCancelar,
    confirmarCancelamentoTreino,
    formatarTempo,
    atualizarExecucaoSerie,
    aplicarSugestaoExercicio,
    atualizarObservacaoAluno,
    concluirSerie,
    pularDescanso,
    finalizarParaRevisao,
  };
}