import { Exercise } from '../../domain/entities/exercise';
import { isNativeVideoUrl } from '../../components/exercise/exercise-media-player';
import { supabase } from '../../services/supabase';
import { isValidVideoThumbnailUrl } from '../../utils/video-thumbnail';
import { isYouTubeUrl } from '../../utils/youtube';
import {
  grupoMuscularCanonico,
  mesmoGrupoMuscular,
  normalizarBusca,
} from '../catalogo/normalizar-exercicio';

export interface IExerciseRepository {
  getExercises(query: string, filter: string, page: number): Promise<Exercise[]>;
}

const SYNONYM_CANONICAL_MAP: Record<string, string> = {
  'rosca 45 graus': 'rosca inclinada com halteres',
  'remada unilateral com halter': 'remada serrote',
  'abdominal canivete': 'abdominal v-up',
  'crucifixo inverso com halteres': 'crucifixo inverso',
  'barra fixa pronada': 'barra fixa',
  'woodchopper unilateral': 'woodchopper na polia',
  'chest press inclinado': 'supino inclinado na maquina',
};

const normalizarTexto = (texto?: string | null): string => {
  if (typeof texto !== 'string' || !texto.trim()) return '';
  const base = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  return SYNONYM_CANONICAL_MAP[base] || base;
};

const safeString = (value: unknown, fallback = ''): string => {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
};

const resolveSafeImageThumb = (...candidates: unknown[]): string => {
  for (const candidate of candidates) {
    const raw = safeString(candidate);
    if (!raw) continue;
    if (isYouTubeUrl(raw) || isNativeVideoUrl(raw)) continue;
    if (isValidVideoThumbnailUrl(raw)) return raw;
  }
  return '';
};

export class SupabaseExerciseRepository implements IExerciseRepository {
  async getExercises(query: string, filter: string, page: number): Promise<Exercise[]> {
    try {
      const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
      const pageSize = 20;
      const from = (safePage - 1) * pageSize;
      const to = from + pageSize - 1;

      const { data: { session } } = await supabase.auth.getSession();
      const currentUserId = session?.user?.id || null;

      const filtroGrupo = typeof filter === 'string' && filter.trim() && filter !== 'Todos' ? filter.trim() : null;
      const termoBusca = normalizarBusca(typeof query === 'string' ? query : '');

      const passaNosFiltros = (item: any): boolean => {
        if (!item || typeof item !== 'object') return false;
        const nome = safeString(item.name);
        if (!nome || !safeString(item.id)) return false;
        const grupo = safeString(item.muscle_group);
        const equipamento = safeString(item.equipment);
        if (filtroGrupo && !mesmoGrupoMuscular(grupo, filtroGrupo)) return false;
        if (termoBusca) {
          const matchNome = normalizarBusca(nome).includes(termoBusca);
          const matchGrupo = normalizarBusca(grupo).includes(termoBusca);
          const matchEquip = normalizarBusca(equipamento).includes(termoBusca);
          if (!matchNome && !matchGrupo && !matchEquip) return false;
        }
        return true;
      };

      const queryGlobal = supabase
        .from('global_exercises')
        .select('*')
        .not('gif_url', 'is', null)
        .neq('gif_url', '');

      const queryPersonal = currentUserId
        ? supabase.from('exercises').select('*').eq('personal_id', currentUserId)
        : null;

      const [resGlobal, resPersonal] = await Promise.all([
        queryGlobal,
        queryPersonal ? queryPersonal : Promise.resolve({ data: [], error: null })
      ]);

      if (resGlobal.error) throw resGlobal.error;
      if (resPersonal.error) throw resPersonal.error;

      const personalRows = Array.isArray(resPersonal.data) ? resPersonal.data : [];
      const globalRows = Array.isArray(resGlobal.data) ? resGlobal.data : [];

      const meusExerciciosPersonal: any[] = personalRows.filter(passaNosFiltros).map((item: any) => {
        const musculoTraduzido = grupoMuscularCanonico(safeString(item.muscle_group));
        const nomeSeguro = safeString(item.name, 'Exercício');
        const equipamentoSeguro = safeString(item.equipment, 'Geral') || 'Geral';
        const videoSeguro = safeString(item.video_url);
        const gifSeguro = safeString(item.gif_url);
        const thumbSegura = resolveSafeImageThumb(item.thumbnail_url, gifSeguro);

        return {
          id: String(item.id),
          type: 'PERSONAL' as 'GLOBAL' | 'PERSONAL',
          originTable: 'EXERCISES',
          name: nomeSeguro,
          group_code: musculoTraduzido,
          primaryMuscle: musculoTraduzido,
          secondaryMuscles: [],
          equipment: equipamentoSeguro,
          difficulty: 'INTERMEDIATE',
          movementType: 'COMPOUND',
          instructions: [],
          tips: [],
          isActive: true,
          thumbnail_url: thumbSegura,
          video_url: videoSeguro || gifSeguro,
          gif_url: gifSeguro || videoSeguro,
          personal_id: item.personal_id || null,
        };
      });

      const mapaPorNome = new Map<string, any>();
      const urlsGifJaUsadas = new Set<string>();

      globalRows.filter(passaNosFiltros).forEach((item: any) => {
        const urlLimpa = safeString(item.gif_url);
        if (!urlLimpa) return;

        const nomeSeguro = safeString(item.name);
        const chaveNome = normalizarTexto(nomeSeguro);
        if (!chaveNome || mapaPorNome.has(chaveNome)) return;

        if (urlsGifJaUsadas.has(urlLimpa)) return;

        urlsGifJaUsadas.add(urlLimpa);
        const musculoTraduzido = grupoMuscularCanonico(safeString(item.muscle_group));
        const equipamentoSeguro = safeString(item.equipment, 'Geral') || 'Geral';
        const thumbSegura = resolveSafeImageThumb(item.thumbnail_url, urlLimpa);

        mapaPorNome.set(chaveNome, {
          id: String(item.id),
          type: 'GLOBAL' as 'GLOBAL' | 'PERSONAL',
          originTable: 'GLOBAL',
          name: nomeSeguro,
          group_code: musculoTraduzido,
          primaryMuscle: musculoTraduzido,
          secondaryMuscles: [],
          equipment: equipamentoSeguro,
          difficulty: 'INTERMEDIATE',
          movementType: 'COMPOUND',
          instructions: [],
          tips: [],
          isActive: true,
          thumbnail_url: thumbSegura,
          video_url: urlLimpa,
          gif_url: urlLimpa,
          personal_id: null,
        });
      });

      const catalogoGeralOrdenado = Array.from(mapaPorNome.values()).sort((a, b) =>
        String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR')
      );

      const todos = [...meusExerciciosPersonal, ...catalogoGeralOrdenado];
      return todos.slice(from, to + 1) as Exercise[];
    } catch (error) {
      console.error('Falha no repositório de exercícios:', error);
      return [];
    }
  }
}

export const exerciseRepository = new SupabaseExerciseRepository();
