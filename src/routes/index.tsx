import React, { useEffect, useState } from "react";
import { SessaoAtivaObservador } from "../components/training/sessao-ativa-observador";
import { FeedbackModal } from "../components/ui/feedback-modal";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import * as Linking from "expo-linking";
import {
  estabelecerSessaoDeUrl,
  isUrlDeRecuperacaoSenha,
  marcarRecuperacaoAtiva,
} from "../services/auth/recuperacao-senha";
import { buscarConexaoDaNotificacao } from "../services/notificacoes/notificacoes-personal-service";
import {
  configurarNotificacoes,
  ouvirToquesEmNotificacoes,
  registrarPushDoDispositivo,
  type DestinoPush,
} from "../services/notificacoes/push";
import { supabase } from "../services/supabase";
import { AppRoutes } from "./app-routes";

export const navigationRef = createNavigationContainerRef<any>();

configurarNotificacoes();

const TELAS_DE_ENTRADA = new Set([
  "Splash",
  "ChoiceScreen",
  "Login",
  "Cadastro",
  "PersonalLogin",
  "PersonalCadastro",
  "AlunoLogin",
  "AlunoCadastro",
  "TermosDeUso",
  "EsqueciSenha",
  "RedefinirSenha",
  "AtivarConvite",
]);

const TELAS_PERMITIDAS_PUSH = new Set([
  "VisaoAluno",
  "Chat",
  "WorkoutList",
  "AlunoDashboard",
  "AvaliarPersonal",
  "Avaliacoes",
  "NotificacoesPersonal",
  "WorkoutSession",
]);

const LIMITE_ESPERA_PUSH_MS = 20000;
const INTERVALO_ESPERA_PUSH_MS = 300;

export function Routes() {
  const [contaAtivada, setContaAtivada] = useState(false);

  useEffect(() => {
    let ativo = true;
    const timers = new Set<ReturnType<typeof setInterval>>();

    const navegarComSeguranca = (telaDestino: string, usarReset: boolean) => {
      const executar = () => {
        if (!ativo || !navigationRef.isReady()) return false;
        if (usarReset) {
          navigationRef.reset({ index: 0, routes: [{ name: telaDestino }] });
        } else {
          navigationRef.navigate(telaDestino);
        }
        return true;
      };

      if (executar()) return;

      const tentativa = setInterval(() => {
        if (!ativo || executar()) {
          clearInterval(tentativa);
          timers.delete(tentativa);
        }
      }, 100);
      timers.add(tentativa);
    };

    const processarLinkBruto = async (url: string | null) => {
      if (!url) return;

      const isRecoveryUrl = isUrlDeRecuperacaoSenha(url);
      const isSignupUrl = url.toLowerCase().includes("type=signup");
      if (!isRecoveryUrl && !isSignupUrl) return;

      if (isRecoveryUrl) {
        marcarRecuperacaoAtiva(true);
      }

      try {
        const res = await estabelecerSessaoDeUrl(url);
        if (!ativo) return;

        if (res.isRecovery || isRecoveryUrl) {
          marcarRecuperacaoAtiva(true);
          navegarComSeguranca("RedefinirSenha", true);
        } else if (res.isSignup && res.ok) {
          setContaAtivada(true);
          navegarComSeguranca("Splash", false);
        }
      } catch (erro) {
        if (__DEV__) console.log("Erro ao processar tokens da URL:", erro);
      }
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        marcarRecuperacaoAtiva(true);
        navegarComSeguranca("RedefinirSenha", true);
      }
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session) {
        registrarPushDoDispositivo().catch(() => {});
      }
    });

    const rotaAtualLiberada = () => {
      if (!navigationRef.isReady()) return false;
      const nome = navigationRef.getCurrentRoute()?.name;
      return Boolean(nome) && !TELAS_DE_ENTRADA.has(String(nome));
    };

    const abrirDestinoPush = async (destino: DestinoPush) => {
      if (!TELAS_PERMITIDAS_PUSH.has(destino.screen)) return;
      const inicio = Date.now();
      while (ativo && !rotaAtualLiberada() && Date.now() - inicio < LIMITE_ESPERA_PUSH_MS) {
        await new Promise((resolve) => setTimeout(resolve, INTERVALO_ESPERA_PUSH_MS));
      }
      if (!ativo || !rotaAtualLiberada()) return;
      const { data } = await supabase.auth.getSession();
      if (!ativo || !data.session) return;

      if (destino.screen === "VisaoAluno") {
        const conexaoId = typeof destino.params.conexaoId === "string" ? destino.params.conexaoId : "";
        if (!conexaoId) return;
        const conexao = await buscarConexaoDaNotificacao(conexaoId).catch(() => null);
        if (!ativo || !conexao) return;
        navigationRef.navigate("VisaoAluno", {
          conexaoId: conexao.conexaoId,
          aluno: conexao.aluno,
          statusAtual: conexao.status,
        });
        return;
      }

      if (destino.screen === "WorkoutSession") {
        if (navigationRef.getCurrentRoute()?.name === "WorkoutSession") return;
        const treinoId = typeof destino.params.treinoId === "string" ? destino.params.treinoId : "";
        if (!treinoId) return;
        navigationRef.navigate("WorkoutSession", {
          treinoId,
          conexaoId: typeof destino.params.conexaoId === "string" ? destino.params.conexaoId : null,
          retomar: true,
        });
        return;
      }

      navigationRef.navigate(destino.screen, destino.params);
    };

    const pararToques = ouvirToquesEmNotificacoes((destino) => {
      abrirDestinoPush(destino).catch(() => {});
    });

    const handleDeepLink = (event: { url: string }) => {
      processarLinkBruto(event.url);
    };
    Linking.getInitialURL().then((url) => processarLinkBruto(url));
    const subscription = Linking.addEventListener("url", handleDeepLink);

    return () => {
      ativo = false;
      timers.forEach((timer) => clearInterval(timer));
      timers.clear();
      if (authListener && authListener.subscription) authListener.subscription.unsubscribe();
      subscription.remove();
      pararToques();
    };
  }, []);

  const prefixes = ["matchtrainer://"];
  if (__DEV__) {
    prefixes.push(Linking.createURL("/"));
  }

  const linking = {
    prefixes,
    config: {
      screens: { RedefinirSenha: "redefinir-senha" },
    },
  };

  return (
    <NavigationContainer ref={navigationRef} linking={linking}>
      <AppRoutes />
      <SessaoAtivaObservador />
      <FeedbackModal
        visible={contaAtivada}
        variant="success"
        kicker="CONTA ATIVADA"
        title="Conta Ativada!"
        message="Sua conta foi verificada com sucesso. Vamos concluir seu perfil."
        confirmText="VAMOS LÁ"
        onConfirm={() => setContaAtivada(false)}
      />
    </NavigationContainer>
  );
}