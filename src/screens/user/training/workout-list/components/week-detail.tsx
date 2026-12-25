import React from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Botao } from "../../../../../components/ui/botao";
import { Text } from "../../../../../components/ui/text";
import { MATCH_COLORS } from "../styles";
import type { MappedWeek } from "../use-workout-list";
import { ws } from "./week-detail-styles";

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
  const weekPct =
    activeWeek.qtd_treinos > 0
      ? Math.min(100, Math.round((activeWeek.qtd_concluidos / activeWeek.qtd_treinos) * 100))
      : 0;
  const weekComplete = activeWeek.qtd_treinos > 0 && activeWeek.qtd_concluidos === activeWeek.qtd_treinos;

  return (
    <View>
      {semanas.length > 1 ? (
        <View style={ws.filterSection}>
          <Text style={ws.filterLabel}>Filtrar por Semana</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ws.filterScrollContent}>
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
                    <Ionicons name="checkmark-circle" size={15} color="#22C55E" />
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
            <Ionicons name="calendar-outline" size={20} color={MATCH_COLORS.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={ws.weekSummaryTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
              {activeWeek.nome}
            </Text>
            <Text style={ws.weekSummaryDate} numberOfLines={2}>
              {activeWeek.date_range_formatted || "Datas não definidas"}
            </Text>
          </View>
        </View>

        <View style={ws.weekProgressTrack}>
          <View
            style={[
              ws.weekProgressFill,
              {
                width: `${weekPct}%`,
                backgroundColor: weekComplete ? "#22C55E" : MATCH_COLORS.primary,
              },
            ]}
          />
        </View>

        <View style={ws.weekSummaryFooter}>
          <View style={ws.weekSummaryFooterLeft}>
            <Ionicons
              name={weekComplete ? "checkmark-done-circle" : "fitness-outline"}
              size={16}
              color={weekComplete ? "#22C55E" : MATCH_COLORS.primary}
            />
            <Text style={ws.weekSummaryFooterText} numberOfLines={1}>
              {activeWeek.qtd_concluidos} de {activeWeek.qtd_treinos} treinos concluídos
            </Text>
          </View>
          <Text style={[ws.weekSummaryPct, weekComplete && { color: "#22C55E" }]}>{weekPct}%</Text>
        </View>
      </View>

      {activeWeek.general_notes ? (
        <View style={ws.notesCard}>
          <View style={ws.notesHeader}>
            <View style={ws.notesHeaderLeft}>
              <View style={ws.notesIconBox}>
                <Ionicons name="chatbox-ellipses-outline" size={16} color="#22C55E" />
              </View>
              <Text style={ws.notesTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {isAutonomo ? "Anotações da Semana" : "Orientações do Personal"}
              </Text>
            </View>
            {!isAutonomo ? (
              <View style={ws.notesHintPill}>
                <Text style={ws.notesHintText}>Leia antes</Text>
              </View>
            ) : null}
          </View>
          <Text style={ws.notesBody}>{activeWeek.general_notes}</Text>
        </View>
      ) : null}

      {(activeWeek?.dias || []).map((treino) => {
        const isCompleted = treino.is_completed;
        const isNext = treino.is_next;
        const gruposVisiveis = (treino.grupos_musculares || []).slice(0, 3);
        const gruposExtras = Math.max(0, (treino.grupos_musculares || []).length - 3);

        return (
          <View
            key={treino.id}
            style={[
              ws.dayCard,
              isCompleted && ws.dayCardDone,
              !isCompleted && isNext && ws.dayCardNext,
            ]}
          >
            <View style={ws.dayTopRow}>
              <View style={ws.dayBadge}>
                <Text style={ws.dayBadgeText}>{treino.dia_semana}</Text>
              </View>

              {isCompleted ? (
                <View style={ws.doneBadge}>
                  <Ionicons name="checkmark-done" size={13} color="#22C55E" />
                  <Text style={ws.doneBadgeText} numberOfLines={1}>
                    {treino.ultima_execucao_texto || "Feito"}
                  </Text>
                </View>
              ) : isNext ? (
                <View style={ws.nextBadge}>
                  <View style={ws.nextDot} />
                  <Text style={ws.nextBadgeText}>Próximo</Text>
                </View>
              ) : null}
            </View>

            <Text style={ws.dayTitle} numberOfLines={2}>
              {treino.nome}
            </Text>
            <Text style={ws.dayObjective} numberOfLines={1}>
              {treino.objetivo}
            </Text>

            {gruposVisiveis.length > 0 ? (
              <View style={ws.musclesRow}>
                {gruposVisiveis.map((grupo) => (
                  <View key={grupo} style={ws.muscleChip}>
                    <View
                      style={[
                        ws.muscleChipDot,
                        isCompleted && { backgroundColor: "#22C55E" },
                      ]}
                    />
                    <Text style={ws.muscleChipText} numberOfLines={1}>
                      {grupo}
                    </Text>
                  </View>
                ))}
                {gruposExtras > 0 ? (
                  <View style={ws.muscleChip}>
                    <Text style={ws.muscleChipText}>+{gruposExtras}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={ws.dayMetricsStrip}>
              <View style={ws.dayMetricCell}>
                <Ionicons name="barbell-outline" size={14} color={MATCH_COLORS.primary} />
                <Text style={ws.dayMetaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {treino.qtd_exercicios} exerc.
                </Text>
              </View>

              <View style={ws.dayMetricDivider} />

              <View style={ws.dayMetricCell}>
                <MaterialCommunityIcons name="layers-triple-outline" size={14} color={MATCH_COLORS.primary} />
                <Text style={ws.dayMetaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {treino.qtd_series} séries
                </Text>
              </View>

              <View style={ws.dayMetricDivider} />

              <View style={ws.dayMetricCell}>
                <Ionicons name="time-outline" size={14} color={MATCH_COLORS.primary} />
                <Text style={ws.dayMetaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {treino.duracao_estimada}
                </Text>
              </View>
            </View>

            <View style={ws.cardStatusLineTrack}>
              <View
                style={[
                  ws.cardStatusLineFill,
                  {
                    width: isCompleted ? "100%" : isNext ? "22%" : "0%",
                    backgroundColor: isCompleted ? "#22C55E" : MATCH_COLORS.primary,
                  },
                ]}
              />
            </View>

            <Botao
              title={isCompleted ? "Refazer Treino" : "Iniciar Treino"}
              variant={isCompleted ? "secondary" : "primary"}
              iconRight={
                <Ionicons
                  name={isCompleted ? "refresh-outline" : "arrow-forward"}
                  size={16}
                  color={isCompleted ? "#E4E4E7" : MATCH_COLORS.primary}
                />
              }
              onPress={() => onOpenWorkout(treino.id)}
            />
          </View>
        );
      })}
    </View>
  );
}
