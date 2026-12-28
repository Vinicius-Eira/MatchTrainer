import React, { useEffect } from "react";
import { Platform, StyleSheet, Text, TextInput } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as ExpoSplashScreen from "expo-splash-screen";
import { BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";
import { ErrorBoundary } from "./src/components/ui/error-boundary";
import { ToastHost } from "./src/components/ui/toast";
import { EntitlementsProvider } from "./src/contexts/entitlements-context";
import { Routes } from "./src/routes";
import { useAlunoAccentStore } from "./src/store/use-aluno-accent-store";
import { MAX_FONT_SCALE } from "./src/utils/responsive";

if ((Text as any).defaultProps == null) {
  (Text as any).defaultProps = {};
}
(Text as any).defaultProps.maxFontSizeMultiplier = MAX_FONT_SCALE;

if ((TextInput as any).defaultProps == null) {
  (TextInput as any).defaultProps = {};
}
(TextInput as any).defaultProps.maxFontSizeMultiplier = MAX_FONT_SCALE;

ExpoSplashScreen.preventAutoHideAsync().catch(() => {});

if (Platform.OS === "web" && typeof document !== "undefined" && !document.getElementById("mt-reset-foco")) {
  const estilo = document.createElement("style");
  estilo.id = "mt-reset-foco";
  estilo.textContent = "*:focus, *:focus-visible { outline: none !important; }";
  document.head.appendChild(estilo);
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    BebasNeue_400Regular,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });
  const pronto = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    useAlunoAccentStore.getState().hydrate().catch(() => {});
  }, []);

  useEffect(() => {
    if (pronto) ExpoSplashScreen.hideAsync().catch(() => {});
  }, [pronto]);

  if (!pronto) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ErrorBoundary>
          <EntitlementsProvider>
            <StatusBar style="light" />
            <Routes />
            <ToastHost />
          </EntitlementsProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
