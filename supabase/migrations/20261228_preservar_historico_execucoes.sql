ALTER TABLE public.treinos_execucoes
  DROP CONSTRAINT treinos_execucoes_treino_id_fkey;

ALTER TABLE public.treinos_execucoes
  ADD CONSTRAINT treinos_execucoes_treino_id_fkey
  FOREIGN KEY (treino_id) REFERENCES public.workout_days(id) ON DELETE SET NULL;

ALTER TABLE public.treinos_execucoes
  ADD COLUMN IF NOT EXISTS treino_nome text;

UPDATE public.treinos_execucoes te
SET treino_nome = wd.name
FROM public.workout_days wd
WHERE wd.id = te.treino_id AND te.treino_nome IS NULL;

CREATE INDEX IF NOT EXISTS idx_treinos_execucoes_autonomo_data
  ON public.treinos_execucoes (user_id, data_inicio DESC)
  WHERE conexao_id IS NULL;
