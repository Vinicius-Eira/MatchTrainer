import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { extrairYouTubeVideoId, getYouTubeThumbnailUrl, getYouTubeWatchUrl } from "../../utils/youtube";

interface Props {
  url: string;
  style?: any;
  compact?: boolean;
  disabled?: boolean;
}

export function YouTubeThumbnail({ url, style, compact = false, disabled = false }: Props) {
  const videoId = extrairYouTubeVideoId(url);
  if (!videoId) return null;

  const thumb = getYouTubeThumbnailUrl(videoId);

  const handlePress = () => {
    WebBrowser.openBrowserAsync(getYouTubeWatchUrl(videoId));
  };

  if (disabled) {
    return (
      <View style={[styles.container, style]} pointerEvents="none">
        <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        <View style={styles.overlay}>
          <View style={[styles.playBtn, compact && styles.playBtnCompact]}>
            <Ionicons name="logo-youtube" size={compact ? 18 : 32} color="#FF0000" />
          </View>
        </View>
      </View>
    );
  }

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={handlePress} style={[styles.container, style]}>
      <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
      <View style={styles.overlay}>
        <View style={[styles.playBtn, compact && styles.playBtnCompact]}>
          <Ionicons name="logo-youtube" size={compact ? 18 : 32} color="#FF0000" />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", height: "100%", borderRadius: 8, overflow: "hidden", backgroundColor: "#111" },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.25)" },
  playBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
  playBtnCompact: { width: 28, height: 28, borderRadius: 14 },
});
