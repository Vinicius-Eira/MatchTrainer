import * as ImagePicker from "expo-image-picker";
import {
  EXERCISE_VIDEO_MAX_SECONDS,
  normalizarDuracaoSegundos,
  type ExerciseMediaUploadOptions,
} from "../../services/storage/exercise-media-upload";

const MAX_DURATION_TOLERANCE_SEC = EXERCISE_VIDEO_MAX_SECONDS + 0.5;

export interface PickedExerciseVideo {
  uri: string;
  fileSize?: number | null;
  mimeType?: string | null;
  duration?: number | null;
}

export type PickExerciseVideoResult =
  | { status: "ok"; video: PickedExerciseVideo }
  | { status: "canceled" }
  | { status: "error"; title: string; message: string };

export function traduzirErroSelecaoVideo(error: any): string {
  const raw = String(error?.message || error || "").toLowerCase();
  if (
    raw.includes("icloud") ||
    raw.includes("phphotos") ||
    raw.includes("3164") ||
    raw.includes("cloud") ||
    raw.includes("network") ||
    raw.includes("download")
  ) {
    return 'Não foi possível baixar este vídeo do iCloud. Abra o app Fotos, espere o vídeo carregar por completo (ou desative "Otimizar Armazenamento") e tente novamente.';
  }
  return error?.message || "Não foi possível selecionar o vídeo da galeria.";
}

export function validarDuracaoVideoExercicio(duration?: number | null): string | null {
  const segundos = normalizarDuracaoSegundos(duration);
  if (segundos === null) return null;
  if (segundos > MAX_DURATION_TOLERANCE_SEC) {
    const segundosExibicao = Math.ceil(segundos);
    return `Este vídeo tem ${segundosExibicao}s e ultrapassa o limite máximo de ${EXERCISE_VIDEO_MAX_SECONDS} segundos. Recorte para até ${EXERCISE_VIDEO_MAX_SECONDS}s ou use um link do YouTube.`;
  }
  return null;
}

export async function pickExerciseVideoFromGallery(): Promise<PickExerciseVideoResult> {
  try {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      return {
        status: "error",
        title: "Permissão Necessária",
        message: "Precisamos de permissão para acessar a galeria do celular.",
      };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsEditing: true,
      quality: 0.5,
      videoExportPreset: ImagePicker.VideoExportPreset.H264_960x540,
      videoMaxDuration: EXERCISE_VIDEO_MAX_SECONDS,
      shouldDownloadFromNetwork: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { status: "canceled" };
    }

    const asset = result.assets[0];
    const erroDuracao = validarDuracaoVideoExercicio(asset.duration);
    if (erroDuracao) {
      return {
        status: "error",
        title: "Vídeo Muito Longo",
        message: erroDuracao,
      };
    }

    return {
      status: "ok",
      video: {
        uri: asset.uri,
        fileSize: asset.fileSize ?? null,
        mimeType: asset.mimeType ?? null,
        duration: asset.duration ?? null,
      },
    };
  } catch (error: any) {
    return {
      status: "error",
      title: "Erro ao Preparar Vídeo",
      message: traduzirErroSelecaoVideo(error),
    };
  }
}

export function buildExerciseUploadOptions(meta: {
  fileSize?: number | null;
  mimeType?: string | null;
  duration?: number | null;
}): ExerciseMediaUploadOptions {
  return {
    fileSize: meta.fileSize ?? null,
    mimeType: meta.mimeType ?? null,
    duration: meta.duration ?? null,
  };
}
