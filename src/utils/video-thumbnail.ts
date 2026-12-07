import * as FileSystem from "expo-file-system/legacy";
import * as VideoThumbnails from "expo-video-thumbnails";
import { Platform } from "react-native";

const memoryCache = new Map<string, string | null>();
const pendingRequests = new Map<string, Promise<string | null>>();
let extractionQueue: Promise<void> = Promise.resolve();

function hashUrl(url: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < url.length; i++) {
    const ch = url.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}`;
}

function getDiskCachePath(url: string): string | null {
  if (!FileSystem.cacheDirectory) return null;
  return `${FileSystem.cacheDirectory}mt_vthumb_${hashUrl(url)}.jpg`;
}

export function getCachedVideoThumbnail(url?: string | null): string | null | undefined {
  const cleanUrl = (url || "").trim();
  if (!cleanUrl) return null;
  return memoryCache.get(cleanUrl);
}

async function extractThumbnailSerialized(cleanUrl: string): Promise<string | null> {
  if (Platform.OS === "web") {
    memoryCache.set(cleanUrl, null);
    return null;
  }

  const diskPath = getDiskCachePath(cleanUrl);
  if (diskPath) {
    try {
      const info = await FileSystem.getInfoAsync(diskPath);
      if (info.exists && !info.isDirectory) {
        memoryCache.set(cleanUrl, diskPath);
        return diskPath;
      }
    } catch {}
  }

  let generatedUri: string | null = null;
  try {
    const result = await VideoThumbnails.getThumbnailAsync(cleanUrl, {
      time: 400,
      quality: 0.65,
    });
    generatedUri = result?.uri || null;
  } catch {
    try {
      const fallbackResult = await VideoThumbnails.getThumbnailAsync(cleanUrl, {
        time: 0,
        quality: 0.65,
      });
      generatedUri = fallbackResult?.uri || null;
    } catch {
      generatedUri = null;
    }
  }

  if (!generatedUri) {
    memoryCache.set(cleanUrl, null);
    return null;
  }

  if (diskPath && generatedUri !== diskPath) {
    try {
      await FileSystem.copyAsync({ from: generatedUri, to: diskPath });
      FileSystem.deleteAsync(generatedUri, { idempotent: true }).catch(() => {});
      memoryCache.set(cleanUrl, diskPath);
      return diskPath;
    } catch {
      memoryCache.set(cleanUrl, generatedUri);
      return generatedUri;
    }
  }

  memoryCache.set(cleanUrl, generatedUri);
  return generatedUri;
}

export function getVideoThumbnailAsync(url?: string | null): Promise<string | null> {
  const cleanUrl = (url || "").trim();
  if (!cleanUrl || Platform.OS === "web") {
    return Promise.resolve(null);
  }

  if (memoryCache.has(cleanUrl)) {
    return Promise.resolve(memoryCache.get(cleanUrl) ?? null);
  }

  const existing = pendingRequests.get(cleanUrl);
  if (existing) {
    return existing;
  }

  const taskPromise = new Promise<string | null>((resolve) => {
    extractionQueue = extractionQueue
      .then(async () => {
        if (memoryCache.has(cleanUrl)) {
          resolve(memoryCache.get(cleanUrl) ?? null);
          return;
        }
        const uri = await extractThumbnailSerialized(cleanUrl);
        resolve(uri);
      })
      .catch(() => {
        memoryCache.set(cleanUrl, null);
        resolve(null);
      })
      .finally(() => {
        pendingRequests.delete(cleanUrl);
      });
  });

  pendingRequests.set(cleanUrl, taskPromise);
  return taskPromise;
}
