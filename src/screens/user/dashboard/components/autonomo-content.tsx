import React, { useState } from "react";
import { Image, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { parsePreferenciasAluno } from "../../../onboarding/aluno-setup/aluno-onboarding-routing";
import type { DiaSemana } from "../constants";
import { styles } from "../styles";
import type { FeatureKey } from "../../../../contexts/entitlements-context";
import type { DashboardFeedbackState } from "../use-dashboard";

interface AutonomoContentProps {
  aluno: any;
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
  showEmBreve: (nome: string) => void;
}

export function AutonomoContent({
  aluno, semanaAtual, temTreinosNaSemana, refreshing,
  modalLogoutVisivel, saindoConta, feedbackModal, hasFeature, navigation,
  onRefresh, handleLogout, confirmarLogout, fecharModalLogout,
  closeFeedback, handleFeedbackConfirm, irParaMeuPerfil,
  mudarParaMatch, showProBloqueado,
}: AutonomoContentProps) {
  const [imgErroAluno, setImgErroAluno] = useState(false);
  const prefsAluno = parsePreferenciasAluno(aluno?.preferencias);
  const aguardandoMatch = Boolean(aluno?.aguardando_match || prefsAluno.aguardando_match);

  const quickNavCards = [
    {
      key: "meus_treinos",
      label: "Meus Treinos",
      desc: "Fichas criadas, semanas e sessões",
      icon: "clipboard-list-outline" as const,
      iconLib: "mci" as const,
      accent: "#FF6B00",
      onPress: () => navigation.navigate("WorkoutList", { modoAutonomo: true }),
    },
    {
      key: "evolucao_bio",
      label: "Evolução & Bioimpedância",
      desc: "Histórico, cargas, medidas e laudos",
      icon: "trending-up-outline" as const,
      iconLib: "ion" as const,
      accent: "#00E676",
      onPress: () => navigation.navigate("Progress", { modoAutonomo: true }),
    },
  ];

  const proFeatures: { key: string; label: string; desc: string; icon: string; iconLib: "ion" | "mci"; locked: boolean }[] = [
    { key: "treino_livre_manual", label: "Treino Livre", desc: "Registre seus treinos manualmente", icon: "barbell-outline", iconLib: "ion", locked: false },
    { key: "criar_treino", label: "Montar Treino Completo", desc: "Exercícios, séries, repetições e cargas", icon: "clipboard-text-outline", iconLib: "mci", locked: false },
    { key: "treino_ia", label: "Gerar Treino com IA", desc: "Treino personalizado por inteligência artificial", icon: "sparkles", iconLib: "ion", locked: !hasFeature("treino_ia") },
    { key: "importar_pdf_ia", label: "Importar Ficha PDF/Foto", desc: "Escaneie fichas de treino com IA", icon: "document-text-outline", iconLib: "ion", locked: !hasFeature("importar_pdf_ia") },
    { key: "bioimpedancia_ia", label: "Bioimpedância com IA", desc: "Análise corporal inteligente", icon: "body-outline", iconLib: "ion", locked: !hasFeature("bioimpedancia_ia") },
  ];

  const handleFeaturePress = (feat: typeof proFeatures[number]) => {
    if (feat.locked) {
      showProBloqueado();
    } else if (feat.key === "treino_livre_manual") {
      navigation.navigate("QuickWorkoutLog", {
        pesoCorporal: aluno?.peso ? Number(aluno.peso) || null : null,
      });
    } else if (feat.key === "criar_treino") {
      navigation.navigate("WorkoutCreator", { isAutonomous: true });
    } else if (feat.key === "treino_ia") {
      navigation.navigate("WorkoutCreator", { isAutonomous: true, openAI: true });
    } else if (feat.key === "importar_pdf_ia") {
      navigation.navigate("WorkoutCreator", { isAutonomous: true, openImport: true });
    } else if (feat.key === "bioimpedancia_ia") {
      navigation.navigate("Bioimpedancia", { autonomo: true });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.studentHeader}>
        <View style={styles.studentHeaderLeft}>
          {aluno.foto_url && !imgErroAluno ? (
            <Image source={{ uri: aluno.foto_url }} style={styles.studentAvatar} onError={() => setImgErroAluno(true)} />
          ) : (
            <View style={[styles.studentAvatar, { backgroundColor: "#1A1A1A", justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "#333" }]}>
              <Ionicons name="person" size={20} color="#666" />
            </View>
          )}
          <View style={{ marginLeft: 12 }}>
            <Text style={styles.studentGreeting}>Olá, <Text style={{ color: "#FFF" }}>{aluno.nome?.split(" ")[0]}</Text></Text>
            <Text style={styles.studentSub}>Treinando por conta própria</Text>
          </View>
        </View>
        <View style={styles.studentHeaderRight}>
          <TouchableOpacity style={styles.btnIcon} onPress={irParaMeuPerfil}>
            <Ionicons name="person-outline" size={22} color="#FF6B00" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnIcon, { marginLeft: 10, backgroundColor: "rgba(255, 59, 48, 0.1)" }]} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}>
        {aguardandoMatch ? (
          <View style={styles.dashboardSection}>
            <TouchableOpacity style={styles.autonomoBannerMatch} activeOpacity={0.85} onPress={mudarParaMatch}>
              <LinearGradient colors={["rgba(255, 107, 0, 0.16)", "transparent"]} style={styles.absoluteFill} />
              <View style={{ flex: 1 }}>
                <Text style={styles.autonomoBannerTitle}>Suas preferências de Match estão salvas</Text>
                <Text style={styles.autonomoBannerDesc}>
                  Continue treinando por aqui e volte à busca de personal quando quiser.
                </Text>
              </View>
              <View style={styles.autonomoBannerBtn}>
                <Text style={styles.autonomoBannerBtnText}>BUSCAR</Text>
                <Ionicons name="arrow-forward" size={14} color="#FF6B00" />
              </View>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.dashboardSection}>
          <Text style={styles.sectionTitle}>ACESSO RÁPIDO</Text>

          {quickNavCards.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={styles.autonomoFeatureCard}
              activeOpacity={0.85}
              onPress={item.onPress}
            >
              <LinearGradient
                colors={[
                  item.accent === "#00E676" ? "rgba(0, 230, 118, 0.1)" : "rgba(255, 107, 0, 0.1)",
                  "transparent",
                ]}
                style={styles.absoluteFill}
              />
              <View
                style={[
                  styles.autonomoFeatureIconBox,
                  item.accent === "#00E676" && {
                    backgroundColor: "rgba(0, 230, 118, 0.12)",
                    borderColor: "rgba(0, 230, 118, 0.35)",
                  },
                ]}
              >
                {item.iconLib === "ion" ? (
                  <Ionicons name={item.icon} size={22} color={item.accent} />
                ) : (
                  <MaterialCommunityIcons name={item.icon} size={22} color={item.accent} />
                )}
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.autonomoFeatureTitle}>{item.label}</Text>
                <Text style={styles.autonomoFeatureDesc}>{item.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={item.accent} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.dashboardSection}>
          <Text style={styles.sectionTitle}>CRIAR E REGISTRAR</Text>

          {proFeatures.map((feat) => (
            <TouchableOpacity
              key={feat.key}
              style={[styles.autonomoFeatureCard, feat.locked && styles.autonomoFeatureCardLocked]}
              activeOpacity={0.85}
              onPress={() => handleFeaturePress(feat)}
            >
              <LinearGradient
                colors={feat.locked ? ["rgba(113, 113, 122, 0.05)", "transparent"] : ["rgba(255, 107, 0, 0.1)", "transparent"]}
                style={styles.absoluteFill}
              />
              <View style={[styles.autonomoFeatureIconBox, feat.locked && { backgroundColor: "rgba(113, 113, 122, 0.12)", borderColor: "rgba(113, 113, 122, 0.3)" }]}>
                {feat.iconLib === "ion" ? (
                  <Ionicons name={feat.icon as any} size={22} color={feat.locked ? "#71717A" : "#FF6B00"} />
                ) : (
                  <MaterialCommunityIcons name={feat.icon as any} size={22} color={feat.locked ? "#71717A" : "#FF6B00"} />
                )}
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={[styles.autonomoFeatureTitle, feat.locked && { color: "#71717A" }]}>{feat.label}</Text>
                <Text style={styles.autonomoFeatureDesc}>{feat.desc}</Text>
              </View>
              {feat.locked ? (
                <View style={styles.autonomoProBadge}>
                  <Ionicons name="lock-closed" size={10} color="#FFD700" />
                  <Text style={styles.autonomoProBadgeText}>PRO</Text>
                </View>
              ) : (
                <Ionicons name="chevron-forward" size={18} color="#FF6B00" />
              )}
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.dashboardSection}>
          <Text style={styles.sectionTitle}>Sua Consistência</Text>
          <View style={styles.calendarRow}>
            {semanaAtual.map((dia, i) => {
              const isConcluido = dia.status === "concluido";
              const isHoje = dia.status === "hoje";
              return (
                <View key={i} style={[styles.dayBox, isHoje && styles.dayBoxHoje, isConcluido && { borderColor: "rgba(0, 230, 118, 0.4)", backgroundColor: "rgba(0, 230, 118, 0.08)" }]}>
                  <Text style={[styles.dayLabel, isHoje && { color: "#FF6B00" }, isConcluido && { color: "#00E676", fontWeight: "bold" }]}>{dia.dia}</Text>
                  <Text style={[styles.dayDate, isHoje && { color: "#FFF" }, isConcluido && { color: "#00E676", fontWeight: "bold" }]}>{dia.data}</Text>
                  {isConcluido ? (
                    <View style={[styles.statusDot, { backgroundColor: "#00E676", shadowColor: "#00E676", shadowOpacity: 0.8, shadowRadius: 6, justifyContent: "center", alignItems: "center" }]}>
                      <Ionicons name="checkmark-sharp" size={10} color="#000" />
                    </View>
                  ) : (
                    <View style={[styles.statusDot, isHoje ? { backgroundColor: "#FF6B00", shadowColor: "#FF6B00", shadowOpacity: 0.8, shadowRadius: 5 } : { backgroundColor: "transparent" }]} />
                  )}
                </View>
              );
            })}
          </View>
          {!temTreinosNaSemana && (
            <Text style={styles.emptyHintText}>Nenhum treino concluído nos últimos 7 dias. Vamos mudar isso?</Text>
          )}
        </View>

        {!aguardandoMatch ? (
          <View style={styles.dashboardSection}>
            <TouchableOpacity style={styles.autonomoBannerMatch} activeOpacity={0.85} onPress={mudarParaMatch}>
              <LinearGradient colors={["rgba(255, 107, 0, 0.12)", "transparent"]} style={styles.absoluteFill} />
              <View style={{ flex: 1 }}>
                <Text style={styles.autonomoBannerTitle}>Quer acompanhamento profissional?</Text>
                <Text style={styles.autonomoBannerDesc}>Encontre o personal ideal para o seu objetivo.</Text>
              </View>
              <View style={styles.autonomoBannerBtn}>
                <Text style={styles.autonomoBannerBtnText}>ENCONTRAR</Text>
                <Ionicons name="arrow-forward" size={14} color="#FF6B00" />
              </View>
            </TouchableOpacity>
          </View>
        ) : null}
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
