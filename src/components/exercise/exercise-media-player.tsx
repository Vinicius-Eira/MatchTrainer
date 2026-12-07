import React, { useEffect, useState } from "react";
import { StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";
import { Text } from "../ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { isYouTubeUrl } from "../../utils/youtube";
import { YouTubeThumbnail } from "./youtube-thumbnail";

export type ExerciseMediaMode = "thumbnail" | "expanded" | "fullscreen";

interface ExerciseMediaPlayerProps {
  url?: string | null;
  mode: ExerciseMediaMode;
  style?: StyleProp<ViewStyle>;
  onPressExpand?: () => void;
}

const VIDEO_EXT_REGEX = /\.(mp4|mov|m4v|webm|mkv|3gp)$/i;

export function isNativeVideoUrl(url?: string | null): boolean {
  if (!url || isYouTubeUrl(url)) return false;
  const cleanUrl = url.split("?")[0].split("#")[0].trim();
  return VIDEO_EXT_REGEX.test(cleanUrl);
}

interface NativeVideoBoxProps {
  url: string;
  mode: ExerciseMediaMode;
  onError: () => void;
  onPressExpand?: () => void;
}

function NativeVideoBox({ url, mode, onError, onPressExpand }: NativeVideoBoxProps) {
  const isFullscreen = mode === "fullscreen";
  const isThumbnail = mode === "thumbnail";

  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = !isFullscreen;
    if (isFullscreen) {
      p.play();
    } else if (isThumbnail) {
      p.currentTime = 0.2;
    }
  });

  useEffect(() => {
    const subscription = player.addListener("statusChange", ({ status }) => {
      if (status === "error") onError();
    });
    return () => {
      subscription.remove();
    };
  }, [player, onError]);

  return (
    <View style={styles.fill}>
      <VideoView
        player={player}
        style={styles.fill}
        contentFit={isFullscreen ? "contain" : "cover"}
        nativeControls={!isThumbnail}
      />
      {isThumbnail ? (
        <View style={styles.thumbPlayBadge} pointerEvents="none">
          <Ionicons name="play" size={14} color="#FFF" style={{ marginLeft: 2 }} />
        </View>
      ) : null}
      {mode === "expanded" && onPressExpand ? (
        <TouchableOpacity style={styles.expandCornerBtn} onPress={onPressExpand} activeOpacity={0.8}>
          <Ionicons name="expand-outline" size={16} color="#FFF" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function ExerciseMediaPlayer({ url, mode, style, onPressExpand }: ExerciseMediaPlayerProps) {
  const cleanUrl = (url || "").trim();
  const [erroDaUrl, setErroDaUrl] = useState<string | null>(null);
  const hasError = erroDaUrl === cleanUrl;
  const setHasError = (falhou: boolean) => setErroDaUrl(falhou ? cleanUrl : null);

  const isThumbnail = mode === "thumbnail";
  const isFullscreen = mode === "fullscreen";

  if (!cleanUrl || hasError) {
    return (
      <View style={[styles.fallbackBox, style]}>
        <MaterialCommunityIcons
          name={hasError ? "video-off-outline" : "weight-lifter"}
          size={isThumbnail ? 24 : 32}
          color="#52525B"
        />
        {!isThumbnail ? (
          <Text style={styles.fallbackText}>Demonstração indisponível</Text>
        ) : null}
      </View>
    );
  }

  if (isYouTubeUrl(cleanUrl)) {
    return (
      <View style={[styles.container, style]}>
        <YouTubeThumbnail url={cleanUrl} compact={isThumbnail} style={styles.fill} />
      </View>
    );
  }

  if (isNativeVideoUrl(cleanUrl)) {
    return (
      <View style={[styles.container, style]}>
        <NativeVideoBox
          url={cleanUrl}
          mode={mode}
          onError={() => setHasError(true)}
          onPressExpand={onPressExpand}
        />
      </View>
    );
  }

  const imageNode = (
    <View style={styles.fill}>
      <Image
        source={{ uri: cleanUrl, headers: { "User-Agent": "Mozilla/5.0" } }}
        style={styles.fill}
        contentFit={isFullscreen ? "contain" : "cover"}
        transition={200}
        onError={() => setHasError(true)}
      />
      {isThumbnail ? (
        <View style={styles.thumbPlayBadge} pointerEvents="none">
          <Ionicons name="play" size={14} color="#FFF" style={{ marginLeft: 2 }} />
        </View>
      ) : mode === "expanded" ? (
        <View style={styles.expandedPlayOverlay} pointerEvents="none">
          <Ionicons name="expand-outline" size={22} color="#FFF" />
        </View>
      ) : null}
    </View>
  );

  if (mode === "expanded" && onPressExpand) {
    return (
      <TouchableOpacity style={[styles.container, style]} activeOpacity={0.85} onPress={onPressExpand}>
        {imageNode}
      </TouchableOpacity>
    );
  }

  return <View style={[styles.container, style]}>{imageNode}</View>;
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: "100%",
    overflow: "hidden",
    backgroundColor: "#12121A",
    justifyContent: "center",
    alignItems: "center",
  },
  fill: {
    width: "100%",
    height: "100%",
  },
  fallbackBox: {
    width: "100%",
    height: "100%",
    backgroundColor: "#12121A",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  fallbackText: {
    color: "#71717A",
    fontSize: 12,
    fontWeight: "600",
  },
  thumbPlayBadge: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.62)",
    justifyContent: "center",
    alignItems: "center",
  },
  expandedPlayOverlay: {
    position: "absolute",
    right: 10,
    bottom: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
  },
  expandCornerBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
  },
});
