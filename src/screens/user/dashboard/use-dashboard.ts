import { useCallback, useEffect, useState } from "react";
import { Linking } from "react-native";
import { limparInteresseFuturoMatch } from "../../../services/match/interesse-match";
import { supabase } from "../../../services/supabase";
import { enviarAvaliacaoPersonal } from "../../../services/avaliacoes/avaliacoes-service";
import {
  buscarJanelaEncerramento,
  solicitarEncerramentoParceria,
  type JanelaEncerramento,
} from "../../../services/contrato/janela-encerramento";
import {
  buscarProgramaAtivoDoAluno,
  listarExecucoesDoAluno,
  resolverEscopoAluno,
} from "../../../services/treino/aluno-treinos-service";
import { proximoTreinoDoRodizio } from "../../../domain/training-engine/rodizio";
import {
  hasDadosBasicosAluno,
  hasPreferenciasMatchAluno,
} from "../../onboarding/aluno-setup/aluno-onboarding-routing";
import { DiaSemana, Modality } from "./constants";
import type { FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { sairDaConta } from "../../../services/auth/sair-da-conta";
import { buscarVinculoAtivo } from "../../../services/auth/transicao-aluno";
import { cancelarLembretesDoAutonomo } from "../../../services/notificacoes/lembretes-locais";

export interface DashboardFeedbackState {
  visible: boolean;
  variant: FeedbackModalVariant;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  actionKey?: string;
}

export type StatusTreinoDia = 'disponivel' | 'descanso' | 'fim_ciclo' | 'sem_programa';

export function useDashboard(navigation: any, conexaoId: string, modoAutonomo = false) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isAutonomo] = useState(modoAutonomo);

  const [aluno, setAluno] = useState<any>(null);
  const [personal, setPersonal] = useState<any>(null);
  const [conexao, setConexao] = useState<any>(null);
  
  const [anamnesePendente, setAnamnesePendente] = useState<any>(null);
  const [recadoPersonal, setRecadoPersonal] = useState<string | null>(null);
  const [dataRecadoPersonal, setDataRecadoPersonal] = useState<string | null>(null);
  const [treinoHoje, setTreinoHoje] = useState<any>(null);
  const [statusTreinoDia, setStatusTreinoDia] = useState<StatusTreinoDia>('sem_programa');
  const [semanaAtual, setSemanaAtual] = useState<DiaSemana[]>([]);
  const [execucoesAutonomo, setExecucoesAutonomo] = useState<any[]>([]);
  const [programaAutonomo, setProgramaAutonomo] = useState<any>(null);
  const [temTreinosNaSemana, setTemTreinosNaSemana] = useState(false);

  const [janelaEncerramento, setJanelaEncerramento] = useState<JanelaEncerramento | null>(null);
  const diasParceria = janelaEncerramento?.diasParceria ?? null;
  const progressoBarra = Math.min(((diasParceria ?? 0) / 60) * 100, 100);
  const [modalidade] = useState<Modality>("Consultoria Online");

  const [modalAvaliacaoVisible, setModalAvaliacaoVisible] = useState(false);
  const [notaSelecionada, setNotaSelecionada] = useState(0);
  const [comentario, setComentario] = useState("");
  const [salvandoAvaliacao, setSalvandoAvaliacao] = useState(false);
  const [jaAvaliou, setJaAvaliou] = useState(false);

  const [financeiroInfo] = useState({
    status: 'pendente' as 'em_dia' | 'pendente' | 'atrasado',
    valor: 'R$ 0,00',
    vencimento: '--/--'
  });

  const [feedbackModal, setFeedbackModal] = useState<DashboardFeedbackState>({
    visible: false, variant: "warning", title: "", message: "",
  });

  const showFeedback = (
    variant: FeedbackModalVariant, title: string, message: string,
    opts?: { confirmText?: string; cancelText?: string; actionKey?: string },
  ) => {
    setFeedbackModal({ visible: true, variant, title, message, ...opts });
  };

  const closeFeedback = () => setFeedbackModal(prev => ({ ...prev, visible: false, loading: false }));

  const normalizarDataLocal = (isoDateStr: string) => {
    if (isoDateStr.length === 10 && isoDateStr.includes('-')) {
      const [ano, mes, dia] = isoDateStr.split('-').map(Number);
      return new Date(ano, mes - 1, dia, 0, 0, 0, 0);
    }
    const d = new Date(isoDateStr);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  };

  const isDiaDeDescansoExplicito = (nomeDia?: string, qtdExercicios?: number) => {
    if (!nomeDia) return false;
    const nomeLimpo = nomeDia.toLowerCase().trim();
    return (
      (nomeLimpo.includes("descanso") || nomeLimpo.includes("day off") || nomeLimpo.includes("folga")) &&
      (qtdExercicios || 0) === 0
    );
  };

  const fetchDados = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (isAutonomo) {
        const [{ data: alunoData }, execResAutonomo, { data: progAutonomo }, vinculoAtivoId] = await Promise.all([
          supabase.from("usuarios").select("*").eq("id", user.id).maybeSingle(),
          listarExecucoesDoAluno(resolverEscopoAluno(user.id, null), {
            select: "treino_id, treino_nome, data_inicio, criado_em, tempo_total_segundos, volume_total_kg",
            limit: 60,
          }),
          buscarProgramaAtivoDoAluno(user.id, undefined, { apenasProprios: true }),
          buscarVinculoAtivo(user.id).catch(() => null),
        ]);
        if (vinculoAtivoId) {
          cancelarLembretesDoAutonomo().catch(() => undefined);
          navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: { conexaoId: vinculoAtivoId } }] });
          return;
        }
        const execucoesAutonomo = execResAutonomo.data;

        if (alunoData?.modo_uso !== "autonomo") {
          await supabase.from("usuarios").update({ modo_uso: "autonomo" }).eq("id", user.id);
        }

        setAluno(alunoData);
        setPersonal(null);
        setConexao(null);

        const treinosConcluidosAutonomo = execucoesAutonomo || [];
        setExecucoesAutonomo(treinosConcluidosAutonomo);
        setProgramaAutonomo(progAutonomo || null);
        const ultimos7Dias: Date[] = [];
        const hojeData = new Date();
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          ultimos7Dias.push(d);
        }
        const hojeLocal = new Date(hojeData.getTime() - (hojeData.getTimezoneOffset() * 60000));
        const todayStr = hojeLocal.toISOString().split('T')[0];

        let treinouNosUltimos7Dias = false;
        const calendarioFormatado = ultimos7Dias.map(d => {
          const dataLocal = new Date(d.getTime() - (d.getTimezoneOffset() * 60000));
          const dateStr = dataLocal.toISOString().split('T')[0];
          const isToday = dateStr === todayStr;
          const diaStr = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

          const treinouNesteDia = treinosConcluidosAutonomo.some(exec => {
            if (!exec.data_inicio) return false;
            const dExec = new Date(exec.data_inicio);
            const dExecLocal = new Date(dExec.getTime() - (dExec.getTimezoneOffset() * 60000));
            return dExecLocal.toISOString().split('T')[0] === dateStr;
          });

          if (treinouNesteDia) treinouNosUltimos7Dias = true;

          let statusDia = 'pendente';
          if (treinouNesteDia) statusDia = 'concluido';
          else if (isToday) statusDia = 'hoje';
          else if (dateStr > todayStr) statusDia = 'futuro';

          return {
            dia: diaStr.charAt(0).toUpperCase() + diaStr.slice(1),
            data: d.getDate().toString().padStart(2, '0'),
            status: statusDia as any
          };
        });
        setSemanaAtual(calendarioFormatado);
        setTemTreinosNaSemana(treinouNosUltimos7Dias);

        let proximoAutonomo: any = null;
        if (progAutonomo) {
          const weeksSrc = progAutonomo.training_weeks?.length
            ? progAutonomo.training_weeks
            : progAutonomo.workout_days?.length
              ? [{ id: "legacy", name: "Semana 1", workout_days: progAutonomo.workout_days }]
              : [];
          const alvoRodizio = proximoTreinoDoRodizio(
            weeksSrc,
            treinosConcluidosAutonomo.map((e: any) => e.treino_id),
          );
          if (alvoRodizio) {
            const alvo = alvoRodizio.dia;
            const qtdEx = alvo.planned_exercises?.length || 0;
            proximoAutonomo = {
              id: alvo.id,
              nome: alvo.name || "Treino do Dia",
              nome_programa: progAutonomo.name || "Minha Ficha",
              nome_semana: alvoRodizio.nomeSemana,
              objetivo: progAutonomo.objective || "Treino Autônomo",
              qtd_exercicios: qtdEx,
              duracao_estimada: `${Math.max(30, qtdEx * 8)} min`,
            };
          }
        }
        setTreinoHoje(proximoAutonomo);
        setStatusTreinoDia(proximoAutonomo ? 'disponivel' : 'sem_programa');
        return;
      }

      let queryConexao = supabase
        .from("conexoes")
        .select("*, personals(*), usuarios(*)");

      if (conexaoId && conexaoId !== "1") {
        queryConexao = queryConexao.eq("id", conexaoId);
      } else {
        queryConexao = queryConexao
          .eq("usuario_id", user.id)
          .in("status", ["aluno_ativo", "aguardando_assinatura", "pendente"])
          .order("criado_em", { ascending: false })
          .limit(1);
      }

      const { data: conexaoData, error: errorC } = await queryConexao.maybeSingle();

      if (errorC || !conexaoData) throw errorC || new Error("Conexão não encontrada");
      
      const realConexaoId = conexaoData.id;

      if (conexaoData.status === "inativo" || conexaoData.status === "cancelado") {
        setJanelaEncerramento(null);
        navigation.reset({ index: 0, routes: [{ name: "AlunoModoEscolha", params: { conexaoEncerradaId: conexaoData.id } }] });
        return;
      }

      if (conexaoData.status === "recusado") {
        setJanelaEncerramento(null);
        navigation.reset({ index: 0, routes: [{ name: "UsuarioTabs" }] });
        return;
      }

      buscarJanelaEncerramento(realConexaoId)
        .then((janela) => setJanelaEncerramento(janela))
        .catch(() => setJanelaEncerramento(null));

      setConexao(conexaoData);
      setPersonal(conexaoData.personals);
      setAluno(conexaoData.usuarios);

      if (conexaoData.status === "aluno_ativo" && conexaoData.usuarios?.aguardando_match) {
        limparInteresseFuturoMatch().catch(() => {});
      }

      setRecadoPersonal(conexaoData.recado_evolucao || null);
      setDataRecadoPersonal(
        conexaoData.data_recado 
          ? new Date(conexaoData.data_recado).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
          : null
      );

      const hojeData = new Date();

      const { data: quests } = await supabase
        .from('questionarios')
        .select('*')
        .eq('conexao_id', realConexaoId)
        .eq('status', 'pendente')
        .limit(1);
      setAnamnesePendente(quests && quests.length > 0 ? quests[0] : null);

      const { data: programaTreino, error: errProg } = await buscarProgramaAtivoDoAluno(user.id);

      if (errProg && errProg.code !== 'PGRST116') {
        console.log("Aviso ao consultar programa de treino:", errProg);
      }

      setRecadoPersonal(conexaoData.recado_evolucao || programaTreino?.general_observation || null);

      const { data: execucoesHistorico } = await listarExecucoesDoAluno(
        resolverEscopoAluno(user.id, realConexaoId),
        { select: 'treino_id, data_inicio' }
      );
      const treinosConcluidosGeral: any[] = execucoesHistorico || [];

      const ultimos7Dias: Date[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        ultimos7Dias.push(d);
      }
      
      const hojeLocal = new Date(hojeData.getTime() - (hojeData.getTimezoneOffset() * 60000));
      const todayStr = hojeLocal.toISOString().split('T')[0];

      let treinouNosUltimos7Dias = false;

      const calendarioFormatado = ultimos7Dias.map(d => {
        const dataLocal = new Date(d.getTime() - (d.getTimezoneOffset() * 60000));
        const dateStr = dataLocal.toISOString().split('T')[0];
        
        const isToday = dateStr === todayStr;
        const diaStr = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

        const treinouNesteDia = treinosConcluidosGeral.some(exec => {
          if (!exec.data_inicio) return false;
          const dExec = new Date(exec.data_inicio);
          const dExecLocal = new Date(dExec.getTime() - (dExec.getTimezoneOffset() * 60000));
          const dataExecStr = dExecLocal.toISOString().split('T')[0];
          
          return dataExecStr === dateStr;
        });

        if (treinouNesteDia) treinouNosUltimos7Dias = true;

        let statusDia = 'pendente';
        if (treinouNesteDia) statusDia = 'concluido';
        else if (isToday) statusDia = 'hoje';
        else if (dateStr > todayStr) statusDia = 'futuro';

        return {
          dia: diaStr.charAt(0).toUpperCase() + diaStr.slice(1),
          data: d.getDate().toString().padStart(2, '0'),
          status: statusDia as any
        };
      });
      setSemanaAtual(calendarioFormatado);
      setTemTreinosNaSemana(treinouNosUltimos7Dias);

      if (programaTreino) {
        let semanasSource: any[] = programaTreino.training_weeks || [];
        const diasLegados: any[] = programaTreino.workout_days || [];
        
        if (semanasSource.length === 0 && diasLegados.length > 0) {
          semanasSource = [{ 
            id: 'legacy-week-1', 
            name: 'Sua Rotina', 
            start_date: null,
            end_date: null,
            workout_days: diasLegados 
          }];
        }

        if (semanasSource.length > 0) {
          const semanasOrdenadas = [...semanasSource].sort((a: any, b: any) => {
            if (a.start_date && b.start_date) {
              return new Date(a.start_date).getTime() - new Date(b.start_date).getTime();
            }
            return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: 'base' });
          });

          const idsConcluidosSet = new Set(treinosConcluidosGeral.map(e => String(e.treino_id)));
          const hojeMeiaNoite = new Date(hojeData.getFullYear(), hojeData.getMonth(), hojeData.getDate(), 0, 0, 0, 0);

          let totalTreinosReaisPrograma = 0;
          let totalTreinosConcluidosPrograma = 0;

          const semanasProcessadas = semanasOrdenadas.map((week: any) => {
            const diasOrdenados = [...(week.workout_days || [])].sort(
              (a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0)
            );

            const diasValidos = diasOrdenados.filter(
              (d: any) => !isDiaDeDescansoExplicito(d.name, d.planned_exercises?.length)
            );
            const temDiaDescansoExplicito = diasOrdenados.some(
              (d: any) => isDiaDeDescansoExplicito(d.name, d.planned_exercises?.length)
            );

            totalTreinosReaisPrograma += diasValidos.length;

            const pendentesDaSemana = diasValidos.filter((d: any) => !idsConcluidosSet.has(String(d.id)));
            const concluidosDaSemana = diasValidos.length - pendentesDaSemana.length;
            totalTreinosConcluidosPrograma += concluidosDaSemana;

            let isDentroDaDataAtual = false;
            if (week.start_date && week.end_date) {
              const dtInicio = normalizarDataLocal(week.start_date);
              const dtFim = normalizarDataLocal(week.end_date);
              if (hojeMeiaNoite >= dtInicio && hojeMeiaNoite <= dtFim) {
                isDentroDaDataAtual = true;
              }
            }

            return {
              ...week,
              diasOrdenados,
              diasValidos,
              pendentesDaSemana,
              concluidosDaSemana,
              temDiaDescansoExplicito,
              isDentroDaDataAtual
            };
          });

          if (totalTreinosReaisPrograma === 0) {
            const existeDescansoCadastrado = semanasProcessadas.some(w => w.temDiaDescansoExplicito);
            setTreinoHoje(null);
            setStatusTreinoDia(existeDescansoCadastrado ? 'descanso' : 'sem_programa');
          } else if (totalTreinosConcluidosPrograma >= totalTreinosReaisPrograma) {
            setTreinoHoje(null);
            setStatusTreinoDia('fim_ciclo');
          } else {
            const semanaPorDataHoje = semanasProcessadas.find(w => w.isDentroDaDataAtual);
            const primeiraSemanaComPendentes = semanasProcessadas.find(w => w.pendentesDaSemana.length > 0);

            let semanaAlvo = null;
            let isDescansoEntreSemanas = false;

            if (semanaPorDataHoje) {
              if (semanaPorDataHoje.pendentesDaSemana.length > 0) {
                semanaAlvo = semanaPorDataHoje;
              } else {
                const indiceSemanaHoje = semanasProcessadas.indexOf(semanaPorDataHoje);
                const semanaAnteriorPendente = semanasProcessadas
                  .slice(0, indiceSemanaHoje)
                  .find(w => w.pendentesDaSemana.length > 0);

                if (semanaAnteriorPendente) {
                  semanaAlvo = semanaAnteriorPendente;
                } else {
                  const proximaSemanaFutura = semanasProcessadas
                    .slice(indiceSemanaHoje + 1)
                    .find(w => w.pendentesDaSemana.length > 0);

                  if (proximaSemanaFutura?.start_date && normalizarDataLocal(proximaSemanaFutura.start_date) > hojeMeiaNoite) {
                    isDescansoEntreSemanas = true;
                  } else {
                    semanaAlvo = proximaSemanaFutura || primeiraSemanaComPendentes;
                  }
                }
              }
            } else {
              semanaAlvo = primeiraSemanaComPendentes;
            }

            if (isDescansoEntreSemanas) {
              setTreinoHoje(null);
              setStatusTreinoDia('descanso');
            } else if (semanaAlvo && semanaAlvo.pendentesDaSemana.length > 0) {
              const proximoTreino = semanaAlvo.pendentesDaSemana[0];
              const qtdEx = proximoTreino.planned_exercises?.length || 0;
              let objetivoFormatado = programaTreino.objective || "Treinamento";
              if (objetivoFormatado.toLowerCase().includes("deload")) {
                objetivoFormatado = "Foco e Evolução";
              }

              setTreinoHoje({
                id: proximoTreino.id,
                nome: proximoTreino.name,
                nome_semana: semanaAlvo.name,
                objetivo: objetivoFormatado,
                qtd_exercicios: qtdEx,
                duracao_estimada: `${Math.max(30, qtdEx * 8)} min`,
                fez_hoje: false
              });
              setStatusTreinoDia('disponivel');
            } else {
              setTreinoHoje(null);
              setStatusTreinoDia('fim_ciclo');
            }
          }
        } else {
          setTreinoHoje(null);
          setStatusTreinoDia('sem_programa');
        }
      } else {
        setTreinoHoje(null);
        setStatusTreinoDia('sem_programa');
      }

      const { data: avalData } = await supabase
        .from("avaliacoes")
        .select("*")
        .eq("personal_id", conexaoData.personal_id)
        .eq("usuario_id", conexaoData.usuario_id)
        .maybeSingle();

      if (avalData) {
        setNotaSelecionada(avalData.nota);
        setComentario(avalData.comentario || "");
        setJaAvaliou(true);
      }
    } catch (error) {
      if (__DEV__) console.log("Erro ao buscar dados do painel:", error);
      showFeedback(
        "danger",
        "Erro ao carregar painel",
        "Não foi possível carregar seus dados agora. Verifique sua conexão e tente novamente."
      );
    }
  };

  useEffect(() => {
    let isMounted = true;
    const carregarInicial = async () => {
      setLoading(true);
      await fetchDados();
      if (isMounted) setLoading(false);
    };
    
    const t = setTimeout(carregarInicial, 0);
    return () => { isMounted = false; clearTimeout(t); };
  }, [conexaoId]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchDados();
    });
    return unsubscribe;
  }, [navigation, conexaoId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDados();
    setRefreshing(false);
  }, [conexaoId]);

  const [modalLogoutVisivel, setModalLogoutVisivel] = useState(false);
  const [saindoConta, setSaindoConta] = useState(false);

  const handleLogout = () => setModalLogoutVisivel(true);

  const confirmarLogout = async () => {
    setSaindoConta(true);
    await sairDaConta();
    setModalLogoutVisivel(false);
    navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
  };

  const fecharModalLogout = () => {
    if (!saindoConta) setModalLogoutVisivel(false);
  };

  const handleFeedbackConfirm = async () => {
    const key = feedbackModal.actionKey;
    if (key === "solicitarEncerramento") {
      const alvoId = conexao?.id || conexaoId;
      setFeedbackModal(prev => ({ ...prev, loading: true }));
      const res = await solicitarEncerramentoParceria(alvoId);
      closeFeedback();
      if (!res.ok) {
        buscarJanelaEncerramento(alvoId).then(setJanelaEncerramento).catch(() => {});
        setTimeout(() => showFeedback(res.foraDaJanela ? "warning" : "danger", "Não foi possível enviar", res.error), 300);
        return;
      }
      if (res.encerrada) {
        setJanelaEncerramento(null);
        setConexao(null);
        setPersonal(null);
        navigation.reset({ index: 0, routes: [{ name: "AlunoModoEscolha", params: { conexaoEncerradaId: alvoId } }] });
        return;
      }
      setJanelaEncerramento(res.janela);
      setTimeout(
        () =>
          showFeedback(
            "success",
            res.novaSolicitacao ? "Solicitação enviada" : "Solicitação já enviada",
            "Seu personal foi avisado pelo chat e vai confirmar o encerramento da parceria.",
          ),
        300,
      );
      return;
    }
    if (key === "bloqueio") {
      closeFeedback();
      irParaChat();
      return;
    }
    if (key === "pro_planos") {
      closeFeedback();
      navigation.navigate("PlanosScreen", { foco: "planos", origem: "dashboard_aluno" });
      return;
    }
    closeFeedback();
  };

  const handleWhatsApp = () => {
    const numLimpo = String(personal?.telefone || "").replace(/\D/g, "");
    if (!numLimpo) return showFeedback("warning", "Aviso", "Este professor não possui WhatsApp cadastrado.");
    const numero = numLimpo.startsWith("55") && numLimpo.length >= 12 ? numLimpo : `55${numLimpo}`;
    const textoCodificado = encodeURIComponent(`Olá Professor ${personal?.nome || ""}! Estou acessando meu painel.`);
    const urlApp = `whatsapp://send?phone=${numero}&text=${textoCodificado}`;
    const urlWeb = `https://wa.me/${numero}?text=${textoCodificado}`;
    Linking.openURL(urlApp)
      .catch(() => Linking.openURL(urlWeb))
      .catch(() => showFeedback("danger", "WhatsApp indisponível", "Não foi possível abrir o WhatsApp neste dispositivo."));
  };

  const irParaChat = () => {
    navigation.navigate("Chat", {
      conexaoId: conexao?.id || conexaoId,
      nomeOutro: personal?.nome,
      fotoOutro: personal?.foto_url,
      tipoUsuarioLogado: "aluno",
    });
  };

  const featureBloqueada = (_nome: string) => {
    showFeedback("warning", "Aviso", "Você precisa abrir a ficha na aba \"Treinos\" para visualizar.");
  };

  const avisarBloqueio = () => {
    showFeedback("danger", "Treinos Bloqueados",
      "Seu acesso aos treinos foi temporariamente suspenso pelo seu Personal. Entre em contato pelo Chat ou WhatsApp para regularizar.",
      { confirmText: "FALAR NO CHAT", cancelText: "Fechar", actionKey: "bloqueio" },
    );
  };

  const handleAcaoEncerramento = () => {
    if (!janelaEncerramento?.podeSolicitar) return;
    if (janelaEncerramento.acao === "encerrar_imediato") {
      showFeedback(
        "danger",
        "Encerrar Parceria",
        "Você está nas primeiras 24h da parceria. O encerramento é imediato: o contrato é cancelado, seu personal recebe um aviso no chat e você volta para a busca de personais. Deseja encerrar agora?",
        {
          confirmText: "SIM, ENCERRAR",
          cancelText: "Cancelar",
          actionKey: "solicitarEncerramento",
        },
      );
      return;
    }
    showFeedback(
      "danger",
      "Solicitar Encerramento",
      "Seu personal será avisado pelo chat e confirmará o encerramento da parceria. Deseja enviar a solicitação?",
      {
        confirmText: "SIM, ENVIAR",
        cancelText: "Cancelar",
        actionKey: "solicitarEncerramento",
      },
    );
  };

  const handleEnviarAvaliacao = async () => {
    if (notaSelecionada === 0) return showFeedback("warning", "Atenção", "Selecione de 1 a 5 estrelas.");
    setSalvandoAvaliacao(true);
    try {
      const res = await enviarAvaliacaoPersonal(personal.id, notaSelecionada, comentario);
      if (!res.ok) {
        if (res.jaAvaliou) {
          setJaAvaliou(true);
          setModalAvaliacaoVisible(false);
        }
        showFeedback(res.jaAvaliou ? "warning" : "danger", res.jaAvaliou ? "Avaliação já registrada" : "Erro", res.error);
        return;
      }
      showFeedback("success", "Sucesso!", "Sua avaliação foi enviada.");
      setJaAvaliou(true);
      setModalAvaliacaoVisible(false);
    } catch {
      showFeedback("danger", "Erro", "Não foi possível salvar.");
    } finally {
      setSalvandoAvaliacao(false);
    }
  };

  const mudarParaMatch = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: userRow } = await supabase
        .from("usuarios")
        .select("nome, cidade, telefone, setup_completo, preferencias")
        .eq("id", user.id)
        .maybeSingle();

      await limparInteresseFuturoMatch("match");

      if (!hasDadosBasicosAluno(userRow)) {
        navigation.navigate("AlunoSetup", { etapa: "basico" });
      } else if (!hasPreferenciasMatchAluno(userRow)) {
        navigation.navigate("AlunoSetup", { etapa: "match" });
      } else {
        navigation.reset({ index: 0, routes: [{ name: "UsuarioTabs" }] });
      }
    } catch (error) {
      if (__DEV__) console.log("Erro ao mudar para modo match:", error);
      showFeedback(
        "danger",
        "Não foi possível abrir o Match",
        "Ocorreu um erro ao buscar suas preferências. Verifique sua conexão e tente novamente."
      );
    }
  };

  const showEmBreve = (nomeRecurso: string) => {
    showFeedback(
      "info",
      "Em Breve",
      `O recurso "${nomeRecurso}" está sendo finalizado e estará disponível em uma próxima atualização.`,
      { confirmText: "ENTENDI" },
    );
  };

  const showProBloqueado = () => {
    showFeedback(
      "warning",
      "Recurso Exclusivo",
      "Este recurso faz parte do plano Aluno Pro (R$ 14,90/mês). Confira os benefícios e desbloqueie agora.",
      { confirmText: "VER PLANOS", cancelText: "Voltar", actionKey: "pro_planos" },
    );
  };

  return {
    loading, refreshing, aluno, personal, conexao, diasParceria, progressoBarra, modalidade,
    janelaEncerramento,
    isAutonomo,
    semanaAtual, temTreinosNaSemana, treinoHoje, statusTreinoDia, recadoPersonal, execucoesAutonomo, programaAutonomo, dataRecadoPersonal, anamnesePendente, modalAvaliacaoVisible, notaSelecionada, comentario,
    salvandoAvaliacao, jaAvaliou, financeiroInfo, modalLogoutVisivel, saindoConta, feedbackModal,
    setModalAvaliacaoVisible, setNotaSelecionada, setComentario,
    onRefresh, handleLogout, confirmarLogout, fecharModalLogout, closeFeedback, handleFeedbackConfirm,
    handleWhatsApp, featureBloqueada, avisarBloqueio, handleAcaoEncerramento, handleEnviarAvaliacao, irParaChat,
    mudarParaMatch, showProBloqueado, showEmBreve,
    verPerfilPersonal: () => navigation.navigate("PersonalPublicProfile", { personalId: personal?.id, fromDashboard: true }),
    irParaMeuPerfil: () => navigation.navigate("PerfilAluno"),
  };
}