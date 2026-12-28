import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../../components/ui/botao";
import { Text } from "../../../../../components/ui/text";
import { tokens } from "../../../../../theme/tokens";
import { styles } from "../styles";

export function formatarDuracao(segundosBrutos: number): string {
  const segundos = Number.isFinite(segundosBrutos) && segundosBrutos > 0 ? Math.floor(segundosBrutos) : 0;
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const resto = segundos % 60;
  const mm = String(minutos).padStart(2, "0");
  const ss = String(resto).padStart(2, "0");
  return horas > 0 ? `${horas}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function CronometroSessao({ iniciadoEm, variant = "bodySemiBold" }: { iniciadoEm: number; variant?: "bodySemiBold" | "caption" }) {
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Text variant={variant} tabular tone="primary" numberOfLines={1}>
      {formatarDuracao((agora - iniciadoEm) / 1000)}
    </Text>
  );
}

interface SessionHeaderProps {
  paddingTop: number;
  paddingHorizontal: number;
  maxWidth: number;
  treinoNome: string;
  iniciadoEm: number;
  seriesFeitas: number;
  seriesTotal: number;
  volumeKg: number;
  volumeUltimaVez: number | null;
  onMinimizar: () => void;
  onMenu: () => void;
  onFinalizar: () => void;
}

export const SessionHeader = React.memo(function SessionHeader({
  paddingTop,
  paddingHorizontal,
  maxWidth,
  treinoNome,
  iniciadoEm,
  seriesFeitas,
  seriesTotal,
  volumeKg,
  volumeUltimaVez,
  onMinimizar,
  onMenu,
  onFinalizar,
}: SessionHeaderProps) {
  const temReferencia = volumeUltimaVez !== null && volumeUltimaVez > 0;
  const razao = temReferencia ? volumeKg / (volumeUltimaVez as number) : seriesTotal > 0 ? seriesFeitas / seriesTotal : 0;
  const preenchimento = Math.max(0, Math.min(1, razao));
  const diferenca = temReferencia ? Math.round((razao - 1) * 100) : 0;
  const superou = temReferencia && volumeKg > (volumeUltimaVez as number);
  const corBarra = superou ? tokens.semantic.sucesso.color : tokens.brand.primary;
  const textoCorrida = temReferencia
    ? `vs. último treino: ${diferenca >= 0 ? "+" : "−"}${Math.abs(diferenca)}% volume`
    : "Primeira vez neste treino. Hoje vira a referência.";

  return (
    <View style={[styles.header, { paddingTop, paddingHorizontal }]}>
      <View style={[styles.headerInner, { maxWidth }]}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={onMinimizar}
            accessibilityRole="button"
            accessibilityLabel="Sair do treino"
            hitSlop={6}
            style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
          >
            <Ionicons name="chevron-down" size={22} color={tokens.text.body} />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text variant="bodySemiBold" tone="secondary" numberOfLines={1}>
              {treinoNome}
            </Text>
            <View style={styles.timerRow}>
              <Ionicons name="time-outline" size={14} color={tokens.brand.primary} />
              <CronometroSessao iniciadoEm={iniciadoEm} />
            </View>
          </View>

          <Pressable
            onPress={onMenu}
            accessibilityRole="button"
            accessibilityLabel="Mais opções do treino"
            hitSlop={6}
            style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={tokens.text.body} />
          </Pressable>

          <Botao title="Finalizar" variant="solid" size="sm" onPress={onFinalizar} />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Ionicons name="checkmark-done" size={13} color={tokens.semantic.sucesso.color} />
            <Text variant="caption" tabular tone="body">
              {seriesFeitas}/{seriesTotal} séries
            </Text>
          </View>
          <View style={styles.statPill}>
            <Ionicons name="barbell-outline" size={13} color={tokens.brand.primary} />
            <Text variant="caption" tabular tone="body">
              {volumeKg.toLocaleString("pt-BR")} kg
            </Text>
          </View>
        </View>

        <View style={styles.corridaWrap}>
          <Text variant="caption" tone={superou ? "sucesso" : "secondary"} numberOfLines={1}>
            {textoCorrida}
          </Text>
          <View style={styles.corridaTrack}>
            <View style={[styles.corridaFill, { width: `${preenchimento * 100}%`, backgroundColor: corBarra }]} />
          </View>
        </View>
      </View>
    </View>
  );
});
