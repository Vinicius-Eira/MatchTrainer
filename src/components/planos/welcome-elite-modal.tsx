import React, { useState } from "react";
import { Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as WebBrowser from "expo-web-browser";
import { BrandLogo } from "../ui/brand-logo";
import { Text } from "../ui/text";
import { clamp, MAX_FONT_SCALE, moderateScale, scale, verticalScale } from "../../utils/responsive";

const ELITE_WELCOME_VIDEO_URL = (process.env.EXPO_PUBLIC_ELITE_WELCOME_VIDEO_URL || "").trim();

const STORAGE_PREFIX = "@matchtrainer:welcome_elite_seen:";

export function getWelcomeEliteStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

export async function hasSeenWelcomeElite(userId: string): Promise<boolean> {
  if (!userId) return true;
  try {
    const val = await AsyncStorage.getItem(getWelcomeEliteStorageKey(userId));
    return val === "1";
  } catch {
    return false;
  }
}

export async function markWelcomeEliteSeen(userId: string): Promise<void> {
  if (!userId) return;
  try {
    await AsyncStorage.setItem(getWelcomeEliteStorageKey(userId), "1");
  } catch {}
}

function isValidHttpsUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

interface EliteSlide {
  id: string;
  kicker: string;
  title: string;
  description: string;
  badge: string;
  icon: keyof typeof Ionicons.glyphMap;
  showBrandLogo?: boolean;
}

const SLIDES: EliteSlide[] = [
  {
    id: "alunos",
    kicker: "BENEFÍCIO 1 DE 4",
    title: "Alunos Ilimitados",
    description:
      "Sem trava de carteira para escalar sua consultoria. Convide e gerencie quantos alunos ativos quiser no mesmo painel.",
    badge: "Sem limite de vagas",
    icon: "people-outline",
  },
  {
    id: "matchbusiness",
    kicker: "BENEFÍCIO 2 DE 4",
    title: "MatchBusiness + Estrategista",
    description:
      "Controle seu MRR, acompanhe metas mensais e receba diagnóstico inteligente com plano semanal e scripts de venda.",
    badge: "MRR, metas e IA",
    icon: "trending-up-outline",
  },
  {
    id: "vitrine",
    kicker: "BENEFÍCIO 3 DE 4",
    title: "2 Boosts + Vitrine Premium",
    description:
      "2 Boosts de 7 dias inclusos por mês para aparecer no topo do Match, vitrine completa e cards sem assinatura, com a cor da sua marca.",
    badge: "Destaque no Match",
    icon: "rocket-outline",
  },
  {
    id: "icone",
    kicker: "BENEFÍCIO 4 DE 4",
    title: "Ícone Roxo Exclusivo",
    description:
      "Ative a versão roxa exclusiva do ícone do MatchTrainer na tela inicial do seu celular direto pelo seu Perfil.",
    badge: "Exclusivo Personal Elite",
    icon: "diamond-outline",
    showBrandLogo: true,
  },
];

export interface WelcomeEliteModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenEliteIcon?: () => void;
}

