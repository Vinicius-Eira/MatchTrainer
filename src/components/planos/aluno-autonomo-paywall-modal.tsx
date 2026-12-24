import React, { useState } from "react";
import { Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { BlurView } from "expo-blur";
import { useEntitlements } from "../../contexts/entitlements-context";
import { comprarPlano, restaurarCompras } from "../../services/billing/billing-service";
import { abrirDocumentoLegal } from "../../services/legal/links-legais";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";
import { Botao } from "../ui/botao";
import { BotaoVoltar } from "../ui/botao-voltar";
import { FeedbackModal, type FeedbackModalVariant } from "../ui/feedback-modal";

interface AlunoAutonomoPaywallModalProps {
  visible: boolean;
  onBack?: () => void;
  onContinueFree: () => void;
  onSubscribed: () => void;
}

export function AlunoAutonomoPaywallModal({
  visible,
  onBack,
  onContinueFree,
  onSubscribed,
}: AlunoAutonomoPaywallModalProps) {
  const navigation = useNavigation<any>();
  const { refreshEntitlements } = useEntitlements();
  const [ciclo, setCiclo] = useState<"anual" | "mensal">("anual");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
    isSuccess?: boolean;
  }>({ visible: false, variant: "info", title: "", message: "" });

  const handleAssinar = async () => {
    setLoading(true);
    try {
      const res = await comprarPlano(ciclo === "anual" ? "aluno_pro_anual" : "aluno_pro");
      if (res.ok) {
        await refreshEntitlements();
        setFeedback({
          visible: true,
          variant: "success",
          title: "Aluno Pro Ativado",
          message: res.mensagem || "Todos os recursos de IA já estão liberados na sua conta!",
          isSuccess: true,
        });
        return;
      }
      if (res.canceled) return;
      setFeedback({
        visible: true,
        variant: res.fallback ? "info" : "warning",
        title: res.fallback ? "Assinatura Nativa" : "Erro na Assinatura",
        message: res.mensagem || "Não foi possível concluir a assinatura agora.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRestaurar = async () => {
    setLoading(true);
    try {
      const res = await restaurarCompras();
      if (res.ok) await refreshEntitlements();
      setFeedback({
        visible: true,
        variant: res.ok ? "success" : "info",
        title: res.ok ? "Compras Restauradas" : "Restaurar Compras",
        message: res.mensagem || "Verificação concluída.",
        isSuccess: res.ok,
      });
    } finally {
      setLoading(false);
    }
  };

  const abrirLegal = (documento: "termos" | "privacidade") => {
    abrirDocumentoLegal(documento, navigation, "AlunoAutonomoPaywall");
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={onBack || onContinueFree}
      >
        <View style={s.overlay}>
          <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
          <SafeAreaView style={s.safeWrap} edges={["top", "bottom"]}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={s.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={s.card}>
                {onBack ? (
                  <View style={s.topRow}>
                    <BotaoVoltar onPress={onBack} disabled={loading} accessibilityLabel="Voltar para escolha de modo" />
                    <View style={s.badge}>
                      <Ionicons name="ribbon-outline" size={12} color="#FF6B00" />
                      <Text style={s.badgeText}>ALUNO PRO • IA</Text>
                    </View>
                    <View style={{ width: scale(40) }} />
                  </View>
                ) : (
                  <View style={s.badge}>
                    <Ionicons name="ribbon-outline" size={12} color="#FF6B00" />
                    <Text style={s.badgeText}>ALUNO PRO • TREINO COM IA</Text>
                  </View>
                )}

                <Text style={s.title}>Evolua mais rápido treinando sozinho</Text>
                <Text style={s.subtitle}>
                  Desbloqueie geração de treinos com IA, leitura de fichas PDF/Foto e análise de Bioimpedância.
                </Text>

                <View style={s.optionsRow}>
                  <TouchableOpacity
                    style={[s.optionCard, ciclo === "mensal" && s.optionCardActive]}
                    onPress={() => setCiclo("mensal")}
                    activeOpacity={0.85}
                  >
                    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={s.optionTitle}>Mensal</Text>
                    <Text style={s.optionPrice}>R$ 14,90</Text>
                    <Text style={s.optionSub}>por mês</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[s.optionCard, ciclo === "anual" && s.optionCardActive]}
                    onPress={() => setCiclo("anual")}
                    activeOpacity={0.85}
                  >
                    <View style={s.bestPill}>
                      <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={s.bestPillText}>ECONOMIZE 44%</Text>
                    </View>
                    <Text style={s.optionTitle}>Anual</Text>
                    <Text style={s.optionPrice}>R$ 99,90</Text>
                    <Text style={s.optionSub}>Cobrança única • R$ 8,33/mês</Text>
                  </TouchableOpacity>
                </View>

                <Botao
                  title={`Assinar Aluno Pro (${ciclo === "anual" ? "R$ 99,90/ano" : "R$ 14,90/mês"})`}
                  variant="primary"
                  loading={loading}
                  onPress={handleAssinar}
                />

                <Botao
                  title="Continuar no plano grátis"
                  variant="ghost"
                  size="sm"
                  disabled={loading}
                  onPress={onContinueFree}
                  style={s.freeBtn}
                />

                <View style={s.legalRow}>
                  <TouchableOpacity onPress={handleRestaurar} disabled={loading}>
                    <Text style={s.legalLink}>Restaurar compras</Text>
                  </TouchableOpacity>
                  <Text style={s.legalDot}>•</Text>
                  <TouchableOpacity onPress={() => abrirLegal("termos")}>
                    <Text style={s.legalLink}>Termos de Uso</Text>
                  </TouchableOpacity>
                  <Text style={s.legalDot}>•</Text>
                  <TouchableOpacity onPress={() => abrirLegal("privacidade")}>
                    <Text style={s.legalLink}>Privacidade</Text>
                  </TouchableOpacity>
                </View>

                <Text style={s.autoRenewText}>
                  Renovação automática via App Store ou Google Play. Cancele quando quiser nas configurações da sua loja até 24h antes do próximo ciclo.
                </Text>
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      <FeedbackModal
        visible={feedback.visible}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        onConfirm={() => {
          const ok = feedback.isSuccess;
          setFeedback((prev) => ({ ...prev, visible: false }));
          if (ok) onSubscribed();
        }}
      />
    </>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)" },
  safeWrap: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: scale(18),
    paddingVertical: verticalScale(24),
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#0B0B11",
    borderRadius: moderateScale(24),
    borderWidth: 1.4,
    borderColor: "rgba(255,107,0,0.45)",
    padding: scale(20),
    alignItems: "center",
  },
  topRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: verticalScale(12),
  },
  badge: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,107,0,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,107,0,0.4)",
    borderRadius: 999,
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(4),
  },
  badgeText: { color: "#FF6B00", fontSize: moderateScale(10), fontWeight: "900", letterSpacing: 0.7 },
  title: { color: "#FFFFFF", fontSize: moderateScale(20), fontWeight: "900", textAlign: "center", marginBottom: verticalScale(6), marginTop: verticalScale(6) },
  subtitle: { color: "#A1A1AA", fontSize: moderateScale(12.5), lineHeight: moderateScale(18), textAlign: "center", marginBottom: verticalScale(16) },
  optionsRow: { flexDirection: "row", gap: scale(10), width: "100%", marginBottom: verticalScale(16) },
  optionCard: { flex: 1, minWidth: 0, backgroundColor: "#111119", borderRadius: moderateScale(14), borderWidth: 1.2, borderColor: "#242434", padding: scale(12), alignItems: "center", justifyContent: "center" },
  optionCardActive: { borderColor: "#FF6B00", backgroundColor: "rgba(255,107,0,0.08)" },
  bestPill: { backgroundColor: "rgba(0,230,118,0.16)", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 4 },
  bestPillText: { color: "#00E676", fontSize: moderateScale(9), fontWeight: "900" },
  optionTitle: { color: "#D4D4D8", fontSize: moderateScale(12), fontWeight: "800" },
  optionPrice: { color: "#FFFFFF", fontSize: moderateScale(18), fontWeight: "900", marginTop: 4 },
  optionSub: { color: "#8E8E93", fontSize: moderateScale(10.5), fontWeight: "600", marginTop: 2 },
  freeBtn: { marginTop: verticalScale(8) },
  legalRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 6, marginTop: verticalScale(10) },
  legalLink: { color: "#71717A", fontSize: moderateScale(11), fontWeight: "700", textDecorationLine: "underline" },
  legalDot: { color: "#52525B", fontSize: moderateScale(11) },
  autoRenewText: { color: "#646474", fontSize: moderateScale(10), lineHeight: moderateScale(14), textAlign: "center", marginTop: verticalScale(8) },
});
