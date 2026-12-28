import React from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { LineChart } from "react-native-gifted-charts";
import { Text } from "../../../../../components/ui/text";
import {
  EvolucaoGrupoMuscular,
  HistoricoExercicioAnalise,
  ResumoSessaoCalculado,
} from "../../../../../domain/training-engine/types";
import { theme } from "../../../../../theme/theme";
import { MuscleHeatmapSvg } from "./components/muscle-heatmap-svg";
import { styles } from "./styles";
import { formatKg, GOAL_PRESETS, useStrengthOverview } from "./use-strength-overview";

interface StrengthOverviewProps {
  sessions: ResumoSessaoCalculado[];
  muscleGroups: EvolucaoGrupoMuscular[];
  exercises: HistoricoExercicioAnalise[];
}

export function StrengthOverview({
  sessions,
  muscleGroups,
  exercises,
}: StrengthOverviewProps) {
  const v = useStrengthOverview({ sessions, muscleGroups, exercises });

  if (exercises.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconRing}>
            <MaterialCommunityIcons name="dumbbell" size={28} color={theme.colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Seu Mapa de Força está quase pronto!</Text>
          <Text style={styles.emptySub}>
            Assim que você salvar os pesos e repetições do seu próximo treino, seu corpo vai se iluminar aqui com seus
            recordes e metas de carga.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.heroCard}>
        <LinearGradient colors={["rgba(255, 107, 0, 0.16)", "transparent"]} style={StyleSheet.absoluteFill} />

        <View style={styles.heroTopRow}>
          <Text style={styles.heroKicker} numberOfLines={1} adjustsFontSizeToFit>
            SUA FORÇA ACUMULADA
          </Text>
          <View style={styles.heroLevelPill}>
            <Ionicons name="trophy-outline" size={12} color="#00E676" />
            <Text style={styles.heroLevelText} numberOfLines={1}>
              {v.heroStats.levelLabel}
            </Text>
          </View>
        </View>

        <Text tabular style={styles.heroBigNumber} numberOfLines={1} adjustsFontSizeToFit>
          {v.heroStats.totalVolumeKg.toLocaleString("pt-BR")}
          <Text style={styles.heroBigUnit}> kg levantados</Text>
        </Text>

        <View style={styles.heroFunBox}>
          <Ionicons name={v.heroStats.funComparison.icon as any} size={18} color={theme.colors.primary} />
          <Text style={styles.heroFunText}>{v.heroStats.funComparison.text}</Text>
        </View>

        <View style={styles.heroMiniRow}>
          <View style={styles.heroMiniBox}>
            <Text tabular style={[styles.heroMiniVal, { color: "#00E676" }]} numberOfLines={1} adjustsFontSizeToFit>
              {v.heroStats.totalPrs}
            </Text>
            <Text style={styles.heroMiniLbl} numberOfLines={1} adjustsFontSizeToFit>
              RECORDES
            </Text>
          </View>
          <View style={styles.heroMiniBox}>
            <Text tabular style={styles.heroMiniVal} numberOfLines={1} adjustsFontSizeToFit>
              {v.heroStats.totalSeries}
            </Text>
            <Text style={styles.heroMiniLbl} numberOfLines={1} adjustsFontSizeToFit>
              SÉRIES FEITAS
            </Text>
          </View>
          <View style={styles.heroMiniBox}>
            <Text tabular style={[styles.heroMiniVal, { color: theme.colors.primary }]} numberOfLines={1} adjustsFontSizeToFit>
              {v.heroStats.totalSessions}
            </Text>
            <Text style={styles.heroMiniLbl} numberOfLines={1} adjustsFontSizeToFit>
              TREINOS
            </Text>
          </View>
        </View>
      </View>

      <MuscleHeatmapSvg
        side={v.bodySide}
        onChangeSide={v.setBodySide}
        selectedZone={v.selectedZone}
        onSelectZone={v.handleSelectZone}
        zones={v.zonesMap}
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {v.selectedZone === "all"
            ? "Seus Exercícios"
            : v.hasExactZoneMatches
              ? `Exercícios de ${v.zonesMap[v.selectedZone].label}`
              : `Sem registro em ${v.zonesMap[v.selectedZone].label}`}
        </Text>
        {v.selectedZone !== "all" ? (
          <TouchableOpacity
            style={styles.clearFilterBtn}
            onPress={() => v.setSelectedZone("all")}
            activeOpacity={0.8}
          >
            <Text style={styles.clearFilterText}>Ver todos</Text>
            <Ionicons name="close" size={12} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exerciseScroll}>
        {v.filteredExercises.map((ex) => {
          const active = v.activeExercise?.chaveNormalizada === ex.chaveNormalizada;
          return (
            <TouchableOpacity
              key={ex.chaveNormalizada}
              style={[styles.exercisePill, active && styles.exercisePillActive]}
              onPress={() => v.handleSelectExercise(ex.chaveNormalizada)}
              activeOpacity={0.8}
            >
              <Text style={[styles.exercisePillName, active && styles.exercisePillNameActive]} numberOfLines={1}>
                {ex.nome}
              </Text>
              <Text tabular style={[styles.exercisePillMeta, active && styles.exercisePillMetaActive]} numberOfLines={1}>
                Recorde {formatKg(ex.prCargaKg)} kg • {ex.totalSessoes}x
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {v.activeExercise ? (
        <>
          <View style={styles.exerciseCard}>
            <View style={styles.exHeaderRow}>
              <View style={styles.exHeaderLeft}>
                <Text style={styles.exGroupKicker} numberOfLines={1}>
                  {v.activeExercise.grupoMuscular.toUpperCase()}
                </Text>
                <Text style={styles.exNameBig} numberOfLines={2}>
                  {v.activeExercise.nome}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: `${v.activeStatus.color}1A`,
                    borderColor: `${v.activeStatus.color}55`,
                  },
                ]}
              >
                <Text style={[styles.statusBadgeText, { color: v.activeStatus.color }]} numberOfLines={1}>
                  {v.activeStatus.label}
                </Text>
              </View>
            </View>

            <View style={styles.recordRow}>
              <View style={styles.recordBox}>
                <View style={styles.recordTop}>
                  <Ionicons name="trophy" size={14} color="#FFD700" />
                  <Text style={styles.recordLbl} numberOfLines={1} adjustsFontSizeToFit>
                    SEU RECORDE
                  </Text>
                </View>
                <Text tabular style={[styles.recordVal, { color: "#FFD700" }]} numberOfLines={1} adjustsFontSizeToFit>
                  {formatKg(v.activeExercise.prCargaKg)} kg
                </Text>
                <Text tabular style={styles.recordSub} numberOfLines={1} adjustsFontSizeToFit>
                  Maior peso já feito
                </Text>
              </View>

              <View style={styles.recordBox}>
                <View style={styles.recordTop}>
                  <Ionicons name="time-outline" size={14} color={theme.colors.primary} />
                  <Text style={styles.recordLbl} numberOfLines={1} adjustsFontSizeToFit>
                    ÚLTIMO TREINO
                  </Text>
                </View>
                <Text tabular style={styles.recordVal} numberOfLines={1} adjustsFontSizeToFit>
                  {formatKg(v.activeExercise.ultimaCargaKg)} kg
                </Text>
                <Text tabular style={styles.recordSub} numberOfLines={1} adjustsFontSizeToFit>
                  Total: {formatKg(v.activeExercise.ultimoVolumeKg)} kg
                </Text>
              </View>
            </View>

            <View style={styles.chartSwitchRow}>
              <TouchableOpacity
                style={[
                  styles.chartSwitchBtn,
                  v.chartMode === "weight" && {
                    backgroundColor: "rgba(255, 107, 0, 0.16)",
                    borderColor: theme.colors.primary,
                  },
                ]}
                onPress={() => v.handleChangeChartMode("weight")}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.chartSwitchText,
                    v.chartMode === "weight" && { color: theme.colors.primary, fontWeight: "900" },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  Peso Máximo
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.chartSwitchBtn,
                  v.chartMode === "volume" && {
                    backgroundColor: "rgba(0, 230, 118, 0.14)",
                    borderColor: "#00E676",
                  },
                ]}
                onPress={() => v.handleChangeChartMode("volume")}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.chartSwitchText,
                    v.chartMode === "volume" && { color: "#00E676", fontWeight: "900" },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  Total Levantado
                </Text>
              </TouchableOpacity>
            </View>

            {v.focusedPoint ? (
              <View style={[styles.focusPill, { borderColor: `${v.chartColor}55` }]}>
                <Text tabular style={styles.focusDate} numberOfLines={1}>
                  {v.focusedPoint.label} • {v.focusedPoint.detail}
                </Text>
                <Text tabular style={[styles.focusVal, { color: v.chartColor }]} numberOfLines={1}>
                  {formatKg(v.focusedPoint.value)} kg
                </Text>
              </View>
            ) : null}

            {v.chartPoints.length >= 2 ? (
              <View style={styles.chartWrap}>
                <LineChart
                  key={`${v.activeExercise.chaveNormalizada}-${v.chartMode}-${v.chartPoints.length}`}
                  data={v.chartPoints}
                  width={v.chartWidth}
                  height={150}
                  spacing={v.chartSpacing}
                  initialSpacing={24}
                  endSpacing={26}
                  scrollToEnd={v.chartPoints.length > 5}
                  yAxisOffset={v.yAxisScale.offset}
                  maxValue={v.yAxisScale.maxRange}
                  thickness={3}
                  color={v.chartColor}
                  textColor="#FFFFFF"
                  textFontSize={10.5}
                  textShiftY={-10}
                  textShiftX={-4}
                  noOfSections={3}
                  rulesColor="rgba(255,255,255,0.06)"
                  rulesType="dashed"
                  hideYAxisText
                  yAxisThickness={0}
                  xAxisThickness={1}
                  xAxisColor="#252532"
                  xAxisLabelTextStyle={{ color: "#8E8E93", fontSize: 10, fontWeight: "700" }}
                  labelsExtraHeight={6}
                  dataPointsColor={v.chartColor}
                  dataPointsRadius={5}
                  focusEnabled
                  showStripOnFocus
                  stripColor={`${v.chartColor}38`}
                  focusedDataPointColor="#FFFFFF"
                  focusedDataPointRadius={6.5}
                  onFocus={(item: any) => v.setFocusedPoint(item)}
                  curved
                  areaChart
                  startFillColor={`${v.chartColor}44`}
                  endFillColor={`${v.chartColor}02`}
                />
              </View>
            ) : (
              <View style={styles.baselineBox}>
                <Ionicons name="trending-up" size={22} color={v.chartColor} />
                <Text style={styles.baselineTitle}>Primeira marca registrada!</Text>
                <Text style={styles.baselineSub}>
                  Faça esse exercício mais uma vez para ver sua curva de evolução subir aqui.
                </Text>
              </View>
            )}
          </View>

          {v.nextSessionCoach ? (
            <View style={styles.coachBox}>
              <View style={styles.coachTop}>
                <Ionicons name="trending-up" size={16} color="#00E676" />
                <Text style={styles.coachKicker}>META DO PRÓXIMO TREINO</Text>
              </View>
              <Text style={styles.coachTitle}>Quanto colocar em {v.activeExercise.nome}?</Text>
              <Text style={styles.coachSub}>
                Toque no seu foco e veja uma sugestão segura baseada no que você já conseguiu fazer:
              </Text>

              <View style={styles.goalRow}>
                {GOAL_PRESETS.map((goal) => {
                  const active = v.targetReps === goal.reps;
                  return (
                    <TouchableOpacity
                      key={goal.id}
                      style={[styles.goalChip, active && styles.goalChipActive]}
                      onPress={() => v.setTargetReps(goal.reps)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.goalChipMain, active && styles.goalChipMainActive]} numberOfLines={1} adjustsFontSizeToFit>
                        {goal.title}
                      </Text>
                      <Text style={[styles.goalChipSub, active && styles.goalChipSubActive]} numberOfLines={1} adjustsFontSizeToFit>
                        {goal.sub}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.answerBox}>
                <Text style={styles.answerHeadline}>{v.nextSessionCoach.headline}</Text>
                <Text style={styles.answerBody}>{v.nextSessionCoach.body}</Text>

                {v.nextSessionCoach.safetyTip ? (
                  <View style={styles.safetyTipBox}>
                    <Ionicons name="shield-checkmark" size={15} color="#FDE047" />
                    <Text style={styles.safetyTipText}>{v.nextSessionCoach.safetyTip}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}