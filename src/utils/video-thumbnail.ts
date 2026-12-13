import * as FileSystem from "expo-file-system/legacy";
import * as VideoThumbnails from "expo-video-thumbnails";
import { Platform } from "react-native";

const memoryCache = new Map<string, string | null>();
const pendingRequests = new Map<string, Promise<string | null>>();
let extractionQueue: Promise<void> = Promise.resolve();

const THUMBNAIL_TIMEOUT_MS = 4000;
const SAFE_PROTOCOL_REGEX = /^(https?:\/\/|file:\/\/|content:\/\/)/i;
const LOCAL_PROTOCOL_REGEX = /^(file:\/\/|content:\/\/)/i;
const INVALID_URL_CHARS_REGEX = /[\s\u0000-\u001F\u007F]/;

export function isValidVideoThumbnailUrl(url?: string | null): boolean {
  if (typeof url !== "string") return false;
  const clean = url.trim();
  if (!clean || clean.length > 2048) return false;
  if (INVALID_URL_CHARS_REGEX.test(clean)) return false;
  if (!SAFE_PROTOCOL_REGEX.test(clean)) return false;
  try {
    const parsed = new URL(clean);
    return Boolean(parsed.protocol);
  } catch {
    return LOCAL_PROTOCOL_REGEX.test(clean);
  }
}

export function isLocalVideoUri(url?: string | null): boolean {
  if (typeof url !== "string") return false;
  return LOCAL_PROTOCOL_REGEX.test(url.trim());
}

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
  try {
    if (!FileSystem.cacheDirectory) return null;
    return `${FileSystem.cacheDirectory}mt_vthumb_${hashUrl(url)}.jpg`;
  } catch {
    return null;
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, timeoutMs);

    promise
      .then((value) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(value);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

export function getCachedVideoThumbnail(url?: string | null): string | null | undefined {
  if (typeof url !== "string") return null;
  const cleanUrl = url.trim();
  if (!cleanUrl) return null;
  return memoryCache.get(cleanUrl);
}

async function extractThumbnailSerialized(cleanUrl: string): Promise<string | null> {
  if (Platform.OS === "web" || !isValidVideoThumbnailUrl(cleanUrl)) {
    memoryCache.set(cleanUrl, null);
    return null;
  }

  if (Platform.OS === "android" && !isLocalVideoUri(cleanUrl)) {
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
    const result = await withTimeout(
      VideoThumbnails.getThumbnailAsync(cleanUrl, {
        time: 300,
        quality: 0.6,
      }),
      THUMBNAIL_TIMEOUT_MS,
      null
    );
    generatedUri = result && typeof result.uri === "string" && result.uri.trim() ? result.uri : null;
  } catch {
    generatedUri = null;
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
  if (typeof url !== "string") return Promise.resolve(null);
  const cleanUrl = url.trim();
  if (!cleanUrl || Platform.OS === "web" || !isValidVideoThumbnailUrl(cleanUrl)) {
    return Promise.resolve(null);
  }

  if (Platform.OS === "android" && !isLocalVideoUri(cleanUrl)) {
    memoryCache.set(cleanUrl, null);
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
