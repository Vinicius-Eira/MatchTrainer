import React, { useEffect } from "react";
import { Platform, Text, TextInput } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as ExpoSplashScreen from "expo-splash-screen";
import { BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
import { DMSans_400Regular } from "@expo-google-fonts/dm-sans";
import { EntitlementsProvider } from "./src/contexts/entitlements-context";
import { Routes } from "./src/routes";

if ((Text as any).defaultProps == null) {
  (Text as any).defaultProps = {};
}
(Text as any).defaultProps.maxFontSizeMultiplier = 1.2;

if ((TextInput as any).defaultProps == null) {
  (TextInput as any).defaultProps = {};
}
(TextInput as any).defaultProps.maxFontSizeMultiplier = 1.2;

// Segura a splash nativa (logo em fundo preto) até as fontes carregarem: sem tela preta vazia no meio.
ExpoSplashScreen.preventAutoHideAsync().catch(() => {});

// Web: remove o anel de foco padrão do navegador nos elementos focáveis do react-native-web
// (TouchableOpacity/Pressable viram <div tabindex="0">). Só na web; no nativo não existe.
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
    // Erro de fonte não pode prender o app na splash: segue com a fonte do sistema.
    if (pronto) ExpoSplashScreen.hideAsync().catch(() => {});
  }, [pronto]);

  if (!pronto) {
    return null; // a splash nativa continua visível
  }

  return (
    <EntitlementsProvider>
      <StatusBar style="light" />
      <Routes />
    </EntitlementsProvider>
  );
}