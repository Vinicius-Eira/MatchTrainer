import React from "react";
import { Image, Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { Text } from "../../../../../components/ui/text";
import { moderateScale, scale, verticalScale, safeTopSpace } from "../../../../../utils/responsive";
import type { PublicacaoVitrine } from "../use-personal-public-profile";

const LABEL_CATEGORIA: Record<string, string> = {
  resultado: "Resultado Real",
  treino: "Dia a Dia / Treino",
  certificado: "Certificação",
  espaco: "Local de Treino",
};

interface ResultViewerModalProps {
  publicacao: PublicacaoVitrine | null;
  accent?: string;
  onClose: () => void;
}

export function ResultViewerModal({ publicacao, accent = "#FF6B00", onClose }: ResultViewerModalProps) {
  const { width, height } = useWindowDimensions();
  const stageHeight = Math.min(width * 1.05, height * 0.58);
  const catLabel = LABEL_CATEGORIA[publicacao?.categoria || "resultado"] || "Vitrine";

  return (
    <Modal visible={Boolean(publicacao)} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.overlay}>
        <StatusBar style="light" />
        <View style={s.header}>
          <View style={[s.catPill, { borderColor: accent }]}>
            <Ionicons name="trophy" size={12} color={accent} />
            <Text style={[s.catText, { color: accent }]}>{catLabel}</Text>
          </View>
          <TouchableOpacity style={s.closeBtn} onPress={onClose} activeOpacity={0.8}>
            <Ionicons name="close" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>
          {publicacao?.imagem_url ? (
            <View style={[s.imageStage, { width, minHeight: stageHeight, maxHeight: height * 0.62 }]}>
              <Image source={{ uri: publicacao.imagem_url }} style={[s.image, { height: stageHeight }]} resizeMode="contain" />
            </View>
          ) : null}

          <View style={s.bodyCard}>
            {publicacao?.metrica_destaque ? (
              <View style={s.metricPill}>
                <Ionicons name="trending-up" size={14} color="#00E676" />
                <Text style={s.metricText}>{publicacao.metrica_destaque}</Text>
              </View>
            ) : null}

            {publicacao?.titulo ? <Text style={s.titulo}>{publicacao.titulo}</Text> : null}

            <Text style={s.legenda}>
              {publicacao?.legenda || "Registro publicado na vitrine oficial do treinador no MatchTrainer."}
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "#050507" },
  header: {
    paddingTop: safeTopSpace(Platform.OS === "ios" ? verticalScale(54) : verticalScale(38)),
    paddingBottom: verticalScale(12),
    paddingHorizontal: scale(16),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#1A1A22",
    backgroundColor: "#08080C",
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    borderWidth: 1,
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(5),
    borderRadius: moderateScale(10),
  },
  catText: { fontSize: moderateScale(10.5), fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.4 },
  closeBtn: {
    width: scale(36),
    height: scale(36),
    borderRadius: moderateScale(18),
    backgroundColor: "#14141C",
    borderWidth: 1,
    borderColor: "#262634",
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: { paddingBottom: verticalScale(40) },
  imageStage: {
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  image: { width: "100%" },
  bodyCard: {
    margin: scale(16),
    padding: scale(18),
    borderRadius: moderateScale(18),
    backgroundColor: "#111116",
    borderWidth: 1,
    borderColor: "#22222C",
  },
  metricPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 230, 118, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(0, 230, 118, 0.4)",
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(5),
    borderRadius: moderateScale(10),
    marginBottom: verticalScale(10),
  },
  metricText: { color: "#00E676", fontSize: moderateScale(12), fontWeight: "900" },
  titulo: { color: "#FFF", fontSize: moderateScale(18), fontWeight: "900", marginBottom: verticalScale(8) },
  legenda: { color: "#D4D4D8", fontSize: moderateScale(14), lineHeight: moderateScale(21) },
});
