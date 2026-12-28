import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { GRUPOS_CANONICOS, type GrupoCanonico } from "../../../../domain/training-engine/grupos-musculares";
import { gruposTreinadosRecentemente, textoDoRadar, type EstadoGrupo } from "../../../../domain/training-engine/recuperacao";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";

interface RadarRecuperacaoCardProps {
  estados: Record<GrupoCanonico, EstadoGrupo>;
  rotinaSugerida: { id: string; nome: string } | null;
  onIniciar: (id: string) => void;
}

export function RadarRecuperacaoCard({ estados, rotinaSugerida, onIniciar }: RadarRecuperacaoCardProps) {
  const accent = usePlanAccent();
  const recentes = gruposTreinadosRecentemente(estados);
  const exibidos = (recentes.length > 0 ? recentes : GRUPOS_CANONICOS.slice(0, 6).map((grupo) => estados[grupo]))
    .sort((a, b) => a.progresso - b.progresso)
    .slice(0, 6);

  return (
    <SurfaceCard level={1}>
      <View style={styles.topo}>
        <Ionicons name="pulse" size={16} color={accent.primary} />
        <Text variant="kicker" tone="accent" numberOfLines={1} style={styles.flex}>
          Radar de recuperação
        </Text>
      </View>
      <Text variant="bodySemiBold" tone="primary" style={styles.resumo}>
        {textoDoRadar(estados)}
      </Text>

      <View style={styles.grade}>
        {exibidos.map((estado) => (
          <View key={estado.grupo} style={styles.item}>
            <View style={styles.itemTopo}>
              <Text variant="caption" tone="secondary" numberOfLines={1} style={styles.flex}>
                {estado.rotulo}
              </Text>
              <Text variant="caption" tabular tone={estado.pronto ? "sucesso" : "aviso"} numberOfLines={1}>
                {estado.pronto ? "Pronto" : `${estado.horasRestantes}h`}
              </Text>
            </View>
            <View style={styles.trilho}>
              <View
                style={[
                  styles.barra,
                  {
                    width: `${Math.round(estado.progresso * 100)}%`,
                    backgroundColor: estado.pronto ? tokens.semantic.sucesso.color : tokens.semantic.aviso.color,
                  },
                ]}
              />
            </View>
          </View>
        ))}
      </View>

      {rotinaSugerida ? (
        <View style={[styles.sugestao, { borderColor: accent.border, backgroundColor: accent.soft }]}>
          <View style={styles.flex}>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              Combina com hoje
            </Text>
            <Text variant="bodySemiBold" tone="primary" numberOfLines={2}>
              {rotinaSugerida.nome}
            </Text>
          </View>
          <Botao title="Iniciar" variant="solid" size="sm" onPress={() => onIniciar(rotinaSugerida.id)} />
        </View>
      ) : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  resumo: {
    marginTop: tokens.spacing.xs,
  },
  grade: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: tokens.spacing.md,
    rowGap: tokens.spacing.sm,
    marginTop: tokens.spacing.md,
  },
  item: {
    flexGrow: 1,
    flexBasis: "42%",
    minWidth: 120,
  },
  itemTopo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  trilho: {
    height: 6,
    borderRadius: 3,
    backgroundColor: tokens.surfaces.surface3,
    overflow: "hidden",
  },
  barra: {
    height: 6,
    borderRadius: 3,
  },
  sugestao: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    marginTop: tokens.spacing.md,
    padding: tokens.spacing.md,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
  },
});
