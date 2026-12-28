import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { create } from "zustand";
import { usePlanAccent } from "../../theme/plan-accent";
import { iosShadow } from "../../theme/shadows";
import { tokens } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";
import { useResponsive, useTabBarClearance } from "../../utils/responsive";
import { Text } from "./text";

export type ToastTone = "neutral" | "sucesso" | "aviso" | "destrutivo" | "pr";

export interface ToastPayload {
  message: string;
  tone?: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
  inTab?: boolean;
}

export interface ToastProps extends ToastPayload {
  visible: boolean;
  onDismiss: () => void;
}

interface ToastStoreState {
  current: (ToastPayload & { id: number }) | null;
  show: (payload: ToastPayload) => void;
  dismiss: () => void;
}

export const useToastStore = create<ToastStoreState>((set) => ({
  current: null,
  show: (payload) => set({ current: { ...payload, id: Date.now() } }),
  dismiss: () => set({ current: null }),
}));

export function mostrarToast(payload: ToastPayload) {
  useToastStore.getState().show(payload);
}

export function fecharToast() {
  useToastStore.getState().dismiss();
}

const TONE_CFG: Record<ToastTone, { icon: keyof typeof Ionicons.glyphMap; color: string; border: string }> = {
  neutral: {
    icon: "information-circle",
    color: tokens.text.primary,
    border: tokens.borders.default,
  },
  sucesso: {
    icon: "checkmark-circle",
    color: tokens.semantic.sucesso.color,
    border: tokens.semantic.sucesso.border,
  },
  aviso: {
    icon: "alert-circle",
    color: tokens.semantic.aviso.color,
    border: tokens.semantic.aviso.border,
  },
  destrutivo: {
    icon: "trash",
    color: tokens.semantic.destrutivo.text,
    border: tokens.semantic.destrutivo.border,
  },
  pr: {
    icon: "trophy",
    color: tokens.semantic.pr.color,
    border: tokens.semantic.pr.border,
  },
};

export function Toast({
  visible,
  message,
  tone = "neutral",
  actionLabel,
  onAction,
  durationMs = 3600,
  inTab = false,
  onDismiss,
}: ToastProps) {
  const { horizontalPadding, isTablet, insets } = useResponsive();
  const planAccent = usePlanAccent();
  const brand = planAccent.isCustomAlunoAccent ? planAccent : null;
  const clearance = useTabBarClearance({ inTab, extraGap: 14 });
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, damping: 18, stiffness: 220, useNativeDriver: true }),
      ]).start();

      if (durationMs > 0) {
        timerRef.current = setTimeout(() => {
          onDismissRef.current();
        }, durationMs);
      }
    } else {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 16, duration: 150, useNativeDriver: true }),
      ]).start();
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [visible, message, durationMs, opacity, translateY]);

  if (!visible) return null;

  const cfg = TONE_CFG[tone];
  const bottomOffset = inTab ? clearance.contentPaddingBottom : Math.max(insets.bottom, 16) + 14;

  const handleAction = () => {
    tatil.leve();
    onAction?.();
    onDismiss();
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.anchor,
        {
          bottom: bottomOffset,
          paddingHorizontal: horizontalPadding,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.card,
          {
            borderColor: cfg.border,
            maxWidth: isTablet ? 460 : "100%",
            opacity,
            transform: [{ translateY }],
          },
        ]}
        accessibilityRole="alert"
      >
        <Ionicons name={cfg.icon} size={18} color={cfg.color} style={styles.icon} />
        <Text variant="bodyMedium" tone="primary" style={styles.message} numberOfLines={3}>
          {message}
        </Text>
        {actionLabel && onAction ? (
          <Pressable
            onPress={handleAction}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            style={({ pressed }) => [
              styles.actionBtn,
              brand && { backgroundColor: brand.soft, borderColor: brand.border },
              pressed && (brand ? { backgroundColor: brand.pressed } : styles.actionBtnPressed),
            ]}
          >
            <Text
              variant="label"
              tone="accent"
              style={styles.actionText}
              numberOfLines={1}
              maxFontSizeMultiplier={tokens.fontScaleLimits.button}
            >
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

export function ToastHost() {
  const current = useToastStore((state) => state.current);
  const dismiss = useToastStore((state) => state.dismiss);

  if (!current) return null;

  return (
    <Toast
      visible
      message={current.message}
      tone={current.tone}
      actionLabel={current.actionLabel}
      onAction={current.onAction}
      durationMs={current.durationMs}
      inTab={current.inTab}
      onDismiss={dismiss}
    />
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 9998,
  },
  card: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: tokens.surfaces.surface2,
    borderWidth: 1,
    borderRadius: tokens.radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
    ...iosShadow({ color: "#000000", opacity: 0.45, radius: 18, offsetY: 6 }),
  },
  icon: {
    flexShrink: 0,
  },
  message: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    lineHeight: 18,
  },
  actionBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.brand.primarySoft,
    borderWidth: 1,
    borderColor: tokens.brand.primaryBorder,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  actionBtnPressed: {
    backgroundColor: tokens.brand.primaryPressed,
  },
  actionText: {
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
