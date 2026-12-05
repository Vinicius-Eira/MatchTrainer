import * as FileSystem from "expo-file-system/legacy";
import "react-native-get-random-values";
import { v4 as uuidv4 } from "uuid";
import { supabase } from "../supabase";

/**
 * Upload de mídia de exercício (vídeo/imagem) para o bucket público `exercise-media`.
 *
 * Por que não usa mais base64: ler o vídeo inteiro como string base64 e decodificar
 * para ArrayBuffer ocupa ~2,3x o tamanho do arquivo na memória do JS e derrubava o app
 * em vídeos grandes. Aqui o arquivo é enviado direto do disco pelo módulo nativo
 * (`FileSystem.uploadAsync` com BINARY_CONTENT) para uma URL de upload assinada.
 *
 * Caminho: `${user.id}/${uuid}.${ext}` (exigido pela policy de INSERT do bucket).
 */

export const EXERCISE_MEDIA_BUCKET = "exercise-media";
/** Igual ao `file_size_limit` do bucket no Supabase (31457280 bytes). */
export const EXERCISE_MEDIA_MAX_BYTES = 30 * 1024 * 1024;

export interface ExerciseMediaUploadOptions {
  /** Tamanho em bytes informado pelo ImagePicker (`asset.fileSize`), se disponível. */
  fileSize?: number | null;
  /** MIME informado pelo ImagePicker (`asset.mimeType`), se disponível. */
  mimeType?: string | null;
}

export interface ExerciseMediaUploadResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}

/** Tipos aceitos pelo bucket (`allowed_mime_types`) mapeados para a extensão gravada. */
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

/** Resolve MIME e extensão finais; retorna null se o formato não for aceito pelo bucket. */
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

  // Sem MIME nem extensão reconhecível: só assume mp4 se for vídeo e não houver extensão alguma
  if (!ext && !mimeNorm) {
    return isVideo ? { contentType: "video/mp4", extension: "mp4" } : null;
  }
  return null;
}

/** Traduz erros do Storage para mensagens claras em português, mantendo o detalhe real. */
function traduzirErroStorage(status: number, corpo: string): string {
  let mensagem = corpo;
  try {
    const json = JSON.parse(corpo);
    mensagem = json?.message || json?.error || corpo;
  } catch {}

  const texto = String(mensagem || "").toLowerCase();
  if (status === 413 || texto.includes("maximum allowed size") || texto.includes("too large")) {
    return `O arquivo passa do limite de ${formatarMB(EXERCISE_MEDIA_MAX_BYTES)} MB. Grave um vídeo mais curto ou em resolução menor.`;
  }
  if (texto.includes("mime type") || texto.includes("not supported")) {
    return "Formato de arquivo não suportado. Envie vídeo MP4, MOV ou WEBM (ou imagem JPG, PNG, WEBP ou GIF).";
  }
  if (status === 401 || status === 403 || texto.includes("row-level security") || texto.includes("unauthorized")) {
    return `Sem permissão para enviar este arquivo (${mensagem}). Faça login novamente.`;
  }
  return `Falha no upload (${status || "rede"}): ${mensagem || "erro desconhecido"}`;
}

async function obterTamanho(uri: string, informado?: number | null): Promise<number | null> {
  if (typeof informado === "number" && informado > 0) return informado;
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists && typeof (info as any).size === "number") return (info as any).size;
  } catch {}
  return null;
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
      return { success: false, error: "Sessão expirada. Faça login novamente para enviar o vídeo." };
    }

    const tipo = resolverTipoMidia(fileUri, isVideo, options.mimeType);
    if (!tipo) {
      return {
        success: false,
        error: "Formato de arquivo não suportado. Envie vídeo MP4, MOV ou WEBM (ou imagem JPG, PNG, WEBP ou GIF).",
      };
    }

    const tamanho = await obterTamanho(fileUri, options.fileSize);
    if (tamanho !== null && tamanho > EXERCISE_MEDIA_MAX_BYTES) {
      return {
        success: false,
        error: `O vídeo tem ${formatarMB(tamanho)} MB e o limite é ${formatarMB(EXERCISE_MEDIA_MAX_BYTES)} MB. Corte o vídeo ou grave em resolução menor.`,
      };
    }

    const path = `${user.id}/${uuidv4()}.${tipo.extension}`;

    const { data: assinado, error: errAssinatura } = await supabase.storage
      .from(EXERCISE_MEDIA_BUCKET)
      .createSignedUploadUrl(path);

    if (errAssinatura || !assinado?.signedUrl) {
      return { success: false, error: traduzirErroStorage(0, errAssinatura?.message || "") };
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
      return { success: false, error: traduzirErroStorage(resposta.status, resposta.body) };
    }

    const { data: publico } = supabase.storage.from(EXERCISE_MEDIA_BUCKET).getPublicUrl(path);
    return { success: true, url: publico.publicUrl, path };
  } catch (error: any) {
    return { success: false, error: `Falha no upload: ${error?.message || "erro desconhecido"}` };
  }
}
