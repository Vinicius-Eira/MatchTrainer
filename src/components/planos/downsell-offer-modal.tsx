import React, { useState } from "react";
import { Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { BlurView } from "expo-blur";
import { comprarPlano, restaurarCompras } from "../../services/billing/billing-service";
import { abrirDocumentoLegal } from "../../services/legal/links-legais";
import { useEntitlements } from "../../contexts/entitlements-context";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";
import { Botao } from "../ui/botao";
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

const OFFER_CONFIG: Record<"personal" | "aluno", OfferConfig> = {
  personal: {
    kicker: "OFERTA DE BOAS-VINDAS (48H) • ATÉ 71% OFF",
    title: "Escolha seu plano anual com desconto",
    options: [
      {
        planCode: "personal_pro_anual_oferta",
        label: "Personal Pro",
        annualPrice: "R$ 199,90/ano",
        monthlyEquivalent: "Cobrança única anual • equivale a R$ 16,66/mês",
        discountPill: "58% OFF",
        bullets: [
          "Até 20 vagas de alunos + 10 leads/mês no Match",
          "80 créditos de IA/mês (Treino IA, Importar PDF e Bioimpedância)",
          "Vitrine Pro completa, Extrato Financeiro PDF e Estúdio de Cards limpo na cor da sua marca",
        ],
        cta: "Assinar Pro Anual (R$ 199,90)",
      },
      {
        planCode: "personal_elite_anual_oferta",
        label: "Personal Elite",
        annualPrice: "R$ 279,90/ano",
        monthlyEquivalent: "Cobrança única anual • equivale a R$ 23,32/mês",
        discountPill: "71% OFF",
        bullets: [
          "Vagas de alunos e leads ilimitados no Match",
          "250 créditos de IA/mês + Estrategista IA",
          "Estúdio de Cards na sua marca, congelar plano e 2 Boosts de 7 dias/mês",
        ],
        cta: "Assinar Elite Anual (R$ 279,90)",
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
        monthlyEquivalent: "Cobrança única anual • equivale a R$ 4,99/mês",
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

  const abrirLegal = (documento: "termos" | "privacidade") => {
    onDismiss();
    abrirDocumentoLegal(documento, navigation, "DownsellOfferModal");
  };

  return (
    <>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
        <View style={s.overlay}>
          <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
          <SafeAreaView style={{ flex: 1, width: "100%" }} edges={["top", "bottom"]}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={s.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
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
                        <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={s.discountPillText}>{op.discountPill}</Text>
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
              <Text style={s.monthlyPrice} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {opcao.monthlyEquivalent}
              </Text>
              <View style={s.priceDiscountBadge}>
                <Text style={s.priceDiscountText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {`${opcao.discountPill} vs. mensal`}
                </Text>
              </View>
            </View>

            <View style={s.bulletsBox}>
              {opcao.bullets.map((item, idx) => (
                <View key={idx} style={s.bulletRow}>
                  <Ionicons name="checkmark-circle" size={16} color="#00E676" />
                  <Text style={s.bulletText}>{item}</Text>
                </View>
              ))}
            </View>

            <Botao
              title={opcao.cta}
              variant="primary"
              loading={loading}
              onPress={handleComprar}
            />

            <Botao
              title={cfg.dismiss}
              variant="ghost"
              size="sm"
              disabled={loading}
              onPress={onDismiss}
              style={s.dismissBtn}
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
              Assinatura anual com renovação automática pela App Store ou Google Play. Cancele quando quiser nas
              configurações da loja até 24h antes da renovação.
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
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.86)" },
  scrollContent: { flexGrow: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: scale(18), paddingVertical: verticalScale(24) },
  card: { width: "100%", maxWidth: 370, backgroundColor: "#0B0B11", borderRadius: moderateScale(24), borderWidth: 1.4, borderColor: "rgba(255,107,0,0.5)", padding: scale(22), alignItems: "center" },
  badge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,107,0,0.14)", borderWidth: 1, borderColor: "rgba(255,107,0,0.45)", borderRadius: 999, paddingHorizontal: scale(12), paddingVertical: verticalScale(4), marginBottom: verticalScale(12) },
  badgeText: { color: "#FF6B00", fontSize: moderateScale(10), fontWeight: "900", letterSpacing: 0.7 },
  title: { color: "#FFFFFF", fontSize: moderateScale(20), fontWeight: "900", textAlign: "center", marginBottom: verticalScale(12) },
  optionsRow: { flexDirection: "row", gap: scale(10), width: "100%", marginBottom: verticalScale(12) },
  optionCard: { flex: 1, minWidth: 0, backgroundColor: "#111119", borderRadius: moderateScale(14), borderWidth: 1.2, borderColor: "#242434", paddingVertical: verticalScale(10), paddingHorizontal: scale(8), alignItems: "center" },
  optionCardActive: { borderColor: "#FF6B00", backgroundColor: "rgba(255,107,0,0.08)" },
  discountPill: { backgroundColor: "rgba(0,230,118,0.16)", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 4 },
  discountPillText: { color: "#00E676", fontSize: moderateScale(9), fontWeight: "900" },
  optionTitle: { color: "#D4D4D8", fontSize: moderateScale(12), fontWeight: "800" },
  optionPrice: { color: "#FFFFFF", fontSize: moderateScale(14), fontWeight: "900", marginTop: 2 },
  priceBox: { width: "100%", backgroundColor: "#12121B", borderRadius: moderateScale(14), borderWidth: 1, borderColor: "rgba(0,230,118,0.35)", paddingVertical: verticalScale(12), paddingHorizontal: scale(12), alignItems: "center", marginBottom: verticalScale(14) },
  annualPrice: { color: "#00E676", fontSize: moderateScale(24), fontWeight: "900", textAlign: "center" },
  monthlyPrice: { alignSelf: "stretch", color: "#D4D4D8", fontSize: moderateScale(11), fontWeight: "700", textAlign: "center", marginTop: 2 },
  priceDiscountBadge: { alignSelf: "center", maxWidth: "100%", backgroundColor: "rgba(0,230,118,0.16)", borderRadius: 999, paddingHorizontal: scale(10), paddingVertical: verticalScale(3), marginTop: verticalScale(8) },
  priceDiscountText: { color: "#00E676", fontSize: moderateScale(10), fontWeight: "900", textAlign: "center", letterSpacing: 0.4 },
  bulletsBox: { width: "100%", gap: verticalScale(8), marginBottom: verticalScale(18) },
  bulletRow: { flexDirection: "row", alignItems: "center", gap: scale(8) },
  bulletText: { color: "#E4E4E7", fontSize: moderateScale(12), fontWeight: "600", flex: 1 },
  dismissBtn: { marginTop: verticalScale(8) },
  legalRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 6, marginTop: verticalScale(10) },
  legalLink: { color: "#71717A", fontSize: moderateScale(11), fontWeight: "700", textDecorationLine: "underline" },
  legalDot: { color: "#52525B", fontSize: moderateScale(11) },
  autoRenewText: { color: "#646474", fontSize: moderateScale(10), lineHeight: moderateScale(14), textAlign: "center", marginTop: verticalScale(8) },
});
