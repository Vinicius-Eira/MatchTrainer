import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  UIManager,
  View,
} from "react-native";
import { Text, TextInput } from "../../../../components/ui/text";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEntitlementsView } from "../../../../components/planos/entitlements-view";
import { TrialExpiredModal } from "../../../../components/planos/trial-expired-modal";
import {
  hasSeenWelcomeElite,
  markWelcomeEliteSeen,
  WelcomeEliteModal,
} from "../../../../components/planos/welcome-elite-modal";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { ProBadge } from "../../../../components/ui/pro-badge";
import { UpgradeModal } from "../../../../components/ui/upgrade-modal";
import { WidgetOnboarding } from "../../../../components/widget-onboarding";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { theme } from "../../../../theme/theme";
import { moderateScale, scale } from "../../../../utils/responsive";
import { AdminPlanSwitcher } from "../../../../components/dev/admin-plan-switcher";
import { SinoNotificacoes } from "./components/sino-notificacoes";
import { styles } from "./styles";
import { useDashboard } from "./use-personal-dashboard";

import { ModalScroll } from "../../../../components/ui/modal-scroll";
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function PersonalDashboard({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const {
    jornada,
    progressoPct,
    completarMissao,
    refreshing,
    activeTab,
    setActiveTab,
    modalidadeFilter,
    setModalidadeFilter,
    filtrosDinamicos,
    searchQuery,
    setSearchQuery,
    isFilterModalVisible,
    setIsFilterModalVisible,
    sortOrder,
    setSortOrder,
    origemFilter,
    setOrigemFilter,
    modalSairVisivel,
    setModalSairVisivel,
    saindo,
    loading,
    personal,
    emContato,
    ativos,
    notaMedia,
    naoLidas,
    onRefresh,
    handleLogout,
    confirmarLogout,
    getListaAtiva,
  } = useDashboard(navigation);
  const ent = useEntitlementsView();
  const accent = usePlanAccent();
  const [upgradeLimiteVisivel, setUpgradeLimiteVisivel] = useState(false);
  const [trialExpiredModalVisivel, setTrialExpiredModalVisivel] = useState(false);
  const [welcomeEliteVisivel, setWelcomeEliteVisivel] = useState(false);
  const trialModalChecadoRef = useRef(false);
  const welcomeEliteChecadoRef = useRef(false);

  const storageKeyTrialExpired = `@matchtrainer:plan_notice_dismissed:${ent.freeGrantBlocked ? "blocked" : "expired"}:${personal?.id || "anon"}`;

  useEffect(() => {
    if (ent.loading || !personal?.id || trialModalChecadoRef.current) return;
    if ((ent.trialExpired === true || ent.freeGrantBlocked === true) && ent.planState === "free") {
      trialModalChecadoRef.current = true;
      AsyncStorage.getItem(storageKeyTrialExpired)
        .then((dismissed) => {
          if (!dismissed) setTrialExpiredModalVisivel(true);
        })
        .catch(() => {
          setTrialExpiredModalVisivel(true);
        });
    }
  }, [ent.loading, ent.trialExpired, ent.freeGrantBlocked, ent.planState, personal?.id, storageKeyTrialExpired]);

  useEffect(() => {
    if (ent.loading || !personal?.id || welcomeEliteChecadoRef.current) return;
    if (ent.role === "personal" && accent.isElite) {
      welcomeEliteChecadoRef.current = true;
      hasSeenWelcomeElite(personal.id)
        .then((seen) => {
          if (!seen) setWelcomeEliteVisivel(true);
        })
        .catch(() => {});
    }
  }, [ent.loading, ent.role, accent.isElite, personal?.id]);

  const fecharWelcomeElite = () => {
    setWelcomeEliteVisivel(false);
    if (personal?.id) {
      void markWelcomeEliteSeen(personal.id);
    }
  };

  const abrirIconeElitePeloWelcome = () => {
    fecharWelcomeElite();
    navigation.navigate("PersonalPerfil");
  };

  const dispensarModalTrialExpirado = async () => {
    setTrialExpiredModalVisivel(false);
    try {
      await AsyncStorage.setItem(storageKeyTrialExpired, "1");
    } catch {}
  };

  const handleVerPlanosTrialExpirado = async () => {
    await dispensarModalTrialExpirado();
    navigation.navigate("PlanosScreen", { origin: "trial_expired_modal" });
  };

  const handleConvidarAluno = () => {
    if (ent.limiteAlunosAtingido) {
      setUpgradeLimiteVisivel(true);
      return;
    }
    navigation.navigate("AdicionarAluno");
  };

  const fotoPersonalValida =
    personal?.foto_url && typeof personal.foto_url === "string" && personal.foto_url.trim().length > 5
      ? personal.foto_url
      : null;

  const renderItem = ({ item }: { item: any }) => {
    const isAtivo = activeTab === "aluno_ativo";
    const isInativo = activeTab === "inativo";
    const status = item.status;
    const userData = item.usuarios;
    const qtdNaoLidas = naoLidas[item.id] || 0;

    const isVIP = item.isVIP;
    const isAguardandoAssinatura = status === "aguardando_assinatura" || status === "aguardando_aluno";

    const fotoUrl =
      userData?.foto_url && typeof userData.foto_url === "string" && userData.foto_url.trim().length > 5
        ? userData.foto_url
        : null;

    let dataFormatada = "";
    if (item.criado_em) {
      const d = new Date(item.criado_em);
      const mes = d.toLocaleString("pt-BR", { month: "short" }).replace(".", "");
      dataFormatada = `${d.getDate()} ${mes.charAt(0).toUpperCase() + mes.slice(1)}`;
    }

    let leftBorderColor = isVIP ? "#0A84FF" : "#00E676";
    if (isInativo) leftBorderColor = "#FF3B30";

    const prefs = userData?.preferencias || {};
    const pesoStr = userData?.peso ? `${userData.peso}kg` : null;
    const freqBruta = prefs?.frequencia_semanal || prefs?.frequencia;
    const freqStr = freqBruta ? `${String(freqBruta).split("-")[0]}x/sem` : null;

    return (
      <TouchableOpacity
        style={[
          styles.studentCardPremium,
          { borderLeftColor: leftBorderColor },
          isInativo && { opacity: 0.65 },
        ]}
        activeOpacity={0.8}
        onPress={() => {
          navigation.navigate("VisaoAluno", {
            conexaoId: item.id,
            aluno: userData,
            statusAtual: status,
            personalInfo: personal,
          });
        }}
      >
        <View style={styles.cardHeaderArea}>
          <View style={styles.avatarWrapper}>
            {fotoUrl ? (
              <Image source={{ uri: fotoUrl }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={moderateScale(20)} color="#71717A" />
              </View>
            )}
            {qtdNaoLidas > 0 ? (
              <View style={styles.statusIndicatorMessage}>
                <Text style={styles.unreadCountText}>{qtdNaoLidas > 9 ? "9+" : qtdNaoLidas}</Text>
              </View>
            ) : isAtivo && !isAguardandoAssinatura ? (
              <View style={styles.statusIndicatorOnline} />
            ) : null}
          </View>

          <View style={styles.headerInfoWrapper}>
            <View style={styles.nameAndDateRow}>
              <Text style={styles.studentNameText} numberOfLines={1}>
                {userData?.nome || "Novo Aluno"}
                {item.idade ? <Text style={styles.studentAgeText}>, {item.idade}</Text> : null}
              </Text>
              <Text style={styles.dateText}>{dataFormatada}</Text>
            </View>

            <View style={styles.tagsRow}>
              <View style={styles.orangePill}>
                <Ionicons name="flag" size={10} color={theme.colors.primary} style={{ marginRight: 4 }} />
                <Text style={styles.orangePillText} numberOfLines={1}>
                  {item.objetivoSeguro}
                </Text>
              </View>

              {item.modalidadeUi !== "A Definir" && item.modalidadeUi !== "Pendente" ? (
                <View style={styles.orangePill}>
                  <Ionicons name="layers" size={10} color={theme.colors.primary} style={{ marginRight: 4 }} />
                  <Text style={styles.orangePillText}>{item.modalidadeUi}</Text>
                </View>
              ) : null}
            </View>

            {pesoStr || freqStr ? (
              <View style={styles.metricsRow}>
                {pesoStr ? (
                  <View style={styles.metricBadge}>
                    <MaterialCommunityIcons name="weight-kilogram" size={12} color="#A1A1AA" />
                    <Text style={styles.metricBadgeText}>{pesoStr}</Text>
                  </View>
                ) : null}
                {freqStr ? (
                  <View style={styles.metricBadge}>
                    <Ionicons name="calendar-outline" size={11} color="#A1A1AA" />
                    <Text style={styles.metricBadgeText}>{freqStr}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.cardFooterArea}>
          <View
            style={[
              styles.originPill,
              isVIP
                ? { backgroundColor: "rgba(10, 132, 255, 0.1)", borderColor: "rgba(10, 132, 255, 0.35)" }
                : { backgroundColor: "rgba(0, 230, 118, 0.1)", borderColor: "rgba(0, 230, 118, 0.35)" },
            ]}
          >
            <Ionicons name={isVIP ? "ticket-outline" : "people-outline"} size={11} color={isVIP ? "#0A84FF" : "#00E676"} />
            <Text style={[styles.originIndicatorText, { color: isVIP ? "#0A84FF" : "#00E676" }]}>
              {isVIP ? "CONVITE" : "MATCH"}
            </Text>
          </View>

          <View style={styles.alertWrapper}>
            {isAguardandoAssinatura ? (
              <View style={styles.badgeAlertGold}>
                <Ionicons name="time-outline" size={12} color="#FFD700" />
                <Text style={styles.badgeAlertGoldText}>AGUARDANDO ASSINATURA</Text>
              </View>
            ) : isAtivo && !item.tem_plano && !item.isVIP ? (
              <View style={styles.badgeAlertDanger}>
                <Ionicons name="alert-circle-outline" size={12} color="#FF3B30" />
                <Text style={styles.badgeAlertDangerText}>SEM PLANO</Text>
              </View>
            ) : isAtivo && sortOrder === "vencimento" && item.dia_vencimento !== 99 ? (
              <View style={styles.badgeAlertNeutral}>
                <Ionicons name="calendar-outline" size={12} color="#A1A1AA" />
                <Text style={styles.badgeAlertNeutralText}>VENCE DIA {item.dia_vencimento}</Text>
              </View>
            ) : (
              <Ionicons name="chevron-forward" size={16} color="#52525B" />
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && !personal && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={accent.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <LinearGradient
        colors={["#13131C", "#040406"]}
        style={[styles.headerBackground, accent.isElite && { borderColor: accent.border }]}
      >
        <View style={styles.headerTop}>
          <View style={{ flex: 1, minWidth: 0, paddingRight: scale(10) }}>
            <View style={styles.greetingRow}>
              <Text style={[styles.greeting, { color: accent.primary }]}>PAINEL DO TREINADOR</Text>
              {accent.isElite ? (
                <View
                  style={[
                    styles.eliteBadge,
                    { backgroundColor: accent.soft, borderColor: accent.border },
                  ]}
                >
                  <Ionicons name="diamond" size={moderateScale(10)} color={accent.primaryStrong} />
                  <Text style={[styles.eliteBadgeText, { color: accent.primaryStrong }]}>ELITE</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.personalName} numberOfLines={1}>
              Olá, {personal?.nome?.split(" ")[0] || "Professor"}
            </Text>
          </View>

          <View style={styles.headerActionsRight}>
            <SinoNotificacoes onPress={() => navigation.navigate("NotificacoesPersonal")} />

            <TouchableOpacity style={styles.btnLogout} onPress={handleLogout} activeOpacity={0.75}>
              <Ionicons name="log-out-outline" size={moderateScale(20)} color="#FF3B30" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingsBtn}
              onPress={() => navigation.navigate("PersonalPerfil")}
              activeOpacity={0.8}
            >
              <View style={[styles.headerAvatarRing, { borderColor: accent.primary }]}>
                {fotoPersonalValida ? (
                  <Image source={{ uri: fotoPersonalValida }} style={styles.headerAvatar} />
                ) : (
                  <View style={styles.headerAvatarFallback}>
                    <Ionicons name="person" size={moderateScale(24)} color="#A1A1AA" />
                  </View>
                )}
              </View>
              <View style={[styles.settingsOverlay, { backgroundColor: accent.primary }]}>
                <Ionicons name="pencil" size={moderateScale(10)} color="#000" />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.statsWrapper}>
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <View style={styles.iconWrapperNeutral}>
              <MaterialCommunityIcons name="account-group" size={moderateScale(18)} color="#A1A1AA" />
            </View>
            <Text style={styles.statValue}>{ativos.length}</Text>
            <Text style={styles.statLabel} numberOfLines={1}>
              Ativos
            </Text>
          </View>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statItem}
            onPress={() => navigation.navigate("Avaliacoes")}
            activeOpacity={0.75}
          >
            <View style={styles.iconWrapperPrimary}>
              <Ionicons name="ribbon-outline" size={moderateScale(18)} color="#FF6B00" />
            </View>
            <Text
              numberOfLines={1}
              style={[styles.statValue, !(Number(notaMedia) > 0) && styles.statValueEmpty]}
            >
              {Number(notaMedia) > 0 ? Number(notaMedia).toFixed(1) : "—"}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              style={[styles.statLabel, !(Number(notaMedia) > 0) && styles.statLabelEmpty]}
            >
              {Number(notaMedia) > 0 ? "Nota" : "Não possui nota"}
            </Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <View style={emContato.length > 0 ? styles.iconWrapperAlert : styles.iconWrapperNeutral}>
              <MaterialCommunityIcons
                name="bell-ring"
                size={moderateScale(18)}
                color={emContato.length > 0 ? theme.colors.primary : "#A1A1AA"}
              />
            </View>
            <Text style={styles.statValue}>{emContato.length}</Text>
            <Text style={styles.statLabel} numberOfLines={1}>
              Novos
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 16) + 64 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={accent.primary}
            colors={[accent.primary]}
          />
        }
      >
        <WidgetOnboarding
          jornada={jornada}
          progressoPct={progressoPct}
          navigation={navigation}
          completarMissao={completarMissao}
        />

        <View style={styles.quickAccessGrid}>
          <TouchableOpacity
            style={styles.quickAccessCard}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Recebimentos")}
          >
            <View style={styles.quickAccessHeader}>
              <View style={[styles.quickAccessIcon, { backgroundColor: "rgba(255, 107, 0, 0.14)" }]}>
                <Ionicons name="wallet-outline" size={moderateScale(20)} color={theme.colors.primary} />
              </View>
              <Ionicons name="arrow-forward" size={moderateScale(15)} color="#71717A" />
            </View>
            <Text style={styles.quickAccessTitle}>Recebimentos</Text>
            <Text style={styles.quickAccessSubtitle}>Caixa e PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickAccessCard}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("PainelCrescimento")}
          >
            <View style={styles.quickAccessHeader}>
              <View style={[styles.quickAccessIcon, { backgroundColor: "rgba(10, 132, 255, 0.14)" }]}>
                <Ionicons name="rocket-outline" size={moderateScale(20)} color="#0A84FF" />
              </View>
              <Ionicons name="arrow-forward" size={moderateScale(15)} color="#71717A" />
            </View>
            <Text style={styles.quickAccessTitle}>MatchBusiness</Text>
            <Text style={styles.quickAccessSubtitle}>Metas e Gráficos</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.fullWidthCard}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("Presets")}
        >
          <View style={styles.fullWidthCardIconBg}>
            <MaterialCommunityIcons name="dumbbell" size={moderateScale(22)} color={theme.colors.primary} />
          </View>
          <View style={styles.fullWidthCardText}>
            <Text style={styles.fullWidthCardTitle}>Modelos de Treino</Text>
            <Text style={styles.fullWidthCardSubtitle}>Gerencie suas fichas e presets globais</Text>
          </View>
          <Ionicons name="chevron-forward" size={moderateScale(18)} color="#71717A" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.fullWidthCard}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("ExerciseLibrary", { isSelectionMode: false, isStudioMode: true })}
        >
          <View style={[styles.fullWidthCardIconBg, { backgroundColor: "rgba(0, 230, 118, 0.14)" }]}>
            <Ionicons name="play-circle-outline" size={moderateScale(24)} color="#00E676" />
          </View>
          <View style={styles.fullWidthCardText}>
            <Text style={styles.fullWidthCardTitle}>Meus Exercícios e Vídeos</Text>
            <Text style={styles.fullWidthCardSubtitle}>Crie exercícios e suba vídeos da galeria</Text>
          </View>
          <Ionicons name="chevron-forward" size={moderateScale(18)} color="#71717A" />
        </TouchableOpacity>

        <View style={styles.crmHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionBar, { backgroundColor: accent.primary }]} />
            <Text style={styles.sectionTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
              Gestão de Alunos
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[
                styles.actionHeaderBtn,
                { backgroundColor: accent.soft, borderColor: accent.primary },
              ]}
              onPress={handleConvidarAluno}
              activeOpacity={0.8}
            >
              {!ent.limiteAlunosAtingido ? (
                <Ionicons name="person-add-outline" size={moderateScale(15)} color={accent.primary} />
              ) : null}
              <Text style={[styles.actionHeaderBtnText, { color: accent.primary }]}>
                {ent.maxAlunos !== null && ent.maxAlunos < 999
                  ? `Convidar (${ent.alunosAtivos}/${ent.maxAlunos} vagas)`
                  : "Convidar"}
              </Text>
              {ent.limiteAlunosAtingido ? <ProBadge tier="pro" compact /> : null}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.segmentControl}>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeTab === "em_contato" && styles.segmentBtnActive,
              activeTab === "em_contato" && { backgroundColor: accent.soft, borderColor: accent.border },
            ]}
            onPress={() => setActiveTab("em_contato")}
            activeOpacity={0.8}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}
              style={[
                styles.segmentText,
                activeTab === "em_contato" && styles.segmentTextActive,
                activeTab === "em_contato" && { color: accent.primary },
              ]}
            >
              Novos {emContato.length > 0 ? `(${emContato.length})` : ""}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeTab === "aluno_ativo" && styles.segmentBtnActive,
              activeTab === "aluno_ativo" && { backgroundColor: accent.soft, borderColor: accent.border },
            ]}
            onPress={() => {
              setActiveTab("aluno_ativo");
              setModalidadeFilter("Todos");
            }}
            activeOpacity={0.8}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}
              style={[
                styles.segmentText,
                activeTab === "aluno_ativo" && styles.segmentTextActive,
                activeTab === "aluno_ativo" && { color: accent.primary },
              ]}
            >
              Ativos {ativos.length > 0 ? `(${ativos.length})` : ""}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeTab === "inativo" && styles.segmentBtnActive,
              activeTab === "inativo" && { backgroundColor: accent.soft, borderColor: accent.border },
            ]}
            onPress={() => setActiveTab("inativo")}
            activeOpacity={0.8}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}
              style={[
                styles.segmentText,
                activeTab === "inativo" && styles.segmentTextActive,
                activeTab === "inativo" && { color: accent.primary },
              ]}
            >
              Inativos
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchSortContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={moderateScale(17)} color="#71717A" />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar aluno..."
              placeholderTextColor="#71717A"
              value={searchQuery}
              onChangeText={setSearchQuery}
              keyboardAppearance="dark"
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSearchQuery("")} style={{ padding: scale(4) }}>
                <Ionicons name="close-circle" size={moderateScale(17)} color="#71717A" />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity style={styles.sortBtn} onPress={() => setIsFilterModalVisible(true)} activeOpacity={0.75}>
            <Ionicons name="options-outline" size={moderateScale(20)} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        {activeTab === "aluno_ativo" && filtrosDinamicos.length > 2 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.secondaryFilterContainer}
          >
            {filtrosDinamicos.map((mod: string) => (
              <TouchableOpacity
                key={mod}
                style={[styles.secondaryFilterChip, modalidadeFilter === mod && styles.secondaryFilterChipActive]}
                onPress={() => setModalidadeFilter(mod)}
              >
                <Text
                  style={[styles.secondaryFilterText, modalidadeFilter === mod && styles.secondaryFilterTextActive]}
                >
                  {mod}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        <FlatList
          data={getListaAtiva()}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          scrollEnabled={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <Ionicons
                  name={
                    activeTab === "em_contato"
                      ? "search-outline"
                      : activeTab === "aluno_ativo"
                        ? "barbell-outline"
                        : "archive-outline"
                  }
                  size={moderateScale(34)}
                  color="#52525B"
                />
              </View>
              <Text style={styles.emptyTitle}>
                {searchQuery !== "" ? "Nenhum aluno encontrado" : "Nenhum registro aqui"}
              </Text>
              <Text style={styles.emptyText}>
                {searchQuery !== ""
                  ? `Ninguém com o nome "${searchQuery}" nesta lista.`
                  : activeTab === "em_contato"
                    ? "Sua vitrine está online! Quando novos alunos se interessarem, eles aparecerão aqui."
                    : activeTab === "aluno_ativo"
                      ? "Você não possui alunos para este filtro de exibição."
                      : "Os alunos com ciclos finalizados ou pausados ficarão salvos aqui."}
              </Text>
            </View>
          }
        />

        <AdminPlanSwitcher />
      </ScrollView>

      <Modal
        visible={isFilterModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setIsFilterModalVisible(false)} activeOpacity={1} />
          <View style={styles.bottomSheet}>
            <ModalScroll>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Filtrar e Ordenar</Text>

              <Text style={styles.sheetSectionTitle}>Origem da Conexão</Text>
              <View style={styles.sheetFilterRow}>
                {["Todos", "match", "convite"].map((o) => (
                  <TouchableOpacity
                    key={o}
                    style={[styles.sheetFilterChip, origemFilter === o && styles.sheetFilterChipActive]}
                    onPress={() => setOrigemFilter(o)}
                  >
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.sheetFilterChipText, origemFilter === o && styles.sheetFilterChipTextActive]}>
                      {o === "Todos" ? "Qualquer" : o === "match" ? "Via Match" : "Via Convite"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.sheetSectionTitle}>Ordenar Lista por</Text>
              <TouchableOpacity style={styles.sortOption} onPress={() => setSortOrder("recentes")}>
                <Text style={[styles.sortOptionText, sortOrder === "recentes" && styles.sortOptionTextActive]}>
                  Mais Recentes
                </Text>
                {sortOrder === "recentes" ? (
                  <Ionicons name="checkmark-circle" size={moderateScale(20)} color={theme.colors.primary} />
                ) : null}
              </TouchableOpacity>

              <TouchableOpacity style={styles.sortOption} onPress={() => setSortOrder("alfabetica")}>
                <Text style={[styles.sortOptionText, sortOrder === "alfabetica" && styles.sortOptionTextActive]}>
                  Ordem Alfabética (A-Z)
                </Text>
                {sortOrder === "alfabetica" ? (
                  <Ionicons name="checkmark-circle" size={moderateScale(20)} color={theme.colors.primary} />
                ) : null}
              </TouchableOpacity>

              {activeTab === "aluno_ativo" ? (
                <TouchableOpacity style={styles.sortOption} onPress={() => setSortOrder("vencimento")}>
                  <Text style={[styles.sortOptionText, sortOrder === "vencimento" && styles.sortOptionTextActive]}>
                    Dia de Vencimento
                  </Text>
                  {sortOrder === "vencimento" ? (
                    <Ionicons name="checkmark-circle" size={moderateScale(20)} color={theme.colors.primary} />
                  ) : null}
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity style={styles.sheetBtnClose} onPress={() => setIsFilterModalVisible(false)}>
                <Text style={styles.sheetBtnCloseText}>Aplicar Filtros</Text>
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <FeedbackModal
        visible={Boolean(modalSairVisivel)}
        variant="danger"
        title="Sair do painel?"
        message="Você precisará fazer login novamente para gerenciar seus alunos e propostas."
        confirmText="SAIR"
        cancelText="Cancelar"
        loading={saindo}
        onConfirm={confirmarLogout}
        onCancel={() => setModalSairVisivel(false)}
      />

      <UpgradeModal
        visible={upgradeLimiteVisivel}
        tier="pro"
        title="Limite de Vagas Atingido"
        description={ent.mensagemLimiteAlunos}
        origin="personal_dashboard_convidar"
        onClose={() => setUpgradeLimiteVisivel(false)}
      />

      <TrialExpiredModal
        visible={trialExpiredModalVisivel}
        onVerPlanos={handleVerPlanosTrialExpirado}
        onContinuarGratis={dispensarModalTrialExpirado}
      />

      <WelcomeEliteModal
        visible={welcomeEliteVisivel}
        onClose={fecharWelcomeElite}
        onOpenEliteIcon={abrirIconeElitePeloWelcome}
      />
    </View>
  );
}