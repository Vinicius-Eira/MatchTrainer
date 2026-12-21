import React, { useCallback } from "react";
import { View, FlatList, Platform, TouchableOpacity, ActivityIndicator, RefreshControl } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ExerciseOverviewCard, type ExercicioOverview } from "./components/exercise-overview-card";
import { Text } from "../../../../components/ui/text";
import {
  BACK_BUTTON_HIT_SLOP,
  BACK_BUTTON_SIZE,
  BACK_ICON_SIZE,
  getSafeBottomPadding,
  getSafeTopPadding,
} from "../../../../utils/responsive";
import { styles } from "./styles";
import { useWorkoutPreview } from "./use-workout-preview";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";

const keyExtractor = (item: ExercicioOverview, index: number) => String(item.id ?? index);

function Separador() {
  return <View style={styles.listaSeparador} />;
}

export function WorkoutPreview({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { loading, refreshing, onRefresh, treino, exercicios, iniciarTreino, voltar, feedbackModal } = useWorkoutPreview(navigation, route);
  const renderItem = useCallback(
    ({ item }: { item: ExercicioOverview }) => <ExerciseOverviewCard ex={item} />,
    []
  );

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.center]}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#FF6B00" />
      </View>
    );
  }

  if (!treino) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
        <StatusBar style="light" />
        <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
          <TouchableOpacity style={styles.btnVoltar} onPress={voltar} hitSlop={BACK_BUTTON_HIT_SLOP}>
            <Ionicons name="chevron-back" size={BACK_ICON_SIZE} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            VISÃO GERAL
          </Text>
          <View style={{ width: BACK_BUTTON_SIZE }} />
        </View>
        <View style={[styles.container, styles.center, { paddingHorizontal: 24 }]}>
          <MaterialCommunityIcons name="clipboard-alert-outline" size={44} color="#52525B" />
          <Text style={{ color: "#A1A1AA", fontSize: 14, textAlign: "center", marginTop: 12 }}>
            Não foi possível carregar este treino agora.
          </Text>
        </View>
        <FeedbackModal {...feedbackModal} />
      </SafeAreaView>
    );
  }

  const listHeader = (
    <View>
      <View style={styles.heroSection}>
        <View style={styles.badgeTreinoHoje}>
          <Ionicons name="flame" size={12} color="#FF6B00" />
          <Text style={styles.badgeTreinoHojeText}>PREPARAÇÃO</Text>
        </View>

        <Text style={styles.treinoTitle}>{treino.nome}</Text>

        <View style={styles.treinoObjetivoBox}>
          <MaterialCommunityIcons name="target" size={18} color="#FF6B00" />
          <Text style={styles.treinoObjetivo}>{treino.objetivo}</Text>
        </View>

        {treino.eh_novo_treino ? (
          <View style={styles.novoTreinoPill}>
            <Ionicons name="sparkles-outline" size={14} color="#FF6B00" />
            <Text style={styles.novoTreinoPillText} numberOfLines={2}>
              Novo treino: estabeleça suas primeiras marcas
            </Text>
          </View>
        ) : null}

        {treino.observacao_geral ? (
          <View style={styles.obsGeralBox}>
            <View style={styles.obsGeralHeader}>
              <View style={styles.obsGeralIconBox}>
                <Ionicons name="chatbox-ellipses-outline" size={14} color="#22C55E" />
              </View>
              <Text style={styles.obsGeralTitle}>Orientações do Personal</Text>
            </View>
            <Text style={styles.obsGeralText}>{treino.observacao_geral}</Text>
          </View>
        ) : null}
      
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
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
        <TouchableOpacity style={styles.btnVoltar} onPress={voltar} hitSlop={BACK_BUTTON_HIT_SLOP}>
          <Ionicons name="chevron-back" size={BACK_ICON_SIZE} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
          VISÃO GERAL
        </Text>
        <View style={{ width: BACK_BUTTON_SIZE }} />
      </View>

      <FlatList
        data={exercicios}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        ItemSeparatorComponent={Separador}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: getSafeBottomPadding(insets.bottom, 96) },
        ]}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        updateCellsBatchingPeriod={60}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}
      />

      <View style={[styles.footerFixo, { paddingBottom: Math.max(insets.bottom, 20) + 12 }]}>
        <LinearGradient colors={["transparent", "rgba(5,5,5,0.9)", "#050505"]} style={styles.footerGradient} />
        
        <TouchableOpacity style={styles.premiumBtnStartOutline} activeOpacity={0.8} onPress={iniciarTreino}>
          <Text
            style={[styles.premiumBtnStartTextOutline, { flexShrink: 1 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            COMEÇAR A SUAR
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FF6B00" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </View>
      <FeedbackModal {...feedbackModal} />
    </SafeAreaView>
  );
}