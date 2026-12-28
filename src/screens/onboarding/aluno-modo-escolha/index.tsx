import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../../components/ui/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { AlunoAutonomoPaywallModal } from "../../../components/planos/aluno-autonomo-paywall-modal";
import { DownsellOfferModal } from "../../../components/planos/downsell-offer-modal";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { supabase } from "../../../services/supabase";
import { moderateScale, scale, verticalScale } from "../../../utils/responsive";
import { hasPreferenciasMatchAluno } from "../aluno-setup/aluno-onboarding-routing";
import { sairDaConta } from "../../../services/auth/sair-da-conta";
import { jaTreinouComoAutonomo, preferenciasComConexaoVista } from "../../../services/auth/transicao-aluno";

export function AlunoModoEscolha({ navigation, route }: any) {
  const conexaoEncerradaId: string | null = route?.params?.conexaoEncerradaId ? String(route.params.conexaoEncerradaId) : null;
  const [salvando, setSalvando] = useState(false);
  const [paywallAutonomoVisivel, setPaywallAutonomoVisivel] = useState(false);
  const [downsellAlunoVisivel, setDownsellAlunoVisivel] = useState(false);
  const [erroModal, setErroModal] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: "",
  });

  const entrarDashboardAutonomo = () => {
    setPaywallAutonomoVisivel(false);
    setDownsellAlunoVisivel(false);
    navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: { modoAutonomo: true } }] });
  };

  const voltarDaEscolhaAutonomo = async () => {
    setPaywallAutonomoVisivel(false);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("usuarios").update({ modo_uso: "indefinido" }).eq("id", user.id);
      }
    } catch {}
  };

  const voltarAoInicio = async () => {
    setSalvando(true);
    try {
      await sairDaConta().catch(() => {});
      navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
    } finally {
      setSalvando(false);
    }
  };

  const escolherModo = async (modo: "match" | "autonomo") => {
    setSalvando(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: userData } = await supabase
        .from("usuarios")
        .select("nome, cidade, telefone, setup_completo, preferencias")
        .eq("id", user.id)
        .maybeSingle();

      const atualizacao: Record<string, unknown> = { modo_uso: modo };
      if (conexaoEncerradaId) {
        atualizacao.preferencias = preferenciasComConexaoVista(userData?.preferencias, conexaoEncerradaId);
      }
      const { error: updateErr } = await supabase.from("usuarios").update(atualizacao).eq("id", user.id);

      if (updateErr) throw updateErr;

      if (modo === "autonomo") {
        const veterano = conexaoEncerradaId ? true : await jaTreinouComoAutonomo(user.id).catch(() => false);
        if (veterano) {
          entrarDashboardAutonomo();
          return;
        }
        setPaywallAutonomoVisivel(true);
        return;
      }

      if (hasPreferenciasMatchAluno(userData)) {
        navigation.reset({ index: 0, routes: [{ name: "UsuarioTabs" }] });
      } else {
        navigation.navigate("AlunoSetup", { etapa: "match", origemEscolha: true });
      }
    } catch (error: any) {
      setErroModal({
        visible: true,
        message: error?.message || "Não foi possível salvar sua escolha agora. Tente novamente.",
      });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerArea}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>ESCOLHA SEU MODO</Text>
          </View>
          <Text style={styles.title}>Como você quer treinar?</Text>
          <Text style={styles.subtitle}>
            Você pode mudar de modo quando quiser no seu perfil.
          </Text>
        </View>

        {conexaoEncerradaId ? (
          <View style={styles.avisoEncerrada} accessibilityRole="summary">
            <Ionicons name="information-circle-outline" size={20} color="#9CA3AF" />
            <Text style={styles.avisoTexto}>
              Sua parceria com o personal foi encerrada. Seus treinos e sua evolução continuam salvos. Escolha como seguir daqui.
            </Text>
          </View>
        ) : null}

        <View style={styles.cardsArea}>
          <TouchableOpacity
            style={[styles.card, styles.cardGreen]}
            activeOpacity={0.85}
            onPress={() => escolherModo("autonomo")}
            disabled={salvando}
          >
            <LinearGradient
              colors={["rgba(0, 230, 118, 0.08)", "transparent"]}
              style={styles.cardGradient}
            />
            <View style={[styles.cardIconBox, styles.cardIconGreen]}>
              <MaterialCommunityIcons name="arm-flex" size={28} color="#00E676" />
            </View>
            <Text style={styles.cardTitle}>Quero treinar por conta própria</Text>
            <Text style={styles.cardDesc}>
              Monte fichas, registre treinos, acompanhe sua evolução e desbloqueie recursos com IA. Sem questionário de Match.
            </Text>
            <View style={[styles.cardBadge, styles.cardBadgeGreen]}>
              <Text style={[styles.cardBadgeText, { color: "#00E676" }]}>ACESSO DIRETO AO PAINEL</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.card, styles.cardOrange]}
            activeOpacity={0.85}
            onPress={() => escolherModo("match")}
            disabled={salvando}
          >
            <LinearGradient
              colors={["rgba(255, 107, 0, 0.12)", "transparent"]}
              style={styles.cardGradient}
            />
            <View style={styles.cardIconBox}>
              <MaterialCommunityIcons name="account-search" size={28} color="#FF6B00" />
            </View>
            <Text style={styles.cardTitle}>Quero encontrar um personal</Text>
            <Text style={styles.cardDesc}>
              Responda rapidamente suas preferências e objetivos para o algoritmo selecionar os melhores treinadores.
            </Text>
            <View style={styles.cardBadge}>
              <Ionicons name="compass" size={12} color="#FF6B00" />
              <Text style={styles.cardBadgeText}>MATCH INTELIGENTE</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.footerArea}>
          <Pressable
            onPress={voltarAoInicio}
            disabled={salvando}
            hitSlop={{ top: 12, bottom: 12, left: 20, right: 20 }}
            accessibilityRole="button"
            accessibilityLabel="Voltar ao início"
            style={({ pressed }) => [styles.footerBtn, pressed && !salvando && styles.footerBtnPressed]}
          >
            <Ionicons name="chevron-back" size={15} color="#FF6B00" />
            <Text style={styles.footerBtnText}>Voltar ao início</Text>
          </Pressable>
        </View>
      </ScrollView>

      {salvando ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FF6B00" />
        </View>
      ) : null}

      <FeedbackModal
        visible={erroModal.visible}
        variant="danger"
        title="Ops!"
        message={erroModal.message}
        onConfirm={() => setErroModal({ visible: false, message: "" })}
      />

      <AlunoAutonomoPaywallModal
        visible={paywallAutonomoVisivel}
        onBack={voltarDaEscolhaAutonomo}
        onContinueFree={() => {
          setPaywallAutonomoVisivel(false);
          setTimeout(() => setDownsellAlunoVisivel(true), 180);
        }}
        onSubscribed={entrarDashboardAutonomo}
      />

      <DownsellOfferModal
        visible={downsellAlunoVisivel}
        audience="aluno"
        onDismiss={entrarDashboardAutonomo}
        onSuccess={entrarDashboardAutonomo}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#050505" },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: scale(20),
    paddingTop: verticalScale(24),
    paddingBottom: verticalScale(20),
  },
  headerArea: {
    alignItems: "center",
    marginBottom: verticalScale(20),
  },
  avisoEncerrada: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: scale(10),
    padding: scale(14),
    marginBottom: verticalScale(16),
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1F1F2A",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  avisoTexto: {
    flex: 1,
    fontFamily: "DMSans_400Regular",
    fontSize: moderateScale(13),
    lineHeight: moderateScale(18),
    color: "#D4D4D8",
  },
  pill: {
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    borderRadius: 999,
    paddingHorizontal: scale(11),
    paddingVertical: verticalScale(5),
    marginBottom: verticalScale(12),
  },
  pillText: {
    fontFamily: "DMSans_700Bold",
    fontSize: 11,
    fontWeight: "800",
    color: "#FF6B00",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(26),
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.4,
    textAlign: "center",
    marginBottom: verticalScale(6),
  },
  subtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: moderateScale(13.5),
    color: "#9CA3AF",
    lineHeight: moderateScale(19),
    textAlign: "center",
  },
  cardsArea: {
    flexGrow: 1,
    justifyContent: "center",
    gap: verticalScale(16),
    paddingVertical: verticalScale(8),
  },
  card: {
    backgroundColor: "#0B0B11",
    borderRadius: moderateScale(20),
    borderWidth: 1,
    borderColor: "#1E1E2B",
    padding: scale(22),
    overflow: "hidden",
    position: "relative",
  },
  cardGreen: {
    borderColor: "rgba(0, 230, 118, 0.22)",
  },
  cardOrange: {
    borderColor: "rgba(255, 107, 0, 0.25)",
  },
  cardGradient: { ...(StyleSheet.absoluteFill as object) },
  cardIconBox: {
    width: scale(52),
    height: scale(52),
    borderRadius: moderateScale(14),
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: verticalScale(14),
  },
  cardIconGreen: {
    backgroundColor: "rgba(0, 230, 118, 0.14)",
    borderColor: "rgba(0, 230, 118, 0.35)",
  },
  cardTitle: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(18),
    color: "#FFFFFF",
    marginBottom: verticalScale(6),
  },
  cardDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: moderateScale(13),
    color: "#A1A1AA",
    lineHeight: moderateScale(19),
    marginBottom: verticalScale(14),
  },
  cardBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(255, 107, 0, 0.1)",
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(5),
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
    gap: scale(5),
  },
  cardBadgeGreen: {
    backgroundColor: "rgba(0, 230, 118, 0.1)",
    borderColor: "rgba(0, 230, 118, 0.3)",
  },
  cardBadgeText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(10),
    color: "#FF6B00",
    letterSpacing: 0.5,
  },
  footerArea: {
    alignItems: "center",
    paddingTop: verticalScale(16),
    paddingBottom: verticalScale(4),
  },
  footerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: verticalScale(10),
    paddingHorizontal: scale(16),
    borderRadius: 12,
  },
  footerBtnPressed: {
    opacity: 0.65,
  },
  footerBtnText: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 14,
    color: "#FF6B00",
    fontWeight: "600",
  },
  loadingOverlay: {
    ...(StyleSheet.absoluteFill as object),
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
});
