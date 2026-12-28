import React, { useState } from "react";
import { Image, RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { ProBadge } from "../../../../components/ui/pro-badge";
import { Text } from "../../../../components/ui/text";
import { useEntitlements, type FeatureKey } from "../../../../contexts/entitlements-context";
import { iosShadow } from "../../../../theme/shadows";
import { useTabBarClearance } from "../../../../utils/responsive";
import { parsePreferenciasAluno } from "../../../onboarding/aluno-setup/aluno-onboarding-routing";
import type { DiaSemana } from "../constants";
import { styles } from "../styles";
import type { DashboardFeedbackState } from "../use-dashboard";
import { AutonomoHeroCard } from "./autonomo-hero-card";

interface AutonomoContentProps {
  aluno: any;
  emAba?: boolean;
  treinoHoje?: any;
  semanaAtual: DiaSemana[];
  temTreinosNaSemana: boolean;
  refreshing: boolean;
  modalLogoutVisivel: boolean;
  saindoConta: boolean;
  feedbackModal: DashboardFeedbackState;
  hasFeature: (key: FeatureKey) => boolean;
  navigation: any;
  onRefresh: () => void;
  handleLogout: () => void;
  confirmarLogout: () => void;
  fecharModalLogout: () => void;
  closeFeedback: () => void;
  handleFeedbackConfirm: () => void;
  irParaMeuPerfil: () => void;
  mudarParaMatch: () => void;
  showProBloqueado: () => void;
}

export function AutonomoContent({
  aluno, emAba = false, treinoHoje, semanaAtual, temTreinosNaSemana, refreshing,
  modalLogoutVisivel, saindoConta, feedbackModal, hasFeature, navigation,
  onRefresh, handleLogout, confirmarLogout, fecharModalLogout,
  closeFeedback, handleFeedbackConfirm, irParaMeuPerfil, mudarParaMatch, showProBloqueado,
}: AutonomoContentProps) {
  const [imgErroAluno, setImgErroAluno] = useState(false);
  const ent = useEntitlements();
  const tabClearance = useTabBarClearance(emAba);
  const prefsAluno = parsePreferenciasAluno(aluno?.preferencias);
  const aguardandoMatch = Boolean(aluno?.aguardando_match || prefsAluno.aguardando_match);
  const bioBloqueada = !hasFeature("bioimpedancia_ia");

  const abrirTreinos = () =>
    emAba ? navigation.navigate("AutonomoTreinos") : navigation.navigate("WorkoutList", { modoAutonomo: true });
  const abrirEvolucao = () =>
    emAba ? navigation.navigate("AutonomoEvolucao") : navigation.navigate("Progress", { modoAutonomo: true });
  const abrirNovoTreino = () => navigation.navigate("WorkoutCreator", { isAutonomous: true });
  const abrirBioimpedancia = () => {
    if (bioBloqueada) { showProBloqueado(); return; }
    navigation.navigate("Bioimpedancia", { autonomo: true });
  };

  const quickNavCards = [
    {
      key: "meus_treinos",
      label: "Meus Treinos",
      desc: "Fichas, semanas e sessões",
      icon: "clipboard-list-outline" as const,
      iconLib: "mci" as const,
      accent: "#FF6B00",
      locked: false,
      onPress: abrirTreinos,
    },
    {
      key: "evolucao_bio",
      label: "Evolução e Cargas",
      desc: "Histórico, progressão e medidas",
      icon: "trending-up-outline" as const,
      iconLib: "ion" as const,
      accent: "#00E676",
      locked: false,
      onPress: abrirEvolucao,
    },
    {
      key: "bioimpedancia_ia",
      label: "Bioimpedância com IA",
      desc: "Leitura de laudos e histórico",
      icon: "body-outline" as const,
      iconLib: "ion" as const,
      accent: "#FF6B00",
      locked: bioBloqueada,
      onPress: abrirBioimpedancia,
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.studentHeader}>
        <TouchableOpacity
          style={styles.studentHeaderLeft}
          activeOpacity={0.8}
          onPress={() => (emAba ? navigation.navigate("AutonomoPerfil") : irParaMeuPerfil())}
        >
          {aluno.foto_url && !imgErroAluno ? (
            <Image source={{ uri: aluno.foto_url }} style={styles.studentAvatar} onError={() => setImgErroAluno(true)} />
          ) : (
            <View style={[styles.studentAvatar, { backgroundColor: "#1A1A1A", justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "#333" }]}>
              <Ionicons name="person" size={20} color="#666" />
            </View>
          )}
          <View style={{ marginLeft: 12, flex: 1, minWidth: 0 }}>
            <Text style={styles.studentGreeting} numberOfLines={1}>
              Olá, <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: "#FFF" }}>{aluno.nome?.split(" ")[0]}</Text>
            </Text>
            <Text style={styles.studentSub} numberOfLines={1}>
              Treinando por conta própria
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.studentHeaderRight}>
          <TouchableOpacity
            style={styles.btnVerTodos}
            onPress={() => navigation.navigate("PlanosScreen", { foco: "planos", origem: "dashboard_autonomo" })}
            activeOpacity={0.8}
          >
            <Ionicons name="barbell-outline" size={13} color="#FF6B00" style={{ marginRight: 4 }} />
            <Text style={styles.btnVerTodosText}>{ent.planName || "Grátis"}</Text>
          </TouchableOpacity>
          {!emAba ? (
            <TouchableOpacity style={[styles.btnIcon, { marginLeft: 8, backgroundColor: "rgba(255, 59, 48, 0.1)" }]} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { flexGrow: 1 },
          emAba && { paddingBottom: tabClearance.contentPaddingBottom },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}
      >
        <View style={styles.dashboardSection}>
          <Text style={styles.sectionTitle}>Sua Constância</Text>
          <View style={styles.calendarRow}>
            {semanaAtual.map((dia, i) => {
              const isConcluido = dia.status === "concluido";
              const isHoje = dia.status === "hoje";
              return (
                <View
                  key={i}
                  style={[
                    styles.dayBox,
                    isHoje && styles.dayBoxHoje,
                    isConcluido && { borderColor: "rgba(0, 230, 118, 0.4)", backgroundColor: "rgba(0, 230, 118, 0.08)" },
                  ]}
                >
                  <Text style={[styles.dayLabel, isHoje && { color: "#FF6B00" }, isConcluido && { color: "#00E676", fontWeight: "bold" }]}>
                    {dia.dia}
                  </Text>
                  <Text style={[styles.dayDate, isHoje && { color: "#FFF" }, isConcluido && { color: "#00E676", fontWeight: "bold" }]}>
                    {dia.data}
                  </Text>
                  {isConcluido ? (
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: "#00E676", justifyContent: "center", alignItems: "center" },
                        iosShadow({ color: "#00E676", opacity: 0.8, radius: 6 }),
                      ]}
                    >
                      <Ionicons name="checkmark-sharp" size={10} color="#000" />
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.statusDot,
                        isHoje
                          ? [{ backgroundColor: "#FF6B00" }, iosShadow({ color: "#FF6B00", opacity: 0.8, radius: 5 })]
                          : { backgroundColor: "transparent" },
                      ]}
                    />
                  )}
                </View>
              );
            })}
          </View>
          {!temTreinosNaSemana ? (
            <Text style={styles.emptyHintText}>Nenhum treino concluído nos últimos 7 dias. Vamos mudar isso?</Text>
          ) : null}
        </View>

        <View style={styles.dashboardSection}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Text style={[styles.sectionTitle, { marginBottom: 0, flex: 1, minWidth: 0 }]} numberOfLines={1} adjustsFontSizeToFit>
              {treinoHoje ? "Próximo Treino" : "Sua Ficha de Treino"}
            </Text>
            <TouchableOpacity style={styles.btnVerTodos} onPress={abrirTreinos} activeOpacity={0.8}>
              <Text style={styles.btnVerTodosText}>Ver treinos</Text>
              <Ionicons name="chevron-forward" size={14} color="#FF6B00" />
            </TouchableOpacity>
          </View>

          <AutonomoHeroCard
            treinoHoje={treinoHoje}
            onIniciarTreino={(id) => navigation.navigate("WorkoutPreview", { treinoId: id, conexaoId: null })}
            onNovoTreino={abrirNovoTreino}
          />
        </View>

        <View style={styles.dashboardSection}>
          <Text style={styles.sectionTitle}>ACESSO RÁPIDO</Text>
          {quickNavCards.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[styles.autonomoFeatureCard, { paddingVertical: 13 }, item.locked && styles.autonomoFeatureCardLocked]}
              activeOpacity={0.85}
              onPress={item.onPress}
            >
              <LinearGradient
                colors={
                  item.locked
                    ? ["rgba(255, 132, 0, 0.06)", "transparent"]
                    : [item.accent === "#00E676" ? "rgba(0, 230, 118, 0.1)" : "rgba(255, 107, 0, 0.1)", "transparent"]
                }
                style={styles.absoluteFill}
              />
              <View
                style={[
                  styles.autonomoFeatureIconBox,
                  item.accent === "#00E676" && { backgroundColor: "rgba(0, 230, 118, 0.12)", borderColor: "rgba(0, 230, 118, 0.35)" },
                ]}
              >
                {item.iconLib === "ion" ? (
                  <Ionicons name={item.icon} size={20} color={item.accent} />
                ) : (
                  <MaterialCommunityIcons name={item.icon} size={20} color={item.accent} />
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0, marginLeft: 12, marginRight: 8 }}>
                <Text style={styles.autonomoFeatureTitle} numberOfLines={1}>
                  {item.label}
                </Text>
                <Text style={styles.autonomoFeatureDesc} numberOfLines={1}>
                  {item.desc}
                </Text>
              </View>
              {item.locked ? <ProBadge tier="pro" compact /> : <Ionicons name="chevron-forward" size={18} color={item.accent} />}
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.dashboardSection}>
          <Text style={styles.sectionTitle}>Acompanhamento Profissional</Text>
          <TouchableOpacity style={styles.autonomoBannerMatch} activeOpacity={0.85} onPress={mudarParaMatch}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.14)", "transparent"]} style={styles.absoluteFill} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.autonomoBannerTitle}>
                {aguardandoMatch ? "Suas preferências de Match estão salvas" : "Quer acompanhamento profissional?"}
              </Text>
              <Text style={styles.autonomoBannerDesc}>
                {aguardandoMatch
                  ? "Continue treinando por aqui e volte à busca de personal quando quiser."
                  : "Encontre o personal ideal para o seu objetivo via Match."}
              </Text>
            </View>
            <View style={styles.autonomoBannerBtn}>
              <Text style={styles.autonomoBannerBtnText}>{aguardandoMatch ? "BUSCAR" : "ENCONTRAR"}</Text>
              <Ionicons name="arrow-forward" size={14} color="#FF6B00" />
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <FeedbackModal
        visible={modalLogoutVisivel}
        variant="danger"
        title="Sair da Conta"
        message="Deseja realmente desconectar sua conta deste dispositivo?"
        confirmText="SAIR"
        cancelText="Cancelar"
        loading={saindoConta}
        onConfirm={confirmarLogout}
        onCancel={fecharModalLogout}
      />

      <FeedbackModal
        visible={feedbackModal.visible}
        variant={feedbackModal.variant}
        title={feedbackModal.title}
        message={feedbackModal.message}
        confirmText={feedbackModal.confirmText}
        cancelText={feedbackModal.cancelText}
        loading={feedbackModal.loading}
        onConfirm={handleFeedbackConfirm}
        onCancel={feedbackModal.cancelText ? closeFeedback : undefined}
      />
    </View>
  );
}
