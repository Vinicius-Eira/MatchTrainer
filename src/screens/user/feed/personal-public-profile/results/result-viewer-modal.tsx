import React from "react";
import { Image, Modal, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "../../../../../components/ui/text";
import { theme } from "../../../../../theme/theme";
import { getSafeBottomPadding, getSafeTopPadding, moderateScale, scale, verticalScale } from "../../../../../utils/responsive";
import { hexToRgba, type PublicacaoVitrine } from "../use-personal-public-profile";
import { resolverTagCaso } from "./index";

interface ResultViewerModalProps {
  publicacao: PublicacaoVitrine | null;
  accent?: string;
  onClose: () => void;
}

export function ResultViewerModal({ publicacao, accent = "#FF6B00", onClose }: ResultViewerModalProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const stageHeight = Math.min(width * 1.05, height * 0.56);
  const tag = publicacao ? resolverTagCaso(publicacao) : { label: "Vitrine", icon: "trophy-outline" };

  return (
    <Modal visible={Boolean(publicacao)} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.overlay}>
        <StatusBar style="light" />
        <View style={[s.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
          <View
            style={[
              s.catPill,
              {
                backgroundColor: hexToRgba(accent, 0.13),
                borderColor: hexToRgba(accent, 0.45),
              },
            ]}
          >
            <Ionicons name={tag.icon} size={13} color={accent} />
            <Text style={[s.catText, { color: accent }]}>{tag.label}</Text>
          </View>
          <TouchableOpacity style={s.closeBtn} onPress={onClose} activeOpacity={0.8}>
            <Ionicons name="close" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[s.scrollContent, { paddingBottom: getSafeBottomPadding(insets.bottom, 32) }]}
        >
          {publicacao?.imagem_url ? (
            <View style={[s.imageStage, { width, minHeight: stageHeight, maxHeight: height * 0.62 }]}>
              <Image
                source={{ uri: publicacao.imagem_url }}
                style={[s.image, { height: stageHeight }]}
                resizeMode="contain"
              />
            </View>
          ) : null}

          <View style={s.bodyCard}>
            {publicacao?.metrica_destaque ? (
              <View style={s.metricPill}>
                <Ionicons name="trending-up" size={14} color="#22C55E" />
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
  overlay: { flex: 1, backgroundColor: "#0A0A0C" },
  header: {
    paddingBottom: verticalScale(12),
    paddingHorizontal: scale(18),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
    backgroundColor: "#0E0E13",
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(5),
    borderRadius: moderateScale(999),
  },
  catText: {
    fontFamily: theme.fonts.bodyBold,
    fontSize: moderateScale(10.5),
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  closeBtn: {
    width: scale(36),
    height: scale(36),
    borderRadius: moderateScale(18),
    backgroundColor: "#17171F",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: { paddingBottom: verticalScale(40) },
  imageStage: {
    backgroundColor: "#050507",
    justifyContent: "center",
    alignItems: "center",
  },
  image: { width: "100%" },
  bodyCard: {
    margin: scale(18),
    padding: scale(18),
    borderRadius: moderateScale(20),
    backgroundColor: "#141418",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  metricPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.42)",
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(5),
    borderRadius: moderateScale(999),
    marginBottom: verticalScale(12),
  },
  metricText: { color: "#22C55E", fontFamily: theme.fonts.bodyBold, fontSize: moderateScale(12) },
  titulo: { color: "#FFFFFF", fontFamily: theme.fonts.bodyBold, fontSize: moderateScale(18), marginBottom: verticalScale(8) },
  legenda: { color: "#D4D4DC", fontFamily: theme.fonts.body, fontSize: moderateScale(14), lineHeight: moderateScale(21) },
});
