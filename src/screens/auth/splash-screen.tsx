import React, { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { supabase } from "../../services/supabase";
import { isErroDeSessaoInvalida, resolverRotaInicial } from "../../services/auth/rota-inicial";
import { scale, verticalScale } from "../../utils/responsive";

export function SplashScreen({ navigation }: any) {
  useEffect(() => {
    const irParaEscolha = () => navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });

    const sairEIrParaEscolha = async () => {
      await supabase.auth.signOut().catch(() => {});
      irParaEscolha();
    };

    const verificarSessao = async () => {
      try {
        // Sem sessão salva no aparelho: direto para a escolha de perfil
        const { data: sessao } = await supabase.auth.getSession();
        if (!sessao.session) {
          irParaEscolha();
          return;
        }

        // Sessão salva: valida no servidor (token revogado ou usuário apagado = sessão órfã)
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          if (!userError || isErroDeSessaoInvalida(userError)) {
            await sairEIrParaEscolha();
          } else {
            irParaEscolha(); // falha de rede: não desloga, só não entra
          }
          return;
        }

        const rota = await resolverRotaInicial(user);
        if (rota.tipo === "sair") {
          // Conta órfã: existe no Auth, mas sem linha em usuarios nem em personals
          await sairEIrParaEscolha();
          return;
        }

        navigation.reset({
          index: 0,
          routes: [rota.params ? { name: rota.name, params: rota.params } : { name: rota.name }],
        });
      } catch (error) {
        console.log("Erro na SplashScreen: ", error);
        irParaEscolha();
      }
    };

    const timer = setTimeout(() => {
      verificarSessao();
    }, 4500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <Image
        source={require("../../assets/images/match-trainer-logo.png")}
        style={styles.logoImage}
        resizeMode="contain"
      />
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
  logoImage: {
    width: scale(400),
    height: verticalScale(250),
  },
});
