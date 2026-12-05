import { Exercise } from '../../domain/entities/exercise';
import { supabase } from '../../services/supabase'; 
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
  if (!texto) return '';
  const base = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  return SYNONYM_CANONICAL_MAP[base] || base;
};

export class SupabaseExerciseRepository implements IExerciseRepository {
  async getExercises(query: string, filter: string, page: number): Promise<Exercise[]> {
    try {
      const pageSize = 20;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      const { data: { session } } = await supabase.auth.getSession();
      const currentUserId = session?.user?.id || null;

      // Grupo e busca filtrados no app, ignorando maiúsculas, acentos e idioma
      // ("CHEST", "peito", "Peitoral" = Peito; "triceps" encontra "Tríceps").
      // O catálogo é pequeno (centenas de linhas), então filtrar aqui é barato e confiável.
      const filtroGrupo = filter && filter !== 'Todos' ? filter : null;
      const termoBusca = normalizarBusca(query);
      const passaNosFiltros = (item: any): boolean => {
        if (filtroGrupo && !mesmoGrupoMuscular(item.muscle_group, filtroGrupo)) return false;
        if (termoBusca && !normalizarBusca(item.name).includes(termoBusca)) return false;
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

      const meusExerciciosPersonal: any[] = (resPersonal.data || []).filter(passaNosFiltros).map((item: any) => {
        const musculoTraduzido = grupoMuscularCanonico(item.muscle_group);
        return {
          id: item.id,
          type: 'PERSONAL' as 'GLOBAL' | 'PERSONAL',
          originTable: 'EXERCISES',
          name: item.name,
          group_code: musculoTraduzido,
          primaryMuscle: musculoTraduzido,
          secondaryMuscles: [],
          equipment: item.equipment || 'Geral',
          difficulty: 'INTERMEDIATE',
          movementType: 'COMPOUND',
          instructions: [],
          tips: [],
          isActive: true,
          video_url: item.video_url || item.gif_url || '',
          gif_url: item.gif_url || item.video_url || '',
          personal_id: item.personal_id,
        };
      });

      const mapaPorNome = new Map<string, any>();
      const urlsGifJaUsadas = new Set<string>();

      (resGlobal.data || []).filter(passaNosFiltros).forEach((item: any) => {
        const urlLimpa = (item.gif_url || '').trim();
        if (!urlLimpa) return;

        const chaveNome = normalizarTexto(item.name);
        if (!chaveNome || mapaPorNome.has(chaveNome)) return;

        if (urlsGifJaUsadas.has(urlLimpa)) return;

        urlsGifJaUsadas.add(urlLimpa);
        const musculoTraduzido = grupoMuscularCanonico(item.muscle_group);

        mapaPorNome.set(chaveNome, {
          id: item.id,
          type: 'GLOBAL' as 'GLOBAL' | 'PERSONAL',
          originTable: 'GLOBAL',
          name: item.name,
          group_code: musculoTraduzido,
          primaryMuscle: musculoTraduzido,
          secondaryMuscles: [],
          equipment: item.equipment || 'Geral',
          difficulty: 'INTERMEDIATE',
          movementType: 'COMPOUND',
          instructions: [],
          tips: [],
          isActive: true,
          video_url: urlLimpa,
          gif_url: urlLimpa,
          personal_id: null,
        });
      });

      const catalogoGeralOrdenado = Array.from(mapaPorNome.values()).sort((a, b) =>
        a.name.localeCompare(b.name, 'pt-BR')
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