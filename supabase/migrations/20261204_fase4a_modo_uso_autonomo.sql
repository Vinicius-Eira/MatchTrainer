-- =============================================
-- Fase 4A: modo_uso + redesign autonomo
-- Idempotente, seguro para re-execucao
-- =============================================

-- PARTE 1: usuarios.modo_uso
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'usuarios' AND column_name = 'modo_uso'
  ) THEN
    ALTER TABLE public.usuarios ADD COLUMN modo_uso text NOT NULL DEFAULT 'indefinido';
  END IF;
END $$;

ALTER TABLE public.usuarios DROP CONSTRAINT IF EXISTS chk_usuarios_modo_uso;
ALTER TABLE public.usuarios ADD CONSTRAINT chk_usuarios_modo_uso
  CHECK (modo_uso IN ('indefinido', 'autonomo', 'match'));

UPDATE public.usuarios SET modo_uso = 'match'
WHERE modo_uso = 'indefinido'
  AND id IN (SELECT DISTINCT c.usuario_id FROM public.conexoes c WHERE c.status = 'aluno_ativo');

-- PARTE 2: treinos_execucoes (conexao_id nullable + user_id)
ALTER TABLE public.treinos_execucoes ALTER COLUMN conexao_id DROP NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'treinos_execucoes' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.treinos_execucoes ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE public.treinos_execucoes DROP CONSTRAINT IF EXISTS chk_execucao_dono;
ALTER TABLE public.treinos_execucoes ADD CONSTRAINT chk_execucao_dono
  CHECK (conexao_id IS NOT NULL OR user_id IS NOT NULL);

-- PARTE 3: treinos_realizados (conexao_id nullable + user_id)
ALTER TABLE public.treinos_realizados ALTER COLUMN conexao_id DROP NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'treinos_realizados' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.treinos_realizados ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE public.treinos_realizados DROP CONSTRAINT IF EXISTS chk_realizado_dono;
ALTER TABLE public.treinos_realizados ADD CONSTRAINT chk_realizado_dono
  CHECK (conexao_id IS NOT NULL OR user_id IS NOT NULL);

-- PARTE 4: aluno_evolucao (user_id, conexao_id ja nullable)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'aluno_evolucao' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.aluno_evolucao ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE public.aluno_evolucao DROP CONSTRAINT IF EXISTS chk_evolucao_dono;
ALTER TABLE public.aluno_evolucao ADD CONSTRAINT chk_evolucao_dono
  CHECK (conexao_id IS NOT NULL OR user_id IS NOT NULL);

-- PARTE 5: workouts (personal_id nullable + user_id)
ALTER TABLE public.workouts ALTER COLUMN personal_id DROP NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'workouts' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.workouts ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE public.workouts DROP CONSTRAINT IF EXISTS chk_workout_dono;
ALTER TABLE public.workouts ADD CONSTRAINT chk_workout_dono
  CHECK (personal_id IS NOT NULL OR user_id IS NOT NULL);

-- PARTE 6: training_programs (personal_id nullable + user_id)
ALTER TABLE public.training_programs ALTER COLUMN personal_id DROP NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'training_programs' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.training_programs ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE public.training_programs DROP CONSTRAINT IF EXISTS chk_program_dono;
ALTER TABLE public.training_programs ADD CONSTRAINT chk_program_dono
  CHECK (personal_id IS NOT NULL OR user_id IS NOT NULL);

-- PARTE 7: RLS policies para aluno autonomo

-- treinos_execucoes
DROP POLICY IF EXISTS "Aluno autonomo insere propria execucao" ON public.treinos_execucoes;
CREATE POLICY "Aluno autonomo insere propria execucao"
  ON public.treinos_execucoes FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND conexao_id IS NULL);

DROP POLICY IF EXISTS "Aluno autonomo le proprias execucoes" ON public.treinos_execucoes;
CREATE POLICY "Aluno autonomo le proprias execucoes"
  ON public.treinos_execucoes FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Aluno autonomo atualiza proprias execucoes" ON public.treinos_execucoes;
CREATE POLICY "Aluno autonomo atualiza proprias execucoes"
  ON public.treinos_execucoes FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Aluno autonomo deleta proprias execucoes" ON public.treinos_execucoes;
CREATE POLICY "Aluno autonomo deleta proprias execucoes"
  ON public.treinos_execucoes FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- treinos_realizados
DROP POLICY IF EXISTS "Aluno autonomo insere proprio realizado" ON public.treinos_realizados;
CREATE POLICY "Aluno autonomo insere proprio realizado"
  ON public.treinos_realizados FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND conexao_id IS NULL);

