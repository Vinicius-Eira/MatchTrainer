import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import type { FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { buscarMatchesTop3, PersonalMatchItem } from "../../../services/match/match-service";
import { registrarInteresseFuturoMatch } from "../../../services/match/interesse-match";
import { supabase } from "../../../services/supabase";
import { sairDaConta } from "../../../services/auth/sair-da-conta";

export const RAIO_PRESETS = [10, 25, 50, 100, 150] as const;

function proximoPreset(atual: number): number | null {
  return RAIO_PRESETS.find((p) => p > atual) ?? null;
}

export function useFeedPersonal(navigation: any) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [buscandoRadar, setBuscandoRadar] = useState(false);

  const [personalsExibidos, setPersonalsExibidos] = useState<PersonalMatchItem[]>([]);
  const [distanciaMaxima, setDistanciaMaxima] = useState(25);
  const [isAlunoConsultoria, setIsAlunoConsultoria] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [modalVisible, setModalVisible] = useState(false);
  const [matchSelecionado, setMatchSelecionado] = useState<PersonalMatchItem | null>(null);

  const [modalNovaPropostaVisivel, setModalNovaPropostaVisivel] = useState(false);
  const [dadosNovaProposta, setDadosNovaProposta] = useState<any>(null);

  const [modalLogoutVisivel, setModalLogoutVisivel] = useState(false);
  const [saindoConta, setSaindoConta] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
  }>({ visible: false, variant: "danger", title: "", message: "" });

  const radarTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const distanciaMaximaRef = useRef(distanciaMaxima);

  const mostrarErro = useCallback((title: string, message: string) => {
    setFeedbackModal({ visible: true, variant: "danger", title, message });
  }, []);

  const fecharFeedback = useCallback(() => {
    setFeedbackModal((prev) => ({ ...prev, visible: false }));
  }, []);

  const executarBuscaMatches = useCallback(async (maxKm: number, silencioso = false) => {
    if (silencioso) setBuscandoRadar(true);
    try {
      const top3 = await buscarMatchesTop3({ distanciaMaximaKm: maxKm });
      setPersonalsExibidos(top3);
      setCurrentIndex(0);
    } catch (error) {
      if (__DEV__) console.log("Erro ao calcular matches no backend:", error);
      setPersonalsExibidos([]);
      mostrarErro(
        "Erro ao buscar especialistas",
        "Não foi possível carregar suas recomendações agora. Verifique sua conexão e tente novamente."
      );
    } finally {
      if (silencioso) setBuscandoRadar(false);
    }
  }, [mostrarErro]);

  const carregarFeed = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const [resConexaoAtiva, resAluno] = await Promise.all([
        supabase
          .from("conexoes")
          .select("id")
          .eq("usuario_id", user.id)
          .eq("status", "aluno_ativo")
          .maybeSingle(),
        supabase.from("usuarios").select("preferencias").eq("id", user.id).maybeSingle(),
      ]);

      if (resConexaoAtiva.data) {
        navigation.reset({
          index: 0,
          routes: [{ name: "AlunoDashboard", params: { conexaoId: resConexaoAtiva.data.id } }],
        });
        return;
      }

      const prefsAluno =
        typeof resAluno.data?.preferencias === "string"
          ? JSON.parse(resAluno.data.preferencias)
          : resAluno.data?.preferencias || {};

      setIsAlunoConsultoria(prefsAluno.servico_buscado === "Consultoria");

      await executarBuscaMatches(distanciaMaximaRef.current, false);
    } catch (error) {
      if (__DEV__) console.log("Erro no Feed:", error);
      mostrarErro(
        "Erro ao carregar feed",
        "Não foi possível carregar o Match agora. Puxe a tela para tentar novamente."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigation, executarBuscaMatches, mostrarErro]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", carregarFeed);
    return unsubscribe;
  }, [navigation, carregarFeed]);

  useEffect(() => {
    return () => {
      if (radarTimeoutRef.current) clearTimeout(radarTimeoutRef.current);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      const checarPropostasPendentes = async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const { data: conexao } = await supabase
          .from("conexoes")
          .select("id, personal_id, status, personals(nome, foto_url)")
          .eq("usuario_id", user.id)
          .in("status", ["aguardando_assinatura", "aguardando_aluno"])
          .order("atualizado_em", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (conexao && conexao.personals) {
          setDadosNovaProposta(conexao);
          setModalNovaPropostaVisivel(true);
        }
      };
      checarPropostasPendentes();
    }, [])
  );

  const handleSliderChange = (valor: number) => {
    distanciaMaximaRef.current = valor;
    setDistanciaMaxima(valor);
    if (radarTimeoutRef.current) clearTimeout(radarTimeoutRef.current);
    radarTimeoutRef.current = setTimeout(() => {
      executarBuscaMatches(valor, true);
    }, 280);
  };

  const selecionarPreset = (km: number) => {
    distanciaMaximaRef.current = km;
    setDistanciaMaxima(km);
    if (radarTimeoutRef.current) clearTimeout(radarTimeoutRef.current);
    executarBuscaMatches(km, true);
  };

  const proximoRaio = useMemo(() => proximoPreset(distanciaMaxima), [distanciaMaxima]);
  const sugereExpandirRadar = !isAlunoConsultoria
    && personalsExibidos.length < 3
    && proximoRaio !== null
    && !loading;

  return {
    state: {
      loading,
      refreshing,
      buscandoRadar,
      personalsExibidos,
      distanciaMaxima,
      modalVisible,
      matchSelecionado,
      isAlunoConsultoria,
      currentIndex,
      modalNovaPropostaVisivel,
      dadosNovaProposta,
      modalLogoutVisivel,
      saindoConta,
      feedbackModal,
      proximoRaio,
      sugereExpandirRadar,
    },
    actions: {
      fecharFeedback,
      onRefresh: () => {
        setRefreshing(true);
        carregarFeed();
      },
      handleSliderChange,
      selecionarPreset,
      nextPersonal: () => {
        setCurrentIndex((prev) => (prev < personalsExibidos.length - 1 ? prev + 1 : prev));
      },
      prevPersonal: () => {
        setCurrentIndex((prev) => (prev > 0 ? prev - 1 : prev));
      },
      goToIndex: (index: number) => {
        if (index >= 0 && index < personalsExibidos.length) setCurrentIndex(index);
      },
      abrirAjustarPreferencias: () => {
        navigation.navigate("AlunoSetup");
      },
      handleLogout: () => setModalLogoutVisivel(true),
      confirmarLogout: async () => {
        setSaindoConta(true);
        await sairDaConta();
        setModalLogoutVisivel(false);
        navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
      },
      fecharModalLogout: () => {
        if (!saindoConta) setModalLogoutVisivel(false);
      },
      abrirDetalhesMatch: (p: PersonalMatchItem) => {
        setMatchSelecionado(p);
        setModalVisible(true);
      },
      fecharDetalhesMatch: () => setModalVisible(false),
      verPerfilCompleto: (personalId: string) => {
        const item = personalsExibidos.find((p) => p.id === personalId);
        navigation.navigate("PersonalPublicProfile", {
          id: personalId,
          personalId,
          matchPreCalculado: item
            ? {
                matchPercentual: item.matchPercentual,
                matchMotivos: item.matchMotivos,
                matchTierLabel: item.matchTierLabel,
                detalhesPontuacao: item.detalhesPontuacao,
              }
            : undefined,
        });
      },
      fecharModalNovaProposta: () => setModalNovaPropostaVisivel(false),
      irParaProposta: () => {
        setModalNovaPropostaVisivel(false);
        navigation.navigate("PropostaAluno", { conexaoId: dadosNovaProposta?.id });
      },
      irParaChatNovaProposta: () => {
        setModalNovaPropostaVisivel(false);
        navigation.navigate("Chat", {
          conexaoId: dadosNovaProposta?.id,
          nomeOutro: dadosNovaProposta?.personals?.nome,
          fotoOutro: dadosNovaProposta?.personals?.foto_url,
          tipoUsuarioLogado: "aluno",
        });
      },
      treinarSozinho: async () => {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;
          const { error } = await supabase.from("usuarios").update({ modo_uso: "autonomo" }).eq("id", user.id);
          if (error) throw error;
          navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: { modoAutonomo: true } }] });
        } catch (error) {
          if (__DEV__) console.log("Erro ao mudar para modo autônomo:", error);
          mostrarErro(
            "Não foi possível alternar o modo",
            "Ocorreu um erro ao ativar o modo autônomo. Verifique sua conexão e tente novamente."
          );
        }
      },
      continuarAutonomoEnquantoBusca: async () => {
        try {
          const res = await registrarInteresseFuturoMatch({
            preferenciasExtras: { raio_km: distanciaMaximaRef.current },
          });
          if (!res.ok && __DEV__) {
            console.log("Aviso ao registrar interesse futuro no Match:", res.error);
          }
          navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: { modoAutonomo: true } }] });
        } catch (error) {
          if (__DEV__) console.log("Erro ao continuar por conta própria:", error);
          mostrarErro(
            "Não foi possível continuar",
            "Não foi possível salvar sua preferência agora. Tente novamente em instantes."
          );
        }
      },
    },
  };
}