import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";
import { Text } from "../ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { isYouTubeUrl } from "../../utils/youtube";
import { YouTubeThumbnail } from "./youtube-thumbnail";

export type ExerciseMediaMode = "thumbnail" | "expanded" | "fullscreen";

interface ExerciseMediaPlayerProps {
  url?: string | null;
  thumbnailUrl?: string | null;
  mode: ExerciseMediaMode;
  style?: StyleProp<ViewStyle>;
  isVideoActive?: boolean;
  onRequestPlay?: () => void;
  onStopVideo?: () => void;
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
  onStopVideo?: () => void;
}

function NativeVideoBox({ url, mode, onError, onPressExpand, onStopVideo }: NativeVideoBoxProps) {
  const isFullscreen = mode === "fullscreen";
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = !isFullscreen;
    p.play();
  });

  useEffect(() => {
    const subscription = player.addListener("statusChange", ({ status }) => {
      if (status === "error") onErrorRef.current();
    });
    return () => {
      subscription.remove();
      try {
        player.pause();
        player.replaceAsync(null).catch(() => {});
      } catch {}
    };
  }, [player]);

  return (
    <View style={styles.fill}>
      <VideoView
        player={player}
        style={styles.fill}
        contentFit={isFullscreen ? "contain" : "cover"}
        surfaceType={Platform.OS === "android" && !isFullscreen ? "textureView" : "surfaceView"}
        nativeControls
      />
      {mode === "expanded" && onStopVideo ? (
        <TouchableOpacity style={styles.stopCornerBtn} onPress={onStopVideo} activeOpacity={0.8}>
          <Ionicons name="close" size={16} color="#FFF" />
        </TouchableOpacity>
      ) : null}
      {mode === "expanded" && onPressExpand ? (
        <TouchableOpacity style={styles.expandCornerBtn} onPress={onPressExpand} activeOpacity={0.8}>
          <Ionicons name="expand-outline" size={16} color="#FFF" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export const ExerciseMediaPlayer = React.memo(function ExerciseMediaPlayer({
  url,
  thumbnailUrl,
  mode,
  style,
  isVideoActive = false,
  onRequestPlay,
  onStopVideo,
  onPressExpand,
}: ExerciseMediaPlayerProps) {
  const cleanUrl = (url || "").trim();
  const cleanThumb = (thumbnailUrl || "").trim();
  const [erroDaUrl, setErroDaUrl] = useState<string | null>(null);
  const [thumbFalhou, setThumbFalhou] = useState(false);
  const hasError = erroDaUrl === cleanUrl;
  const marcarErro = useCallback(() => {
    setErroDaUrl(cleanUrl);
  }, [cleanUrl]);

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
    if (isThumbnail) {
      return (
        <View style={[styles.container, style]}>
          {cleanThumb && !thumbFalhou ? (
            <Image
              source={{ uri: cleanThumb }}
              style={styles.fill}
              contentFit="cover"
              onError={() => setThumbFalhou(true)}
            />
          ) : (
            <MaterialCommunityIcons name="video-outline" size={20} color="#52525B" />
          )}
          <View style={styles.thumbPlayBadge} pointerEvents="none">
            <Ionicons name="play" size={13} color="#FF6B00" style={{ marginLeft: 2 }} />
          </View>
        </View>
      );
    }

    if (mode === "expanded" && !isVideoActive) {
      return (
        <View style={[styles.container, style]}>
          {cleanThumb && !thumbFalhou ? (
            <Image
              source={{ uri: cleanThumb }}
              style={styles.fill}
              contentFit="cover"
              onError={() => setThumbFalhou(true)}
            />
          ) : null}
          <TouchableOpacity
            style={styles.videoPosterOverlay}
            activeOpacity={0.85}
            onPress={onRequestPlay || onPressExpand}
          >
            <View style={styles.videoPlayCircle}>
              <Ionicons name="play" size={26} color="#FFF" style={{ marginLeft: 3 }} />
            </View>
            <Text style={styles.videoPlayLabel}>Tocar para ver execução</Text>
          </TouchableOpacity>
          {onPressExpand ? (
            <TouchableOpacity style={styles.expandCornerBtn} onPress={onPressExpand} activeOpacity={0.8}>
              <Ionicons name="expand-outline" size={16} color="#FFF" />
            </TouchableOpacity>
          ) : null}
        </View>
      );
    }

    return (
      <View style={[styles.container, style]}>
        <NativeVideoBox
          url={cleanUrl}
          mode={mode}
          onError={marcarErro}
          onPressExpand={onPressExpand}
          onStopVideo={onStopVideo}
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
        onError={marcarErro}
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
});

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
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  videoPosterOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(11, 11, 17, 0.72)",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  videoPlayCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255, 107, 0, 0.9)",
    justifyContent: "center",
    alignItems: "center",
  },
  videoPlayLabel: {
    color: "#E4E4E7",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.3,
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
  stopCornerBtn: {
    position: "absolute",
    top: 10,
    left: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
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
