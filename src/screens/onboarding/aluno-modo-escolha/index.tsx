import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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

export function AlunoModoEscolha({ navigation }: any) {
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
    } catch {
      // Mantém na tela de escolha sem perder os dados da Etapa 1
    }
  };

  const escolherModo = async (modo: "match" | "autonomo") => {
    setSalvando(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: userData }, { error: updateErr }] = await Promise.all([
        supabase
          .from("usuarios")
          .select("nome, cidade, telefone, setup_completo, preferencias")
          .eq("id", user.id)
          .maybeSingle(),
        supabase.from("usuarios").update({ modo_uso: modo }).eq("id", user.id),
      ]);

      if (updateErr) throw updateErr;

      if (modo === "autonomo") {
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
          <View style={styles.logoBadge}>
            <Ionicons name="flash" size={22} color="#FF6B00" />
          </View>
          <Text style={styles.heroTitle}>COMO VOCÊ DESEJA{"\n"}UTILIZAR O MATCHTRAINER?</Text>
          <Text style={styles.heroSub}>
            Escolha o caminho que faz mais sentido para o seu momento. Você pode mudar depois no perfil.
          </Text>
        </View>

        <View style={styles.cardsArea}>
          <TouchableOpacity
            style={styles.card}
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
            style={styles.card}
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
              <Ionicons name="sparkles" size={12} color="#FF6B00" />
              <Text style={styles.cardBadgeText}>MATCH INTELIGENTE</Text>
            </View>
          </TouchableOpacity>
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
    justifyContent: "center",
    paddingHorizontal: scale(20),
    paddingTop: verticalScale(24),
    paddingBottom: verticalScale(40),
  },
  headerArea: {
    paddingHorizontal: scale(4),
    paddingBottom: verticalScale(24),
    alignItems: "center",
  },
  logoBadge: {
    width: scale(52),
    height: scale(52),
    borderRadius: moderateScale(16),
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 107, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: verticalScale(18),
  },
  heroTitle: {
    fontFamily: "BebasNeue_400Regular",
    fontSize: moderateScale(34),
    color: "#FFFFFF",
    textAlign: "center",
    letterSpacing: 1,
    lineHeight: moderateScale(38),
    marginBottom: verticalScale(10),
  },
  heroSub: {
    fontFamily: "DMSans_400Regular",
    fontSize: moderateScale(14),
    color: "#A1A1AA",
    textAlign: "center",
    lineHeight: moderateScale(20),
    maxWidth: scale(300),
  },
  cardsArea: { gap: verticalScale(16) },
  card: {
    backgroundColor: "#0B0B11",
    borderRadius: moderateScale(20),
    borderWidth: 1,
    borderColor: "#1E1E2B",
    padding: scale(22),
    overflow: "hidden",
    position: "relative",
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
  loadingOverlay: {
    ...(StyleSheet.absoluteFill as object),
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
});
