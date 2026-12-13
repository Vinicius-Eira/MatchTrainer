import React from "react";
import { Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../../../../../components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Botao } from "../../../../../../components/ui/botao";
import { theme } from "../../../../../../theme/theme";
import { moderateScale, scale, verticalScale, safeBottomSpace } from "../../../../../../utils/responsive";
import { BioHistoricoItem, formatarValorBR, isoParaBR } from "../bio-helpers";

interface BioDetalheModalProps {
  item: BioHistoricoItem | null;
  onClose: () => void;
  onAbrirLaudo: (storagePath: string) => void;
}

const SEGMENTO_LABELS: { key: string; label: string }[] = [
  { key: "braco_esq", label: "Braço Esq." },
  { key: "braco_dir", label: "Braço Dir." },
  { key: "tronco", label: "Tronco" },
  { key: "perna_esq", label: "Perna Esq." },
  { key: "perna_dir", label: "Perna Dir." },
];

export function BioDetalheModal({ item, onClose, onAbrirLaudo }: BioDetalheModalProps) {
  if (!item) return null;

  const isIA = String(item.origem_leitura || "").toLowerCase().startsWith("ia");
  const seg = (item.analise_segmentar || {}) as Record<string, number | null>;
  const meta = (item.metadata_avaliacao || {}) as Record<string, any>;

  const metricasSecundarias = [
    { label: "Massa Magra (MLG)", val: item.massa_magra, unit: "kg", casas: 1 },
    { label: "Massa de Gordura", val: item.massa_de_gordura, unit: "kg", casas: 1 },
    { label: "Água Corporal", val: item.agua_corporal, unit: "L", casas: 1 },
    { label: "Gordura Visceral", val: item.gordura_visceral, unit: "lvl", casas: 0 },
    { label: "Taxa Metabólica Basal", val: item.taxa_metabolica_basal, unit: "kcal", casas: 0 },
  ].filter((m) => m.val !== null && m.val !== undefined);

  const temSegGordura = SEGMENTO_LABELS.some((s) => seg[`gord_${s.key}`] !== null && seg[`gord_${s.key}`] !== undefined);
  const temSegMassa = SEGMENTO_LABELS.some((s) => seg[`massa_${s.key}`] !== null && seg[`massa_${s.key}`] !== undefined);

  return (
    <Modal visible={Boolean(item)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={ds.overlay}>
        <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={ds.sheet}>
          <View style={ds.handle} />
          <View style={ds.header}>
            <View style={{ flex: 1 }}>
              <Text style={ds.kicker}>
                {isIA ? "LEITURA POR IA" : "REGISTRO MANUAL"}
                {meta.fabricante ? ` • ${String(meta.fabricante).toUpperCase()}` : ""}
              </Text>
              <Text style={ds.title}>Medição de {isoParaBR(item.data_registro)}</Text>
            </View>
            <TouchableOpacity style={ds.closeBtn} onPress={onClose} activeOpacity={0.8}>
              <Ionicons name="close" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={ds.scroll}>
            <View style={ds.heroGrid}>
              <View style={ds.heroTile}>
                <Text style={ds.heroLbl}>PESO</Text>
                <Text style={ds.heroVal}>{formatarValorBR(item.peso)} kg</Text>
              </View>
              <View style={ds.heroTile}>
                <Text style={ds.heroLbl}>GORDURA</Text>
                <Text style={[ds.heroVal, { color: theme.colors.primary }]}>
                  {formatarValorBR(item.percentual_gordura)}%
                </Text>
              </View>
              <View style={ds.heroTile}>
                <Text style={ds.heroLbl}>MME</Text>
                <Text style={[ds.heroVal, { color: "#00E676" }]}>
                  {formatarValorBR(item.massa_muscular_esqueletica)} kg
                </Text>
              </View>
            </View>

            {metricasSecundarias.length > 0 ? (
              <View style={ds.card}>
                <Text style={ds.cardTitle}>Parâmetros Secundários</Text>
                {metricasSecundarias.map((m) => (
                  <View key={m.label} style={ds.row}>
                    <Text style={ds.rowLbl}>{m.label}</Text>
                    <Text style={ds.rowVal}>
                      {formatarValorBR(m.val, m.casas)} {m.unit}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {temSegGordura ? (
              <View style={ds.card}>
                <Text style={ds.cardTitle}>Segmentar: Gordura (kg)</Text>
                <View style={ds.chipsWrap}>
                  {SEGMENTO_LABELS.map((s) => {
                    const val = seg[`gord_${s.key}`];
                    if (val === null || val === undefined) return null;
                    return (
                      <View key={s.key} style={ds.chip}>
                        <Text style={ds.chipLbl}>{s.label}</Text>
                        <Text style={ds.chipVal}>{formatarValorBR(val)} kg</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {temSegMassa ? (
              <View style={ds.card}>
                <Text style={ds.cardTitle}>Segmentar: Massa Magra (kg)</Text>
                <View style={ds.chipsWrap}>
                  {SEGMENTO_LABELS.map((s) => {
                    const val = seg[`massa_${s.key}`];
                    if (val === null || val === undefined) return null;
                    return (
                      <View key={s.key} style={ds.chip}>
                        <Text style={ds.chipLbl}>{s.label}</Text>
                        <Text style={ds.chipVal}>{formatarValorBR(val)} kg</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {item.arquivo_bioimpedancia_url ? (
              <Botao
                title="Abrir Laudo Original"
                variant="secondary"
                onPress={() => onAbrirLaudo(item.arquivo_bioimpedancia_url!)}
                iconLeft={<Ionicons name="document-text-outline" size={16} color="#E4E4E7" />}
                style={{ marginBottom: 10 }}
              />
            ) : null}

            <Botao title="Fechar" variant="primary" onPress={onClose} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const ds = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.78)", justifyContent: "flex-end" },
  sheet: {
    maxHeight: "86%",
    backgroundColor: "#0B0B11",
    borderTopLeftRadius: moderateScale(26),
    borderTopRightRadius: moderateScale(26),
    borderTopWidth: 1.2,
    borderColor: "rgba(255, 107, 0, 0.35)",
    paddingHorizontal: scale(18),
    paddingTop: verticalScale(12),
    paddingBottom: safeBottomSpace(Platform.OS === "ios" ? verticalScale(28) : verticalScale(18)),
  },
  handle: {
    width: scale(40),
    height: 4,
    borderRadius: 2,
    backgroundColor: "#2C2C3A",
    alignSelf: "center",
    marginBottom: verticalScale(14),
  },
  header: { flexDirection: "row", alignItems: "center", marginBottom: verticalScale(14) },
  kicker: { color: theme.colors.primary, fontSize: moderateScale(10), fontWeight: "900", letterSpacing: 1 },
  title: { color: "#FFF", fontSize: moderateScale(18), fontWeight: "900", marginTop: 2 },
  closeBtn: {
    width: scale(36),
    height: scale(36),
    borderRadius: moderateScale(11),
    backgroundColor: "#14141E",
    borderWidth: 1,
    borderColor: "#242434",
    justifyContent: "center",
    alignItems: "center",
  },
  scroll: { paddingBottom: verticalScale(14) },
  heroGrid: { flexDirection: "row", gap: scale(8), marginBottom: verticalScale(14) },
  heroTile: {
    flex: 1,
    backgroundColor: "#12121B",
    borderRadius: moderateScale(14),
    borderWidth: 1,
    borderColor: "#222232",
    padding: scale(12),
    alignItems: "center",
  },
  heroLbl: { color: "#71717A", fontSize: moderateScale(9.5), fontWeight: "900", letterSpacing: 0.6 },
  heroVal: { color: "#FFF", fontSize: moderateScale(15), fontWeight: "900", marginTop: 4 },
  card: {
    backgroundColor: "#111119",
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderColor: "#1F1F2E",
    padding: scale(14),
    marginBottom: verticalScale(12),
  },
  cardTitle: { color: "#FFF", fontSize: moderateScale(13), fontWeight: "900", marginBottom: verticalScale(10) },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: verticalScale(7),
    borderBottomWidth: 1,
    borderBottomColor: "#1B1B28",
  },
  rowLbl: { color: "#A1A1AA", fontSize: moderateScale(12.5), fontWeight: "600" },
  rowVal: { color: "#FFF", fontSize: moderateScale(13), fontWeight: "800" },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: scale(8) },
  chip: {
    width: "47.5%",
    backgroundColor: "#171723",
    borderRadius: moderateScale(10),
    borderWidth: 1,
    borderColor: "#252536",
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(8),
    flexDirection: "row",
    justifyContent: "space-between",
  },
  chipLbl: { color: "#A1A1AA", fontSize: moderateScale(11), fontWeight: "700" },
  chipVal: { color: "#FFF", fontSize: moderateScale(11.5), fontWeight: "900" },
});
