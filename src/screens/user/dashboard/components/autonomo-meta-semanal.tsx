import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import type { InsightHabito, ResumoHabito } from "../../../../domain/training-engine/habito";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { useResponsive } from "../../../../utils/responsive";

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
  const accent = usePlanAccent();
  const { isCompact } = useResponsive();
  const batida = resumo.feitosNaSemana >= resumo.meta;
  const progresso = resumo.meta > 0 ? Math.min(1, resumo.feitosNaSemana / resumo.meta) : 0;
  const corBarra = batida ? tokens.semantic.sucesso.color : accent.primary;
  const circleSize = isCompact ? 28 : 32;

  return (
    <SurfaceCard level={1} style={s.card}>
      <View style={s.headerRow}>
        <Text variant="kicker" tone="secondary" numberOfLines={1} style={s.headerLabel}>
          Meta da semana
        </Text>
        <View style={[s.counterPill, batida ? s.counterPillDone : { backgroundColor: accent.soft, borderColor: accent.border }]}>
          <Text
            variant="label"
            tabular
            style={{ color: batida ? tokens.semantic.sucesso.color : accent.primary, fontSize: 11.5 }}
          >
            {resumo.feitosNaSemana}/{resumo.meta} treinos
          </Text>
        </View>
      </View>

      <View style={s.progressTrack}>
        <View
          style={[
            s.progressFill,
            {
              width: `${Math.round(progresso * 100)}%`,
              backgroundColor: corBarra,
            },
          ]}
        />
      </View>

      <View style={s.daysRow}>
        {ROTULOS_DIAS.map((rotulo, indice) => {
          const feito = resumo.diasDaSemana[indice];
          const hoje = indice === resumo.indiceHoje;
          const futuro = indice > resumo.indiceHoje;
          return (
            <View key={rotulo} style={s.dayCol}>
              <Text
                variant="caption"
                numberOfLines={1}
                style={[
                  s.dayLabel,
                  {
                    color: hoje
                      ? accent.primary
                      : futuro
                        ? tokens.text.muted
                        : tokens.text.secondary,
                  },
                ]}
              >
                {rotulo}
              </Text>
              <View
                style={[
                  s.dayCircle,
                  {
                    width: circleSize,
                    height: circleSize,
                    borderRadius: circleSize / 2,
                    borderWidth: hoje && !feito ? 2 : 1,
                    borderColor: feito
                      ? tokens.semantic.sucesso.color
                      : hoje
                        ? accent.primary
                        : tokens.borders.subtle,
                    backgroundColor: feito
                      ? tokens.semantic.sucesso.color
                      : hoje
                        ? accent.soft
                        : tokens.surfaces.surface2,
                  },
                ]}
              >
                {feito ? (
                  <Ionicons name="checkmark" size={isCompact ? 14 : 16} color="#09090B" />
                ) : hoje ? (
                  <View style={[s.todayDot, { backgroundColor: accent.primary }]} />
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      {insight ? (
        <View style={s.insightBox}>
          <Ionicons name={ICONE_INSIGHT[insight.tom]} size={15} color={COR_INSIGHT[insight.tom]} style={s.insightIcon} />
          <Text variant="caption" style={[s.insightText, { color: COR_INSIGHT[insight.tom] }]}>
            {insight.texto}
          </Text>
        </View>
      ) : null}
    </SurfaceCard>
  );
}

const s = StyleSheet.create({
  card: {
    borderColor: tokens.borders.default,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  headerLabel: {
    flex: 1,
  },
  counterPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
  },
  counterPillDone: {
    backgroundColor: tokens.semantic.sucesso.soft,
    borderColor: tokens.semantic.sucesso.border,
  },
  progressTrack: {
    height: 5,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.surfaces.surface2,
    marginTop: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: tokens.radius.pill,
  },
  daysRow: {
    flexDirection: "row",
    marginTop: 14,
    gap: 4,
  },
  dayCol: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  dayLabel: {
    fontSize: 11,
  },
  dayCircle: {
    alignItems: "center",
    justifyContent: "center",
  },
  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  insightBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: tokens.spacing.sm,
    marginTop: 14,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.surfaces.surface2,
    borderWidth: 1,
    borderColor: tokens.borders.subtle,
  },
  insightIcon: {
    marginTop: 1,
  },
  insightText: {
    flex: 1,
    lineHeight: 17,
  },
});
