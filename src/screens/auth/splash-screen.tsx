import React, { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { supabase } from "../../services/supabase";
import { isErroDeSessaoInvalida, resolverRotaInicial } from "../../services/auth/rota-inicial";

/** Tempo mínimo da logo na tela: evita "piscar" quando a checagem de sessão é instantânea. */
const TEMPO_MINIMO_MS = 700;

type RotaDestino = { name: string; params?: Record<string, any> };

export function SplashScreen({ navigation }: any) {
  useEffect(() => {
    let ativo = true;
    const inicio = Date.now();

    // A checagem roda em paralelo com o tempo mínimo: navega assim que os dois terminam.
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
        // Sem sessão salva no aparelho: direto para a escolha de perfil
        const { data: sessao } = await supabase.auth.getSession();
        if (!sessao.session) {
          await irParaEscolha();
          return;
        }

        // Sessão salva: valida no servidor (token revogado ou usuário apagado = sessão órfã)
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          if (!userError || isErroDeSessaoInvalida(userError)) {
            await sairEIrParaEscolha();
          } else {
            await irParaEscolha(); // falha de rede: não desloga, só não entra
          }
          return;
        }

        const rota = await resolverRotaInicial(user);
        if (rota.tipo === "sair") {
          // Conta órfã: existe no Auth, mas sem linha em usuarios nem em personals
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
  // Mesmo tamanho da splash nativa (app.json: imageWidth 280, logo 3:2): troca sem "pulo".
  logoImage: {
    width: 280,
    height: 187,
  },
});
