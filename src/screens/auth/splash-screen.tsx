import React, { useEffect, useState } from "react";
import { Animated, Easing, Image, StyleSheet, View } from "react-native";
import * as Linking from "expo-linking";
import * as ExpoSplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import {
  isRecuperacaoAtiva,
  isUrlDeRecuperacaoSenha,
  marcarRecuperacaoAtiva,
} from "../../services/auth/recuperacao-senha";
import { supabase } from "../../services/supabase";
import { isErroDeSessaoInvalida, resolverRotaInicial } from "../../services/auth/rota-inicial";
import { scale, verticalScale } from "../../utils/responsive";
import { sairDaConta } from "../../services/auth/sair-da-conta";

const TEMPO_MINIMO_MS = 4000;

type RotaDestino = { name: string; params?: Record<string, any> };

export function SplashScreen({ navigation }: any) {
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.94));

  useEffect(() => {
    ExpoSplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    const animacao = Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animacao.start();
    return () => animacao.stop();
  }, [logoOpacity, logoScale]);

  useEffect(() => {
    let ativo = true;
    const inicio = Date.now();

    const deveAbortarPorRecuperacao = async (): Promise<boolean> => {
      if (isRecuperacaoAtiva()) return true;
      try {
        const urlInicial = await Linking.getInitialURL();
        if (isUrlDeRecuperacaoSenha(urlInicial)) {
          marcarRecuperacaoAtiva(true);
          return true;
        }
      } catch {}
      return false;
    };

    const irPara = async (rota: RotaDestino) => {
      const restante = TEMPO_MINIMO_MS - (Date.now() - inicio);
      if (restante > 0) await new Promise((resolve) => setTimeout(resolve, restante));
      if (!ativo || isRecuperacaoAtiva()) return;
      if (await deveAbortarPorRecuperacao()) return;
      if (!ativo || isRecuperacaoAtiva()) return;
      navigation.reset({ index: 0, routes: [rota.params ? { name: rota.name, params: rota.params } : { name: rota.name }] });
    };

    const irParaEscolha = () => irPara({ name: "ChoiceScreen" });

    const sairEIrParaEscolha = async () => {
      await sairDaConta().catch(() => {});
      await irParaEscolha();
    };

    const verificarSessao = async () => {
      try {
        if (await deveAbortarPorRecuperacao()) return;

        const { data: sessao } = await supabase.auth.getSession();
        if (!ativo || isRecuperacaoAtiva()) return;
        if (!sessao.session) {
          await irParaEscolha();
          return;
        }

        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (!ativo || isRecuperacaoAtiva()) return;
        if (userError || !user) {
          if (!userError || isErroDeSessaoInvalida(userError)) {
            await sairEIrParaEscolha();
          } else {
            await irParaEscolha();
          }
          return;
        }

        const rota = await resolverRotaInicial(user, { origem: "splash" });
        if (!ativo || isRecuperacaoAtiva()) return;
        if (rota.tipo === "sair") {
          await sairEIrParaEscolha();
          return;
        }

        await irPara({ name: rota.name, params: rota.params });
      } catch (error) {
        console.log("Erro na SplashScreen: ", error);
        await irParaEscolha();
      }
    };

    verificarSessao();

    return () => {
      ativo = false;
    };
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Animated.View
        style={[
          styles.logoWrap,
          { opacity: logoOpacity, transform: [{ scale: logoScale }] },
        ]}
      >
        <Image
          source={require("../../assets/images/match-trainer-logo.png")}
          style={styles.logoImage}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
  logoWrap: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImage: {
    width: "100%",
    maxWidth: scale(400),
    height: verticalScale(250),
  },
});
