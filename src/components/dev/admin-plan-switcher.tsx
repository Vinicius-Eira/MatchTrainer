import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Text } from "../ui/text";
import { Ionicons } from "@expo/vector-icons";
import { SimulatedPlan, useEntitlements } from "../../contexts/entitlements-context";
import { useFontLabStore } from "../../store/use-font-lab-store";
import { FONT_PRESETS } from "../../theme/typography";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";

const PERSONAL_OPTIONS: { label: string; value: SimulatedPlan }[] = [
  { label: "Admin Livre", value: null },
  { label: "Personal Free", value: "personal_free" },
  { label: "Personal Pro", value: "personal_pro" },
  { label: "Personal Elite", value: "personal_elite" },
];

const ALUNO_OPTIONS: { label: string; value: SimulatedPlan }[] = [
  { label: "Admin Livre", value: null },
  { label: "Aluno Free", value: "aluno_free" },
  { label: "Aluno Pro", value: "aluno_pro" },
];

export function AdminPlanSwitcher() {
  const navigation = useNavigation<any>();
  const { isRealAdmin, simulatedPlan, setSimulatedPlan, role } = useEntitlements();
  const activePresetId = useFontLabStore((state) => state.presetId);
  const activePreset = FONT_PRESETS[activePresetId];
  const options = role === "aluno" ? ALUNO_OPTIONS : PERSONAL_OPTIONS;
  const canShowLab = __DEV__ || isRealAdmin;

  if (!isRealAdmin && !__DEV__) return null;

  return (
    <View style={styles.container}>
      {isRealAdmin ? (
        <>
          <View style={styles.headerRow}>
            <Ionicons name="bug-outline" size={14} color="#FFD700" />
            <Text style={styles.headerText}>Simular Plano</Text>
          </View>
          <View style={styles.chipsRow}>
            {options.map((opt) => {
              const active = simulatedPlan === opt.value;
              return (
                <TouchableOpacity
                  key={opt.label}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSimulatedPlan(opt.value)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      ) : null}

      {canShowLab ? (
        <TouchableOpacity
          style={[styles.labBtn, isRealAdmin && styles.labBtnWithGap]}
          onPress={() => navigation.navigate("FontLab")}
          activeOpacity={0.8}
        >
          <Ionicons name="text-outline" size={15} color="#FF6B00" />
          <View style={styles.labBtnTexts}>
            <Text style={styles.labBtnTitle} numberOfLines={1}>
              Laboratório de Fontes
            </Text>
            <Text style={styles.labBtnSub} numberOfLines={1}>
              Ativo: {activePreset.code} ({activePreset.label})
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#FF6B00" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: verticalScale(20),
    backgroundColor: "rgba(255, 215, 0, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.2)",
    borderRadius: moderateScale(16),
    padding: scale(14),
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: verticalScale(10),
  },
  headerText: {
    color: "#FFD700",
    fontSize: moderateScale(10),
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: scale(6),
  },
  chip: {
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(6),
    borderRadius: moderateScale(10),
    backgroundColor: "#14141D",
    borderWidth: 1,
    borderColor: "#262635",
  },
  chipActive: {
    backgroundColor: "rgba(255, 215, 0, 0.14)",
    borderColor: "#FFD700",
  },
  chipText: {
    color: "#A1A1AA",
    fontSize: moderateScale(10),
    fontWeight: "800",
  },
  chipTextActive: {
    color: "#FFD700",
  },
  labBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(10),
    borderRadius: moderateScale(12),
    backgroundColor: "rgba(255, 107, 0, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
  },
  labBtnWithGap: {
    marginTop: verticalScale(12),
  },
  labBtnTexts: {
    flex: 1,
    minWidth: 0,
  },
  labBtnTitle: {
    color: "#FFFFFF",
    fontSize: moderateScale(12),
    fontWeight: "700",
  },
  labBtnSub: {
    color: "#A1A1AA",
    fontSize: moderateScale(10.5),
    marginTop: 1,
  },
});
