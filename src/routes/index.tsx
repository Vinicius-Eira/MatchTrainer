import React, { useEffect, useState } from "react";
import { FeedbackModal } from "../components/ui/feedback-modal";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import * as Linking from "expo-linking";
import {
  estabelecerSessaoDeUrl,
  isUrlDeRecuperacaoSenha,
  marcarRecuperacaoAtiva,
} from "../services/auth/recuperacao-senha";
import { supabase } from "../services/supabase";
import { AppRoutes } from "./app-routes";

export const navigationRef = createNavigationContainerRef<any>();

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

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        marcarRecuperacaoAtiva(true);
        navegarComSeguranca("RedefinirSenha", true);
      }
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