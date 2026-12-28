import React from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { iosShadow } from "../../theme/shadows";
import { tokens } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";
import { useResponsive } from "../../utils/responsive";
import { ModalScroll } from "./modal-scroll";
import { Text } from "./text";

export type ResponsiveSheetPresentation = "sheet" | "dialog";

export interface ResponsiveSheetProps {
  visible: boolean;
  onClose: () => void;
  presentation?: ResponsiveSheetPresentation;
  title?: string;
  subtitle?: string;
  showCloseButton?: boolean;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  scrollable?: boolean;
  dismissOnBackdrop?: boolean;
  maxHeightRatio?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function ResponsiveSheet({
  visible,
  onClose,
  presentation = "sheet",
  title,
  subtitle,
  showCloseButton = true,
  headerRight,
  footer,
  scrollable = true,
  dismissOnBackdrop = true,
  maxHeightRatio,
  contentContainerStyle,
  children,
}: ResponsiveSheetProps) {
  const { height, isCompact, isTablet, modalMaxWidth, insets } = useResponsive();
  const isSheet = presentation === "sheet";
  const ratio = maxHeightRatio ?? (isSheet ? 0.9 : 0.85);
  const availableHeight = Math.max(260, height - insets.top - (isSheet ? 12 : Math.max(insets.bottom, 16) + 24));
  const maxHeight = Math.min(Math.round(height * ratio), availableHeight);
  const horizontalPad = isCompact ? tokens.spacing.lg : tokens.spacing.xl;
  const bottomInset = Math.max(insets.bottom, 16);

  const handleClose = () => {
    tatil.leve();
    onClose();
  };

  const hasHeader = Boolean(title || subtitle || headerRight || showCloseButton);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType={isSheet ? "slide" : "fade"}
      onRequestClose={handleClose}
    >
      <View style={styles.root}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissOnBackdrop ? handleClose : undefined}
          accessible={false}
        >
          <View style={styles.backdrop} />
          {Platform.OS === "ios" ? (
            <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} />
          ) : null}
        </Pressable>

        <KeyboardAvoidingView
          style={[
            styles.avoiding,
            isSheet ? styles.alignBottom : styles.alignCenter,
            !isSheet && {
              paddingTop: Math.max(insets.top, 16),
              paddingBottom: bottomInset,
              paddingHorizontal: 16,
            },
          ]}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.surface,
              isSheet ? styles.sheetSurface : styles.dialogSurface,
              {
                maxHeight,
                maxWidth: isSheet ? (isTablet ? 560 : "100%") : modalMaxWidth,
              },
              isSheet && { paddingBottom: bottomInset },
            ]}
          >
            {isSheet ? (
              <View style={styles.handleWrap}>
                <View style={styles.handle} />
              </View>
            ) : null}

            {hasHeader ? (
              <View style={[styles.header, { paddingHorizontal: horizontalPad }]}>
                <View style={styles.headerTitles}>
                  {title ? (
                    <Text variant="h3" tone="primary" numberOfLines={2}>
                      {title}
                    </Text>
                  ) : null}
                  {subtitle ? (
                    <Text variant="caption" tone="secondary" style={styles.subtitle} numberOfLines={2}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.headerActions}>
                  {headerRight}
                  {showCloseButton ? (
                    <Pressable
                      onPress={handleClose}
                      accessibilityRole="button"
                      accessibilityLabel="Fechar"
                      hitSlop={10}
                      style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
                    >
                      <Ionicons name="close" size={18} color={tokens.text.secondary} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {scrollable ? (
              <ModalScroll
                contentContainerStyle={[
                  styles.bodyContent,
                  { paddingHorizontal: horizontalPad },
                  contentContainerStyle,
                ]}
              >
                {children}
              </ModalScroll>
            ) : (
              <View style={[styles.bodyStatic, { paddingHorizontal: horizontalPad }, contentContainerStyle]}>
                {children}
              </View>
            )}

            {footer ? (
              <View style={[styles.footer, { paddingHorizontal: horizontalPad }]}>{footer}</View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: tokens.surfaces.overlay,
  },
  avoiding: {
    flex: 1,
  },
  alignBottom: {
    justifyContent: "flex-end",
    alignItems: "center",
  },
  alignCenter: {
    justifyContent: "center",
    alignItems: "center",
  },
  surface: {
    width: "100%",
    backgroundColor: tokens.surfaces.surface1,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    overflow: "hidden",
    ...iosShadow({ color: "#000000", opacity: 0.5, radius: 24, offsetY: -4 }),
  },
  sheetSurface: {
    borderTopLeftRadius: tokens.radius.xxl,
    borderTopRightRadius: tokens.radius.xxl,
    borderBottomWidth: 0,
  },
  dialogSurface: {
    borderRadius: tokens.radius.xxl,
    paddingBottom: tokens.spacing.lg,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: tokens.borders.subtle,
  },
  headerTitles: {
    flex: 1,
    minWidth: 0,
  },
  subtitle: {
    marginTop: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: tokens.surfaces.surface2,
    borderWidth: 1,
    borderColor: tokens.borders.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnPressed: {
    backgroundColor: tokens.surfaces.surface3,
  },
  bodyContent: {
    paddingTop: tokens.spacing.lg,
    paddingBottom: tokens.spacing.lg,
  },
  bodyStatic: {
    flexShrink: 1,
    paddingTop: tokens.spacing.lg,
    paddingBottom: tokens.spacing.lg,
  },
  footer: {
    paddingTop: tokens.spacing.md,
    paddingBottom: tokens.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: tokens.borders.subtle,
  },
});