DROP POLICY IF EXISTS "Aluno autonomo le proprios realizados" ON public.treinos_realizados;
CREATE POLICY "Aluno autonomo le proprios realizados"
  ON public.treinos_realizados FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Aluno autonomo atualiza proprios realizados" ON public.treinos_realizados;
CREATE POLICY "Aluno autonomo atualiza proprios realizados"
  ON public.treinos_realizados FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

-- aluno_evolucao
DROP POLICY IF EXISTS "Aluno autonomo insere propria evolucao" ON public.aluno_evolucao;
CREATE POLICY "Aluno autonomo insere propria evolucao"
  ON public.aluno_evolucao FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND conexao_id IS NULL);

DROP POLICY IF EXISTS "Aluno autonomo le propria evolucao" ON public.aluno_evolucao;
CREATE POLICY "Aluno autonomo le propria evolucao"
  ON public.aluno_evolucao FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Aluno autonomo atualiza propria evolucao" ON public.aluno_evolucao;
CREATE POLICY "Aluno autonomo atualiza propria evolucao"
  ON public.aluno_evolucao FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND conexao_id IS NULL);

DROP POLICY IF EXISTS "Aluno autonomo deleta propria evolucao" ON public.aluno_evolucao;
CREATE POLICY "Aluno autonomo deleta propria evolucao"
  ON public.aluno_evolucao FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND conexao_id IS NULL);

-- workouts
DROP POLICY IF EXISTS "Aluno autonomo gerencia proprios workouts" ON public.workouts;
CREATE POLICY "Aluno autonomo gerencia proprios workouts"
  ON public.workouts FOR ALL TO authenticated
  USING (user_id = auth.uid() AND personal_id IS NULL)
  WITH CHECK (user_id = auth.uid() AND personal_id IS NULL);

-- training_programs
DROP POLICY IF EXISTS "Aluno autonomo gerencia proprios programas" ON public.training_programs;
CREATE POLICY "Aluno autonomo gerencia proprios programas"
  ON public.training_programs FOR ALL TO authenticated
  USING (user_id = auth.uid() AND personal_id IS NULL)
  WITH CHECK (user_id = auth.uid() AND personal_id IS NULL);

-- workout_exercises (tabela filha de workouts)
DROP POLICY IF EXISTS "Personal gerencia exercicios dos seus treinos" ON public.workout_exercises;
CREATE POLICY "Personal gerencia exercicios dos seus treinos"
  ON public.workout_exercises FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.personal_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.personal_id = auth.uid()));

DROP POLICY IF EXISTS "Aluno visualiza exercicios dos seus treinos" ON public.workout_exercises;
CREATE POLICY "Aluno visualiza exercicios dos seus treinos"
  ON public.workout_exercises FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.student_id = auth.uid()));

DROP POLICY IF EXISTS "Aluno autonomo gerencia exercicios" ON public.workout_exercises;
CREATE POLICY "Aluno autonomo gerencia exercicios"
  ON public.workout_exercises FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.user_id = auth.uid() AND w.personal_id IS NULL))
  WITH CHECK (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.user_id = auth.uid() AND w.personal_id IS NULL));

-- workout_sessions (tabela filha de workouts)
DROP POLICY IF EXISTS "Aluno gerencia proprias sessoes" ON public.workout_sessions;
CREATE POLICY "Aluno gerencia proprias sessoes"
  ON public.workout_sessions FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Personal visualiza sessoes dos seus treinos" ON public.workout_sessions;
CREATE POLICY "Personal visualiza sessoes dos seus treinos"
  ON public.workout_sessions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_sessions.workout_id AND w.personal_id = auth.uid()));

-- training_weeks (tabela filha de training_programs)
DROP POLICY IF EXISTS "Aluno autonomo gerencia semanas" ON public.training_weeks;
CREATE POLICY "Aluno autonomo gerencia semanas"
  ON public.training_weeks FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM training_programs tp WHERE tp.id = training_weeks.program_id AND tp.user_id = auth.uid() AND tp.personal_id IS NULL))
  WITH CHECK (EXISTS (SELECT 1 FROM training_programs tp WHERE tp.id = training_weeks.program_id AND tp.user_id = auth.uid() AND tp.personal_id IS NULL));

-- workout_days (tabela filha de training_programs)
DROP POLICY IF EXISTS "Aluno autonomo gerencia dias" ON public.workout_days;
CREATE POLICY "Aluno autonomo gerencia dias"
  ON public.workout_days FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM training_programs tp WHERE tp.id = workout_days.program_id AND tp.user_id = auth.uid() AND tp.personal_id IS NULL))
  WITH CHECK (EXISTS (SELECT 1 FROM training_programs tp WHERE tp.id = workout_days.program_id AND tp.user_id = auth.uid() AND tp.personal_id IS NULL));
