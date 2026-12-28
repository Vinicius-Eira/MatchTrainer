import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

const TOTAL_PARTICULAS = 16;
const PARTICULAS = Array.from({ length: TOTAL_PARTICULAS }, (_, indice) => indice);

function Particula({ indice, progresso, cor }: { indice: number; progresso: SharedValue<number>; cor: string }) {
  const angulo = (indice / TOTAL_PARTICULAS) * Math.PI * 2;
  const distancia = 64 + (indice % 3) * 16;
  const tamanho = indice % 2 === 0 ? 8 : 6;
  const estilo = useAnimatedStyle(() => {
    const p = progresso.get();
    return {
      opacity: p <= 0.02 ? 0 : 1 - p,
      transform: [
        { translateX: Math.cos(angulo) * distancia * p },
        { translateY: Math.sin(angulo) * distancia * p },
        { scale: 1 - p * 0.5 },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.particula, { width: tamanho, height: tamanho, borderRadius: tamanho / 2, backgroundColor: cor }, estilo]}
    />
  );
}

interface CelebracaoProps {
  cor: string;
  corSecundaria: string;
  recorde: boolean;
}

export function Celebracao({ cor, corSecundaria, recorde }: CelebracaoProps) {
  const escala = useSharedValue(0.3);
  const halo = useSharedValue(0);
  const explosao = useSharedValue(0);

  useEffect(() => {
    escala.set(withSpring(1, { damping: 9, stiffness: 150 }));
    halo.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
    explosao.set(withDelay(140, withTiming(1, { duration: 950, easing: Easing.out(Easing.cubic) })));
  }, [escala, explosao, halo]);

  const estiloDisco = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));
  const estiloHalo = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - halo.get()),
    transform: [{ scale: 0.8 + halo.get() * 0.9 }],
  }));

  return (
    <View style={styles.palco} accessibilityRole="image" accessibilityLabel={recorde ? "Treino concluído com recorde" : "Treino concluído"}>
      {PARTICULAS.map((indice) => (
        <Particula key={indice} indice={indice} progresso={explosao} cor={indice % 3 === 0 ? corSecundaria : cor} />
      ))}
      <Animated.View style={[styles.halo, { borderColor: recorde ? corSecundaria : cor }, estiloHalo]} />
      <Animated.View style={[styles.disco, { backgroundColor: recorde ? corSecundaria : cor }, estiloDisco]}>
        <Ionicons name={recorde ? "trophy" : "checkmark-done"} size={40} color="#0B0B11" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  palco: {
    width: 180,
    height: 150,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  particula: {
    position: "absolute",
  },
  halo: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
  },
  disco: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
  },
});
