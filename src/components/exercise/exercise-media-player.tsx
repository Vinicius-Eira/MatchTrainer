import React, { useEffect, useRef, useState } from "react";
import { Platform, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";
import { Text } from "../ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { getCachedVideoThumbnail, getVideoThumbnailAsync } from "../../utils/video-thumbnail";
import { isYouTubeUrl } from "../../utils/youtube";
import { YouTubeThumbnail } from "./youtube-thumbnail";

export type ExerciseMediaMode = "thumbnail" | "expanded" | "fullscreen";

interface ExerciseMediaPlayerProps {
  url?: string | null;
  thumbnailUrl?: string | null;
  mode: ExerciseMediaMode;
  style?: StyleProp<ViewStyle>;
  isVideoActive?: boolean;
  isVideoPaused?: boolean;
  onRequestPlay?: () => void;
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
  isPaused: boolean;
  onError: () => void;
  onPressExpand?: () => void;
}

function NativeVideoBox({ url, mode, isPaused, onError, onPressExpand }: NativeVideoBoxProps) {
  const isFullscreen = mode === "fullscreen";
  const onErrorRef = useRef(onError);
  const initialPausedRef = useRef(isPaused);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = !isFullscreen;
    if (!initialPausedRef.current) {
      p.play();
    }
  });

  useEffect(() => {
    try {
      if (isPaused) {
        player.pause();
      } else {
        player.play();
      }
    } catch {}
  }, [player, isPaused]);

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
        nativeControls={isFullscreen}
      />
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
  isVideoPaused = false,
  onRequestPlay,
  onPressExpand,
}: ExerciseMediaPlayerProps) {
  const cleanUrl = (url || "").trim();
  const cleanThumb = (thumbnailUrl || "").trim();
  const [erroDaUrl, setErroDaUrl] = useState<string | null>(null);
  const [thumbFalhouUrl, setThumbFalhouUrl] = useState<string | null>(null);
  const [generatedThumbState, setGeneratedThumbState] = useState<{ url: string; uri: string | null } | null>(null);
  const isNativeVideo = isNativeVideoUrl(cleanUrl);
  const isThumbnail = mode === "thumbnail";
  const isFullscreen = mode === "fullscreen";
  const thumbFalhou = Boolean(cleanThumb) && thumbFalhouUrl === cleanThumb;
  const precisaThumbGerada =
    isNativeVideo && (!cleanThumb || thumbFalhou) && (isThumbnail || (mode === "expanded" && !isVideoActive));

  const cachedThumb = isNativeVideo ? getCachedVideoThumbnail(cleanUrl) : undefined;
  const generatedThumb =
    cachedThumb !== undefined
      ? cachedThumb
      : generatedThumbState?.url === cleanUrl
        ? generatedThumbState.uri
        : null;

  useEffect(() => {
    if (!precisaThumbGerada || cachedThumb !== undefined) return;

    let cancelled = false;
    getVideoThumbnailAsync(cleanUrl).then((uri) => {
      if (!cancelled) {
        setGeneratedThumbState({ url: cleanUrl, uri });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cleanUrl, precisaThumbGerada, cachedThumb]);

  const hasError = erroDaUrl === cleanUrl;
  const marcarErro = () => {
    setErroDaUrl(cleanUrl);
  };

  const resolvedThumbUri = cleanThumb && !thumbFalhou ? cleanThumb : generatedThumb;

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

  if (isNativeVideo) {
    if (isThumbnail) {
      return (
        <View style={[styles.container, style]}>
          {resolvedThumbUri ? (
            <Image
              source={{ uri: resolvedThumbUri }}
              style={styles.fill}
              contentFit="cover"
              transition={150}
              onError={() => {
                if (resolvedThumbUri === cleanThumb) {
                  setThumbFalhouUrl(cleanThumb);
                } else {
                  setGeneratedThumbState({ url: cleanUrl, uri: null });
                }
              }}
            />
          ) : (
            <MaterialCommunityIcons name="video-outline" size={22} color="#52525B" />
          )}
          <View style={styles.thumbPlayBadge} pointerEvents="none">
            <Ionicons name="play" size={12} color="#FFFFFF" style={{ marginLeft: 2 }} />
          </View>
        </View>
      );
    }

    if (mode === "expanded" && !isVideoActive) {
      return (
        <View style={[styles.container, style]}>
          {resolvedThumbUri ? (
            <Image
              source={{ uri: resolvedThumbUri }}
              style={styles.fill}
              contentFit="cover"
              transition={150}
              onError={() => {
                if (resolvedThumbUri === cleanThumb) {
                  setThumbFalhouUrl(cleanThumb);
                } else {
                  setGeneratedThumbState({ url: cleanUrl, uri: null });
                }
              }}
            />
          ) : (
            <MaterialCommunityIcons name="video-outline" size={30} color="#52525B" />
          )}
          {onRequestPlay || onPressExpand ? (
            <TouchableOpacity
              style={styles.videoPosterOverlay}
              activeOpacity={0.85}
              onPress={onRequestPlay || onPressExpand}
            >
              <View style={styles.videoPlayCircle}>
                <Ionicons name="play" size={24} color="#FFF" style={{ marginLeft: 3 }} />
              </View>
            </TouchableOpacity>
          ) : null}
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
          isPaused={isVideoPaused}
          onError={marcarErro}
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
        onError={marcarErro}
      />
      {isThumbnail ? (
        <View style={styles.thumbPlayBadge} pointerEvents="none">
          <Ionicons name="play" size={12} color="#FFFFFF" style={{ marginLeft: 2 }} />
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
    backgroundColor: "rgba(0,0,0,0.58)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  videoPosterOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(11, 11, 17, 0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  videoPlayCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255, 107, 0, 0.88)",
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
