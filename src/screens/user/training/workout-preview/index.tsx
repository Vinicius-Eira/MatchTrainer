import React from "react";
import { View, ScrollView, TouchableOpacity, ActivityIndicator, SafeAreaView, RefreshControl, Image } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isNativeVideoUrl } from "../../../../components/exercise/exercise-media-player";
import { YouTubeThumbnail } from "../../../../components/exercise/youtube-thumbnail";
import { Text } from "../../../../components/ui/text";
import { BACK_BUTTON_HIT_SLOP, BACK_BUTTON_SIZE, BACK_ICON_SIZE } from "../../../../utils/responsive";
import { isYouTubeUrl } from "../../../../utils/youtube";
import { styles } from "./styles";
import { useWorkoutPreview } from "./use-workout-preview";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";

export function WorkoutPreview({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { loading, refreshing, onRefresh, treino, exercicios, iniciarTreino, voltar, feedbackModal } = useWorkoutPreview(navigation, route);

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.center]}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#FF6B00" />
      </View>
    );
  }

  if (!treino) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <TouchableOpacity style={styles.btnVoltar} onPress={voltar} hitSlop={BACK_BUTTON_HIT_SLOP}>
          <Ionicons name="chevron-back" size={BACK_ICON_SIZE} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
          VISÃO GERAL
        </Text>
        <View style={{ width: BACK_BUTTON_SIZE }} />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 14) + 96 },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}
      >
        
        <View style={styles.heroSection}>
          <View style={styles.badgeTreinoHoje}>
            <FontAwesome5 name="fire-alt" size={12} color="#FF6B00" />
            <Text style={styles.badgeTreinoHojeText}>PREPARAÇÃO</Text>
          </View>
          
          <Text style={styles.treinoTitle}>{treino.nome}</Text>
          
          <View style={styles.treinoObjetivoBox}>
            <MaterialCommunityIcons name="target" size={18} color="#FF6B00" />
            <Text style={styles.treinoObjetivo}>{treino.objetivo}</Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 107, 0, 0.1)', padding: 14, borderRadius: 12, marginTop: 8, width: '100%', borderWidth: 1, borderColor: 'rgba(255, 107, 0, 0.3)' }}>
            <Ionicons name="analytics-outline" size={20} color="#FF6B00" style={{ marginRight: 10 }} />
            <Text style={{ color: '#FFF', fontSize: 13, flex: 1, lineHeight: 18 }}>{treino.mensagem_hype}</Text>
          </View>

          {treino.observacao_geral && (
            <View style={styles.obsGeralBox}>
              <Text style={styles.obsGeralText}>{treino.observacao_geral}</Text>
            </View>
          )}
          
          <View style={styles.macroStatsContainer}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.08)", "transparent"]} style={styles.macroStatsGradient} />
            <View style={styles.macroStat}>
              <Text style={styles.macroStatValue} numberOfLines={1} adjustsFontSizeToFit>
                {exercicios.length}
              </Text>
              <Text style={styles.macroStatLabel} numberOfLines={1} adjustsFontSizeToFit>
                Exercícios
              </Text>
            </View>
            <View style={styles.macroStatDivider} />
            <View style={styles.macroStat}>
              <Text style={styles.macroStatValue} numberOfLines={1} adjustsFontSizeToFit>
                {treino.total_series}
              </Text>
              <Text style={styles.macroStatLabel} numberOfLines={1} adjustsFontSizeToFit>
                Séries
              </Text>
            </View>
            <View style={styles.macroStatDivider} />
            <View style={styles.macroStat}>
              <Text style={styles.macroStatValue} numberOfLines={1} adjustsFontSizeToFit>
                {treino.duracao}
              </Text>
              <Text style={styles.macroStatLabel} numberOfLines={1} adjustsFontSizeToFit>
                Estimado
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Plano de Execução</Text>
        
        <View style={styles.listaContainer}>
          {exercicios.map((ex: any) => {
            const temTecnicaEspecial = ex.tecnica && ex.tecnica !== "Normal";

            return (
              <View key={ex.id} style={styles.exercicioCard}>
                
                <View style={styles.exercicioRow}>
                  <View style={styles.videoContainer}>
                    {ex.imagem_url && isYouTubeUrl(ex.imagem_url) ? (
                      <YouTubeThumbnail url={ex.imagem_url} style={styles.videoThumbnail} />
                    ) : ex.imagem_url && !isNativeVideoUrl(ex.imagem_url) ? (
                      <Image source={{ uri: ex.imagem_url }} style={styles.videoThumbnail} />
                    ) : (
                      <View style={styles.videoPlaceholder}>
                        <MaterialCommunityIcons
                          name={ex.imagem_url && isNativeVideoUrl(ex.imagem_url) ? "video-outline" : "weight-lifter"}
                          size={34}
                          color="#52525B"
                        />
                      </View>
                    )}
                    {ex.imagem_url && !isYouTubeUrl(ex.imagem_url) ? (
                      <View style={styles.playOverlay}>
                        <Ionicons name="play" size={22} color="#FFF" style={{ marginLeft: 3 }} />
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.exercicioMainInfo}>
                    <View>
                      <Text style={styles.exercicioNome} numberOfLines={2}>{ex.nome}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 3 }}>
                        {ex.grupo_muscular ? (
                          <Text style={[styles.grupoMuscularText, { marginTop: 0 }]}>{ex.grupo_muscular}</Text>
                        ) : null}

                        {temTecnicaEspecial && (
                          <Text style={{ color: '#FF6B00', fontSize: 10.5, fontWeight: '900', textTransform: 'uppercase' }}>
                            • {ex.tecnica}
                          </Text>
                        )}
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

                {ex.series_historico && ex.series_historico.length > 0 && (
                  <View style={styles.seriesHistoryBox}>
                    <Text style={styles.seriesHistoryLabel}>ÚLTIMAS CARGAS POR SÉRIE:</Text>
                    <View style={styles.seriesPillsRow}>
                      {ex.series_historico.map((s: any, idx: number) => (
                        <View key={idx} style={[styles.serieChip, s.isMax && styles.serieChipMax]}>
                          <Text style={styles.serieChipNumber}>S{s.numero}:</Text>
                          <Text style={[styles.serieChipValue, s.isMax && { color: '#FF6B00' }]}>
                            {s.carga} kg
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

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
          })}
        </View>
      </ScrollView>

      <View style={[styles.footerFixo, { paddingBottom: Math.max(insets.bottom, 14) + 10 }]}>
        <LinearGradient colors={["transparent", "rgba(5,5,5,0.9)", "#050505"]} style={styles.footerGradient} />
        
        <TouchableOpacity style={styles.premiumBtnStartOutline} activeOpacity={0.8} onPress={iniciarTreino}>
          <Text style={styles.premiumBtnStartTextOutline}>COMEÇAR A SUAR</Text>
          <Ionicons name="arrow-forward" size={18} color="#FF6B00" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </View>
      <FeedbackModal {...feedbackModal} />
    </SafeAreaView>
  );
}