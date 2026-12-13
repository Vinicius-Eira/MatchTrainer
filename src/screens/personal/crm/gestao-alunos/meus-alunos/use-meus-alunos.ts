import { useCallback, useState } from "react";
import { Share } from "react-native";
import { NavigationProp, useFocusEffect } from "@react-navigation/native";
import * as Clipboard from "expo-clipboard";
import { supabase } from "../../../../../services/supabase";
import { useEntitlements } from "../../../../../contexts/entitlements-context";
import {
  AlunoAtivoItem,
  buscarDadosCarteira,
  ConviteItem,
  ConviteReemitidoInfo,
  MeusAlunosFeedbackState,
} from "./carteira-data";

export type { AlunoAtivoItem, ConviteItem, ConviteReemitidoInfo, MeusAlunosFeedbackState };

export function useMeusAlunos(navigation: NavigationProp<any>, onLimiteAlunos?: () => void) {
  const { refreshEntitlements } = useEntitlements();
  const [alunosAtivos, setAlunosAtivos] = useState<AlunoAtivoItem[]>([]);
  const [convites, setConvites] = useState<ConviteItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [acaoLoadingId, setAcaoLoadingId] = useState<string | null>(null);

  const [busca, setBusca] = useState<string>("");
  const [abaAtiva, setAbaAtiva] = useState<"ativos" | "convites">("ativos");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "consultoria" | "presencial">("todos");
  const [ordemAZ, setOrdemAZ] = useState<boolean>(true);

  const [modalConviteVisivel, setModalConviteVisivel] = useState<boolean>(false);
  const [conviteReemitido, setConviteReemitido] = useState<ConviteReemitidoInfo | null>(null);
  const [codigoCopiado, setCodigoCopiado] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<MeusAlunosFeedbackState>({
    visible: false,
    variant: "info",
    title: "",
    message: "",
  });

  const fecharFeedback = useCallback(() => {
    setFeedback((prev) => ({ ...prev, visible: false, onConfirmAction: undefined }));
  }, []);

  const carregarCarteira = useCallback(async () => {
    setLoading(true);
    try {
      const res = await buscarDadosCarteira();
      setAlunosAtivos(res.ativos);
      setConvites(res.convites);
    } catch (error: any) {
      console.error("Erro ao buscar carteira:", error);
      setFeedback({
        visible: true,
        variant: "danger",
        kicker: "ERRO NA LISTAGEM",
        title: "Erro ao Carregar",
        message: error?.message || "Não foi possível carregar seus alunos e convites.",
        confirmText: "Entendi",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregarCarteira();
    }, [carregarCarteira])
  );

  const normalizarModalidade = (valor: string) =>
    String(valor || "consultoria").toLowerCase().includes("presencial") ? "presencial" : "consultoria";

  const alunosFiltrados = (() => {
    let base = [...alunosAtivos];
    const termo = busca.trim().toLowerCase();

    if (termo) {
      base = base.filter(
        (a) => a.nome.toLowerCase().includes(termo) || (a.email && a.email.toLowerCase().includes(termo))
      );
    }

    if (filtroTipo !== "todos") {
      base = base.filter((a) => normalizarModalidade(a.modalidade) === filtroTipo);
    }

    base.sort((a, b) => (ordemAZ ? a.nome.localeCompare(b.nome) : b.nome.localeCompare(a.nome)));
    return base;
  })();

  const convitesFiltrados = (() => {
    let base = [...convites];
    const termo = busca.trim().toLowerCase();

    if (termo) {
      base = base.filter((c) => c.nome.toLowerCase().includes(termo) || c.email.toLowerCase().includes(termo));
    }

    if (filtroTipo !== "todos") {
      base = base.filter((c) => normalizarModalidade(c.modalidade) === filtroTipo);
    }

    if (!ordemAZ) {
      base.sort((a, b) => b.nome.localeCompare(a.nome));
    }

    return base;
  })();

  const totalPendentes = convites.filter((c) => c.status === "pendente").length;

  const handleAbrirAluno = (aluno: AlunoAtivoItem) => {
    navigation.navigate("VisaoAluno", {
      conexaoId: aluno.conexao_id,
      aluno: aluno.usuarioCompleto,
      statusAtual: "aluno_ativo",
    });
  };

  const handleRevogarConvite = (convite: ConviteItem) => {
    setFeedback({
      visible: true,
      variant: "danger",
      kicker: "REVOGAR CONVITE",
      title: "Revogar Convite?",
      message: `O código enviado para ${convite.nome} (${convite.email}) deixará de funcionar imediatamente.`,
      confirmText: "Revogar",
      cancelText: "Cancelar",
      onConfirmAction: async () => {
        setAcaoLoadingId(convite.id);
        try {
          const { error } = await supabase.rpc("revogar_convite_aluno", { p_convite_id: convite.id });
          if (error) throw error;
          fecharFeedback();
          await carregarCarteira();
        } catch (err: any) {
          setFeedback({
            visible: true,
            variant: "danger",
            kicker: "ERRO",
            title: "Falha ao Revogar",
            message: err?.message || "Não foi possível revogar este convite.",
            confirmText: "Entendi",
          });
        } finally {
          setAcaoLoadingId(null);
        }
      },
    });
  };

  const handleReemitirConvite = (convite: ConviteItem) => {
    setFeedback({
      visible: true,
      variant: "warning",
      kicker: "REEMISSÃO DE CÓDIGO",
      title: "Gerar Novo Código?",
      message: `Um novo código de uso único (válido por 7 dias) será gerado para ${convite.nome} mantendo os mesmos valores e termos do contrato. O código anterior será invalidado.`,
      confirmText: "Reemitir",
      cancelText: "Cancelar",
      onConfirmAction: async () => {
        setAcaoLoadingId(convite.id);
        try {
          const { data, error } = await supabase.rpc("reemitir_convite_aluno", { p_convite_id: convite.id });
          if (error) throw error;

          const expiraEm = data?.expires_at
            ? new Date(data.expires_at).toLocaleDateString("pt-BR")
            : "7 dias";

          fecharFeedback();
          setCodigoCopiado(false);
          setConviteReemitido({
            nome: data?.nome || convite.nome,
            email: data?.email || convite.email,
            codigo: data?.codigo_convite || "",
            expiraEm,
          });
          setModalConviteVisivel(true);
          await carregarCarteira();
        } catch (err: any) {
          if (err?.hint === "LIMITE_ALUNOS") {
            fecharFeedback();
            refreshEntitlements().catch(() => {});
            onLimiteAlunos?.();
            return;
          }
          setFeedback({
            visible: true,
            variant: "danger",
            kicker: "ERRO",
            title: "Falha ao Reemitir",
            message: err?.message || "Não foi possível reemitir este convite.",
            confirmText: "Entendi",
          });
        } finally {
          setAcaoLoadingId(null);
        }
      },
    });
  };

  const handleConfirmarFeedback = async () => {
    if (feedback.onConfirmAction) {
      await feedback.onConfirmAction();
      return;
    }
    fecharFeedback();
  };

  const handleCopiarCodigo = async () => {
    if (!conviteReemitido?.codigo) return;
    await Clipboard.setStringAsync(conviteReemitido.codigo);
    setCodigoCopiado(true);
  };

  const handleCompartilharConvite = async () => {
    if (!conviteReemitido?.codigo) return;
    try {
      await Share.share({
        message: `Olá, ${conviteReemitido.nome}! Seu convite para o MatchTrainer está pronto.\n\n1. Abra o app MatchTrainer e toque em "Já tenho um Personal"\n2. Use o e-mail autorizado: ${conviteReemitido.email}\n3. Informe o código de uso único: ${conviteReemitido.codigo}\n\nVálido até ${conviteReemitido.expiraEm}.`,
      });
    } catch {}
  };

  return {
    state: {
      alunosAtivos,
      convites,
      alunosFiltrados,
      convitesFiltrados,
      totalPendentes,
      loading,
      acaoLoadingId,
      busca,
      abaAtiva,
      filtroTipo,
      ordemAZ,
      modalConviteVisivel,
      conviteReemitido,
      codigoCopiado,
      feedback,
    },
    actions: {
      setBusca,
      setAbaAtiva,
      setFiltroTipo,
      setOrdemAZ,
      setModalConviteVisivel,
      carregarCarteira,
      handleAbrirAluno,
      handleRevogarConvite,
      handleReemitirConvite,
      handleCopiarCodigo,
      handleCompartilharConvite,
      handleConfirmarFeedback,
      fecharFeedback,
    },
  };
}