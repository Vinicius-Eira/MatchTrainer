import React, { useState } from "react";
import { Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "../../../../../components/ui/text";
import { clamp, getSafeBottomPadding, MAX_FONT_SCALE, moderateScale, scale, verticalScale, safeBottomSpace } from "../../../../../utils/responsive";

const STORAGE_PREFIX = "@matchtrainer:matchbusiness_guide_seen:";

export async function hasSeenMatchBusinessGuide(userId?: string | null): Promise<boolean> {
  const key = `${STORAGE_PREFIX}${userId || "default"}`;
  try {
    const val = await AsyncStorage.getItem(key);
    return val === "1";
  } catch {
    return false;
  }
}

export async function markMatchBusinessGuideSeen(userId?: string | null): Promise<void> {
  const key = `${STORAGE_PREFIX}${userId || "default"}`;
  try {
    await AsyncStorage.setItem(key, "1");
  } catch {}
}

interface PassoGuia {
  id: string;
  passo: string;
  aba: string;
  titulo: string;
  descricao: string;
  exemplo: string;
  icon: keyof typeof Ionicons.glyphMap;
  cor: string;
}

const PASSOS: PassoGuia[] = [
  {
    id: "negocio",
    passo: "PASSO 1 DE 3",
    aba: "Aba Negócio",
    titulo: "Receita fixa mensal e metas",
    descricao:
      "Mostra quanto você já tem garantido todo mês (MRR), sua meta de faturamento, o caixa do mês e alunos em risco de sair.",
    exemplo: "Exemplo: 8 alunos pagando R$ 250,00/mês = R$ 2.000,00 de receita fixa mensal.",
    icon: "analytics-outline",
    cor: "#FF6B00",
  },
  {
    id: "marca",
    passo: "PASSO 2 DE 3",
    aba: "Aba Marca",
    titulo: "Força da sua vitrine",
    descricao:
      "Mede o quanto seu perfil passa confiança no Match (CREF, foto, especialidades e avaliações) e traz cards prontos para divulgar.",
    exemplo: "Perfis acima de 80% convertem muito mais alunos antes mesmo da primeira conversa.",
    icon: "ribbon-outline",
    cor: "#8B5CF6",
  },
  {
    id: "aquisicao",
    passo: "PASSO 3 DE 3",
    aba: "Aba Aquisição",
    titulo: "Como atrair alunos para bater sua meta",
    descricao:
      "Acompanha quantos Matches e convites viraram contratos fechados e mostra o foco imediato para acelerar suas vendas.",
    exemplo: "Veja em segundos quantas propostas estão paradas e quem abordar hoje no chat.",
    icon: "rocket-outline",
    cor: "#00E676",
  },
];

interface GuiaRapidoModalProps {
  visible: boolean;
  onClose: () => void;
}

export function GuiaRapidoModal({ visible, onClose }: GuiaRapidoModalProps) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const atual = PASSOS[step] || PASSOS[0];
  const isFirst = step === 0;
  const isLast = step === PASSOS.length - 1;

  const fechar = () => {
    setStep(0);
    onClose();
  };

  const avancar = () => {
    if (isLast) {
      fechar();
      return;
    }
    setStep((prev) => Math.min(PASSOS.length - 1, prev + 1));
  };

  const voltar = () => {
    if (isFirst) return;
    setStep((prev) => Math.max(0, prev - 1));
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={fechar}>
      <View style={s.overlay}>
        <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
        <TouchableOpacity style={s.backdropTap} activeOpacity={1} onPress={fechar} />

        <View style={[s.sheet, { paddingBottom: getSafeBottomPadding(insets.bottom, 20) }]}>
          <View style={s.handle} />

          <View style={s.header}>
            <View style={s.headerLeft}>
              <Text style={s.headerKicker} numberOfLines={1}>
                COMO FUNCIONA O MATCHBUSINESS
              </Text>
              <Text style={s.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                Guia em 3 passos
              </Text>
            </View>
            <TouchableOpacity style={s.closeBtn} onPress={fechar} activeOpacity={0.75}>
              <Ionicons name="close" size={18} color="#A1A1AA" />
            </TouchableOpacity>
          </View>

          <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>
            <View style={s.stepCard}>
              <View style={s.stepTopRow}>
                <View style={[s.stepIconBox, { borderColor: `${atual.cor}66`, backgroundColor: `${atual.cor}1A` }]}>
                  <Ionicons name={atual.icon} size={22} color={atual.cor} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[s.stepKicker, { color: atual.cor }]} numberOfLines={1}>
                    {atual.passo} • {atual.aba}
                  </Text>
                  <Text style={s.stepTitle} numberOfLines={2}>
                    {atual.titulo}
                  </Text>
                </View>
              </View>

              <Text style={s.stepDesc}>{atual.descricao}</Text>

              <View style={s.exampleBox}>
                <Ionicons name="bulb-outline" size={16} color="#FF6B00" />
                <Text style={s.exampleText}>{atual.exemplo}</Text>
              </View>
            </View>

            <View style={s.dotsRow}>
              {PASSOS.map((item, idx) => {
                const active = idx === step;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => setStep(idx)}
                    style={[s.dot, active && s.dotActive]}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  />
                );
              })}
            </View>

            <View style={s.actionsRow}>
              <TouchableOpacity
                style={s.btnSecondary}
                onPress={isFirst ? fechar : voltar}
                activeOpacity={0.8}
              >
                <Text
                  style={s.btnSecondaryText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                >
                  {isFirst ? "Fechar" : "Anterior"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.btnPrimary} onPress={avancar} activeOpacity={0.84}>
                <Text
                  style={s.btnPrimaryText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                >
                  {isLast ? "Entendi, começar" : "Próximo"}
                </Text>
                <Ionicons name={isLast ? "checkmark" : "arrow-forward"} size={15} color="#FF6B00" />
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.72)",
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: "#0B0B0D",
    borderTopLeftRadius: moderateScale(24),
    borderTopRightRadius: moderateScale(24),
    borderTopWidth: 1.2,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#262630",
    paddingHorizontal: scale(18),
    paddingTop: verticalScale(10),
    paddingBottom: safeBottomSpace(Platform.OS === "ios" ? verticalScale(32) : verticalScale(20)),
    maxHeight: "88%",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#2E2E3A",
    alignSelf: "center",
    marginBottom: verticalScale(12),
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: verticalScale(14),
    gap: scale(10),
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
  },
  headerKicker: {
    color: "#FF6B00",
    fontSize: moderateScale(10),
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 2,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: moderateScale(18),
    fontWeight: "900",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#141418",
    borderWidth: 1,
    borderColor: "#262630",
    justifyContent: "center",
    alignItems: "center",
  },
  body: {
    paddingBottom: verticalScale(4),
  },
  stepCard: {
    backgroundColor: "#141418",
    borderRadius: moderateScale(18),
    borderWidth: 1,
    borderColor: "#262630",
    padding: scale(16),
    marginBottom: verticalScale(14),
  },
  stepTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(12),
    marginBottom: verticalScale(12),
  },
  stepIconBox: {
    width: scale(44),
    height: scale(44),
    borderRadius: moderateScale(13),
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  stepKicker: {
    fontSize: moderateScale(10),
    fontWeight: "900",
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  stepTitle: {
    color: "#FFFFFF",
    fontSize: moderateScale(16),
    fontWeight: "900",
  },
  stepDesc: {
    color: "#D4D4D8",
    fontSize: moderateScale(13),
    lineHeight: moderateScale(19),
    marginBottom: verticalScale(12),
  },
  exampleBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: scale(8),
    backgroundColor: "rgba(255, 107, 0, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
    borderRadius: moderateScale(12),
    padding: scale(11),
  },
  exampleText: {
    flex: 1,
    color: "#FFB27A",
    fontSize: moderateScale(12),
    fontWeight: "700",
    lineHeight: moderateScale(17),
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(7),
    marginBottom: verticalScale(16),
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#27272A",
  },
  dotActive: {
    width: 24,
    backgroundColor: "#FF6B00",
  },
  actionsRow: {
    flexDirection: "row",
    gap: scale(10),
  },
  btnSecondary: {
    flex: 1,
    minWidth: 0,
    minHeight: clamp(verticalScale(44), 42, 46),
    borderRadius: moderateScale(12),
    backgroundColor: "#141418",
    borderWidth: 1,
    borderColor: "#272730",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: scale(10),
    overflow: "hidden",
    shadowOpacity: 0,
    elevation: 0,
  },
  btnSecondaryText: {
    color: "#A1A1AA",
    fontSize: moderateScale(13),
    fontWeight: "800",
    flexShrink: 1,
  },
  btnPrimary: {
    flex: 1.35,
    minWidth: 0,
    minHeight: clamp(verticalScale(44), 42, 46),
    borderRadius: moderateScale(12),
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#FF6B00",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: scale(6),
    paddingHorizontal: scale(10),
    overflow: "hidden",
    shadowOpacity: 0,
    elevation: 0,
  },
  btnPrimaryText: {
    color: "#FF6B00",
    fontSize: moderateScale(13),
    fontWeight: "900",
    flexShrink: 1,
  },
});
