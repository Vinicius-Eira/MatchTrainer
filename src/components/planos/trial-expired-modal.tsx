import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

interface TrialExpiredModalProps {
  visible: boolean;
  onVerPlanos: () => void;
  onContinuarGratis: () => void;
}

const HIGHLIGHTS = [
  "Todos os seus alunos, treinos e histórico continuam salvos com segurança",
  "Personal Pro: até 15 vagas de alunos, 80 créditos de IA/mês, Vitrine completa e PDF ilimitado",
  "Personal Elite: alunos ilimitados, Estúdio de Autoridade e Estrategista IA",
];

export function TrialExpiredModal({
  visible,
  onVerPlanos,
  onContinuarGratis,
}: TrialExpiredModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onContinuarGratis}>
      <View style={s.overlay}>
        <View style={s.card}>
          <View style={s.badge}>
            <Ionicons name="time-outline" size={13} color="#FF6B00" />
            <Text style={s.badgeText}>FIM DO TESTE GRÁTIS</Text>
          </View>

          <View style={s.iconWrap}>
            <Ionicons name="shield-checkmark-outline" size={32} color="#FF6B00" />
          </View>

          <Text style={s.title}>Suas 2 semanas grátis acabaram</Text>
          <Text style={s.subtitle}>
            Suas 2 semanas de teste grátis acabaram. Todos os seus alunos e dados continuam salvos no plano grátis. Ative o Pro para manter IA ampliada, Vitrine completa e Relatórios PDF.
          </Text>

          <View style={s.list}>
            {HIGHLIGHTS.map((item) => (
              <View key={item} style={s.row}>
                <Ionicons name="checkmark-circle" size={16} color="#00E676" />
                <Text style={s.rowText}>{item}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity onPress={onVerPlanos} activeOpacity={0.85} style={s.primaryWrap}>
            <LinearGradient
              colors={["#FF6B00", "#FF8A00"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.primaryBtn}
            >
              <Text style={s.primaryText}>Ver planos Pro e Elite</Text>
              <Ionicons name="arrow-forward" size={16} color="#000" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity onPress={onContinuarGratis} activeOpacity={0.75} style={s.secondaryBtn}>
            <Text style={s.secondaryText}>Continuar no plano grátis</Text>
          </TouchableOpacity>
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
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#141418",
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
  },
  badge: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 14,
  },
  badgeText: {
    color: "#FF6B00",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  iconWrap: {
    alignSelf: "center",
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 16,
  },
  list: {
    backgroundColor: "#0D0D10",
    borderRadius: 14,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: "#23232A",
    marginBottom: 18,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  rowText: {
    color: "#E4E4E7",
    fontSize: 12.5,
    lineHeight: 17,
    flex: 1,
    fontWeight: "600",
  },
  primaryWrap: {
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 10,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  primaryText: {
    color: "#000",
    fontSize: 14.5,
    fontWeight: "900",
  },
  secondaryBtn: {
    paddingVertical: 10,
    alignItems: "center",
  },
  secondaryText: {
    color: "#A1A1AA",
    fontSize: 13.5,
    fontWeight: "700",
  },
});
