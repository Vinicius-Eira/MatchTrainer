import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import { BotaoVoltar } from "../../../../components/ui/botao-voltar";
import { FLOATING_TAB_BAR_PADDING } from "../../../../components/ui/floating-tab-bar";
import { Text } from "../../../../components/ui/text";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../utils/responsive";
import { FichaAtivaCard } from "./components/ficha-ativa-card";
import { HistoricoProgramasModal } from "./components/historico-modal";
import { WeekDetailView } from "./components/week-detail";
import { MATCH_COLORS, styles } from "./styles";
import { useWorkoutList } from "./use-workout-list";

export function WorkoutList({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const params = route?.params || {};
  const conexaoId = params.conexaoId || "1";
  const emAba = Boolean(params.emAba);
  const modoAutonomoParam = params.modoAutonomo === true;

  const {
    loading, refreshing, onRefresh, isAutonomo: hookIsAutonomo,
    programName, programObjective, programLevel, semanas,
    totalTreinos, treinosConcluidosGeral, progressoPercentual, qtdTreinosLivres,
    selectedWeekId, setSelectedWeekId, activeWeek, currentAutoWeekId,
    programasAnteriores, historicoModalVisivel, setHistoricoModalVisivel,
    visualizandoProgramaAntigo, selecionarProgramaDoHistorico, voltarParaProgramaAtual,
    openWorkoutList, abrirRegistroRapido, voltar,
  } = useWorkoutList(navigation, conexaoId);

  const isAutonomo = modoAutonomoParam || hookIsAutonomo;
  const [expandedProgHistId, setExpandedProgHistId] = useState<string | null>(null);

  const abrirModalHistorico = () => {
    if (programasAnteriores.length > 0 && !expandedProgHistId) {
      setExpandedProgHistId(programasAnteriores[0].id);
    }
    setHistoricoModalVisivel(true);
  };

  const abrirFichaAtual = () => {
    const semanaInicial = currentAutoWeekId || semanas[0]?.id || null;
    if (semanaInicial) setSelectedWeekId(semanaInicial);
  };

  const abrirNovoTreinoAutonomo = () => {
    navigation.navigate("WorkoutCreator", { isAutonomous: true });
  };

  const semanaAtualObj = semanas.find((s) => s.id === currentAutoWeekId) || semanas[0] || null;
  const mostrarBotaoVoltar = !emAba || Boolean(selectedWeekId) || visualizandoProgramaAntigo;

  const dataDeHoje = useMemo(
    () =>
      new Date().toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    []
  );

  const renderHeader = () => (
    <View style={[styles.topNav, { paddingTop: getSafeTopPadding(insets.top, 8) }]}>
      {mostrarBotaoVoltar ? (
        <BotaoVoltar onPress={voltar} />
      ) : (
        <View style={styles.headerSpacer} />
      )}

      <View style={styles.headerTitles}>
        <Text style={styles.headerTitleCenter} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} ellipsizeMode="tail">
          {selectedWeekId ? programName || "Meus treinos" : "Meus treinos"}
        </Text>
        <Text style={styles.headerSubtitleCenter} numberOfLines={1} ellipsizeMode="tail">
          {selectedWeekId ? "Escolha a semana e treine" : "Acompanhe cada etapa"}
        </Text>
      </View>

      <View style={styles.headerSpacer} />
    </View>
  );

  const renderQuickLogCard = () => (
    <TouchableOpacity style={styles.quickLogCard} onPress={abrirRegistroRapido} activeOpacity={0.82}>
      <View style={styles.quickLogLeft}>
        <View style={styles.quickLogIconBox}>
          <MaterialCommunityIcons name="dumbbell" size={22} color={MATCH_COLORS.primary} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.quickLogKicker} numberOfLines={1}>
            TREINOU FORA DA FICHA?
          </Text>
          <Text style={styles.quickLogTitle} numberOfLines={1} adjustsFontSizeToFit>
            Registrar Treino Livre
          </Text>
          <Text style={styles.quickLogSub} numberOfLines={2}>
            {qtdTreinosLivres > 0
              ? `${qtdTreinosLivres} ${qtdTreinosLivres === 1 ? "treino livre registrado" : "treinos livres registrados"} • Envia ao personal`
              : "Anote cargas extras em segundos e atualize sua evolução"}
          </Text>
        </View>
      </View>

      <View style={styles.quickLogActionPill}>
        <Ionicons name="add" size={15} color={MATCH_COLORS.primary} />
        <Text style={styles.quickLogActionText}>Novo</Text>
      </View>
    </TouchableOpacity>
  );

  const renderHeroProgressCard = () => (
    <View style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <View style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
          <Text style={styles.heroObjective} numberOfLines={1} adjustsFontSizeToFit>
            {programObjective}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4, minWidth: 0 }}>
            <MaterialCommunityIcons
              name="stairs-up"
              size={16}
              color={MATCH_COLORS.primary}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.heroLevel, { flex: 1, minWidth: 0 }]} numberOfLines={1}>
              {programName || programLevel}
            </Text>
          </View>
        </View>
        <View style={styles.heroBadge}>
          <Ionicons name="calendar-outline" size={14} color={MATCH_COLORS.primary} />
          <Text style={styles.heroBadgeText} numberOfLines={1}>
            {dataDeHoje}
          </Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBlock}>
          <Text style={styles.statValue}>{treinosConcluidosGeral}</Text>
          <Text style={styles.statLabel}>Treinos Feitos</Text>
        </View>
        <View style={[styles.statBlock, { alignItems: "flex-end" }]}>
          <Text style={styles.statValue}>{totalTreinos > 0 ? `${treinosConcluidosGeral}/${totalTreinos}` : "-"}</Text>
          <Text style={styles.statLabel}>Meta Total</Text>
        </View>
      </View>

      <View style={styles.progressBarContainer}>
        <View
          style={[
            styles.progressBarFill,
            { width: `${Math.max(0, Math.min(100, Number.isFinite(progressoPercentual) ? progressoPercentual : 0))}%` },
          ]}
        />
      </View>
      <Text style={styles.progressDisclaimer}>
        {totalTreinos > 0
          ? `${Math.round(progressoPercentual)}% do programa concluído.`
          : isAutonomo
            ? "Crie sua ficha abaixo para acompanhar seu progresso semanal."
            : "Os dados do programa aparecerão aqui em breve."}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
        <StatusBar barStyle="light-content" />
        {renderHeader()}
        <View style={styles.center}>
          <ActivityIndicator size="large" color={MATCH_COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const scrollPaddingBottom = emAba
    ? Math.max(FLOATING_TAB_BAR_PADDING + insets.bottom, getSafeBottomPadding(insets.bottom, 28))
    : getSafeBottomPadding(insets.bottom, 28);

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar barStyle="light-content" />
      {renderHeader()}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { flexGrow: 1, paddingTop: 10, paddingBottom: scrollPaddingBottom },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={MATCH_COLORS.primary} />
        }
      >
        {visualizandoProgramaAntigo ? (
          <View style={styles.oldProgramBanner}>
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 }}>
              <Ionicons name="archive" size={18} color="#FF6B00" style={{ marginRight: 10 }} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.oldProgramBannerTitle} numberOfLines={1}>
                  VISUALIZANDO FICHA ANTERIOR
                </Text>
                <Text style={styles.oldProgramBannerSub} numberOfLines={1}>
                  {programName}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.btnVoltarAtual} onPress={voltarParaProgramaAtual}>
              <Text style={styles.btnVoltarAtualText} numberOfLines={1}>
                Ficha Atual
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {!selectedWeekId ? renderHeroProgressCard() : null}

        {isAutonomo && !selectedWeekId && !visualizandoProgramaAntigo ? (
          <View style={{ marginBottom: 16 }}>
            <Botao
              title="+ Novo Treino"
              variant="primary"
              onPress={abrirNovoTreinoAutonomo}
              iconLeft={<Ionicons name="add-circle-outline" size={18} color="#FF6B00" />}
            />
          </View>
        ) : null}

        {!selectedWeekId && programasAnteriores.length > 0 ? (
          <TouchableOpacity style={styles.previousWorkoutsTrigger} onPress={abrirModalHistorico} activeOpacity={0.82}>
            <View style={styles.previousTriggerLeft}>
              <View style={styles.previousTriggerIconBox}>
                <Ionicons name="time-outline" size={20} color="#FF6B00" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.previousTriggerTitle} numberOfLines={1} adjustsFontSizeToFit>
                  Treinos e Fichas Anteriores
                </Text>
                <Text style={styles.previousTriggerSub}>
                  {programasAnteriores.length}{" "}
                  {programasAnteriores.length === 1
                    ? "ficha anterior disponível para consulta"
                    : "fichas anteriores disponíveis para consulta"}
                </Text>
              </View>
            </View>
            <View style={styles.previousTriggerBadge}>
              <Text style={styles.previousTriggerBadgeText}>Ver</Text>
              <Feather name="chevron-right" size={16} color="#FF6B00" />
            </View>
          </TouchableOpacity>
        ) : null}

        {!isAutonomo && !selectedWeekId && !visualizandoProgramaAntigo ? renderQuickLogCard() : null}

        {semanas.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="clipboard-text-off-outline" size={56} color={MATCH_COLORS.textDim} />
            <Text style={styles.emptyTitle}>Sua rotina está vazia</Text>
            <Text style={styles.emptySubtitle}>
              {isAutonomo
                ? "Toque em \"+ Novo Treino\" acima para montar sua ficha manualmente ou usar o Copiloto IA e importação de PDF/foto."
                : "Seu personal trainer ainda não adicionou treinos a este programa. Enquanto aguarda, você já pode registrar um treino livre acima."}
            </Text>
          </View>
        ) : !selectedWeekId ? (
          <View style={styles.listContainer}>
            <FichaAtivaCard
              programName={programName}
              visualizandoProgramaAntigo={visualizandoProgramaAntigo}
              semanaAtualObj={semanaAtualObj}
              semanasCount={semanas.length}
              totalTreinos={totalTreinos}
              treinosConcluidosGeral={treinosConcluidosGeral}
              onAbrirFicha={abrirFichaAtual}
            />
          </View>
        ) : activeWeek ? (
          <WeekDetailView
            semanas={semanas}
            activeWeek={activeWeek}
            selectedWeekId={selectedWeekId}
            currentAutoWeekId={currentAutoWeekId}
            isAutonomo={isAutonomo}
            onSelectWeek={setSelectedWeekId}
            onOpenWorkout={openWorkoutList}
          />
        ) : null}
      </ScrollView>

      <HistoricoProgramasModal
        visible={historicoModalVisivel}
        programasAnteriores={programasAnteriores}
        expandedProgHistId={expandedProgHistId}
        onToggleExpand={(id) => setExpandedProgHistId(expandedProgHistId === id ? null : id)}
        onClose={() => setHistoricoModalVisivel(false)}
        onSelectProgram={selecionarProgramaDoHistorico}
        onOpenWorkout={openWorkoutList}
      />
    </SafeAreaView>
  );
}
