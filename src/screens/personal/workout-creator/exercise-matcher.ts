import { grupoMuscularCanonico, normalizarBusca } from "../../../data/catalogo/normalizar-exercicio";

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
  const isVideo = /\.(mp4|mov|m4v|webm)(\?|$)/i.test(urlLimpa) || /youtu\.?be/i.test(urlLimpa);
  ex.media_url = urlLimpa || null;
  ex.video_url = isVideo ? urlLimpa : "";
  ex.gif_url = isVideo ? "" : urlLimpa;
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
    (week.days || []).forEach((day: any) => {
      (day.exercises || []).forEach((ex: any) => {
        if (ex.group_code) {
          ex.group_code = grupoMuscularCanonico(ex.group_code);
        }

        const serverId = String(ex.exercise_id || ex.global_exercise_id || "").trim();
        const serverSource = ex.catalog_source as "global" | "personal" | null | undefined;
        const serverMedia = String(ex.media_url || "").trim();

        // 1) Prioridade máxima: vínculo direto retornado pela AI-Treino v29 (`exercise_id` + `media_url`)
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
            ex.gif_url = matchById?.gif_url || "";
            ex.video_url = matchById?.video_url || "";
            ex.thumbnail_url = matchById?.thumbnail_url || "";
          }

          ex.id = Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
          return;
        }

        // 2) Apoio local: ID ou nome normalizado sem acento (sem fallback para primeiro item global)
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
          const resolvedMedia = serverMedia || String(match.video_url || match.gif_url || "").trim();
          if (resolvedMedia) {
            aplicarMidiaServidor(ex, resolvedMedia, !match.isGlobal);
          } else {
            ex.gif_url = "";
            ex.video_url = "";
          }
          ex.thumbnail_url = match.thumbnail_url || "";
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
