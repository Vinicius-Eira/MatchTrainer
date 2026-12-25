import { useEffect, useRef, useState } from "react";
import { supabase } from "../../../../services/supabase";
import {
  listarExecucoesDoAluno,
  listarProgramasDoAluno,
  resolverEscopoAluno,
} from "../../../../services/treino/aluno-treinos-service";

export interface MappedDay {
  id: string;
  nome: string;
  objetivo: string;
  qtd_exercicios: number;
  qtd_series: number;
  duracao_estimada: string;
  is_completed: boolean;
  is_next: boolean;
  grupos_musculares: string[];
  ultima_execucao_texto: string | null;
  week_id: string;
  dia_semana: string;
  feedback_treino: string;
}

export interface MappedWeek {
  id: string;
  nome: string;
  titulo_formatado: string;
  start_date: string | null;
  end_date: string | null;
  date_range_formatted: string | null;
  general_notes: string;
  qtd_treinos: number;
  qtd_concluidos: number;
  dias: MappedDay[];
}

export interface MappedProgramHistory {
  id: string;
  nome: string;
  objetivo: string;
  criado_em_formatado: string;
  is_active: boolean;
  total_treinos: number;
  treinos_concluidos: number;
  semanas: MappedWeek[];
}

export function useWorkoutList(navigation: any, routeConexaoId?: string) {
  const [loading, setLoading] = useState(true);
  const buscaEmAndamentoRef = useRef<Promise<void> | null>(null);
  const montadoRef = useRef(true);
  const [refreshing, setRefreshing] = useState(false);

  const [programIdAtual, setProgramIdAtual] = useState<string | null>(null);
  const [programName, setProgramName] = useState<string>("");
  const [programObjective, setProgramObjective] = useState<string>("Buscando...");
  const [programLevel, setProgramLevel] = useState<string>("Intermediário");

  const [semanas, setSemanas] = useState<MappedWeek[]>([]);
  const [totalTreinos, setTotalTreinos] = useState<number>(0);
  const [treinosConcluidosGeral, setTreinosConcluidosGeral] = useState<number>(0);

  const [todosProgramasMapeados, setTodosProgramasMapeados] = useState<MappedProgramHistory[]>([]);
  const [programasAnteriores, setProgramasAnteriores] = useState<MappedProgramHistory[]>([]);
  const [historicoModalVisivel, setHistoricoModalVisivel] = useState<boolean>(false);
  const [visualizandoProgramaAntigo, setVisualizandoProgramaAntigo] = useState<boolean>(false);

  const [conexaoId, setConexaoId] = useState<string | null>(
    routeConexaoId && routeConexaoId !== "1" ? routeConexaoId : null
  );
  const [pesoCorporal, setPesoCorporal] = useState<number | null>(null);
  const [qtdTreinosLivres, setQtdTreinosLivres] = useState<number>(0);

  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(null);
  const [currentAutoWeekId, setCurrentAutoWeekId] = useState<string | null>(null);

  const [expandedFeedbackId, setExpandedFeedbackId] = useState<string | null>(null);

  const toggleFeedback = (id: string) => {
    setExpandedFeedbackId((prev) => (prev === id ? null : id));
  };

  const formatarDataBR = (dataIso?: string | null) => {
    if (typeof dataIso !== "string" || !dataIso.trim()) return null;
    try {
      const limpo = dataIso.split("T")[0];
      if (limpo.length === 10 && limpo.includes("-")) {
        const parts = limpo.split("-");
        if (parts.length === 3 && parts.every((p) => /^\d+$/.test(p))) {
          return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
      }
      const d = new Date(dataIso);
      if (Number.isNaN(d.getTime())) return null;
      return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
    } catch {
      return null;
    }
  };

  const paraDataLocalISO = (d: Date) => {
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  };

  const DIAS_SEMANA = [
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado",
    "Domingo",
  ];

  const buscarDadosNoSupabase = async (currentConexaoId: string | null) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Usuário não logado");

    let cid = currentConexaoId && currentConexaoId !== "1" ? currentConexaoId : null;

    const [{ data: uData }, conexaoRes] = await Promise.all([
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

    if (!cid && conexaoRes?.data?.id) cid = conexaoRes.data.id;
    const pesoUsuario = uData?.peso ? Number(uData.peso) || null : null;

    const escopo = resolverEscopoAluno(user.id, cid);
    const [{ data: listaProgramas, error: errTreinos }, execRes] = await Promise.all([
      listarProgramasDoAluno(user.id),
      listarExecucoesDoAluno(escopo, { select: "treino_id, origem, data_inicio" }),
    ]);

    if (errTreinos && errTreinos.code !== "PGRST116") throw errTreinos;

    return {
      cid,
      pesoUsuario,
      listaProgramas: listaProgramas || [],
      execucoes: execRes?.data || [],
    };
  };

  const processarDados = (programa: any, execucoes: any[]) => {
    const safeExecucoes = Array.isArray(execucoes) ? execucoes.filter(Boolean) : [];
    const nomeRotina =
      typeof programa?.name === "string" && programa.name.trim()
        ? programa.name.trim()
        : typeof programa?.objective === "string" && programa.objective.trim()
          ? programa.objective.trim()
          : "Treino Personalizado";

    let weeksSource = Array.isArray(programa?.training_weeks) ? programa.training_weeks.filter(Boolean) : [];
    const legacyDays = Array.isArray(programa?.workout_days) ? programa.workout_days.filter(Boolean) : [];

    if (weeksSource.length === 0 && legacyDays.length > 0) {
      weeksSource = [
        {
          id: `legacy-week-${programa?.id ?? "default"}`,
          name: "Semana 1",
          start_date: null,
          end_date: null,
          general_notes: typeof programa?.general_observation === "string" ? programa.general_observation : "",
          workout_days: legacyDays,
        },
      ];
    }

    if (weeksSource.length === 0) {
      return {
        semanasMapeadas: [],
        total: 0,
        concluidosTotais: 0,
        semanaAtualCalculada: null,
        programNameTratado: nomeRotina,
      };
    }

    const sortedWeeks = [...weeksSource].sort((a: any, b: any) => {
      const tA = typeof a?.start_date === "string" ? new Date(a.start_date).getTime() : NaN;
      const tB = typeof b?.start_date === "string" ? new Date(b.start_date).getTime() : NaN;
      if (Number.isFinite(tA) && Number.isFinite(tB)) return tA - tB;
      return String(a?.name || "").localeCompare(String(b?.name || ""), undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });

    let sumTreinos = 0;
    let sumConcluidosGeral = 0;
    let weekPorDataReal: string | null = null;
    let primeiraWeekComPendentes: string | null = null;

    const dataHoje = new Date();
    dataHoje.setHours(0, 0, 0, 0);

    const parsedCriacao = programa?.created_at ? new Date(programa.created_at) : new Date();
    const dataCriacaoPrograma = Number.isNaN(parsedCriacao.getTime()) ? new Date() : parsedCriacao;
    const baseCriacaoLocal = new Date(
      dataCriacaoPrograma.getFullYear(),
      dataCriacaoPrograma.getMonth(),
      dataCriacaoPrograma.getDate(),
      0,
      0,
      0,
      0
    );

    const idsConcluidosSet = new Set(
      safeExecucoes.filter((exec) => Boolean(exec?.treino_id)).map((exec) => String(exec.treino_id))
    );

    const ultimaExecucaoPorTreino = new Map<string, string>();
    for (const exec of safeExecucoes) {
      if (!exec?.treino_id || !exec?.data_inicio) continue;
      const key = String(exec.treino_id);
      const atual = ultimaExecucaoPorTreino.get(key);
      if (!atual || new Date(exec.data_inicio).getTime() > new Date(atual).getTime()) {
        ultimaExecucaoPorTreino.set(key, String(exec.data_inicio));
      }
    }

    const formatarUltimaExecucao = (iso?: string | null): string | null => {
      if (!iso) return null;
      const dataExec = new Date(iso);
      if (Number.isNaN(dataExec.getTime())) return null;
      const execLocal = new Date(dataExec.getFullYear(), dataExec.getMonth(), dataExec.getDate());
      const diffMs = dataHoje.getTime() - execLocal.getTime();
      const diffDias = Math.max(0, Math.round(diffMs / (1000 * 60 * 60 * 24)));
      if (diffDias === 0) return "Feito hoje";
      if (diffDias === 1) return "Feito ontem";
      return `Feito há ${diffDias} dias`;
    };

    const extrairGruposMusculares = (plannedList: any[]): string[] => {
      const vistos = new Set<string>();
      const grupos: string[] = [];
      for (const ex of plannedList) {
        const raw = ex?.global_exercises?.muscle_group || ex?.group_code || "";
        if (typeof raw !== "string") continue;
        const limpo = raw.trim();
        if (!limpo) continue;
        const chave = limpo.toLowerCase();
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        grupos.push(limpo.charAt(0).toUpperCase() + limpo.slice(1));
      }
      return grupos;
    };

    const semanasMapeadas: MappedWeek[] = sortedWeeks.map((week: any, index: number) => {
      const rawDays = Array.isArray(week?.workout_days) ? week.workout_days.filter(Boolean) : [];
      const sortedDays = [...rawDays].sort(
        (a: any, b: any) => (Number(a?.order_index) || 0) - (Number(b?.order_index) || 0)
      );
      let concluidosNaSemana = 0;
      let marcouProximo = false;
      const weekId = String(week?.id ?? `week-${index}`);
      const weekName = typeof week?.name === "string" && week.name.trim() ? week.name.trim() : `Semana ${index + 1}`;

      const diasMapeados: MappedDay[] = sortedDays.map((dia: any, idx: number) => {
        const diaId = String(dia?.id ?? `${weekId}-day-${idx}`);
        const completed = idsConcluidosSet.has(diaId);
        if (completed) {
          concluidosNaSemana++;
          sumConcluidosGeral++;
        }

        const isNext = !completed && !marcouProximo;
        if (isNext) marcouProximo = true;

        const plannedList = Array.isArray(dia?.planned_exercises) ? dia.planned_exercises.filter(Boolean) : [];
        const somaSeriesReais = plannedList.reduce((acc: number, ex: any) => {
          const val = Number(ex?.sets);
          return acc + (Number.isFinite(val) && val > 0 ? Math.floor(val) : 0);
        }, 0);
        const totalSeries = somaSeriesReais > 0 ? somaSeriesReais : plannedList.length * 3;
        const gruposMusculares = extrairGruposMusculares(plannedList);
        const ultimaExecucaoTexto = completed ? formatarUltimaExecucao(ultimaExecucaoPorTreino.get(diaId)) : null;

        const diaSemana = DIAS_SEMANA[idx % 7];
        const feedbackDoTreino =
          plannedList.find((ex: any) => typeof ex?.public_note === "string" && ex.public_note.trim().length > 0)
            ?.public_note || "";

        return {
          id: diaId,
          nome: typeof dia?.name === "string" && dia.name.trim() ? dia.name.trim() : `Treino ${idx + 1}`,
          objetivo: typeof programa?.objective === "string" && programa.objective.trim() ? programa.objective : "Treinamento",
          qtd_exercicios: plannedList.length,
          qtd_series: totalSeries,
          duracao_estimada: `${Math.max(30, plannedList.length * 8)} min`,
          is_completed: completed,
          is_next: isNext,
          grupos_musculares: gruposMusculares,
          ultima_execucao_texto: ultimaExecucaoTexto,
          week_id: weekId,
          dia_semana: diaSemana,
          feedback_treino: feedbackDoTreino,
        };
      });

      sumTreinos += diasMapeados.length;

      let sDate = typeof week?.start_date === "string" ? week.start_date.split("T")[0] : null;
      let eDate = typeof week?.end_date === "string" ? week.end_date.split("T")[0] : null;

      if (!sDate || !eDate || sDate.split("-").length !== 3 || eDate.split("-").length !== 3) {
        const inicioFixo = new Date(baseCriacaoLocal);
        inicioFixo.setDate(inicioFixo.getDate() + index * 7);

        const fimFixo = new Date(inicioFixo);
        fimFixo.setDate(fimFixo.getDate() + 6);

        sDate = paraDataLocalISO(inicioFixo);
        eDate = paraDataLocalISO(fimFixo);
      }

      if (sDate && eDate && !weekPorDataReal) {
        const sParts = sDate.split("-").map(Number);
        const eParts = eDate.split("-").map(Number);
        if (
          sParts.length === 3 &&
          eParts.length === 3 &&
          sParts.every(Number.isFinite) &&
          eParts.every(Number.isFinite)
        ) {
          const startLocal = new Date(sParts[0], sParts[1] - 1, sParts[2], 0, 0, 0, 0);
          const endLocal = new Date(eParts[0], eParts[1] - 1, eParts[2], 23, 59, 59, 999);

          if (dataHoje >= startLocal && dataHoje <= endLocal && concluidosNaSemana < diasMapeados.length) {
            weekPorDataReal = weekId;
          }
        }
      }

      if (!primeiraWeekComPendentes && concluidosNaSemana < diasMapeados.length && diasMapeados.length > 0) {
        primeiraWeekComPendentes = weekId;
      }

      const tituloHierarquico = `${nomeRotina} / ${weekName}`;
      const inicioBR = formatarDataBR(sDate);
      const fimBR = formatarDataBR(eDate);

      return {
        id: weekId,
        nome: weekName,
        titulo_formatado: tituloHierarquico,
        start_date: sDate,
        end_date: eDate,
        date_range_formatted: inicioBR && fimBR ? `${inicioBR} até ${fimBR}` : null,
        general_notes: typeof week?.general_notes === "string" ? week.general_notes : "",
        qtd_treinos: diasMapeados.length,
        qtd_concluidos: concluidosNaSemana,
        dias: diasMapeados,
      };
    });

    const weekAtualDetectada =
      weekPorDataReal ||
      primeiraWeekComPendentes ||
      (semanasMapeadas.length > 0 ? semanasMapeadas[semanasMapeadas.length - 1].id : null);

    return {
      semanasMapeadas,
      total: sumTreinos,
      concluidosTotais: sumConcluidosGeral,
      semanaAtualCalculada: weekAtualDetectada,
      programNameTratado: nomeRotina,
    };
  };

  const aplicarProgramaNaTela = (progRaw: any, execucoes: any[], isAntigo: boolean) => {
    if (!progRaw) return;
    const dbObjective = typeof progRaw.objective === "string" && progRaw.objective.trim() ? progRaw.objective : "Hipertrofia e Evolução";
    setProgramIdAtual(progRaw.id ?? null);
    setProgramObjective(dbObjective);
    setProgramLevel("Intermediário");
    setVisualizandoProgramaAntigo(isAntigo);

    const { semanasMapeadas, total, concluidosTotais, semanaAtualCalculada, programNameTratado } = processarDados(
      progRaw,
      execucoes
    );
    setProgramName(programNameTratado);
    setSemanas(semanasMapeadas);
    setTotalTreinos(total);
    setTreinosConcluidosGeral(concluidosTotais);
    setCurrentAutoWeekId(semanaAtualCalculada);
    setSelectedWeekId((prev) => (prev && semanasMapeadas.some((s) => s.id === prev) ? prev : null));
  };

  const carregarDados = (): Promise<void> => {
    if (buscaEmAndamentoRef.current) return buscaEmAndamentoRef.current;
    const busca = (async () => {
      try {
        await fetchDadosEAtualizarEstado();
      } catch (error: any) {
        console.warn("Erro ao buscar rotinas:", error?.code ?? "", error?.message ?? error);
      } finally {
        buscaEmAndamentoRef.current = null;
      }
    })();
    buscaEmAndamentoRef.current = busca;
    return busca;
  };

  const fetchDadosEAtualizarEstado = async () => {
    const result = await buscarDadosNoSupabase(conexaoId);
    if (!montadoRef.current) return;
    setConexaoId(result.cid);
    if (result.pesoUsuario) setPesoCorporal(result.pesoUsuario);

    const safeExecucoes = Array.isArray(result.execucoes) ? result.execucoes.filter(Boolean) : [];
    const livresCount = safeExecucoes.filter(
      (e: any) => e.origem === "registro_rapido" || !e.treino_id
    ).length;
    setQtdTreinosLivres(livresCount);

    const todosRaw = Array.isArray(result.listaProgramas) ? result.listaProgramas.filter(Boolean) : [];

    if (todosRaw.length > 0) {
      const principalRaw = todosRaw.find((p: any) => p.is_active !== false) || todosRaw[0];
      aplicarProgramaNaTela(principalRaw, safeExecucoes, false);

      const mapeadosHistorico: MappedProgramHistory[] = todosRaw.map((p: any) => {
        const proc = processarDados(p, safeExecucoes);
        return {
          id: p.id,
          nome: proc.programNameTratado,
          objetivo: p.objective || "Hipertrofia e Evolução",
          criado_em_formatado: formatarDataBR(p.created_at) || "--/--/----",
          is_active: p.is_active !== false,
          total_treinos: proc.total,
          treinos_concluidos: proc.concluidosTotais,
          semanas: proc.semanasMapeadas,
        };
      });

      setTodosProgramasMapeados(mapeadosHistorico);
      setProgramasAnteriores(mapeadosHistorico.filter((p) => p.id !== principalRaw.id && p.total_treinos > 0));
    } else {
      setProgramIdAtual(null);
      setProgramName("Meus Treinos");
      setProgramObjective("Aguardando Rotina");
      setProgramLevel("");
      setSemanas([]);
      setTotalTreinos(0);
      setTreinosConcluidosGeral(0);
      setCurrentAutoWeekId(null);
      setSelectedWeekId(null);
      setTodosProgramasMapeados([]);
      setProgramasAnteriores([]);
      setVisualizandoProgramaAntigo(false);
    }
  };

  const selecionarProgramaDoHistorico = (programaHist: MappedProgramHistory) => {
    setProgramIdAtual(programaHist.id);
    setProgramName(programaHist.nome);
    setProgramObjective(programaHist.objetivo);
    setSemanas(programaHist.semanas);
    setTotalTreinos(programaHist.total_treinos);
    setTreinosConcluidosGeral(programaHist.treinos_concluidos);
    setCurrentAutoWeekId(programaHist.semanas[0]?.id || null);
    setSelectedWeekId(null);
    setVisualizandoProgramaAntigo(true);
    setHistoricoModalVisivel(false);
  };

  const voltarParaProgramaAtual = () => {
    if (todosProgramasMapeados.length === 0) return;
    const principal = todosProgramasMapeados.find((p) => p.is_active) || todosProgramasMapeados[0];
    setProgramIdAtual(principal.id);
    setProgramName(principal.nome);
    setProgramObjective(principal.objetivo);
    setSemanas(principal.semanas);
    setTotalTreinos(principal.total_treinos);
    setTreinosConcluidosGeral(principal.treinos_concluidos);
    setCurrentAutoWeekId(principal.semanas[0]?.id || null);
    setSelectedWeekId(null);
    setVisualizandoProgramaAntigo(false);
  };

  useEffect(() => {
    montadoRef.current = true;
    carregarDados().finally(() => {
      if (montadoRef.current) setLoading(false);
    });
    return () => {
      montadoRef.current = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () => {
      void carregarDados();
    });
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [navigation, conexaoId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await carregarDados();
    if (montadoRef.current) setRefreshing(false);
  };

  const openWorkoutList = (treinoId: string) => {
    if (!treinoId) return;
    setHistoricoModalVisivel(false);
    navigation.navigate("WorkoutPreview", { treinoId, conexaoId });
  };

  const abrirRegistroRapido = () => {
    navigation.navigate("QuickWorkoutLog", {
      conexaoId,
      pesoCorporal,
    });
  };

  const handleBack = () => {
    if (selectedWeekId) setSelectedWeekId(null);
    else if (visualizandoProgramaAntigo) voltarParaProgramaAtual();
    else navigation?.goBack?.();
  };

  const activeWeek = selectedWeekId ? semanas.find((s) => s.id === selectedWeekId) || null : null;
  const rawPct = totalTreinos > 0 ? (treinosConcluidosGeral / totalTreinos) * 100 : 0;
  const progressoPercentual = Number.isFinite(rawPct) ? Math.max(0, Math.min(100, rawPct)) : 0;

  return {
    loading,
    refreshing,
    onRefresh,
    isAutonomo: !conexaoId,
    programIdAtual,
    programName,
    programObjective,
    programLevel,
    semanas,
    totalTreinos,
    treinosConcluidosGeral,
    progressoPercentual,
    qtdTreinosLivres,
    selectedWeekId,
    setSelectedWeekId,
    activeWeek,
    currentAutoWeekId,
    expandedFeedbackId,
    toggleFeedback,
    programasAnteriores,
    historicoModalVisivel,
    setHistoricoModalVisivel,
    visualizandoProgramaAntigo,
    selecionarProgramaDoHistorico,
    voltarParaProgramaAtual,
    openWorkoutList,
    abrirRegistroRapido,
    voltar: handleBack,
  };
}