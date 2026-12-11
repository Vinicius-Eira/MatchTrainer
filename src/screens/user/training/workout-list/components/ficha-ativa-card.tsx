import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Text } from "../../../../../components/ui/text";
import { iosShadow } from "../../../../../theme/shadows";
import { MATCH_COLORS } from "../styles";
import type { MappedWeek } from "../use-workout-list";

interface FichaAtivaCardProps {
  programName: string;
  visualizandoProgramaAntigo: boolean;
  semanaAtualObj: MappedWeek | null;
  semanasCount: number;
  totalTreinos: number;
  treinosConcluidosGeral: number;
  onAbrirFicha: () => void;
}

export function FichaAtivaCard({
  programName,
  visualizandoProgramaAntigo,
  semanaAtualObj,
  semanasCount,
  totalTreinos,
  treinosConcluidosGeral,
  onAbrirFicha,
}: FichaAtivaCardProps) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onAbrirFicha} style={cs.card}>
      <View style={cs.headerRow}>
        <View style={cs.headerLeft}>
          <View style={cs.iconBox}>
            <MaterialCommunityIcons name="clipboard-text-outline" size={22} color={MATCH_COLORS.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
            <Text style={cs.kicker} numberOfLines={1}>
              {visualizandoProgramaAntigo ? "FICHA ANTERIOR" : "FICHA ATIVA"}
            </Text>
            <Text style={cs.title} numberOfLines={2}>
              {programName || "Treino Personalizado"}
            </Text>
          </View>
        </View>
        <Feather name="chevron-right" size={22} color={MATCH_COLORS.primary} />
      </View>

      {semanaAtualObj ? (
        <View style={cs.datePill}>
          <Ionicons name="calendar-outline" size={14} color={MATCH_COLORS.primary} />
          <Text style={cs.dateText} numberOfLines={2}>
            {semanasCount > 1
              ? `Atual: ${semanaAtualObj.nome} • ${semanaAtualObj.date_range_formatted || ""}`
              : semanaAtualObj.date_range_formatted || "Datas não definidas"}
          </Text>
        </View>
      ) : null}

      <View style={cs.badgesRow}>
        <View style={cs.badgeOrange}>
          <Ionicons name="layers-outline" size={12} color={MATCH_COLORS.primary} />
          <Text style={cs.badgeOrangeText}>
            {semanasCount} {semanasCount === 1 ? "SEMANA" : "SEMANAS"}
          </Text>
        </View>
        <View style={cs.badgeNeutral}>
          <Ionicons name="barbell-outline" size={12} color="#AAA" />
          <Text style={cs.badgeNeutralText}>
            {totalTreinos} {totalTreinos === 1 ? "TREINO" : "TREINOS"}
          </Text>
        </View>
        <View style={cs.badgeGreen}>
          <Ionicons name="checkmark-done" size={12} color={MATCH_COLORS.success} />
          <Text style={cs.badgeGreenText}>
            {treinosConcluidosGeral}/{totalTreinos} FEITOS
          </Text>
        </View>
      </View>

      <View style={cs.ctaBar}>
        <Text style={cs.ctaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          Abrir Ficha de Treino
        </Text>
        <Feather name="arrow-right" size={15} color={MATCH_COLORS.primary} />
      </View>
    </TouchableOpacity>
  );
}

const cs = StyleSheet.create({
  card: {
    backgroundColor: "#121214",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.2,
    borderColor: "rgba(255, 107, 0, 0.55)",
    ...iosShadow({ color: "#FF6B00", opacity: 0.25, radius: 12, offsetY: 4 }),
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0, paddingRight: 10 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.45)",
  },
  kicker: {
    color: MATCH_COLORS.primary,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  title: { color: "#FFF", fontSize: 17, fontWeight: "900", letterSpacing: 0.3 },
  datePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1A1D",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    alignSelf: "flex-start",
    maxWidth: "100%",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  dateText: { color: "#E4E4E7", fontSize: 12.5, marginLeft: 7, fontWeight: "700", flexShrink: 1 },
  badgesRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 16 },
  badgeOrange: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 107, 0, 0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
  },
  badgeOrangeText: { color: MATCH_COLORS.primary, fontSize: 11, fontWeight: "800", marginLeft: 5 },
  badgeNeutral: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  badgeNeutralText: { color: "#CCC", fontSize: 11, fontWeight: "800", marginLeft: 5 },
  badgeGreen: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 230, 118, 0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "rgba(0, 230, 118, 0.25)",
  },
  badgeGreenText: { color: MATCH_COLORS.success, fontSize: 11, fontWeight: "800", marginLeft: 5 },
  ctaBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    borderWidth: 1,
    borderColor: MATCH_COLORS.primary,
    gap: 6,
    overflow: "hidden",
  },
  ctaText: {
    color: MATCH_COLORS.primary,
    fontSize: 13,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    flexShrink: 1,
  },
});
