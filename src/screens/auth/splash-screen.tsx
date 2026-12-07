import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { BrandLogo } from "../../components/ui/brand-logo";
import { Text } from "../../components/ui/text";
import { useEntitlements } from "../../contexts/entitlements-context";
import { supabase } from "../../services/supabase";
import { isErroDeSessaoInvalida, resolverRotaInicial } from "../../services/auth/rota-inicial";
import { usePlanAccent } from "../../theme/plan-accent";
import { theme } from "../../theme/theme";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";

const TEMPO_MINIMO_MS = 2500;

type RotaDestino = { name: string; params?: Record<string, any> };

export function SplashScreen({ navigation }: any) {
  const { role } = useEntitlements();
  const accent = usePlanAccent(role === "personal" ? undefined : "free");
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.92));
  const [textOpacity] = useState(() => new Animated.Value(0));
  const [textTranslateY] = useState(() => new Animated.Value(14));

  useEffect(() => {
    const animacao = Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 550,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 550,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);

    animacao.start();
    return () => animacao.stop();
  }, [logoOpacity, logoScale, textOpacity, textTranslateY]);

  useEffect(() => {
    let ativo = true;
    const inicio = Date.now();

    const irPara = async (rota: RotaDestino) => {
      const restante = TEMPO_MINIMO_MS - (Date.now() - inicio);
      if (restante > 0) await new Promise((resolve) => setTimeout(resolve, restante));
      if (!ativo) return;
      navigation.reset({ index: 0, routes: [rota.params ? { name: rota.name, params: rota.params } : { name: rota.name }] });
    };

    const irParaEscolha = () => irPara({ name: "ChoiceScreen" });

    const sairEIrParaEscolha = async () => {
      await supabase.auth.signOut().catch(() => {});
      await irParaEscolha();
    };

    const verificarSessao = async () => {
      try {
        const { data: sessao } = await supabase.auth.getSession();
        if (!sessao.session) {
          await irParaEscolha();
          return;
        }

        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          if (!userError || isErroDeSessaoInvalida(userError)) {
            await sairEIrParaEscolha();
          } else {
            await irParaEscolha();
          }
          return;
        }

        const rota = await resolverRotaInicial(user);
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
      <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}>
        <BrandLogo size={scale(148)} />
      </Animated.View>
      <Animated.View
        style={[
          styles.brandTextWrap,
          { opacity: textOpacity, transform: [{ translateY: textTranslateY }] },
        ]}
      >
        <Text style={styles.wordmark}>
          <Text style={[styles.wordmarkAccent, { color: accent.primary }]}>Match</Text>
          Trainer
        </Text>
        <Text style={styles.tagline}>Encontre, conecte e evolua</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0D",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: scale(24),
  },
  brandTextWrap: {
    alignItems: "center",
    marginTop: verticalScale(20),
  },
  wordmark: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(34),
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  wordmarkAccent: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(34),
    letterSpacing: -0.5,
  },
  tagline: {
    marginTop: verticalScale(8),
    fontFamily: theme.fonts.body,
    fontSize: moderateScale(13.5),
    fontWeight: "600",
    color: "#A1A1AA",
    letterSpacing: 0.6,
    textAlign: "center",
  },
});
