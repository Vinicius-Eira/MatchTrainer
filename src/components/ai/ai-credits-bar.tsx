import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useEntitlements } from "../../contexts/entitlements-context";
import { moderateScale } from "../../utils/responsive";

interface AICreditsBarProps {
  cost?: number;
}

export function AICreditsBar({ cost = 1 }: AICreditsBarProps) {
  const { aiCreditsRemaining, aiCreditsMonthly, isRealAdmin, simulatedPlan, loading } = useEntitlements();

  const isAdminLivre = isRealAdmin && !simulatedPlan;
  const disponiveis = Math.max(0, Number(aiCreditsRemaining || 0));
  const restantesApos = Math.max(0, disponiveis - cost);
  const semSaldo = !isAdminLivre && !loading && disponiveis < cost;

  return (
    <View style={[styles.card, semSaldo && styles.cardDanger]}>
      <View style={styles.topRow}>
        <View style={styles.kickerRow}>
          <Ionicons
            name="hardware-chip-outline"
            size={13}
            color={semSaldo ? "#FF453A" : "#FF6B00"}
          />
          <Text style={[styles.kicker, semSaldo && { color: "#FF453A" }]}>
            {isAdminLivre ? "CRÉDITOS DE IA (ADMIN)" : "CRÉDITOS DE IA"}
          </Text>
        </View>
        {!isAdminLivre && aiCreditsMonthly > 0 ? (
          <Text style={styles.quotaText}>
            Cota mensal: {disponiveis}/{aiCreditsMonthly}
          </Text>
        ) : null}
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metricCol}>
          <Text style={styles.metricLabel}>Disponíveis</Text>
          <Text style={[styles.metricValue, semSaldo && { color: "#FF453A" }]}>
            {loading ? "..." : isAdminLivre ? "Ilimitado" : String(disponiveis)}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.metricCol}>
          <Text style={styles.metricLabel}>Custo</Text>
          <Text style={styles.metricValueHighlight}>
            {cost} {cost === 1 ? "crédito" : "créditos"}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.metricCol}>
          <Text style={styles.metricLabel}>Saldo após gerar</Text>
          <Text
            style={[
              styles.metricValue,
              semSaldo ? { color: "#FF453A" } : { color: "#00E676" },
            ]}
          >
            {loading ? "..." : isAdminLivre ? "Ilimitado" : String(restantesApos)}
          </Text>
        </View>
      </View>

      {semSaldo ? (
        <Text style={styles.warningText}>
          Saldo insuficiente. Ao continuar, você poderá ver os planos disponíveis.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111119",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  cardDanger: {
    borderColor: "rgba(255, 69, 58, 0.55)",
    backgroundColor: "rgba(255, 69, 58, 0.08)",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  kicker: {
    color: "#FF6B00",
    fontSize: moderateScale(10),
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  quotaText: {
    color: "#A1A1AA",
    fontSize: moderateScale(10.5),
    fontWeight: "700",
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metricCol: {
    flex: 1,
    alignItems: "center",
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: "#242434",
  },
  metricLabel: {
    color: "#8E8E93",
    fontSize: moderateScale(10),
    fontWeight: "600",
    marginBottom: 2,
  },
  metricValue: {
    color: "#FFFFFF",
    fontSize: moderateScale(13),
    fontWeight: "900",
  },
  metricValueHighlight: {
    color: "#FF6B00",
    fontSize: moderateScale(13),
    fontWeight: "900",
  },
  warningText: {
    color: "#FCA5A5",
    fontSize: moderateScale(10.5),
    fontWeight: "600",
    marginTop: 8,
    textAlign: "center",
  },
});
