import React from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../../components/ui/botao";
import { Text } from "../../../../../components/ui/text";
import { MATCH_COLORS } from "../styles";
import type { MappedWeek } from "../use-workout-list";

interface WeekDetailViewProps {
  semanas: MappedWeek[];
  activeWeek: MappedWeek;
  selectedWeekId: string;
  currentAutoWeekId: string | null;
  isAutonomo: boolean;
  onSelectWeek: (id: string) => void;
  onOpenWorkout: (treinoId: string) => void;
}

export function WeekDetailView({
  semanas,
  activeWeek,
  selectedWeekId,
  currentAutoWeekId,
  isAutonomo,
  onSelectWeek,
  onOpenWorkout,
}: WeekDetailViewProps) {
  return (
    <View>
      {semanas.length > 1 ? (
        <View style={{ marginBottom: 18 }}>
          <Text style={ws.filterLabel}>Filtrar por Semana</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
            {semanas.map((semana) => {
              const isSelected = semana.id === selectedWeekId;
              const isWeekDone = semana.qtd_treinos > 0 && semana.qtd_concluidos === semana.qtd_treinos;
              const isCurrentAuto = semana.id === currentAutoWeekId;

              return (
                <TouchableOpacity
                  key={semana.id}
                  onPress={() => onSelectWeek(semana.id)}
                  activeOpacity={0.8}
                  style={[
                    ws.weekChip,
                    isSelected && ws.weekChipActive,
                    !isSelected && isWeekDone && ws.weekChipDone,
                  ]}
                >
                  {isWeekDone ? (
                    <Ionicons name="checkmark-circle" size={15} color={MATCH_COLORS.success} />
                  ) : isCurrentAuto ? (
                    <View style={ws.autoDot} />
                  ) : null}
                  <Text style={[ws.weekChipText, isSelected && ws.weekChipTextActive]}>
                    {semana.nome}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <View style={ws.weekSummaryCard}>
        <View style={ws.weekSummaryHeader}>
          <View style={ws.weekIconBox}>
            <Ionicons name="calendar" size={20} color={MATCH_COLORS.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={ws.weekSummaryTitle} numberOfLines={1} adjustsFontSizeToFit>
              {activeWeek.nome}
            </Text>
            <Text style={ws.weekSummaryDate} numberOfLines={2}>
              {activeWeek.date_range_formatted || "Datas não definidas"}
            </Text>
          </View>
        </View>
        <View style={ws.weekSummaryFooter}>
          <Ionicons name="checkmark-done-circle" size={16} color={MATCH_COLORS.success} />
          <Text style={ws.weekSummaryFooterText}>
            {activeWeek.qtd_concluidos} de {activeWeek.qtd_treinos} treinos concluídos nesta semana
          </Text>
        </View>
      </View>

      {activeWeek.general_notes ? (
        <View style={ws.notesCard}>
          <View style={ws.notesHeader}>
            <Ionicons name="chatbubbles" size={18} color={MATCH_COLORS.primary} style={{ marginRight: 8 }} />
            <Text style={ws.notesTitle}>
              {isAutonomo ? "Anotações da Semana" : "Orientações do Personal"}
            </Text>
          </View>
          <Text style={ws.notesBody}>{activeWeek.general_notes}</Text>
        </View>
      ) : null}

      {(activeWeek?.dias || []).map((treino) => {
        const isCompleted = treino.is_completed;
        return (
          <View key={treino.id} style={[ws.dayCard, isCompleted && ws.dayCardDone]}>
            <View style={ws.dayTopRow}>
              <View style={ws.dayBadge}>
                <Text style={ws.dayBadgeText}>{treino.dia_semana}</Text>
              </View>
              {isCompleted ? (
                <View style={ws.doneBadge}>
                  <Ionicons name="checkmark-done" size={14} color={MATCH_COLORS.success} />
                  <Text style={ws.doneBadgeText}>FEITO</Text>
                </View>
              ) : null}
            </View>

            <Text style={ws.dayTitle}>{treino.nome}</Text>
            <Text style={ws.dayObjective}>{treino.objetivo}</Text>

            <View style={ws.dayMetaRow}>
              <View style={ws.dayMetaItem}>
                <Ionicons name="barbell" size={16} color={MATCH_COLORS.textDim} />
                <Text style={ws.dayMetaText}>{treino.qtd_exercicios} exercícios</Text>
              </View>
              <View style={ws.dayMetaItem}>
                <Ionicons name="time" size={16} color={MATCH_COLORS.textDim} />
                <Text style={ws.dayMetaText}>{treino.duracao_estimada}</Text>
              </View>
            </View>

            <Botao
              title={isCompleted ? "Refazer Treino" : "Iniciar Treino"}
              variant={isCompleted ? "secondary" : "primary"}
              onPress={() => onOpenWorkout(treino.id)}
            />
          </View>
        );
      })}
    </View>
  );
}

const ws = StyleSheet.create({
  filterLabel: {
    color: "#8E8E9E",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  weekChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#121216",
    borderWidth: 1.2,
    borderColor: "#242430",
    gap: 6,
  },
  weekChipActive: { backgroundColor: "rgba(255, 107, 0, 0.16)", borderColor: MATCH_COLORS.primary },
  weekChipDone: { borderColor: "rgba(0, 230, 118, 0.35)" },
  autoDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: MATCH_COLORS.primary },
  weekChipText: { color: "#D4D4D8", fontSize: 13, fontWeight: "700" },
  weekChipTextActive: { color: MATCH_COLORS.primary, fontWeight: "900" },
  weekSummaryCard: {
    backgroundColor: "#121214",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
  },
  weekSummaryHeader: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  weekIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  weekSummaryTitle: { color: "#FFF", fontSize: 18, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.5 },
  weekSummaryDate: { color: "#A1A1AA", fontSize: 12.5, fontWeight: "600", marginTop: 2 },
  weekSummaryFooter: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  weekSummaryFooterText: { color: "#CCC", fontSize: 12.5, marginLeft: 6, fontWeight: "600", flex: 1, minWidth: 0 },
  notesCard: {
    backgroundColor: "#121214",
    padding: 18,
    borderRadius: 16,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: "#2A2A2D",
  },
  notesHeader: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  notesTitle: { color: MATCH_COLORS.primary, fontSize: 12, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1 },
  notesBody: { color: "#DDD", fontSize: 14, lineHeight: 22, fontWeight: "500" },
  dayCard: {
    backgroundColor: "#0D0D0F",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  dayCardDone: { borderColor: "rgba(0, 230, 118, 0.4)" },
  dayTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  dayBadge: { backgroundColor: "#1A1A1D", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  dayBadgeText: { color: MATCH_COLORS.primary, fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1 },
  doneBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 230, 118, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(0, 230, 118, 0.3)",
  },
  doneBadgeText: { color: MATCH_COLORS.success, fontSize: 10, fontWeight: "900", marginLeft: 4, letterSpacing: 0.5 },
  dayTitle: { color: "#FFF", fontSize: 22, fontWeight: "900", marginBottom: 4, letterSpacing: 0.5 },
  dayObjective: { color: "#888", fontSize: 14, marginBottom: 18, fontWeight: "600" },
  dayMetaRow: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginBottom: 20 },
  dayMetaItem: { flexDirection: "row", alignItems: "center" },
  dayMetaText: { color: "#CCC", fontSize: 12, marginLeft: 6, fontWeight: "700" },
});
