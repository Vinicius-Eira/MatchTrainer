import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ExerciseMediaPlayer } from "../../../../../components/exercise/exercise-media-player";
import { Text } from "../../../../../components/ui/text";
import { styles } from "../styles";

export interface ExercicioOverview {
  id: string | number;
  nome: string;
  grupo_muscular?: string;
  tecnica?: string;
  imagem_url?: string | null;
  thumbnail_url?: string | null;
  series: number;
  reps_alvo: string | number;
  carga_alvo?: string;
  series_historico?: { numero: number; carga: string; isMax: boolean }[];
  descanso: number;
  observacao?: string | null;
}

interface ExerciseOverviewCardProps {
  ex: ExercicioOverview;
}

function ExerciseOverviewCardBase({ ex }: ExerciseOverviewCardProps) {
  const temTecnicaEspecial = Boolean(ex.tecnica) && ex.tecnica !== "Normal";
  const historico = ex.series_historico || [];

  return (
    <View style={styles.exercicioCard}>
      <View style={styles.exercicioRow}>
        <View style={styles.videoContainer}>
          <ExerciseMediaPlayer url={ex.imagem_url} thumbnailUrl={ex.thumbnail_url} mode="thumbnail" />
        </View>

        <View style={styles.exercicioMainInfo}>
          <View>
            <Text style={styles.exercicioNome} numberOfLines={2}>{ex.nome}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 3 }}>
              {ex.grupo_muscular ? (
                <Text style={[styles.grupoMuscularText, { marginTop: 0 }]}>{ex.grupo_muscular}</Text>
              ) : null}

              {temTecnicaEspecial ? (
                <Text style={{ color: "#FF6B00", fontSize: 10.5, fontWeight: "900", textTransform: "uppercase" }}>
                  • {ex.tecnica}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.premiumMetricsBlock}>
            <View style={styles.premiumMetricRow}>
              <Text style={styles.premiumMetricLabel} numberOfLines={1}>
                Séries / Reps
              </Text>
              <Text style={styles.premiumMetricValue} numberOfLines={1} adjustsFontSizeToFit>
                {ex.series} <Text style={styles.metricSubText}>×</Text> {ex.reps_alvo}
              </Text>
            </View>

            <View style={styles.premiumMetricRowHighlight}>
              <Text style={styles.premiumMetricLabelDestaque} numberOfLines={1}>
                Carga Alvo
              </Text>
              <Text style={styles.premiumMetricValueDestaque} numberOfLines={1} adjustsFontSizeToFit>
                {ex.carga_alvo || "--"}
              </Text>
            </View>

            <View style={styles.premiumMetricRow}>
              <Text style={styles.premiumMetricLabel} numberOfLines={1}>
                Descanso
              </Text>
              <Text style={styles.premiumMetricValue} numberOfLines={1} adjustsFontSizeToFit>
                {ex.descanso} <Text style={styles.metricSubText}>s</Text>
              </Text>
            </View>
          </View>
        </View>
      </View>

      {historico.length > 0 ? (
        <View style={styles.seriesHistoryBox}>
          <Text style={styles.seriesHistoryLabel}>ÚLTIMAS CARGAS POR SÉRIE:</Text>
          <View style={styles.seriesPillsRow}>
            {historico.map((s, idx) => (
              <View key={idx} style={[styles.serieChip, s.isMax && styles.serieChipMax]}>
                <Text style={styles.serieChipNumber}>S{s.numero}:</Text>
                <Text style={[styles.serieChipValue, s.isMax && { color: "#FF6B00" }]}>
                  {s.carga} kg
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {ex.observacao ? (
        <View style={styles.trainerNoteBox}>
          <View style={styles.trainerNoteIcon}>
            <Ionicons name="chatbubble-ellipses" size={16} color="#FF6B00" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.trainerNoteTitle}>Observação do Personal</Text>
            <Text style={styles.trainerNoteText}>{ex.observacao}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export const ExerciseOverviewCard = React.memo(ExerciseOverviewCardBase);
