import React, { useEffect } from "react";
import { Platform, Text, TextInput } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as ExpoSplashScreen from "expo-splash-screen";
import {
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
} from "@expo-google-fonts/barlow-condensed";
import { BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import {
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
} from "@expo-google-fonts/outfit";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  Sora_600SemiBold,
  Sora_700Bold,
  Sora_800ExtraBold,
} from "@expo-google-fonts/sora";
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";
import { ErrorBoundary } from "./src/components/ui/error-boundary";
import { ToastHost } from "./src/components/ui/toast";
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
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Sora_600SemiBold,
    Sora_700Bold,
    Sora_800ExtraBold,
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
          <ToastHost />
        </EntitlementsProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
