import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";
import "react-native-get-random-values";
import { v4 as uuidv4 } from "uuid";
import { supabase } from "../supabase";


export const EXERCISE_MEDIA_BUCKET = "exercise-media";
export const EXERCISE_MEDIA_MAX_BYTES = 50 * 1024 * 1024;
export const EXERCISE_VIDEO_MAX_SECONDS = 15;

export type ExerciseMediaErrorCode =
  | "SESSAO"
  | "FORMATO"
  | "ICLOUD_DOWNLOAD"
  | "ARQUIVO_INDISPONIVEL"
  | "DURACAO"
  | "TAMANHO"
  | "STORAGE";

export interface ExerciseMediaUploadOptions {
  fileSize?: number | null;
  mimeType?: string | null;
  duration?: number | null;
}

export interface ExerciseMediaUploadResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
  code?: ExerciseMediaErrorCode;
}

export function normalizarDuracaoSegundos(duracao?: number | null): number | null {
  if (typeof duracao !== "number" || !Number.isFinite(duracao) || duracao <= 0) return null;
  return duracao >= 1000 ? duracao / 1000 : duracao;
}

function formatarSegundos(segundos: number) {
  return segundos.toFixed(1).replace(".", ",").replace(",0", "");
}

const MSG_ICLOUD =
  "Não foi possível baixar este vídeo do iCloud. Abra o app Fotos, espere o vídeo carregar por completo (ou desative \"Otimizar Armazenamento\") e tente novamente.";

const MIME_PARA_EXTENSAO: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "image/gif": "gif",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const EXTENSAO_PARA_MIME: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/quicktime",
  qt: "video/quicktime",
  webm: "video/webm",
  gif: "image/gif",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function formatarMB(bytes: number) {
  return (bytes / (1024 * 1024)).toFixed(1).replace(".", ",");
}

function extensaoDaUri(uri: string): string {
  const semQuery = uri.split("?")[0].split("#")[0];
  const match = semQuery.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  return match ? match[1] : "";
}

export function resolverTipoMidia(
  uri: string,
  isVideo: boolean,
  mimeType?: string | null
): { contentType: string; extension: string } | null {
  const mimeNorm = String(mimeType || "").toLowerCase().trim();
  if (mimeNorm && MIME_PARA_EXTENSAO[mimeNorm]) {
    return { contentType: mimeNorm, extension: MIME_PARA_EXTENSAO[mimeNorm] };
  }

  const ext = extensaoDaUri(uri);
  if (ext && EXTENSAO_PARA_MIME[ext]) {
    const contentType = EXTENSAO_PARA_MIME[ext];
    return { contentType, extension: MIME_PARA_EXTENSAO[contentType] };
  }

  if (!ext && !mimeNorm) {
    return isVideo ? { contentType: "video/mp4", extension: "mp4" } : null;
  }
  return null;
}

function traduzirErroStorage(status: number, corpo: string): string {
  let mensagem = corpo;
  try {
    const json = JSON.parse(corpo);
    mensagem = json?.message || json?.error || corpo;
  } catch {}

  const texto = String(mensagem || "").toLowerCase();
  if (status === 413 || texto.includes("maximum allowed size") || texto.includes("too large")) {
    return `O arquivo passa do limite de ${formatarMB(EXERCISE_MEDIA_MAX_BYTES)} MB. Grave ou corte o vídeo para até ${EXERCISE_VIDEO_MAX_SECONDS} segundos (720p).`;
  }
  if (texto.includes("mime type") || texto.includes("not supported")) {
    return "Formato de arquivo não suportado. Envie vídeo MP4, MOV ou WEBM (ou imagem JPG, PNG, WEBP ou GIF).";
  }
  if (status === 401 || status === 403 || texto.includes("row-level security") || texto.includes("unauthorized")) {
    return `Sem permissão para enviar este arquivo (${mensagem}). Faça login novamente.`;
  }
  return `Falha no upload (${status || "rede"}): ${mensagem || "erro desconhecido"}`;
}

async function conferirArquivoLocal(
  uri: string,
  informado?: number | null
): Promise<{ ok: true; tamanho: number | null } | { ok: false; code: ExerciseMediaErrorCode; error: string }> {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    const tamanhoDisco = info.exists && typeof (info as any).size === "number" ? (info as any).size : null;

    if (!info.exists || tamanhoDisco === 0) {
      return Platform.OS === "ios"
        ? { ok: false, code: "ICLOUD_DOWNLOAD", error: MSG_ICLOUD }
        : { ok: false, code: "ARQUIVO_INDISPONIVEL", error: "Não foi possível ler este vídeo no aparelho. Escolha outro arquivo ou grave novamente." };
    }
    return { ok: true, tamanho: tamanhoDisco ?? (typeof informado === "number" && informado > 0 ? informado : null) };
  } catch {
    return { ok: true, tamanho: typeof informado === "number" && informado > 0 ? informado : null };
  }
}

