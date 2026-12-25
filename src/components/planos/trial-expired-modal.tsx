import React from "react";
import { Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../ui/text";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useEntitlements } from "../../contexts/entitlements-context";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";
import { Botao } from "../ui/botao";

interface TrialExpiredModalProps {
  visible: boolean;
  onVerPlanos: () => void;
  onContinuarGratis: () => void;
}

export function TrialExpiredModal({
  visible,
  onVerPlanos,
  onContinuarGratis,
}: TrialExpiredModalProps) {
  const { freeGrantBlocked, maxAlunos } = useEntitlements();

  const vagasFreeTexto =
    maxAlunos !== null && maxAlunos < 999
      ? `até ${maxAlunos} ${maxAlunos === 1 ? "vaga" : "vagas"} de alunos`
      : "suas vagas do plano grátis";

  const highlights = freeGrantBlocked
    ? [
        `Sua conta segue ativa no Plano Grátis com ${vagasFreeTexto} e recursos essenciais liberados`,
        "Personal Pro: mais vagas de alunos, IA ampliada, Vitrine completa, relatórios em PDF e cards sem assinatura",
        "Personal Elite: vagas ilimitadas, Estrategista IA e 2 Boosts por mês",
      ]
    : [
        "Todos os seus alunos, treinos e histórico continuam salvos com segurança",
        "Personal Pro: mais vagas de alunos, IA ampliada, Vitrine completa, PDF ilimitado e cards sem assinatura",
        "Personal Elite: vagas ilimitadas, Estrategista IA e 2 Boosts por mês",
      ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onContinuarGratis}>
      <View style={s.overlay}>
        <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={s.card}>
          <ScrollView style={s.cardScroll} contentContainerStyle={s.cardContent} bounces={false} showsVerticalScrollIndicator={false}>
          <View style={s.badge}>
            <Ionicons
              name={freeGrantBlocked ? "information-circle-outline" : "time-outline"}
              size={13}
              color="#FF6B00"
            />
            <Text style={s.badgeText}>
              {freeGrantBlocked ? "BENEFÍCIO DE TESTE JÁ UTILIZADO" : "FIM DO TESTE GRÁTIS"}
            </Text>
          </View>

          <View style={s.iconWrap}>
            <Ionicons
              name={freeGrantBlocked ? "shield-outline" : "shield-checkmark-outline"}
              size={30}
              color="#FF6B00"
            />
          </View>

          <Text style={s.title}>
            {freeGrantBlocked
              ? "Sua conta está ativa no Plano Grátis"
              : "Seu período de teste terminou"}
          </Text>
          <Text style={s.subtitle}>
            {freeGrantBlocked
              ? "Identificamos que o benefício de teste gratuito já foi utilizado anteriormente neste aparelho ou dados cadastrais. Você pode usar normalmente o Plano Grátis ou assinar o Pro/Elite quando quiser."
              : "Seu período de teste grátis chegou ao fim. Todos os seus alunos e dados continuam salvos no plano grátis. Ative o Pro para manter IA ampliada, Vitrine completa e Relatórios PDF."}
          </Text>

          <View style={s.list}>
            {highlights.map((item) => (
              <View key={item} style={s.row}>
                <Ionicons name="checkmark-circle" size={16} color="#00E676" />
                <Text style={s.rowText}>{item}</Text>
              </View>
            ))}
          </View>

          <Botao
            title="Ver planos Pro e Elite"
            variant="primary"
            onPress={onVerPlanos}
            iconRight={<Ionicons name="arrow-forward" size={16} color="#FF6B00" />}
            style={s.primaryBtn}
          />

          <Botao
            title="Continuar no plano grátis"
            variant="ghost"
            size="sm"
            onPress={onContinuarGratis}
          />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.82)",
    justifyContent: "center",
    alignItems: "center",
    padding: scale(20),
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#0B0B11",
    maxHeight: "90%",
    overflow: "hidden",
    borderRadius: moderateScale(24),
    borderWidth: 1.3,
    borderColor: "rgba(255, 107, 0, 0.42)",
  },
  cardScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  cardContent: {
    padding: scale(22),
  },
  badge: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.4)",
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(4),
    borderRadius: 999,
    marginBottom: verticalScale(14),
  },
  badgeText: {
    color: "#FF6B00",
    fontSize: moderateScale(10),
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  iconWrap: {
    alignSelf: "center",
    width: scale(60),
    height: scale(60),
    borderRadius: scale(30),
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: verticalScale(14),
  },
  title: {
    color: "#FFF",
    fontSize: moderateScale(20),
    fontWeight: "900",
    textAlign: "center",
    marginBottom: verticalScale(8),
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: moderateScale(13),
    lineHeight: moderateScale(19.5),
    textAlign: "center",
    marginBottom: verticalScale(16),
  },
  list: {
    backgroundColor: "#111119",
    borderRadius: moderateScale(14),
    padding: scale(12),
    gap: verticalScale(10),
    borderWidth: 1,
    borderColor: "#23232A",
    marginBottom: verticalScale(18),
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: scale(8),
  },
  rowText: {
    color: "#E4E4E7",
    fontSize: moderateScale(12.5),
    lineHeight: moderateScale(17.5),
    flex: 1,
    fontWeight: "600",
  },
  primaryBtn: {
    marginBottom: verticalScale(8),
  },
});
