import React from "react";
import { ActivityIndicator, Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../text";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { styles } from "./styles";

export type FeedbackModalVariant = "danger" | "warning" | "success" | "info";

export interface FeedbackModalProps {
  visible: boolean;
  variant?: FeedbackModalVariant;
  kicker?: string;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  useNativeModal?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}

const VARIANT_CONFIG: Record<
  FeedbackModalVariant,
  { color: string; bgSoft: string; borderSoft: string; icon: keyof typeof Ionicons.glyphMap; defaultKicker: string }
> = {
  danger: {
    color: "#FF453A",
    bgSoft: "rgba(255, 69, 58, 0.14)",
    borderSoft: "rgba(255, 69, 58, 0.55)",
    icon: "alert-circle-outline",
    defaultKicker: "ATENÇÃO",
  },
  warning: {
    color: "#FF6B00",
    bgSoft: "rgba(255, 107, 0, 0.14)",
    borderSoft: "rgba(255, 107, 0, 0.52)",
    icon: "warning-outline",
    defaultKicker: "CONFIRMAÇÃO",
  },
  success: {
    color: "#00E676",
    bgSoft: "rgba(0, 230, 118, 0.14)",
    borderSoft: "rgba(0, 230, 118, 0.52)",
    icon: "checkmark-circle-outline",
    defaultKicker: "CONCLUÍDO",
  },
  info: {
    color: "#38BDF8",
    bgSoft: "rgba(56, 189, 248, 0.14)",
    borderSoft: "rgba(56, 189, 248, 0.52)",
    icon: "information-circle-outline",
    defaultKicker: "AVISO",
  },
};

export function FeedbackModal({
  visible,
  variant = "warning",
  kicker,
  title,
  message,
  confirmText = "Entendi",
  cancelText,
  loading = false,
  useNativeModal = true,
  onConfirm,
  onCancel,
}: FeedbackModalProps) {
  const cfg = VARIANT_CONFIG[variant];
  const empilharBotoes = Math.max(confirmText.length, cancelText?.length ?? 0) > 14;
  const handleClose = () => {
    if (loading) return;
    if (onCancel) onCancel();
    else if (onConfirm) onConfirm();
  };

  if (!useNativeModal && !visible) {
    return null;
  }

  const content = (
    <View style={[styles.overlay, !useNativeModal && StyleSheet.absoluteFill, !useNativeModal && { zIndex: 9999 }]}>
      {Platform.OS === "ios" ? <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} /> : null}
      <View style={[styles.card, { borderColor: cfg.borderSoft, shadowColor: cfg.color }]}>
        <ScrollView style={styles.cardScroll} contentContainerStyle={styles.cardContent} bounces={false} showsVerticalScrollIndicator={false}>
          <View style={[styles.iconRing, { backgroundColor: cfg.bgSoft, borderColor: cfg.borderSoft }]}>
            <Ionicons name={cfg.icon} size={32} color={cfg.color} />
          </View>

          <Text style={[styles.kicker, { color: cfg.color }]}>{kicker || cfg.defaultKicker}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {cancelText ? (
            <View style={[styles.buttonsRow, empilharBotoes && styles.buttonsStack]}>
              <TouchableOpacity
                style={[
                  styles.btnSecondary,
                  variant !== "danger" && styles.btnCancelDanger,
                  empilharBotoes && styles.btnStacked,
                ]}
                onPress={handleClose}
                disabled={loading}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.btnSecondaryText,
                    variant !== "danger" && styles.btnCancelDangerText,
                    { flexShrink: 1 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {cancelText}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btnPrimary,
                  empilharBotoes && styles.btnStacked,
                  {
                    backgroundColor: variant === "danger" ? cfg.bgSoft : "transparent",
                    borderColor: cfg.color,
                  },
                ]}
                onPress={onConfirm}
                disabled={loading}
                activeOpacity={0.82}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={cfg.color} />
                ) : (
                  <Text
                    style={[styles.btnPrimaryText, { color: cfg.color, flexShrink: 1 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {confirmText}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.btnFull,
                {
                  backgroundColor: variant === "danger" ? cfg.bgSoft : "transparent",
                  borderColor: cfg.color,
                },
              ]}
              onPress={onConfirm || handleClose}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator size="small" color={cfg.color} />
              ) : (
                <Text
                  style={[styles.btnPrimaryText, { color: cfg.color, flexShrink: 1 }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {confirmText}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>
    </View>
  );

  if (!useNativeModal) {
    return content;
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      {content}
    </Modal>
  );
}