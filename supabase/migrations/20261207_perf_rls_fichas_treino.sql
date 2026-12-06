BEGIN;

CREATE INDEX IF NOT EXISTS idx_training_programs_student_id ON public.training_programs (student_id);
CREATE INDEX IF NOT EXISTS idx_training_programs_personal_id ON public.training_programs (personal_id);
CREATE INDEX IF NOT EXISTS idx_training_programs_user_autonomo ON public.training_programs (user_id) WHERE personal_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_training_weeks_program_id ON public.training_weeks (program_id);
CREATE INDEX IF NOT EXISTS idx_workout_days_program_id ON public.workout_days (program_id);
CREATE INDEX IF NOT EXISTS idx_workout_days_week_id ON public.workout_days (week_id);
CREATE INDEX IF NOT EXISTS idx_planned_exercises_workout_day_id ON public.planned_exercises (workout_day_id);

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.rls_programa_leitura(p_program_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.training_programs tp
    WHERE tp.id = p_program_id
      AND (
        tp.student_id = (SELECT auth.uid())
        OR tp.personal_id = (SELECT auth.uid())
        OR (tp.user_id = (SELECT auth.uid()) AND tp.personal_id IS NULL)
      )
  );
$$;

CREATE OR REPLACE FUNCTION private.rls_programa_escrita(p_program_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.training_programs tp
    WHERE tp.id = p_program_id
      AND (
        tp.personal_id = (SELECT auth.uid())
        OR (tp.user_id = (SELECT auth.uid()) AND tp.personal_id IS NULL)
      )
  );
$$;

CREATE OR REPLACE FUNCTION private.rls_dia_treino(p_program_id uuid, p_week_id uuid, p_escrita boolean)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    CASE WHEN p_escrita THEN private.rls_programa_escrita(p_program_id) ELSE private.rls_programa_leitura(p_program_id) END
    OR EXISTS (
      SELECT 1 FROM public.training_weeks tw
      WHERE tw.id = p_week_id
        AND CASE WHEN p_escrita THEN private.rls_programa_escrita(tw.program_id) ELSE private.rls_programa_leitura(tw.program_id) END
    );
$$;

CREATE OR REPLACE FUNCTION private.rls_exercicio_planejado(p_workout_day_id uuid, p_escrita boolean)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workout_days wd
    LEFT JOIN public.training_weeks tw ON tw.id = wd.week_id
    WHERE wd.id = p_workout_day_id
      AND CASE WHEN p_escrita
               THEN private.rls_programa_escrita(COALESCE(wd.program_id, tw.program_id))
               ELSE private.rls_programa_leitura(COALESCE(wd.program_id, tw.program_id)) END
  );
$$;

REVOKE ALL ON FUNCTION private.rls_programa_leitura(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.rls_programa_escrita(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.rls_dia_treino(uuid, uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.rls_exercicio_planejado(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.rls_programa_leitura(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.rls_programa_escrita(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.rls_dia_treino(uuid, uuid, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.rls_exercicio_planejado(uuid, boolean) TO authenticated, service_role;

DROP POLICY IF EXISTS "Aluno autonomo gerencia proprios programas" ON public.training_programs;
DROP POLICY IF EXISTS "Leitura Aluno" ON public.training_programs;
DROP POLICY IF EXISTS "Acesso total Personal" ON public.training_programs;

CREATE POLICY "Aluno autonomo gerencia proprios programas" ON public.training_programs
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()) AND personal_id IS NULL)
  WITH CHECK (user_id = (SELECT auth.uid()) AND personal_id IS NULL);
CREATE POLICY "Leitura Aluno" ON public.training_programs
  FOR SELECT TO authenticated
  USING (student_id = (SELECT auth.uid()));
CREATE POLICY "Acesso total Personal" ON public.training_programs
  FOR ALL TO authenticated
  USING (personal_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Aluno visualiza semanas dos seus programas" ON public.training_weeks;
DROP POLICY IF EXISTS "Personal gerencia semanas dos seus programas" ON public.training_weeks;
DROP POLICY IF EXISTS "Aluno autonomo gerencia semanas" ON public.training_weeks;
DROP POLICY IF EXISTS "Semanas: leitura" ON public.training_weeks;
DROP POLICY IF EXISTS "Semanas: escrita" ON public.training_weeks;

CREATE POLICY "Semanas: leitura" ON public.training_weeks
  FOR SELECT TO authenticated
  USING (private.rls_programa_leitura(program_id));
CREATE POLICY "Semanas: escrita" ON public.training_weeks
  FOR ALL TO authenticated
  USING (private.rls_programa_escrita(program_id))
  WITH CHECK (private.rls_programa_escrita(program_id));

DROP POLICY IF EXISTS "Aluno visualiza dias dos seus programas" ON public.workout_days;
DROP POLICY IF EXISTS "Personal gerencia dias dos seus programas" ON public.workout_days;
DROP POLICY IF EXISTS "Aluno autonomo gerencia dias" ON public.workout_days;
DROP POLICY IF EXISTS "Dias: leitura" ON public.workout_days;
DROP POLICY IF EXISTS "Dias: escrita" ON public.workout_days;

CREATE POLICY "Dias: leitura" ON public.workout_days
  FOR SELECT TO authenticated
  USING (private.rls_dia_treino(program_id, week_id, false));
CREATE POLICY "Dias: escrita" ON public.workout_days
  FOR ALL TO authenticated
  USING (private.rls_dia_treino(program_id, week_id, true))
  WITH CHECK (private.rls_dia_treino(program_id, week_id, true));

DROP POLICY IF EXISTS "Aluno visualiza exercicios planejados" ON public.planned_exercises;
DROP POLICY IF EXISTS "Personal gerencia exercicios planejados" ON public.planned_exercises;
DROP POLICY IF EXISTS "Aluno autonomo gerencia exercicios planejados" ON public.planned_exercises;
DROP POLICY IF EXISTS "Exercicios planejados: leitura" ON public.planned_exercises;
DROP POLICY IF EXISTS "Exercicios planejados: escrita" ON public.planned_exercises;

CREATE POLICY "Exercicios planejados: leitura" ON public.planned_exercises
  FOR SELECT TO authenticated
  USING (private.rls_exercicio_planejado(workout_day_id, false));
CREATE POLICY "Exercicios planejados: escrita" ON public.planned_exercises
  FOR ALL TO authenticated
  USING (private.rls_exercicio_planejado(workout_day_id, true))
  WITH CHECK (private.rls_exercicio_planejado(workout_day_id, true));

COMMIT;
