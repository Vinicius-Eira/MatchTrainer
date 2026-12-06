import { supabase } from './supabase';
import {
  ExerciseMediaUploadOptions,
  ExerciseMediaUploadResult,
  uploadExerciseMediaFile,
} from './storage/exercise-media-upload';

export class ExerciseService {

  /**
   * Envia vídeo/imagem de exercício para `exercise-media/${user.id}/...`.
   * Valida duração (15 s), arquivo local (iCloud) e limite de 50 MB antes do envio, sem base64 na memória
   * e devolve em `error` a mensagem real (traduzida) do Supabase Storage.
   */
  static async uploadExerciseMedia(
    fileUri: string,
    isVideo: boolean = true,
    options: ExerciseMediaUploadOptions = {}
  ): Promise<ExerciseMediaUploadResult> {
    return uploadExerciseMediaFile(fileUri, isVideo, options);
  }

  static async updateExerciseMedia(exerciseId: string, mediaUrl: string) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error("Usuário não autenticado.");

      const { data, error } = await supabase
        .from('exercises')
        .update({ 
          video_url: mediaUrl, 
          gif_url: mediaUrl
        })
        .eq('id', exerciseId)
        .eq('personal_id', session.user.id)
        .select();

      if (error) throw new Error(error.message);
      
      if (!data || data.length === 0) {
        let original = null;
        
        const { data: globalEx } = await supabase.from('global_exercises').select('*').eq('id', exerciseId).maybeSingle();
        if (globalEx) {
          original = globalEx;
        } else {
          const { data: otherEx } = await supabase.from('exercises').select('*').eq('id', exerciseId).maybeSingle();
          if (otherEx) original = otherEx;
        }

        if (original) {
          const { error: cloneError } = await supabase.from('exercises').insert({
            name: original.name,
            muscle_group: original.muscle_group || original.primaryMuscle,
            equipment: original.equipment || 'Geral',
            video_url: mediaUrl,
            gif_url: mediaUrl,
            personal_id: session.user.id
          });
          if (cloneError) throw cloneError;
          return { success: true };
        }
        throw new Error("Erro de permissão ou exercício não encontrado.");
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  static async createCustomExercise(
    name: string, 
    muscleGroup: string, 
    equipment: string, 
    mediaUrl: string = ''
  ) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error("Usuário não autenticado.");
      
      const personalId = session.user.id;
      const newExercise = {
        name: name.trim(),
        muscle_group: muscleGroup.trim(),
        equipment: equipment ? equipment.trim() : 'Geral',
        video_url: mediaUrl || null,
        gif_url: mediaUrl || null,
        personal_id: personalId 
      };

      const { error } = await supabase.from('exercises').insert(newExercise);
      if (error) throw new Error(error.message);

      return { success: true, data: newExercise };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}