import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ExerciseMediaPlayer } from "../../../../../components/exercise/exercise-media-player";
import { Text, TextInput } from "../../../../../components/ui/text";
import { styles } from "../styles";
import { valorSeguroInput } from "../use-workout-session";

interface ExerciseSessionCardProps {
  ex: any;
  index: number;
  isExpanded: boolean;
  isVideoActive: boolean;
  isVideoPaused: boolean;
  volumeKg: number;
  jaAplicouSugestao: boolean;
  onToggleExpand: (index: number) => void;
  onOpenFullscreen: (url: string) => void;
  onInputFocus: () => void;
  onInputBlur: () => void;
  onUpdateSerie: (exIndex: number, sIndex: number, campo: "reps_feitas" | "carga_feita", valor: string) => void;
  onApplySuggestion: (exIndex: number) => void;
  onUpdateObs: (exIndex: number, valor: string) => void;
  onToggleSerieDone: (exIndex: number, sIndex: number) => void;
  onOpenPain: (exId: string, exNome: string) => void;
}

export const ExerciseSessionCard = React.memo(function ExerciseSessionCard({
  ex,
  index,
  isExpanded,
  isVideoActive,
  isVideoPaused,
  volumeKg,
  jaAplicouSugestao,
  onToggleExpand,
  onOpenFullscreen,
  onInputFocus,
  onInputBlur,
  onUpdateSerie,
  onApplySuggestion,
  onUpdateObs,
  onToggleSerieDone,
  onOpenPain,
}: ExerciseSessionCardProps) {
  const series = Array.isArray(ex?.series) ? ex.series.filter(Boolean) : [];
  const safeVolumeKg = Number.isFinite(volumeKg) && volumeKg > 0 ? volumeKg : 0;
  const isCompleted = series.length > 0 && series.every((s: any) => s.concluida);
  const temTecnicaEspecial = ex?.tecnica && ex.tecnica !== "Normal";
  const analise = ex?.historicoAnalise;
  const sugestao = analise?.sugestaoProximaSessao;

  return (
    <View
      style={[
        styles.cardContainer,
        isExpanded && styles.cardContainerExpanded,
        isCompleted && !isExpanded && styles.cardContainerCompleted,
      ]}
    >
      <TouchableOpacity style={styles.cardHeader} activeOpacity={0.75} onPress={() => onToggleExpand(index)}>
        <View style={styles.thumbnailContainer}>
          <ExerciseMediaPlayer url={ex.imagem_url} thumbnailUrl={ex.thumbnail_url} mode="thumbnail" />
        </View>

        <View style={styles.cardInfo}>
          <Text
            style={[
              styles.cardTitle,
              isCompleted && !isExpanded && { textDecorationLine: "line-through", color: "#888" },
            ]}
            numberOfLines={1}
          >
            {ex.nome}
          </Text>
          <Text style={styles.cardSubtitle} numberOfLines={1}>
            {series.length} séries • {ex.grupo_muscular || "Geral"}
            {safeVolumeKg > 0 ? ` • ${safeVolumeKg.toLocaleString("pt-BR")} kg` : ""}
            {temTecnicaEspecial ? (
              <Text style={{ color: "#FF6B00", fontWeight: "bold" }}> • {ex.tecnica}</Text>
            ) : null}
          </Text>
        </View>

        <View style={styles.cardIconBox}>
          {isCompleted && !isExpanded ? (
            <Ionicons name="checkmark-circle" size={26} color="#00E676" />
          ) : (
            <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={22} color="#8E8E93" />
          )}
        </View>
      </TouchableOpacity>

      {isExpanded ? (
        <View style={styles.cardBody}>
          <View style={styles.divider} />

          {ex.imagem_url ? (
            <View style={styles.expandedMediaContainer}>
              <ExerciseMediaPlayer
                url={ex.imagem_url}
                thumbnailUrl={ex.thumbnail_url}
                mode="expanded"
                isVideoActive={isVideoActive}
                isVideoPaused={isVideoPaused}
                onPressExpand={() => onOpenFullscreen(ex.imagem_url)}
              />
            </View>
          ) : null}

          {ex.observacao_personal ? (
            <View style={styles.obsPersonalBox}>
              <Ionicons name="chatbubble-ellipses" size={15} color="#FF6B00" style={{ marginTop: 2 }} />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.obsPersonalLabel}>Orientação do Personal</Text>
                <Text style={styles.obsPersonalText}>{ex.observacao_personal}</Text>
              </View>
            </View>
          ) : null}

          <View style={styles.smartLoadCard}>
            <View style={styles.smartLoadTopRow}>
              <View style={styles.smartLoadKickerRow}>
                <Text style={styles.smartLoadKicker}>INTELIGÊNCIA DE CARGA</Text>
              </View>
              <View style={styles.smartBadgesRow}>
                {analise?.prCargaKg > 0 ? (
                  <View style={styles.smartPrPill}>
                    <Text style={styles.smartPrText}>PR {analise.prCargaKg} kg</Text>
                  </View>
                ) : null}
                <View style={styles.smartVolPill}>
                  <Text style={styles.smartVolText}>Vol {safeVolumeKg.toLocaleString("pt-BR")} kg</Text>
                </View>
              </View>
            </View>

            {sugestao?.disponivel ? (
              <View style={styles.smartLoadBody}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.smartLoadTitle} numberOfLines={2}>
                    {sugestao.tituloCurto}
                  </Text>
                  <Text style={styles.smartLoadSub} numberOfLines={2}>
                    {sugestao.explicacao}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.btnAplicarSugestao, jaAplicouSugestao && styles.btnAplicarSugestaoAplicado]}
                  onPress={() => onApplySuggestion(index)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={jaAplicouSugestao ? "checkmark" : "trending-up"}
                    size={13}
                    color={jaAplicouSugestao ? "#00E676" : "#FF6B00"}
                  />
                  <Text
                    style={[styles.btnAplicarText, { flexShrink: 1 }, jaAplicouSugestao && { color: "#00E676" }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {jaAplicouSugestao ? "Aplicado" : "Aplicar"}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.smartLoadSub}>
                Registre carga e repetições exatas hoje para liberar sugestões automáticas na próxima sessão.
              </Text>
            )}
          </View>

          <View style={styles.seriesHeaderTitles}>
            <Text style={styles.seriesHeaderNum}>#</Text>
            <Text style={styles.seriesHeaderTempo}>DESC.</Text>
            <Text style={styles.seriesHeaderInput}>REPS</Text>
            <Text style={styles.seriesHeaderInput}>CARGA (KG)</Text>
            <Text style={styles.seriesHeaderCheck}>OK</Text>
          </View>

          {series.map((serie: any, sIndex: number) => {
            const isAtiva = !serie.concluida && (sIndex === 0 || Boolean(series[sIndex - 1]?.concluida));
            return (
              <View
                key={serie.id}
                style={[
                  styles.serieRow,
                  serie.concluida && styles.serieRowConcluido,
                  isAtiva && styles.serieRowAtiva,
                ]}
              >
                <View style={styles.serieColNumber}>
                  <Text style={[styles.serieNumberText, serie.concluida && { color: "#00E676" }]}>
                    {serie.numero}
                  </Text>
                </View>

                <View style={styles.serieColTempo}>
                  <Text style={[styles.serieTempoText, serie.concluida && styles.textDimmed]}>
                    {serie.tempo_alvo}
                  </Text>
                  <Text style={styles.serieAlvoMini} numberOfLines={1}>
                    {serie.reps_alvo}
                  </Text>
                </View>

                <View style={styles.serieColInput}>
                  <TextInput
                    style={[styles.inputSerie, serie.concluida && styles.inputSerieConcluida]}
                    keyboardType="number-pad"
                    keyboardAppearance="dark"
                    value={valorSeguroInput(serie.reps_feitas)}
                    onFocus={onInputFocus}
                    onBlur={onInputBlur}
                    onChangeText={(val) => onUpdateSerie(index, sIndex, "reps_feitas", val)}
                    editable={!serie.concluida}
                    placeholder="reps"
                    placeholderTextColor="#4B4B58"
                    maxLength={4}
                  />
                </View>

                <View style={styles.serieColInput}>
                  <TextInput
                    style={[styles.inputSerie, serie.concluida && styles.inputSerieConcluida]}
                    keyboardType="decimal-pad"
                    keyboardAppearance="dark"
                    value={valorSeguroInput(serie.carga_feita)}
                    onFocus={onInputFocus}
                    onBlur={onInputBlur}
                    onChangeText={(val) => onUpdateSerie(index, sIndex, "carga_feita", val)}
                    editable={!serie.concluida}
                    placeholder="kg"
                    placeholderTextColor="#4B4B58"
                    maxLength={6}
                  />
                </View>

                <View style={styles.serieColCheck}>
                  <TouchableOpacity
                    style={[
                      styles.btnCheckSerie,
                      serie.concluida
                        ? styles.btnCheckSerieConcluido
                        : isAtiva
                          ? styles.btnCheckSerieAtivo
                          : styles.btnCheckSerieInativo,
                    ]}
                    onPress={() => onToggleSerieDone(index, sIndex)}
                    activeOpacity={0.78}
                  >
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={serie.concluida ? "#000" : isAtiva ? "#FFF" : "#71717A"}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}

          <View style={styles.divider} />

          <View style={styles.alunoAcoesContainer}>
            <Text style={styles.alunoAcoesTitle}>Detalhes da Execução (Opcional)</Text>
            <TextInput
              style={styles.alunoObsInput}
              placeholder="Deixe um comentário sobre esse exercício..."
              placeholderTextColor="#555"
              keyboardAppearance="dark"
              value={valorSeguroInput(ex.observacao_aluno)}
              onFocus={onInputFocus}
              onBlur={onInputBlur}
              onChangeText={(val) => onUpdateObs(index, val)}
              multiline
            />

            <TouchableOpacity
              style={styles.btnRelatarDor}
              onPress={() => onOpenPain(ex.id, ex.nome)}
              activeOpacity={0.75}
            >
              <View style={styles.btnRelatarDorIconBox}>
                <Ionicons name="warning" size={15} color="#EF4444" />
              </View>
              <Text style={styles.btnRelatarDorText}>
                {ex.relato_dor ? "Desconforto Registrado neste Exercício" : "Relatar Dor ou Desconforto"}
              </Text>
              <Ionicons name="chevron-forward" size={17} color="rgba(239, 68, 68, 0.6)" />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </View>
  );
});
