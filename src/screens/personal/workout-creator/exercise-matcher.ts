import { isNativeVideoUrl } from "../../../components/exercise/exercise-media-player";
import { grupoMuscularCanonico, normalizarBusca } from "../../../data/catalogo/normalizar-exercicio";
import { isValidVideoThumbnailUrl } from "../../../utils/video-thumbnail";
import { isYouTubeUrl } from "../../../utils/youtube";

export interface CatalogExerciseRow {
  id: string;
  name?: string | null;
  gif_url?: string | null;
  video_url?: string | null;
  thumbnail_url?: string | null;
  muscle_group?: string | null;
  personal_id?: string | null;
  isGlobal: boolean;
}

const SYNONYM_CANONICAL_MAP: Record<string, string> = {
  "rosca 45 graus": "rosca inclinada com halteres",
  "remada unilateral com halter": "remada serrote",
  "abdominal canivete": "abdominal v-up",
  "crucifixo inverso com halteres": "crucifixo inverso",
  "barra fixa pronada": "barra fixa",
  "woodchopper unilateral": "woodchopper na polia",
  "chest press inclinado": "supino inclinado na maquina",
};

const safeFieldString = (value: unknown, fallback = ""): string => {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : fallback;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.toLowerCase() === "nan" || trimmed.toLowerCase() === "undefined" || trimmed.toLowerCase() === "null") {
      return fallback;
    }
    return value;
  }
  return fallback;
};

const safeImageThumb = (url?: string | null): string => {
  const clean = safeFieldString(url).trim();
  if (!clean) return "";
  if (isYouTubeUrl(clean) || isNativeVideoUrl(clean)) return "";
  return isValidVideoThumbnailUrl(clean) ? clean : "";
};

export function normalizarNomeExercicio(texto?: string | null): string {
  const base = normalizarBusca(texto);
  if (!base) return "";
  return SYNONYM_CANONICAL_MAP[base] || base;
}

function temMidiaValida(item: CatalogExerciseRow): boolean {
  const url = String(item.video_url || item.gif_url || item.thumbnail_url || "").trim();
  return url.length > 0;
}

function aplicarMidiaServidor(ex: any, mediaUrl: string, isPersonal: boolean) {
  const urlLimpa = mediaUrl.trim();
  const isVideo = /\.(mp4|mov|m4v|webm|mkv|3gp|avi)(\?|$)/i.test(urlLimpa) || /youtu\.?be/i.test(urlLimpa);
  ex.media_url = urlLimpa || null;
  ex.video_url = isVideo ? urlLimpa : "";
  ex.gif_url = isVideo ? "" : urlLimpa;
  ex.thumbnail_url = isVideo ? safeImageThumb(ex.thumbnail_url) : safeImageThumb(urlLimpa);
  if (isPersonal && urlLimpa) {
    ex.custom_media_url = urlLimpa;
  }
}

export function vincularExerciciosDoCatalogo(
  weeks: any[],
  pessoais: Omit<CatalogExerciseRow, "isGlobal">[],
  globais: Omit<CatalogExerciseRow, "isGlobal">[]
) {
  const pessoaisTag: CatalogExerciseRow[] = (pessoais || []).map((p) => ({ ...p, isGlobal: false }));
  const globaisTag: CatalogExerciseRow[] = (globais || []).map((g) => ({ ...g, isGlobal: true }));
  const catalogo = [...pessoaisTag, ...globaisTag];

  const byId = new Map<string, CatalogExerciseRow>();
  const byNome = new Map<string, CatalogExerciseRow>();

  catalogo.forEach((item) => {
    if (!item) return;
    if (item.id && !byId.has(item.id)) {
      byId.set(item.id, item);
    }
    const chave = normalizarNomeExercicio(item.name);
    if (!chave) return;
    const existente = byNome.get(chave);
    if (!existente || (!temMidiaValida(existente) && temMidiaValida(item))) {
      byNome.set(chave, item);
    }
  });

  (weeks || []).forEach((week: any) => {
    if (!week || !Array.isArray(week.days)) return;
    week.days.forEach((day: any) => {
      if (!day || !Array.isArray(day.exercises)) return;
      day.exercises.forEach((ex: any) => {
        if (!ex || typeof ex !== "object") return;
        ex.exercise_name = safeFieldString(ex.exercise_name || ex.name, "Exercício").trim() || "Exercício";
        ex.sets = safeFieldString(ex.sets, "3").trim() || "3";
        ex.reps_target = safeFieldString(ex.reps_target, "10-12");
        ex.weight_target = safeFieldString(ex.weight_target, "");
        ex.rest_seconds = safeFieldString(ex.rest_seconds, "60").trim() || "60";
        ex.technique = safeFieldString(ex.technique, "Normal").trim() || "Normal";
        ex.public_note = safeFieldString(ex.public_note, "");
        ex.private_note = safeFieldString(ex.private_note, "");
        ex.target_rpe = safeFieldString(ex.target_rpe, "");

        if (ex.group_code) {
          ex.group_code = grupoMuscularCanonico(safeFieldString(ex.group_code));
        } else {
          ex.group_code = "Geral";
        }

        const serverId = safeFieldString(ex.exercise_id || ex.global_exercise_id).trim();
        const serverSource = ex.catalog_source as "global" | "personal" | null | undefined;
        const serverMedia = safeFieldString(ex.media_url).trim();

        if (serverId && (serverSource === "global" || serverSource === "personal")) {
          if (serverSource === "global") {
            ex.global_exercise_id = serverId;
            ex.exercise_id = null;
          } else {
            ex.exercise_id = serverId;
            ex.global_exercise_id = null;
          }

          if (serverMedia) {
            aplicarMidiaServidor(ex, serverMedia, serverSource === "personal");
          } else {
            const matchById = byId.get(serverId);
            ex.gif_url = safeFieldString(matchById?.gif_url).trim();
            ex.video_url = safeFieldString(matchById?.video_url).trim();
            ex.thumbnail_url = safeImageThumb(matchById?.thumbnail_url || matchById?.gif_url);
          }

          ex.id = Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
          return;
        }

        const porId = serverId ? byId.get(serverId) : undefined;
        const porNome = byNome.get(normalizarNomeExercicio(ex.exercise_name));
        const match = porId || porNome || null;

        if (match) {
          if (match.isGlobal) {
            ex.global_exercise_id = match.id;
            ex.exercise_id = null;
          } else {
            ex.exercise_id = match.id;
            ex.global_exercise_id = null;
          }
          const resolvedMedia = serverMedia || safeFieldString(match.video_url || match.gif_url).trim();
          if (resolvedMedia) {
            aplicarMidiaServidor(ex, resolvedMedia, !match.isGlobal);
          } else {
            ex.gif_url = "";
            ex.video_url = "";
          }
          ex.thumbnail_url = safeImageThumb(match.thumbnail_url || match.gif_url);
        } else {
          ex.global_exercise_id = null;
          ex.exercise_id = null;
          ex.media_url = null;
          ex.gif_url = "";
          ex.video_url = "";
          ex.thumbnail_url = "";
          ex.custom_media_url = "";
        }

        ex.id = Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
      });
    });
  });
}
