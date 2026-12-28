import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import type { InsightHabito, ResumoHabito } from "../../../../domain/training-engine/habito";
import { tokens } from "../../../../theme/tokens";

const ROTULOS_DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

const ICONE_INSIGHT: Record<InsightHabito["tom"], keyof typeof Ionicons.glyphMap> = {
  sucesso: "checkmark-circle-outline",
  aviso: "alert-circle-outline",
  info: "bulb-outline",
  pr: "trophy-outline",
};

const COR_INSIGHT: Record<InsightHabito["tom"], string> = {
  sucesso: tokens.semantic.sucesso.text,
  aviso: tokens.semantic.aviso.text,
  info: tokens.semantic.info.text,
  pr: tokens.semantic.pr.text,
};

export function AutonomoMetaSemanal({ resumo, insight }: { resumo: ResumoHabito; insight: InsightHabito | null }) {
  const batida = resumo.feitosNaSemana >= resumo.meta;

  return (
    <SurfaceCard level={1}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tokens.spacing.sm }}>
        <Text variant="kicker" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
          Meta da semana
        </Text>
        <Text variant="label" tabular tone={batida ? "sucesso" : "primary"}>
          {resumo.feitosNaSemana} de {resumo.meta} treinos
        </Text>
      </View>

      <View style={{ flexDirection: "row", marginTop: tokens.spacing.md, gap: 4 }}>
        {ROTULOS_DIAS.map((rotulo, indice) => {
          const feito = resumo.diasDaSemana[indice];
          const hoje = indice === resumo.indiceHoje;
          const futuro = indice > resumo.indiceHoje;
          return (
            <View key={rotulo} style={{ flex: 1, alignItems: "center", gap: 6 }}>
              <Text variant="caption" tone={hoje ? "accent" : futuro ? "muted" : "secondary"} numberOfLines={1}>
                {rotulo}
              </Text>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: hoje && !feito ? 2 : 1,
                  borderColor: feito
                    ? tokens.semantic.sucesso.color
                    : hoje
                      ? tokens.brand.primary
                      : tokens.borders.subtle,
                  backgroundColor: feito ? tokens.semantic.sucesso.color : tokens.surfaces.surface2,
                }}
              >
                {feito ? <Ionicons name="checkmark" size={16} color="#000000" /> : null}
              </View>
            </View>
          );
        })}
      </View>

      {insight ? (
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: tokens.spacing.sm, marginTop: tokens.spacing.md }}>
          <Ionicons name={ICONE_INSIGHT[insight.tom]} size={16} color={COR_INSIGHT[insight.tom]} style={{ marginTop: 1 }} />
          <Text variant="caption" style={{ color: COR_INSIGHT[insight.tom], flex: 1 }}>
            {insight.texto}
          </Text>
        </View>
      ) : null}
    </SurfaceCard>
  );
}