function mensagemTamanho(tamanho: number) {
  const base = `O vídeo tem ${formatarMB(tamanho)} MB e o limite é ${formatarMB(EXERCISE_MEDIA_MAX_BYTES)} MB.`;
  return Platform.OS === "android"
    ? `${base} Grave ou corte o vídeo para até ${EXERCISE_VIDEO_MAX_SECONDS} segundos em 720p (Câmera > Configurações > Resolução de vídeo).`
    : `${base} Corte o vídeo para até ${EXERCISE_VIDEO_MAX_SECONDS} segundos ou grave em resolução menor.`;
}

export async function uploadExerciseMediaFile(
  fileUri: string,
  isVideo: boolean = true,
  options: ExerciseMediaUploadOptions = {}
): Promise<ExerciseMediaUploadResult> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user || !session?.access_token) {
      return { success: false, code: "SESSAO", error: "Sessão expirada. Faça login novamente para enviar o vídeo." };
    }

    const tipo = resolverTipoMidia(fileUri, isVideo, options.mimeType);
    if (!tipo) {
      return {
        success: false,
        code: "FORMATO",
        error: "Formato de arquivo não suportado. Envie vídeo MP4, MOV ou WEBM (ou imagem JPG, PNG, WEBP ou GIF).",
      };
    }

    const ehVideo = isVideo || tipo.contentType.startsWith("video/");
    if (ehVideo) {
      const segundos = normalizarDuracaoSegundos(options.duration);
      if (segundos !== null && segundos > EXERCISE_VIDEO_MAX_SECONDS + 0.5) {
        return {
          success: false,
          code: "DURACAO",
          error: `O vídeo tem ${formatarSegundos(segundos)} segundos e o limite é ${EXERCISE_VIDEO_MAX_SECONDS}. Corte o vídeo para até ${EXERCISE_VIDEO_MAX_SECONDS} segundos e envie de novo.`,
        };
      }
    }

    const arquivo = await conferirArquivoLocal(fileUri, options.fileSize);
    if (!arquivo.ok) {
      return { success: false, code: arquivo.code, error: arquivo.error };
    }
    if (arquivo.tamanho !== null && arquivo.tamanho > EXERCISE_MEDIA_MAX_BYTES) {
      return { success: false, code: "TAMANHO", error: mensagemTamanho(arquivo.tamanho) };
    }

    const path = `${user.id}/${uuidv4()}.${tipo.extension}`;

    const { data: assinado, error: errAssinatura } = await supabase.storage
      .from(EXERCISE_MEDIA_BUCKET)
      .createSignedUploadUrl(path);

    if (errAssinatura || !assinado?.signedUrl) {
      return { success: false, code: "STORAGE", error: traduzirErroStorage(0, errAssinatura?.message || "") };
    }

    const resposta = await FileSystem.uploadAsync(assinado.signedUrl, fileUri, {
      httpMethod: "PUT",
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: {
        "content-type": tipo.contentType,
        "cache-control": "max-age=3600",
        "x-upsert": "false",
        apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY as string,
        authorization: `Bearer ${session.access_token}`,
      },
    });

    if (resposta.status < 200 || resposta.status >= 300) {
      const tamanhoExcedido = resposta.status === 413 || /maximum allowed size|too large/i.test(resposta.body || "");
      return { success: false, code: tamanhoExcedido ? "TAMANHO" : "STORAGE", error: traduzirErroStorage(resposta.status, resposta.body) };
    }

    const { data: publico } = supabase.storage.from(EXERCISE_MEDIA_BUCKET).getPublicUrl(path);
    return { success: true, url: publico.publicUrl, path };
  } catch (error: any) {
    const msg = String(error?.message || "");
    if (Platform.OS === "ios" && /icloud|PHPhotosErrorDomain|3164|network access/i.test(msg)) {
      return { success: false, code: "ICLOUD_DOWNLOAD", error: MSG_ICLOUD };
    }
    return { success: false, code: "STORAGE", error: `Falha no upload: ${msg || "erro desconhecido"}` };
  }
}
