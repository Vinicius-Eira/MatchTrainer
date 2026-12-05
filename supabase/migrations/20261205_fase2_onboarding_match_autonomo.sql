-- Fase 2 (Auditoria Forense 2026-12-05) · Onboarding, Match vazio e ciclo do aluno autônomo
-- Idempotente: ADD COLUMN IF NOT EXISTS + DROP POLICY IF EXISTS/CREATE POLICY.

-- ---------------------------------------------------------------------------
-- 1) Sinalizador de interesse futuro no Match
-- O aluno que recebe 0 resultados e escolhe seguir como autônomo continua com
-- modo_uso = 'autonomo', mas fica marcado para ser avisado quando houver personal
-- compatível. Preferências, cidade e coordenadas são preservadas.
-- RLS: a policy existente "Usuario gerencia proprio perfil" (ALL, USING/CHECK auth.uid() = id)
-- e o GRANT de UPDATE em nível de tabela para `authenticated` já cobrem a nova coluna,
-- assim como modo_uso, preferencias, cidade, latitude e longitude. Nenhuma policy nova é necessária.
-- ---------------------------------------------------------------------------
ALTER TABLE public.usuarios
  ADD COLUMN IF NOT EXISTS aguardando_match boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.usuarios.aguardando_match IS
  'Aluno quer encontrar um personal no futuro (escolheu seguir autônomo após Match com 0 resultados).';

-- ---------------------------------------------------------------------------
-- 2) planned_exercises do aluno autônomo
-- Bug: training_programs, training_weeks e workout_days já têm policy para o autônomo
-- (user_id = auth.uid() AND personal_id IS NULL), mas planned_exercises NÃO tinha.
-- Resultado: o insert dos exercícios da ficha autônoma era barrado pela RLS e a leitura vinha vazia.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Aluno autonomo gerencia exercicios planejados" ON public.planned_exercises;

CREATE POLICY "Aluno autonomo gerencia exercicios planejados"
ON public.planned_exercises
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.workout_days wd
    LEFT JOIN public.training_weeks tw ON tw.id = wd.week_id
    JOIN public.training_programs tp ON tp.id = COALESCE(wd.program_id, tw.program_id)
    WHERE wd.id = planned_exercises.workout_day_id
      AND tp.user_id = auth.uid()
      AND tp.personal_id IS NULL
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.workout_days wd
    LEFT JOIN public.training_weeks tw ON tw.id = wd.week_id
    JOIN public.training_programs tp ON tp.id = COALESCE(wd.program_id, tw.program_id)
    WHERE wd.id = planned_exercises.workout_day_id
      AND tp.user_id = auth.uid()
      AND tp.personal_id IS NULL
  )
);

-- ---------------------------------------------------------------------------
-- 3) Endurecer o UPDATE de execuções do autônomo
-- A policy existente não tinha WITH CHECK: o dono podia reescrever conexao_id/user_id
-- da própria linha (ex.: "jogar" a execução na conexão de outra pessoa).
-- Alunos com conexão continuam cobertos pela policy "Permitir update para o aluno (fechar treino)".
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Aluno autonomo atualiza proprias execucoes" ON public.treinos_execucoes;

CREATE POLICY "Aluno autonomo atualiza proprias execucoes"
ON public.treinos_execucoes
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid() AND conexao_id IS NULL);
