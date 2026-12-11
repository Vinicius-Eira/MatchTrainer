const YT_PATTERNS = [
  /(?:youtube\.com\/watch\?.*v=)([\w-]{11})/,
  /(?:youtu\.be\/)([\w-]{11})/,
  /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  /(?:youtube\.com\/embed\/)([\w-]{11})/,
];

export function extrairYouTubeVideoId(url: string): string | null {
  const trimmed = (url || "").trim();
  for (const regex of YT_PATTERNS) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function isYouTubeUrl(url: string): boolean {
  return extrairYouTubeVideoId(url) !== null;
}

export function validarYouTubeUrl(url: string): {
  valido: boolean;
  videoId: string | null;
  erro?: string;
} {
  const trimmed = (url || "").trim();
  if (!trimmed) return { valido: false, videoId: null };

  const videoId = extrairYouTubeVideoId(trimmed);
  if (!videoId) {
    return {
      valido: false,
      videoId: null,
      erro: "Link inválido. Use youtube.com/watch?v=..., youtu.be/... ou youtube.com/shorts/...",
    };
  }

  return { valido: true, videoId };
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
