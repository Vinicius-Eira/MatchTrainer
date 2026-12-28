import React, { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { rotuloDosGrupos } from "../../../../domain/training-engine/grupos-musculares";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { tempoRelativo, type RotinaComResumo } from "../use-rotinas";

interface RotinaCardProps {
  rotina: RotinaComResumo;
  sugerida: boolean;
  emAndamento: boolean;
  onIniciar: (id: string) => void;
  onVersaoCurta: (id: string) => void;
  onEditar: (id: string) => void;
}

function RotinaCardBase({ rotina, sugerida, emAndamento, onIniciar, onVersaoCurta, onEditar }: RotinaCardProps) {
  const accent = usePlanAccent();
  const duracao = rotina.duracaoMediaMin
    ? `${rotina.duracaoMediaMin} min (média real)`
    : `~${Math.max(10, rotina.minutosEstimados)} min`;
  const podeEncurtar = rotina.exercicios.length > 2 && rotina.minutosEstimados > 32 && !emAndamento;

  return (
    <SurfaceCard level={1} accent={sugerida || emAndamento ? "primary" : "none"}>
      <View style={styles.topo}>
        <View style={styles.flex}>
          {sugerida || emAndamento ? (
            <Text variant="kicker" tone="accent" numberOfLines={1}>
              {emAndamento ? "Em andamento" : "Combina com hoje"}
            </Text>
          ) : null}
          <Text variant="title" tone="primary" numberOfLines={2}>
            {rotina.nome}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={2}>
            {rotuloDosGrupos(rotina.grupos)}
          </Text>
        </View>
        <View style={[styles.contador, { backgroundColor: accent.soft, borderColor: accent.border }]}>
          <Text variant="label" tabular style={{ color: accent.primary }}>
            {rotina.exercicios.length}
          </Text>
          <Text variant="caption" tone="secondary">
            exerc.
          </Text>
        </View>
      </View>

      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={14} color={tokens.text.muted} />
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {tempoRelativo(rotina.ultimaVezIso)}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={14} color={tokens.text.muted} />
          <Text variant="caption" tone="secondary" tabular numberOfLines={1}>
            {duracao}
          </Text>
        </View>
      </View>

      <View style={styles.acoes}>
        <Botao
          title={emAndamento ? "Continuar" : "Iniciar"}
          variant="solid"
          size="sm"
          style={styles.principal}
          iconLeft={<Ionicons name="play" size={14} color={accent.onPrimary} />}
          onPress={() => onIniciar(rotina.id)}
        />
        {podeEncurtar ? (
          <Botao
            title="30 min"
            variant="secondary"
            size="sm"
            iconLeft={<Ionicons name="flash-outline" size={14} color={tokens.text.primary} />}
            onPress={() => onVersaoCurta(rotina.id)}
            accessibilityLabel="Fazer versão de 30 minutos"
          />
        ) : null}
        <Botao
          title="Editar"
          variant="ghost"
          size="sm"
          iconLeft={<Ionicons name="create-outline" size={14} color={tokens.text.secondary} />}
          onPress={() => onEditar(rotina.id)}
        />
      </View>
    </SurfaceCard>
  );
}

export const RotinaCard = memo(RotinaCardBase);

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  topo: {
    flexDirection: "row",
    gap: tokens.spacing.md,
  },
  contador: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 52,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 6,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: tokens.spacing.lg,
    rowGap: 4,
    marginTop: tokens.spacing.sm,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  acoes: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.md,
  },
  principal: {
    flexGrow: 1,
  },
});
