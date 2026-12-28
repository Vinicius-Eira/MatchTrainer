import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isNativeVideoUrl } from "../../../../components/exercise/exercise-media-player";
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

export function valorSeguroInput(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "";
  const str = String(val);
  if (str === "NaN" || str === "undefined" || str === "null") return "";
  return str;
}

export function sanitizarRepsInput(val: string): string {
  return valorSeguroInput(val).replace(/[^0-9]/g, "").slice(0, 4);
}

export function sanitizarCargaInput(val: string): string {
  const bruto = valorSeguroInput(val).replace(/[^0-9.,]/g, "");
  let separadorUsado = false;
  let limpo = "";
  for (let i = 0; i < bruto.length; i += 1) {
    const ch = bruto[i];
    if (ch === "," || ch === ".") {
      if (separadorUsado) continue;
      separadorUsado = true;
      limpo += ch;
    } else {
      limpo += ch;
    }
  }
  return limpo.slice(0, 6);
}

const formatarCargaInput = (val?: number | string | null): string => {
  if (val === null || val === undefined || val === "") return "";
  const normalizado = sanitizarCargaInput(String(val)).replace(",", ".");
  if (!normalizado || normalizado === ".") return "";
  const num = Number(normalizado);
  if (!Number.isFinite(num) || num <= 0) return "";
  return Number.isInteger(num) ? String(num) : String(num).replace(".", ",");
};

