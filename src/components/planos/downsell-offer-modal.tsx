import React, { useState } from "react";
import { ActivityIndicator, Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { BlurView } from "expo-blur";
import { comprarPlano, restaurarCompras } from "../../services/billing/billing-service";
import { useEntitlements } from "../../contexts/entitlements-context";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";
import { FeedbackModal, type FeedbackModalVariant } from "../ui/feedback-modal";

interface DownsellOfferModalProps {
  visible: boolean;
  audience: "personal" | "aluno";
  onDismiss: () => void;
  onSuccess?: () => void;
}

type OfferPlanCode = "personal_pro_anual_oferta" | "personal_elite_anual_oferta" | "aluno_pro_anual_oferta";

interface OfferOption {
  planCode: OfferPlanCode;
  label: string;
  annualPrice: string;
  monthlyEquivalent: string;
  discountPill: string;
  bullets: string[];
  cta: string;
}

interface OfferConfig {
  kicker: string;
  title: string;
  options: OfferOption[];
  dismiss: string;
}

// Preços oficiais (Fase C). Descontos calculados sobre 12 × mensalidade.
const OFFER_CONFIG: Record<"personal" | "aluno", OfferConfig> = {
  personal: {
    kicker: "OFERTA DE BOAS-VINDAS (48H) • ATÉ 68% OFF",
    title: "Escolha seu plano anual com desconto",
    options: [
      {
        planCode: "personal_pro_anual_oferta",
        label: "Personal Pro",
        annualPrice: "R$ 199,90/ano",
        monthlyEquivalent: "R$ 16,66/mês (58% OFF sobre 12 × R$ 39,90)",
        discountPill: "58% OFF",
        bullets: [
          "Até 20 vagas de alunos + 10 leads/mês no Match",
          "80 créditos de IA/mês (Treino IA, Importar PDF e Bioimpedância)",
          "Vitrine Pro completa + Extrato Financeiro PDF",
        ],
        cta: "Assinar Pro Anual (R$ 199,90)",
      },
      {
        planCode: "personal_elite_anual_oferta",
        label: "Personal Elite",
        annualPrice: "R$ 299,90/ano",
        monthlyEquivalent: "R$ 24,99/mês (68% OFF sobre 12 × R$ 79,90)",
        discountPill: "68% OFF",
        bullets: [
          "Vagas de alunos e leads ilimitados no Match",
          "250 créditos de IA/mês + Estrategista IA",
          "Estúdio de Autoridade, congelar plano e Boost incluso",
        ],
        cta: "Assinar Elite Anual (R$ 299,90)",
      },
    ],
    dismiss: "Continuar sem assinar",
  },
  aluno: {
    kicker: "OFERTA DE BOAS-VINDAS (48H) • 66% OFF",
    title: "Aluno Pro Anual por R$ 4,99/mês",
    options: [
      {
        planCode: "aluno_pro_anual_oferta",
        label: "Aluno Pro",
        annualPrice: "R$ 59,90/ano",
        monthlyEquivalent: "R$ 4,99/mês (66% OFF sobre 12 × R$ 14,90)",
        discountPill: "66% OFF",
        bullets: [
          "Treinos sob medida com Inteligência Artificial",
          "Importação automática de fichas em PDF ou foto",
          "Leitura inteligente de Bioimpedância + 15 créditos/mês",
        ],
        cta: "Assinar Aluno Pro Anual",
      },
    ],
    dismiss: "Continuar no plano grátis",
  },
};

export function DownsellOfferModal({ visible, audience, onDismiss, onSuccess }: DownsellOfferModalProps) {
  const navigation = useNavigation<any>();
  const { refreshEntitlements } = useEntitlements();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
    isSuccess?: boolean;
  }>({ visible: false, variant: "info", title: "", message: "" });

  const cfg = OFFER_CONFIG[audience];
  const [opcaoIdx, setOpcaoIdx] = useState(0);
  const opcao = cfg.options[Math.min(opcaoIdx, cfg.options.length - 1)];

  const handleComprar = async () => {
    setLoading(true);
    try {
      const res = await comprarPlano(opcao.planCode);
      if (res.ok) {
        await refreshEntitlements();
        setFeedback({
          visible: true,
          variant: "success",
          title: "Assinatura Ativada",
          message: res.mensagem || "Seu plano anual com desconto já está ativo!",
          isSuccess: true,
        });
        return;
      }
      if (res.canceled) return;
      setFeedback({
        visible: true,
        variant: res.fallback ? "info" : "warning",
        title: res.fallback ? "Assinatura Nativa" : "Não foi possível concluir",
        message: res.mensagem || "Tente novamente em instantes.",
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

  const abrirLegal = () => {
    onDismiss();
    navigation.navigate("TermosDeUso", { somenteLeitura: true, origem: "DownsellOfferModal" });
  };

  return (
    <>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
        <View style={s.overlay}>
          <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={s.card}>
            <View style={s.badge}>
              <Ionicons name="pricetag" size={12} color="#FF6B00" />
              <Text style={s.badgeText}>{cfg.kicker}</Text>
            </View>

            <Text style={s.title}>{cfg.title}</Text>

            {cfg.options.length > 1 ? (
              <View style={s.optionsRow}>
                {cfg.options.map((op, idx) => {
                  const ativo = op.planCode === opcao.planCode;
                  return (
                    <TouchableOpacity
                      key={op.planCode}
                      style={[s.optionCard, ativo && s.optionCardActive]}
                      onPress={() => setOpcaoIdx(idx)}
                      disabled={loading}
                      activeOpacity={0.85}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: ativo }}
                    >
                      <View style={s.discountPill}>
                        <Text style={s.discountPillText}>{op.discountPill}</Text>
                      </View>
                      <Text style={s.optionTitle} numberOfLines={1} adjustsFontSizeToFit>
                        {op.label}
                      </Text>
                      <Text style={s.optionPrice} numberOfLines={1} adjustsFontSizeToFit>
                        {op.annualPrice}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}

            <View style={s.priceBox}>
              <Text style={s.annualPrice}>{opcao.annualPrice}</Text>
              <Text style={s.monthlyPrice}>{opcao.monthlyEquivalent}</Text>
            </View>

            <View style={s.bulletsBox}>
              {opcao.bullets.map((item, idx) => (
                <View key={idx} style={s.bulletRow}>
                  <Ionicons name="checkmark-circle" size={16} color="#00E676" />
                  <Text style={s.bulletText}>{item}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity style={s.ctaBtn} onPress={handleComprar} disabled={loading} activeOpacity={0.85}>
              {loading ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Text style={s.ctaBtnText}>{opcao.cta}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={s.dismissBtn} onPress={onDismiss} disabled={loading} activeOpacity={0.75}>
              <Text style={s.dismissBtnText}>{cfg.dismiss}</Text>
            </TouchableOpacity>

            <View style={s.legalRow}>
              <TouchableOpacity onPress={handleRestaurar} disabled={loading}>
                <Text style={s.legalLink}>Restaurar compras</Text>
              </TouchableOpacity>
              <Text style={s.legalDot}>•</Text>
              <TouchableOpacity onPress={abrirLegal}>
                <Text style={s.legalLink}>Termos de Uso</Text>
              </TouchableOpacity>
              <Text style={s.legalDot}>•</Text>
              <TouchableOpacity onPress={abrirLegal}>
                <Text style={s.legalLink}>Privacidade</Text>
              </TouchableOpacity>
            </View>

            <Text style={s.autoRenewText}>
              Assinatura anual com renovação automática pela App Store ou Google Play. Cancele quando quiser nas
              configurações da loja até 24h antes da renovação.
            </Text>
          </View>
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
          if (ok) {
            onDismiss();
            onSuccess?.();
          }
        }}
      />
    </>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.86)", justifyContent: "center", alignItems: "center", paddingHorizontal: scale(18) },
  card: { width: "100%", maxWidth: 370, backgroundColor: "#0B0B11", borderRadius: moderateScale(24), borderWidth: 1.4, borderColor: "rgba(255,107,0,0.5)", padding: scale(22), alignItems: "center" },
  badge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,107,0,0.14)", borderWidth: 1, borderColor: "rgba(255,107,0,0.45)", borderRadius: 999, paddingHorizontal: scale(12), paddingVertical: verticalScale(4), marginBottom: verticalScale(12) },
  badgeText: { color: "#FF6B00", fontSize: moderateScale(10), fontWeight: "900", letterSpacing: 0.7 },
  title: { color: "#FFFFFF", fontSize: moderateScale(20), fontWeight: "900", textAlign: "center", marginBottom: verticalScale(12) },
  optionsRow: { flexDirection: "row", gap: scale(10), width: "100%", marginBottom: verticalScale(12) },
  optionCard: { flex: 1, backgroundColor: "#111119", borderRadius: moderateScale(14), borderWidth: 1.2, borderColor: "#242434", paddingVertical: verticalScale(10), paddingHorizontal: scale(8), alignItems: "center" },
  optionCardActive: { borderColor: "#FF6B00", backgroundColor: "rgba(255,107,0,0.08)" },
  discountPill: { backgroundColor: "rgba(0,230,118,0.16)", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 4 },
  discountPillText: { color: "#00E676", fontSize: moderateScale(9), fontWeight: "900" },
  optionTitle: { color: "#D4D4D8", fontSize: moderateScale(12), fontWeight: "800" },
  optionPrice: { color: "#FFFFFF", fontSize: moderateScale(14), fontWeight: "900", marginTop: 2 },
  priceBox: { width: "100%", backgroundColor: "#12121B", borderRadius: moderateScale(14), borderWidth: 1, borderColor: "rgba(0,230,118,0.35)", paddingVertical: verticalScale(12), alignItems: "center", marginBottom: verticalScale(14) },
  annualPrice: { color: "#00E676", fontSize: moderateScale(24), fontWeight: "900" },
  monthlyPrice: { color: "#D4D4D8", fontSize: moderateScale(12), fontWeight: "700", marginTop: 2 },
  bulletsBox: { width: "100%", gap: verticalScale(8), marginBottom: verticalScale(18) },
  bulletRow: { flexDirection: "row", alignItems: "center", gap: scale(8) },
  bulletText: { color: "#E4E4E7", fontSize: moderateScale(12), fontWeight: "600", flex: 1 },
  ctaBtn: { width: "100%", height: verticalScale(48), borderRadius: moderateScale(14), backgroundColor: "#FF6B00", justifyContent: "center", alignItems: "center" },
  ctaBtnText: { color: "#000000", fontSize: moderateScale(13), fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.5 },
  dismissBtn: { marginTop: verticalScale(12), paddingVertical: verticalScale(6) },
  dismissBtnText: { color: "#A1A1AA", fontSize: moderateScale(12.5), fontWeight: "700" },
  legalRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 6, marginTop: verticalScale(12) },
  legalLink: { color: "#71717A", fontSize: moderateScale(11), fontWeight: "700", textDecorationLine: "underline" },
  legalDot: { color: "#52525B", fontSize: moderateScale(11) },
  autoRenewText: { color: "#646474", fontSize: moderateScale(10), lineHeight: moderateScale(14), textAlign: "center", marginTop: verticalScale(8) },
});
