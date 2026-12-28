import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { ROTINAS_PRONTAS } from "../../../../domain/training-engine/rotinas-prontas";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { useResponsive } from "../../../../utils/responsive";

interface RotinasProntasGradeProps {
  onAbrir: (modeloId: string) => void;
}

type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

export function RotinasProntasGrade({ onAbrir }: RotinasProntasGradeProps) {
  const accent = usePlanAccent();
  const { isTablet } = useResponsive();

  return (
    <View style={styles.grade}>
      {ROTINAS_PRONTAS.map((modelo) => (
        <View key={modelo.id} style={isTablet ? styles.celulaTablet : styles.celula}>
          <SurfaceCard level={1} onPress={() => onAbrir(modelo.id)} accessibilityLabel={`Ver rotina pronta ${modelo.nome}`} style={styles.cartao}>
            <View style={styles.topo}>
              <View style={[styles.icone, { backgroundColor: accent.soft, borderColor: accent.border }]}>
                <MaterialCommunityIcons name={modelo.icone as NomeIcone} size={20} color={accent.primary} />
              </View>
              <View style={[styles.contagem, { borderColor: accent.border }]}>
                <Text variant="caption" tabular style={{ color: accent.primary }}>
                  {modelo.dias.length} rotinas
                </Text>
              </View>
            </View>
            <Text variant="h2" tone="primary" numberOfLines={2} style={styles.nome}>
              {modelo.nome}
            </Text>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {modelo.frequencia}
            </Text>
            <View style={styles.rodape}>
              <Text variant="label" tone="accent" numberOfLines={1} style={styles.flex}>
                Ver treino
              </Text>
              <Ionicons name="arrow-forward" size={14} color={accent.primary} />
            </View>
          </SurfaceCard>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  grade: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
  celula: {
    flexBasis: "47%",
    flexGrow: 1,
    minWidth: 140,
  },
  celulaTablet: {
    flexBasis: "23%",
    flexGrow: 1,
    minWidth: 140,
  },
  cartao: {
    flex: 1,
  },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  icone: {
    width: 38,
    height: 38,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  contagem: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  nome: {
    marginTop: tokens.spacing.sm,
  },
  rodape: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: tokens.spacing.sm,
  },
});
