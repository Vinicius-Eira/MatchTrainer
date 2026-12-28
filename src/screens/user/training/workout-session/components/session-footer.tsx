import React, { useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../../../../../components/ui/text";
import type { DescansoAtivo } from "../../../../../services/treino/sessao-ativa";
import { tokens } from "../../../../../theme/tokens";
import { tatil } from "../../../../../utils/haptics";
import { styles } from "../styles";
import { formatarDuracao } from "./session-header";

interface RestBarProps {
  descanso: DescansoAtivo;
  onAjustar: (deltaSegundos: number) => void;
  onPular: () => void;
  onTerminar: (fimEm: number) => void;
  onSalvarPadrao: () => void;
}

export function RestBar({ descanso, onAjustar, onPular, onTerminar, onSalvarPadrao }: RestBarProps) {
  const [agora, setAgora] = useState(() => Date.now());
  const avisoRef = useRef<number | null>(null);
  const fimRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  const restanteMs = descanso.fimEm - agora;
  const restante = Math.max(0, Math.ceil(restanteMs / 1000));
  const totalMs = Math.max(1000, descanso.duracaoAtual * 1000);
  const progresso = Math.max(0, Math.min(1, 1 - restanteMs / totalMs));

  useEffect(() => {
    if (restanteMs > 0 && restanteMs <= 10000 && avisoRef.current !== descanso.fimEm) {
      avisoRef.current = descanso.fimEm;
      if (restanteMs > 8500) tatil.leve();
    }
    if (restanteMs <= 0 && fimRef.current !== descanso.fimEm) {
      fimRef.current = descanso.fimEm;
      if (restanteMs > -2000) tatil.sucesso();
      onTerminar(descanso.fimEm);
    }
  }, [descanso.fimEm, onTerminar, restanteMs]);

  const mudouDuracao = Math.round(descanso.duracaoAtual) !== Math.round(descanso.duracaoBase);

  return (
    <View style={{ gap: tokens.spacing.sm }}>
      {mudouDuracao ? (
        <View style={styles.padraoRow}>
          <Text variant="caption" tone="secondary" style={{ flex: 1 }} numberOfLines={2}>
            Salvar {formatarDuracao(descanso.duracaoAtual)} como padrão de {descanso.nomeExercicio}?
          </Text>
          <Pressable
            onPress={onSalvarPadrao}
            accessibilityRole="button"
            style={({ pressed }) => [styles.botaoTexto, { minHeight: 36 }, pressed && styles.pressionado]}
          >
            <Text variant="label" tone="accent">Salvar</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.descansoTrack}>
        <View style={[styles.descansoFill, { width: `${progresso * 100}%` }]} />
      </View>

      <View style={styles.descansoRow}>
        <View style={styles.descansoTempo}>
          <Text variant="kicker" tone="sucesso" numberOfLines={1}>Descanso</Text>
          <Text variant="metric" tabular tone="primary" numberOfLines={1}>
            {formatarDuracao(restante)}
          </Text>
        </View>
        <Pressable
          onPress={() => onAjustar(-15)}
          accessibilityRole="button"
          accessibilityLabel="Diminuir 15 segundos"
          style={({ pressed }) => [styles.descansoBotao, pressed && styles.pressionado]}
        >
          <Text variant="label" tabular tone="body">−15</Text>
        </Pressable>
        <Pressable
          onPress={() => onAjustar(15)}
          accessibilityRole="button"
          accessibilityLabel="Aumentar 15 segundos"
          style={({ pressed }) => [styles.descansoBotao, pressed && styles.pressionado]}
        >
          <Text variant="label" tabular tone="body">+15</Text>
        </Pressable>
        <Pressable
          onPress={onPular}
          accessibilityRole="button"
          accessibilityLabel="Pular descanso"
          style={({ pressed }) => [styles.descansoBotao, styles.descansoPular, pressed && styles.pressionado]}
        >
          <Text variant="label" tone="sucesso">Pular</Text>
        </Pressable>
      </View>
    </View>
  );
}

const AJUSTES_RAPIDOS = [
  { delta: -2.5, rotulo: "−2,5" },
  { delta: 2.5, rotulo: "+2,5" },
  { delta: 5, rotulo: "+5" },
];

export function KgQuickBar({ onAjustar }: { onAjustar: (delta: number) => void }) {
  return (
    <View style={styles.rapidoRow}>
      {AJUSTES_RAPIDOS.map((item) => (
        <Pressable
          key={item.rotulo}
          onPress={() => onAjustar(item.delta)}
          accessibilityRole="button"
          accessibilityLabel={`${item.delta > 0 ? "Somar" : "Subtrair"} ${Math.abs(item.delta)} quilos`}
          style={({ pressed }) => [styles.rapidoBotao, pressed && styles.pressionado]}
        >
          <Text variant="bodySemiBold" tabular tone="accent">{item.rotulo}</Text>
        </Pressable>
      ))}
      <Pressable
        onPress={() => Keyboard.dismiss()}
        accessibilityRole="button"
        accessibilityLabel="Fechar teclado"
        style={({ pressed }) => [styles.rapidoBotao, { borderColor: tokens.borders.default }, pressed && styles.pressionado]}
      >
        <Ionicons name="chevron-down" size={20} color={tokens.text.body} />
      </Pressable>
    </View>
  );
}
