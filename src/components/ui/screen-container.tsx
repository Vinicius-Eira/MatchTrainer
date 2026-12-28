import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { tokens } from "../../theme/tokens";
import { useResponsive, useTabBarClearance } from "../../utils/responsive";

export interface ScreenContainerProps {
  children: React.ReactNode;
  scroll?: boolean;
  inTab?: boolean;
  tabAccessoryHeight?: number;
  tabExtraGap?: number;
  keyboardAvoiding?: boolean;
  padded?: boolean;
  maxWidth?: number | "content" | "list" | "none";
  edges?: Edge[];
  backgroundColor?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function ScreenContainer({
  children,
  scroll = false,
  inTab = false,
  tabAccessoryHeight,
  tabExtraGap = 20,
  keyboardAvoiding = false,
  padded = true,
  maxWidth = "content",
  edges = ["top", "left", "right"],
  backgroundColor = tokens.surfaces.canvas,
  header,
  footer,
  refreshControl,
  style,
  contentContainerStyle,
}: ScreenContainerProps) {
  const { horizontalPadding, isTablet, contentMaxWidth, listMaxWidth, insets } = useResponsive();
  const clearance = useTabBarClearance({
    inTab,
    accessoryHeight: tabAccessoryHeight,
    extraGap: tabExtraGap,
  });

  const resolvedMaxWidth =
    maxWidth === "none"
      ? undefined
      : typeof maxWidth === "number"
        ? maxWidth
        : maxWidth === "list"
          ? isTablet
            ? listMaxWidth
            : undefined
          : isTablet
            ? contentMaxWidth
            : undefined;

  const widthContainerStyle: ViewStyle = resolvedMaxWidth
    ? { width: "100%", maxWidth: resolvedMaxWidth, alignSelf: "center" }
    : { width: "100%" };

  const horizontalStyle: ViewStyle | undefined = padded ? { paddingHorizontal: horizontalPadding } : undefined;

  const bottomPadding = inTab ? clearance.contentPaddingBottom : Math.max(insets.bottom, 16) + 12;

  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[
        styles.scrollBase,
        widthContainerStyle,
        horizontalStyle,
        { paddingBottom: bottomPadding },
        contentContainerStyle,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.flex,
        widthContainerStyle,
        horizontalStyle,
        !footer && inTab ? { paddingBottom: clearance.contentPaddingBottom } : null,
        contentContainerStyle,
      ]}
    >
      {children}
    </View>
  );

  const inner = (
    <>
      {header}
      {body}
      {footer}
    </>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor }, style]} edges={edges}>
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          {inner}
        </KeyboardAvoidingView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollBase: {
    flexGrow: 1,
  },
});