export function useWorkoutSession(navigation: any, route: any) {
  const { treinoId, conexaoId } = route?.params || {};

  const [loading, setLoading] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);
  const [realConexaoId, setRealConexaoId] = useState<string | null>(
    conexaoId && conexaoId !== "1" ? conexaoId : null
  );
  const [pesoCorporalAluno, setPesoCorporalAluno] = useState<number | null>(null);
  const [treinoInfo, setTreinoInfo] = useState({ id: "", nome: "Carregando..." });
  const [exercicios, setExercicios] = useState<any[]>([]);
  const [progressoBarra, setProgressoBarra] = useState(0);
  const [sugestaoAplicadaMapa, setSugestaoAplicadaMapa] = useState<Record<string, boolean>>({});

  const [sentiuDor, setSentiuDor] = useState<boolean>(false);
  const [emDescanso, setEmDescanso] = useState(false);
  const [tempoDescansoRestante, setTempoDescansoRestante] = useState(0);
  const [dataInicio, setDataInicio] = useState(() => new Date().toISOString());

  const [modalCancelarVisivel, setModalCancelarVisivel] = useState(false);
  const [modalDorVisivel, setModalDorVisivel] = useState(false);
  const [exercicioDorId, setExercicioDorId] = useState<string>("");
  const [exercicioDorNome, setExercicioDorNome] = useState<string>("");

  const inicioMsRef = useRef<number>(0);
  const exercicioDorIdRef = useRef<string>("");
  const exerciciosRef = useRef<any[]>([]);

  useEffect(() => {
    if (!inicioMsRef.current) {
      inicioMsRef.current = Date.now();
    }
  }, []);

  useEffect(() => {
    exerciciosRef.current = exercicios;
  }, [exercicios]);

  const abrirModalDor = useCallback((exId: string, exNome: string) => {
    exercicioDorIdRef.current = exId;
    setExercicioDorId(exId);
    setExercicioDorNome(exNome);
    setModalDorVisivel(true);
  }, []);

  const fecharModalDor = useCallback(() => {
    exercicioDorIdRef.current = "";
    setModalDorVisivel(false);
    setExercicioDorId("");
    setExercicioDorNome("");
  }, []);

  const handleDorRegistradaSucesso = useCallback(() => {
    const alvoId = exercicioDorIdRef.current;
    setSentiuDor(true);
    setExercicios((prev) =>
      prev.map((e) => (e.id === alvoId ? { ...e, relato_dor: true } : e))
    );
  }, []);

  const buscarTreinoParaExecucao = useCallback(async () => {
    if (!treinoId) {
      throw new Error("Treino não encontrado.");
    }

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

    if (errDia || !diaTreino) throw errDia || new Error("Treino indisponível.");

    const listaPlanejados = Array.isArray(diaTreino.planned_exercises)
      ? diaTreino.planned_exercises.filter(Boolean)
      : [];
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

    const dicionario = [...(Array.isArray(exRes.data) ? exRes.data : []), ...(Array.isArray(globalRes.data) ? globalRes.data : [])];
    const historicoSessoes = (Array.isArray(histRes.data) ? histRes.data : []) as SessaoTreinoRecord[];

    return { cid, pesoAluno, diaTreino, dicionario, historicoSessoes };
  }, [conexaoId, treinoId]);

  const prepararTreino = useCallback(({ cid, pesoAluno, diaTreino, dicionario, historicoSessoes }: any) => {
    if (!diaTreino) return;
    if (cid) setRealConexaoId(cid);
    if (pesoAluno) setPesoCorporalAluno(pesoAluno);
    setTreinoInfo({ id: diaTreino.id || "", nome: diaTreino.name || "Treino" });

    const safeDicionario = Array.isArray(dicionario) ? dicionario.filter(Boolean) : [];
    const safeHistorico = Array.isArray(historicoSessoes) ? historicoSessoes.filter(Boolean) : [];

    const analiseGeral = analisarEvolucaoTreinos(safeHistorico, pesoAluno);
    const mapaAnaliseEx = new Map<string, HistoricoExercicioAnalise>();
    (analiseGeral?.exercicios || []).forEach((item) => mapaAnaliseEx.set(item.chaveNormalizada, item));

    const historicoDesteTreino = safeHistorico.find(
      (h: any) => String(h.treino_id) === String(diaTreino.id)
    );

    const listaOriginal = Array.isArray(diaTreino.planned_exercises)
      ? diaTreino.planned_exercises.filter(Boolean)
      : [];

    const formatado = listaOriginal.map((ex: any, exIdx: number) => {
      const libData =
        safeDicionario.find((d: any) => d.id === ex.exercise_id || d.id === ex.global_exercise_id) || {};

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

      const rawThumb = libData.thumbnail_url || libData.image_url || null;
      const thumbnailUrl =
        typeof rawThumb === "string" && rawThumb.trim() && !isNativeVideoUrl(rawThumb)
          ? rawThumb.trim()
          : null;

      let observacaoAluno = "";
      let seriesHistoricoAntigo: any[] = [];

      if (historicoDesteTreino && Array.isArray(historicoDesteTreino.dados_execucao)) {
        const exNoHist = historicoDesteTreino.dados_execucao.find(
          (he: any) =>
            he && (String(he.id) === String(ex.id) || normalizarTextoChave(he.nome) === chaveNorm)
        );
        if (exNoHist) {
          if (Array.isArray(exNoHist.series)) seriesHistoricoAntigo = exNoHist.series.filter(Boolean);
          if (exNoHist.observacao_aluno) observacaoAluno = valorSeguroInput(exNoHist.observacao_aluno);
        }
      }

      const faixaAlvo = parseFaixaRepsAlvo(ex.reps_target);
      const repsPadraoLimpa = faixaAlvo ? String(faixaAlvo.min) : "10";
      const cargaAlvoPadrao = formatarCargaInput(ex.weight_target);

      const parsedSets = Number(ex.sets);
      const numSeries = Number.isFinite(parsedSets) && parsedSets > 0 ? Math.min(30, Math.floor(parsedSets)) : 3;
      const exId = ex.id ?? `ex-session-${exIdx}`;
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
          id: `${exId}-serie-${sIdx + 1}`,
          numero: sIdx + 1,
          tempo_alvo: valorTempo,
          reps_alvo: valorSeguroInput(ex.reps_target) || repsPadraoLimpa,
          carga_alvo: valorSeguroInput(ex.weight_target),
          reps_feitas: sanitizarRepsInput(repsPadraoLimpa),
          carga_feita: sanitizarCargaInput(cargaInicial),
          concluida: false,
        };
      });

      return {
        id: exId,
        exercise_id: ex.exercise_id || null,
        global_exercise_id: ex.global_exercise_id || null,
        nome: nomeOriginal,
        grupo_muscular: libData.muscle_group || ex.group_code || "Geral",
        tipo_carga: tipoCarga,
        incremento_kg: incrementoKg,
        imagem_url: typeof mediaUrl === "string" ? mediaUrl.trim() : null,
        thumbnail_url: thumbnailUrl,
        descanso: Number(ex.rest_seconds) || 60,
        tecnica: ex.technique || ex.tecnica || "Normal",
        observacao_personal: ex.public_note || null,
        observacao_aluno: observacaoAluno,
        relato_dor: false,
        series: arrayDeSeries,
        historicoAnalise: analiseEx,
      };
    });

    inicioMsRef.current = Date.now();
    setExercicios(formatado);
    setDataInicio(new Date().toISOString());
    setErroCarregamento(null);
  }, []);

  useEffect(() => {
    let isMounted = true;
    buscarTreinoParaExecucao()
      .then((dados) => {
        if (isMounted && dados) {
          prepararTreino(dados);
        }
      })
      .catch((err) => {
        console.log("Erro ao carregar execução:", err);
        if (isMounted) {
          setErroCarregamento("Não foi possível carregar os exercícios deste treino.");
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [buscarTreinoParaExecucao, prepararTreino]);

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
    const lista = Array.isArray(exercicios) ? exercicios : [];
    const resumos = lista.map((ex) => {
      const vol = calcularResumoExercicio(ex, pesoCorporalAluno).volumeTotalKg;
      return {
        id: ex.id,
        volume: Number.isFinite(vol) ? vol : 0,
      };
    });
    const porExercicio: Record<string, number> = Object.fromEntries(
      resumos.map((item) => [item.id, Math.round(item.volume)])
    );
    const total = Math.round(resumos.reduce((acc, item) => acc + item.volume, 0));
    return { total: Number.isFinite(total) ? total : 0, porExercicio };
  }, [exercicios, pesoCorporalAluno]);

  const formatarTempo = useCallback((segundos: number) => {
    const safe = Number.isFinite(segundos) && segundos > 0 ? Math.floor(segundos) : 0;
    const mins = Math.floor(safe / 60);
    const segs = safe % 60;
    return `${mins.toString().padStart(2, "0")}:${segs.toString().padStart(2, "0")}`;
  }, []);

  const recalcularProgresso = useCallback((lista: any[]) => {
    let seriesTotais = 0;
    let seriesConcluidas = 0;
    lista.forEach((ex) => {
      seriesTotais += ex.series.length;
      seriesConcluidas += ex.series.filter((s: any) => s.concluida).length;
    });
    setProgressoBarra(seriesTotais > 0 ? (seriesConcluidas / seriesTotais) * 100 : 0);
  }, []);

  const atualizarExecucaoSerie = useCallback(
    (
      exIndex: number,
      sIndex: number,
      campo: "reps_feitas" | "carga_feita",
      valor: string
    ) => {
      const valorLimpo = campo === "reps_feitas" ? sanitizarRepsInput(valor) : sanitizarCargaInput(valor);
      setExercicios((prev) => {
        if (!prev[exIndex] || !prev[exIndex].series?.[sIndex]) return prev;
        if (prev[exIndex].series[sIndex][campo] === valorLimpo) return prev;
        const nova = [...prev];
        const exCopy = { ...nova[exIndex], series: [...nova[exIndex].series] };
        exCopy.series[sIndex] = { ...exCopy.series[sIndex], [campo]: valorLimpo };
        nova[exIndex] = exCopy;
        return nova;
      });
    },
    []
  );

  const aplicarSugestaoExercicio = useCallback((exIndex: number) => {
    const alvoAtual = exerciciosRef.current[exIndex];
    const sugAtual = alvoAtual?.historicoAnalise?.sugestaoProximaSessao;
    if (!alvoAtual || !sugAtual?.disponivel) return;

    setExercicios((prev) => {
      const alvo = prev[exIndex];
      const sug = alvo?.historicoAnalise?.sugestaoProximaSessao;
      if (!alvo || !sug?.disponivel) return prev;

      const nova = [...prev];
      const exCopy = { ...alvo };
      exCopy.series = exCopy.series.map((s: any) => {
        if (s.concluida) return s;
        return {
          ...s,
          carga_feita: sug.cargaSugeridaKg
            ? sanitizarCargaInput(formatarCargaInput(sug.cargaSugeridaKg))
            : valorSeguroInput(s.carga_feita),
          reps_feitas: sug.repsSugeridas
            ? sanitizarRepsInput(String(sug.repsSugeridas))
            : valorSeguroInput(s.reps_feitas),
        };
      });
      nova[exIndex] = exCopy;
      return nova;
    });

    setSugestaoAplicadaMapa((mapaPrev) => ({ ...mapaPrev, [alvoAtual.id]: true }));
  }, []);

  const atualizarObservacaoAluno = useCallback((exIndex: number, valor: string) => {
    const seguro = valorSeguroInput(valor);
    setExercicios((prev) => {
      if (!prev[exIndex]) return prev;
      const nova = [...prev];
      nova[exIndex] = { ...nova[exIndex], observacao_aluno: seguro };
      return nova;
    });
  }, []);

  const concluirSerie = useCallback(
    (exIndex: number, sIndex: number) => {
      const atualLista = exerciciosRef.current;
      const alvoEx = atualLista[exIndex];
      const alvoSerie = alvoEx?.series?.[sIndex];
      if (!alvoEx || !alvoSerie) return;

      const jaConcluida = Boolean(alvoSerie.concluida);
      const novaLista = [...atualLista];
      const exCopy = { ...alvoEx, series: [...alvoEx.series] };
      exCopy.series[sIndex] = { ...alvoSerie, concluida: !jaConcluida };
      novaLista[exIndex] = exCopy;

      setExercicios(novaLista);
      recalcularProgresso(novaLista);

      if (!jaConcluida) {
        setTempoDescansoRestante(exCopy.descanso || 60);
        setEmDescanso(true);
      }
    },
    [recalcularProgresso]
  );

  const pularDescanso = useCallback(() => setEmDescanso(false), []);
  const abrirModalCancelar = useCallback(() => setModalCancelarVisivel(true), []);
  const fecharModalCancelar = useCallback(() => setModalCancelarVisivel(false), []);
  const confirmarCancelamentoTreino = useCallback(() => {
    setModalCancelarVisivel(false);
    navigation.goBack();
  }, [navigation]);

  const finalizarParaRevisao = useCallback(() => {
    const baseMs = inicioMsRef.current || new Date(dataInicio).getTime();
    const tempoTotalSegundos = Number.isFinite(baseMs)
      ? Math.max(0, Math.floor((Date.now() - baseMs) / 1000))
      : 0;
    const exerciciosLimpos = exercicios.map(({ historicoAnalise, thumbnail_url, ...rest }) => rest);
    navigation.replace("WorkoutCompletion", {
      tempoTotal: tempoTotalSegundos,
      conexaoId: realConexaoId || conexaoId,
      treinoId: treinoInfo.id,
      treinoNome: treinoInfo.nome,
      exercicios: exerciciosLimpos,
      pesoCorporalAluno,
      dataInicio,
      sentiuDor,
    });
  }, [exercicios, navigation, realConexaoId, conexaoId, treinoInfo.id, treinoInfo.nome, pesoCorporalAluno, dataInicio, sentiuDor]);

  return {
    loading,
    erroCarregamento,
    conexaoId: realConexaoId || conexaoId,
    treinoInfo,
    exercicios,
    progressoBarra,
    volumesAoVivo,
    sugestaoAplicadaMapa,
    emDescanso,
    tempoDescansoRestante,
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
