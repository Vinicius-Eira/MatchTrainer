import React from "react";
import { ScrollView, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

interface ModalScrollProps {
  children: React.ReactNode;
  centered?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function ModalScroll({ children, centered = false, contentContainerStyle }: ModalScrollProps) {
  return (
    <ScrollView
      style={s.scroll}
      contentContainerStyle={[centered && s.centered, contentContainerStyle]}
      bounces={false}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
    alignSelf: "stretch",
  },
  centered: {
    alignItems: "center",
  },
});
