import React, { useEffect } from "react";
import { Platform, Text, TextInput } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as ExpoSplashScreen from "expo-splash-screen";
import { BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
import { DMSans_400Regular } from "@expo-google-fonts/dm-sans";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";
import { ErrorBoundary } from "./src/components/ui/error-boundary";
import { EntitlementsProvider } from "./src/contexts/entitlements-context";
import { Routes } from "./src/routes";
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
  });
  const pronto = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (pronto) ExpoSplashScreen.hideAsync().catch(() => {});
  }, [pronto]);

  if (!pronto) {
    return null;
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ErrorBoundary>
        <EntitlementsProvider>
          <StatusBar style="light" />
          <Routes />
        </EntitlementsProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}