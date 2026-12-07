import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { BrandLogo } from "../../components/ui/brand-logo";
import { Text } from "../../components/ui/text";
import { useEntitlements } from "../../contexts/entitlements-context";
import { supabase } from "../../services/supabase";
import { isErroDeSessaoInvalida, resolverRotaInicial } from "../../services/auth/rota-inicial";
import { usePlanAccent } from "../../theme/plan-accent";
import { theme } from "../../theme/theme";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";

const TEMPO_MINIMO_MS = 700;

type RotaDestino = { name: string; params?: Record<string, any> };

export function SplashScreen({ navigation }: any) {
  const { role } = useEntitlements();
  const accent = usePlanAccent(role === "personal" ? undefined : "free");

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
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <BrandLogo size={scale(148)} />
      <Text style={styles.wordmark}>
        <Text style={[styles.wordmarkAccent, { color: accent.primary }]}>MATCH</Text>
        TRAINER
      </Text>
      <Text style={styles.tagline}>ENCONTRE · CONECTE · EVOLUA</Text>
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
  wordmark: {
    marginTop: verticalScale(18),
    fontFamily: theme.fonts.title,
    fontSize: moderateScale(34),
    color: "#FFFFFF",
    letterSpacing: 3,
  },
  wordmarkAccent: {
    fontFamily: theme.fonts.title,
    fontSize: moderateScale(34),
    letterSpacing: 3,
  },
  tagline: {
    marginTop: verticalScale(6),
    fontFamily: theme.fonts.body,
    fontSize: moderateScale(11),
    fontWeight: "700",
    color: "#A1A1AA",
    letterSpacing: 2.5,
  },
});
