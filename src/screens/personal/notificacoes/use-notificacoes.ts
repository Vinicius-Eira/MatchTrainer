import { useState } from "react";
import type { FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import {
  buscarConexaoDaNotificacao,
  type NotificacaoPersonal,
} from "../../../services/notificacoes/notificacoes-personal-service";
import {
  useNotificacoesPersonalStore,
  useTotalNotificacoesNaoLidas,
} from "../../../store/use-notificacoes-personal-store";

interface AvisoState {
  visible: boolean;
  variant: FeedbackModalVariant;
  title: string;
  message: string;
}

const AVISO_FECHADO: AvisoState = { visible: false, variant: "info", title: "", message: "" };

export function useNotificacoes(navigation: any) {
  const itens = useNotificacoesPersonalStore((state) => state.itens);
  const carregada = useNotificacoesPersonalStore((state) => state.carregada);
  const erro = useNotificacoesPersonalStore((state) => state.erro);
  const carregar = useNotificacoesPersonalStore((state) => state.carregar);
  const marcarLidas = useNotificacoesPersonalStore((state) => state.marcarLidas);
  const naoLidas = useTotalNotificacoesNaoLidas();

  const [refreshing, setRefreshing] = useState(false);
  const [abrindoId, setAbrindoId] = useState<string | null>(null);
  const [aviso, setAviso] = useState<AvisoState>(AVISO_FECHADO);

  const onRefresh = async () => {
    setRefreshing(true);
    await carregar();
    setRefreshing(false);
  };

  const abrirNotificacao = async (notificacao: NotificacaoPersonal) => {
    if (abrindoId) return;
    setAbrindoId(notificacao.id);
    marcarLidas([notificacao.id]).catch(() => {});
    try {
      const conexao = await buscarConexaoDaNotificacao(notificacao.conexao_id);
      if (!conexao) {
        setAviso({
          visible: true,
          variant: "info",
          title: "Ficha indisponível",
          message: "Esta parceria já foi encerrada e a ficha do aluno não está mais acessível.",
        });
        return;
      }
      navigation.navigate("VisaoAluno", {
        conexaoId: conexao.conexaoId,
        aluno: conexao.aluno,
        statusAtual: conexao.status,
      });
    } catch {
      setAviso({
        visible: true,
        variant: "danger",
        title: "Não foi possível abrir",
        message: "Verifique sua conexão e tente novamente.",
      });
    } finally {
      setAbrindoId(null);
    }
  };

  const marcarTodasComoLidas = async () => {
    try {
      await marcarLidas(itens.filter((item) => !item.lida_em).map((item) => item.id));
    } catch {
      setAviso({
        visible: true,
        variant: "danger",
        title: "Não foi possível atualizar",
        message: "Suas notificações continuam como não lidas. Tente novamente.",
      });
    }
  };

  return {
    itens,
    carregada,
    erro,
    naoLidas,
    refreshing,
    abrindoId,
    aviso,
    fecharAviso: () => setAviso((prev) => ({ ...prev, visible: false })),
    onRefresh,
    abrirNotificacao,
    marcarTodasComoLidas,
  };
}
