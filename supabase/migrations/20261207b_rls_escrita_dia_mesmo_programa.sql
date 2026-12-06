BEGIN;

CREATE OR REPLACE FUNCTION private.rls_dia_treino(p_program_id uuid, p_week_id uuid, p_escrita boolean)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN p_escrita THEN
      private.rls_programa_escrita(p_program_id)
      AND (
        p_week_id IS NULL
        OR EXISTS (SELECT 1 FROM public.training_weeks tw WHERE tw.id = p_week_id AND tw.program_id = p_program_id)
      )
    ELSE
      private.rls_programa_leitura(p_program_id)
      OR EXISTS (
        SELECT 1 FROM public.training_weeks tw
        WHERE tw.id = p_week_id AND private.rls_programa_leitura(tw.program_id)
      )
  END;
$$;

DROP POLICY IF EXISTS "Semanas: escrita" ON public.training_weeks;
DROP POLICY IF EXISTS "Semanas: inserir" ON public.training_weeks;
DROP POLICY IF EXISTS "Semanas: editar" ON public.training_weeks;
DROP POLICY IF EXISTS "Semanas: apagar" ON public.training_weeks;
CREATE POLICY "Semanas: inserir" ON public.training_weeks
  FOR INSERT TO authenticated
  WITH CHECK (private.rls_programa_escrita(program_id));
CREATE POLICY "Semanas: editar" ON public.training_weeks
  FOR UPDATE TO authenticated
  USING (private.rls_programa_escrita(program_id))
  WITH CHECK (private.rls_programa_escrita(program_id));
CREATE POLICY "Semanas: apagar" ON public.training_weeks
  FOR DELETE TO authenticated
  USING (private.rls_programa_escrita(program_id));

DROP POLICY IF EXISTS "Dias: escrita" ON public.workout_days;
DROP POLICY IF EXISTS "Dias: inserir" ON public.workout_days;
DROP POLICY IF EXISTS "Dias: editar" ON public.workout_days;
DROP POLICY IF EXISTS "Dias: apagar" ON public.workout_days;
CREATE POLICY "Dias: inserir" ON public.workout_days
  FOR INSERT TO authenticated
  WITH CHECK (private.rls_dia_treino(program_id, week_id, true));
CREATE POLICY "Dias: editar" ON public.workout_days
  FOR UPDATE TO authenticated
  USING (private.rls_dia_treino(program_id, week_id, true))
  WITH CHECK (private.rls_dia_treino(program_id, week_id, true));
CREATE POLICY "Dias: apagar" ON public.workout_days
  FOR DELETE TO authenticated
  USING (private.rls_dia_treino(program_id, week_id, true));

DROP POLICY IF EXISTS "Exercicios planejados: escrita" ON public.planned_exercises;
DROP POLICY IF EXISTS "Exercicios planejados: inserir" ON public.planned_exercises;
DROP POLICY IF EXISTS "Exercicios planejados: editar" ON public.planned_exercises;
DROP POLICY IF EXISTS "Exercicios planejados: apagar" ON public.planned_exercises;
CREATE POLICY "Exercicios planejados: inserir" ON public.planned_exercises
  FOR INSERT TO authenticated
  WITH CHECK (private.rls_exercicio_planejado(workout_day_id, true));
CREATE POLICY "Exercicios planejados: editar" ON public.planned_exercises
  FOR UPDATE TO authenticated
  USING (private.rls_exercicio_planejado(workout_day_id, true))
  WITH CHECK (private.rls_exercicio_planejado(workout_day_id, true));
CREATE POLICY "Exercicios planejados: apagar" ON public.planned_exercises
  FOR DELETE TO authenticated
  USING (private.rls_exercicio_planejado(workout_day_id, true));

COMMIT;
