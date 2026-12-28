import React, { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Text } from "../ui/text";
import { contarSeries, nomeDoExercicioAtual, useSessaoAtiva } from "../../services/treino/sessao-ativa";
import { usePlanAccent } from "../../theme/plan-accent";
import { iosShadow } from "../../theme/shadows";
import { tokens } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";

function formatar(segundosBrutos: number): string {
  const segundos = Math.max(0, Math.floor(segundosBrutos));
  const horas = Math.floor(segundos / 3600);
  const minutos = String(Math.floor((segundos % 3600) / 60)).padStart(2, "0");
  const resto = String(segundos % 60).padStart(2, "0");
  return horas > 0 ? `${horas}:${minutos}:${resto}` : `${minutos}:${resto}`;
}

function TempoAoVivo({ iniciadoEm, fimDescanso }: { iniciadoEm: number; fimDescanso: number | null }) {
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (fimDescanso && fimDescanso > agora) {
    return (
      <Text variant="caption" tabular tone="sucesso" numberOfLines={1}>
        Descanso {formatar((fimDescanso - agora) / 1000)}
      </Text>
    );
  }
  return (
    <Text variant="caption" tabular tone="accent" numberOfLines={1}>
      {formatar((agora - iniciadoEm) / 1000)}
    </Text>
  );
}

export function ActiveWorkoutMiniPlayer({ onAbrir }: { onAbrir: () => void }) {
  const rascunho = useSessaoAtiva((s) => s.rascunho);
  const accent = usePlanAccent();
  if (!rascunho) return null;

  const atual = nomeDoExercicioAtual(rascunho);
  const { feitas, total } = contarSeries(rascunho);

  return (
    <Pressable
      onPress={() => {
        tatil.leve();
        onAbrir();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Voltar ao treino ${rascunho.treinoNome}`}
      style={({ pressed }) => [styles.shell, { borderColor: accent.border }, pressed && styles.pressed]}
    >
      {Platform.OS === "ios" ? <BlurView intensity={46} tint="dark" style={StyleSheet.absoluteFill} /> : null}
      <View style={[styles.icone, { backgroundColor: accent.soft, borderColor: accent.border }]}>
        <Ionicons name="barbell" size={18} color={accent.primary} />
      </View>
      <View style={styles.textos}>
        <Text variant="label" tone="primary" numberOfLines={1}>
          {rascunho.treinoNome}
        </Text>
        <View style={styles.linha}>
          <TempoAoVivo iniciadoEm={rascunho.iniciadoEm} fimDescanso={rascunho.descanso?.fimEm ?? null} />
          <Text variant="caption" tone="secondary" numberOfLines={1} style={styles.atual}>
            {` · ${atual || `${feitas}/${total} séries`}`}
          </Text>
        </View>
      </View>
      <View style={[styles.botao, { backgroundColor: accent.primary }]}>
        <Text variant="label" style={{ color: accent.onPrimary }}>
          Voltar
        </Text>
        <Ionicons name="play" size={13} color={accent.onPrimary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    minHeight: 60,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
    borderRadius: tokens.radius.xl,
    borderWidth: 1,
    borderColor: tokens.borders.accent,
    backgroundColor: Platform.OS === "ios" ? "rgba(14, 14, 18, 0.72)" : tokens.surfaces.glass,
    overflow: "hidden",
    ...iosShadow({ color: "#000000", opacity: 0.45, radius: 16, offsetY: 6 }),
  },
  pressed: {
    opacity: 0.85,
  },
  icone: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tokens.brand.primarySoft,
    borderWidth: 1,
    borderColor: tokens.brand.primaryBorder,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  linha: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  atual: {
    flexShrink: 1,
  },
  botao: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: tokens.touchTarget.min,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.brand.primary,
  },
});