export function WelcomeEliteModal({ visible, onClose, onOpenEliteIcon }: WelcomeEliteModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const temVideoValido = isValidHttpsUrl(ELITE_WELCOME_VIDEO_URL);

  const handleClose = () => {
    setStepIndex(0);
    onClose();
  };

  const handleOpenShortcut = () => {
    setStepIndex(0);
    onOpenEliteIcon?.();
  };

  const slide = SLIDES[stepIndex] || SLIDES[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      handleClose();
      return;
    }
    setStepIndex((prev) => Math.min(SLIDES.length - 1, prev + 1));
  };

  const handlePrev = () => {
    if (isFirst) return;
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleOpenVideo = async () => {
    if (!temVideoValido) return;
    try {
      await WebBrowser.openBrowserAsync(ELITE_WELCOME_VIDEO_URL);
    } catch {}
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={s.overlay}>
        <BlurView intensity={Platform.OS === "ios" ? 45 : 90} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={s.card}>
          <View style={s.topBar}>
            <View style={s.elitePill}>
              <Ionicons name="diamond" size={12} color="#A855F7" />
              <Text style={s.elitePillText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                PERSONAL ELITE ATIVO
              </Text>
            </View>
            <TouchableOpacity style={s.closeBtn} onPress={handleClose} activeOpacity={0.75}>
              <Ionicons name="close" size={18} color="#A1A1AA" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={s.scroll}
            contentContainerStyle={s.scrollContent}
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            <View style={s.iconRing}>
              {slide.showBrandLogo ? (
                <BrandLogo size={moderateScale(38)} tierOverride="elite" />
              ) : (
                <Ionicons name={slide.icon} size={moderateScale(30)} color="#A855F7" />
              )}
            </View>

            <Text style={s.kicker} numberOfLines={1}>
              {slide.kicker}
            </Text>
            <Text style={s.title} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>
              {slide.title}
            </Text>
            <Text style={s.description}>{slide.description}</Text>

            <View style={s.highlightBox}>
              <Ionicons name="checkmark-circle" size={16} color="#8B5CF6" />
              <Text style={s.highlightText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {slide.badge}
              </Text>
            </View>

            {isLast && onOpenEliteIcon ? (
              <TouchableOpacity
                style={s.iconShortcutBtn}
                onPress={handleOpenShortcut}
                activeOpacity={0.82}
              >
                <Ionicons name="diamond-outline" size={16} color="#A855F7" />
                <Text
                  style={s.iconShortcutText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                >
                  Ativar ícone Elite no Perfil
                </Text>
                <Ionicons name="arrow-forward" size={15} color="#A855F7" />
              </TouchableOpacity>
            ) : null}

            {temVideoValido ? (
              <TouchableOpacity style={s.videoBtn} onPress={handleOpenVideo} activeOpacity={0.8}>
                <Ionicons name="play-circle-outline" size={16} color="#FF6B00" />
                <Text
                  style={s.videoBtnText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                >
                  Assistir vídeo de boas-vindas
                </Text>
              </TouchableOpacity>
            ) : null}

            <View style={s.dotsRow}>
              {SLIDES.map((item, idx) => {
                const active = idx === stepIndex;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => setStepIndex(idx)}
                    style={[s.dot, active && s.dotActive]}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  />
                );
              })}
            </View>

            <View style={s.actionsRow}>
              {!isFirst ? (
                <TouchableOpacity style={s.btnSecondary} onPress={handlePrev} activeOpacity={0.8}>
                  <Text
                    style={s.btnSecondaryText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                    maxFontSizeMultiplier={MAX_FONT_SCALE}
                  >
                    Anterior
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={s.btnSecondary} onPress={handleClose} activeOpacity={0.8}>
                  <Text
                    style={s.btnSecondaryText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                    maxFontSizeMultiplier={MAX_FONT_SCALE}
                  >
                    Pular
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={s.btnPrimary} onPress={handleNext} activeOpacity={0.84}>
                <Text
                  style={s.btnPrimaryText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                >
                  {isLast ? "Começar no Elite" : "Próximo"}
                </Text>
                <Ionicons name={isLast ? "checkmark" : "arrow-forward"} size={15} color="#A855F7" />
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
    backgroundColor: "rgba(0, 0, 0, 0.84)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: scale(18),
  },
  card: {
    width: "100%",
    maxWidth: 368,
    maxHeight: "88%",
    backgroundColor: "#0B0B0D",
    borderRadius: moderateScale(22),
    borderWidth: 1.4,
    borderColor: "rgba(139, 92, 246, 0.55)",
    overflow: "hidden",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: scale(18),
    paddingTop: verticalScale(16),
    paddingBottom: verticalScale(8),
    gap: scale(8),
  },
  elitePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(6),
    backgroundColor: "rgba(139, 92, 246, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.45)",
    borderRadius: moderateScale(999),
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(4),
    flexShrink: 1,
  },
  elitePillText: {
    color: "#C4B5FD",
    fontSize: moderateScale(10),
    fontWeight: "900",
    letterSpacing: 0.8,
    flexShrink: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#141418",
    borderWidth: 1,
    borderColor: "#262630",
    justifyContent: "center",
    alignItems: "center",
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: scale(20),
    paddingTop: verticalScale(10),
    paddingBottom: verticalScale(20),
    alignItems: "center",
  },
  iconRing: {
    width: scale(66),
    height: scale(66),
    borderRadius: scale(33),
    backgroundColor: "#141418",
    borderWidth: 1.5,
    borderColor: "rgba(139, 92, 246, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: verticalScale(14),
  },
  kicker: {
    color: "#8B5CF6",
    fontSize: moderateScale(10.5),
    fontWeight: "900",
    letterSpacing: 1.1,
    marginBottom: verticalScale(6),
    textAlign: "center",
  },
  title: {
    color: "#FFFFFF",
    fontSize: moderateScale(20),
    fontWeight: "900",
    textAlign: "center",
    marginBottom: verticalScale(8),
  },
  description: {
    color: "#A1A1AA",
    fontSize: moderateScale(13),
    lineHeight: moderateScale(19),
    textAlign: "center",
    marginBottom: verticalScale(14),
  },
  highlightBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(6),
    backgroundColor: "#141418",
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.35)",
    borderRadius: moderateScale(12),
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(8),
    marginBottom: verticalScale(14),
    maxWidth: "100%",
  },
  highlightText: {
    color: "#E4E4E7",
    fontSize: moderateScale(12),
    fontWeight: "800",
    flexShrink: 1,
  },
  iconShortcutBtn: {
    width: "100%",
    minHeight: clamp(verticalScale(42), 40, 44),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(6),
    backgroundColor: "rgba(139, 92, 246, 0.14)",
    borderWidth: 1.4,
    borderColor: "#8B5CF6",
    borderRadius: moderateScale(12),
    paddingHorizontal: scale(12),
    marginBottom: verticalScale(10),
    overflow: "hidden",
    shadowOpacity: 0,
    elevation: 0,
  },
  iconShortcutText: {
    color: "#C4B5FD",
    fontSize: moderateScale(12.5),
    fontWeight: "900",
    flexShrink: 1,
  },
  videoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(6),
    paddingVertical: verticalScale(8),
    paddingHorizontal: scale(12),
    borderRadius: moderateScale(10),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
    backgroundColor: "rgba(255, 107, 0, 0.08)",
    marginBottom: verticalScale(10),
    maxWidth: "100%",
    shadowOpacity: 0,
    elevation: 0,
  },
  videoBtnText: {
    color: "#FF6B00",
    fontSize: moderateScale(12),
    fontWeight: "800",
    flexShrink: 1,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(7),
    marginTop: verticalScale(4),
    marginBottom: verticalScale(16),
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#27272A",
  },
  dotActive: {
    width: 22,
    backgroundColor: "#8B5CF6",
  },
  actionsRow: {
    flexDirection: "row",
    width: "100%",
    gap: scale(10),
  },
  btnSecondary: {
    flex: 1,
    minWidth: 0,
    minHeight: clamp(verticalScale(42), 40, 44),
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
    fontSize: moderateScale(12.5),
    fontWeight: "800",
    flexShrink: 1,
  },
  btnPrimary: {
    flex: 1.35,
    minWidth: 0,
    minHeight: clamp(verticalScale(42), 40, 44),
    borderRadius: moderateScale(12),
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#8B5CF6",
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
    color: "#C4B5FD",
    fontSize: moderateScale(12.5),
    fontWeight: "900",
    flexShrink: 1,
  },
});
