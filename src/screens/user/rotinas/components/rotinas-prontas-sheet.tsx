import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import { ResponsiveSheet } from "../../../../components/ui/responsive-sheet";
import { Text } from "../../../../components/ui/text";
import { ROTINAS_PRONTAS, type RotinaPronta } from "../../../../domain/training-engine/rotinas-prontas";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";

interface RotinasProntasSheetProps {
  visible: boolean;
  onClose: () => void;
  onAdicionar: (modelo: RotinaPronta) => void;
  adicionando: boolean;
  modeloInicial?: string | null;
}

export function RotinasProntasSheet({ visible, onClose, onAdicionar, adicionando, modeloInicial = null }: RotinasProntasSheetProps) {
  const accent = usePlanAccent();
  const [aberta, setAberta] = useState<string | null>(modeloInicial);
  const selecionada = ROTINAS_PRONTAS.find((modelo) => modelo.id === aberta) || null;

  return (
    <ResponsiveSheet
      visible={visible}
      onClose={onClose}
      title="Rotinas prontas"
      subtitle="Montadas com o catálogo do app. Depois você edita do seu jeito."
      footer={
        selecionada ? (
          <Botao
            title={`Adicionar ${selecionada.dias.length} rotinas`}
            variant="solid"
            fullWidth
            loading={adicionando}
            onPress={() => onAdicionar(selecionada)}
          />
        ) : undefined
      }
    >
      <View style={styles.lista}>
        {ROTINAS_PRONTAS.map((modelo) => {
          const ativa = modelo.id === aberta;
          return (
            <Pressable
              key={modelo.id}
              onPress={() => setAberta(ativa ? null : modelo.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded: ativa }}
              style={[styles.item, ativa && { borderColor: accent.border, backgroundColor: accent.soft }]}
            >
              <View style={styles.itemTopo}>
                <View style={[styles.icone, { backgroundColor: accent.soft, borderColor: accent.border }]}>
                  <MaterialCommunityIcons name={modelo.icone as React.ComponentProps<typeof MaterialCommunityIcons>["name"]} size={20} color={accent.primary} />
                </View>
                <View style={styles.flex}>
                  <Text variant="h2" tone="primary" numberOfLines={1}>
                    {modelo.nome}
                  </Text>
                  <Text variant="caption" tone="secondary" numberOfLines={2}>
                    {modelo.frequencia} • {modelo.descricao}
                  </Text>
                </View>
                <Ionicons name={ativa ? "chevron-up" : "chevron-down"} size={18} color={tokens.text.muted} />
              </View>
              {ativa ? (
                <View style={styles.dias}>
                  {modelo.dias.map((dia) => (
                    <View key={dia.nome} style={styles.dia}>
                      <View style={styles.diaTopo}>
                        <Text variant="label" tone="primary" numberOfLines={1} style={styles.flex}>
                          {dia.nome}
                        </Text>
                        <Text variant="caption" tone="accent" tabular>
                          {dia.exercicios.length} exerc.
                        </Text>
                      </View>
                      <Text variant="caption" tone="secondary">
                        {dia.exercicios.join(" • ")}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </ResponsiveSheet>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  lista: {
    gap: tokens.spacing.sm,
  },
  item: {
    padding: tokens.spacing.md,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    backgroundColor: tokens.surfaces.surface2,
  },
  itemTopo: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  icone: {
    width: 40,
    height: 40,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dias: {
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.md,
  },
  dia: {
    gap: 2,
    padding: tokens.spacing.sm,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.surfaces.surface1,
  },
  diaTopo: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
});
