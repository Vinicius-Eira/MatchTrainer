import { ehExercicioComposto, grupoCanonico } from "./grupos-musculares";

export interface DiaRotinaPronta {
  nome: string;
  exercicios: string[];
}

export interface RotinaPronta {
  id: string;
  nome: string;
  frequencia: string;
  descricao: string;
  icone: string;
  dias: DiaRotinaPronta[];
}

export interface PrescricaoPadrao {
  series: number;
  repsMin: number;
  repsMax: number;
  descansoSeg: number;
}

export const ROTINAS_PRONTAS: RotinaPronta[] = [
  {
    id: "abc",
    nome: "ABC",
    frequencia: "3 a 6x por semana",
    descricao: "Peito, ombro e tríceps • Costas e bíceps • Pernas",
    icone: "alpha-a-box-outline",
    dias: [
      {
        nome: "Treino A • Peito, Ombros e Tríceps",
        exercicios: [
          "Supino Reto com Barra",
          "Supino Inclinado com Halteres",
          "Crucifixo na Máquina",
          "Desenvolvimento com Halteres",
          "Elevação Lateral com Halteres",
          "Tríceps na Polia com Corda",
          "Tríceps Francês com Halter",
        ],
      },
      {
        nome: "Treino B • Costas e Bíceps",
        exercicios: [
          "Puxada Frontal Aberta",
          "Remada Curvada com Barra",
          "Remada Baixa com Triângulo",
          "Remada Unilateral com Halter",
          "Rosca Direta com Barra",
          "Rosca Alternada com Halteres",
          "Rosca Martelo",
        ],
      },
      {
        nome: "Treino C • Pernas",
        exercicios: [
          "Agachamento Livre com Barra",
          "Leg Press 45º",
          "Cadeira Extensora",
          "Mesa Flexora",
          "Levantamento Terra Romeno",
          "Hip Thrust com Barra",
          "Panturrilha em Pé",
        ],
      },
    ],
  },
  {
    id: "ppl",
    nome: "Push / Pull / Legs",
    frequencia: "3 ou 6x por semana",
    descricao: "Empurrar • Puxar • Pernas",
    icone: "swap-vertical-bold",
    dias: [
      {
        nome: "Push • Empurrar",
        exercicios: [
          "Supino Reto com Barra",
          "Supino Inclinado com Halteres",
          "Desenvolvimento com Halteres",
          "Elevação Lateral com Halteres",
          "Crossover Polia Alta",
          "Tríceps na Polia com Corda",
        ],
      },
      {
        nome: "Pull • Puxar",
        exercicios: [
          "Puxada Frontal Aberta",
          "Remada Curvada com Barra",
          "Remada Baixa com Triângulo",
          "Face Pull",
          "Rosca Direta com Barra",
          "Rosca Martelo",
        ],
      },
      {
        nome: "Legs • Pernas",
        exercicios: [
          "Agachamento Livre com Barra",
          "Leg Press 45º",
          "Levantamento Terra Romeno",
          "Cadeira Extensora",
          "Mesa Flexora",
          "Panturrilha Sentado",
        ],
      },
    ],
  },
  {
    id: "full-body",
    nome: "Full Body 3x",
    frequencia: "3x por semana",
    descricao: "Corpo todo em cada treino, com variações A, B e C",
    icone: "human-handsup",
    dias: [
      {
        nome: "Full Body A",
        exercicios: [
          "Agachamento Livre com Barra",
          "Supino Reto com Barra",
          "Remada Curvada com Barra",
          "Desenvolvimento com Halteres",
          "Mesa Flexora",
          "Prancha Abdominal",
        ],
      },
      {
        nome: "Full Body B",
        exercicios: [
          "Levantamento Terra Romeno",
          "Supino Inclinado com Halteres",
          "Puxada Frontal Aberta",
          "Elevação Lateral com Halteres",
          "Leg Press 45º",
          "Abdominal Crunch",
        ],
      },
      {
        nome: "Full Body C",
        exercicios: [
          "Agachamento Goblet",
          "Chest Press",
          "Remada Baixa com Triângulo",
          "Hip Thrust com Barra",
          "Rosca Alternada com Halteres",
          "Tríceps na Polia com Corda",
        ],
      },
    ],
  },
  {
    id: "superior-inferior",
    nome: "Superior / Inferior",
    frequencia: "4x por semana",
    descricao: "Dois treinos de cima e dois de baixo",
    icone: "arrow-split-horizontal",
    dias: [
      {
        nome: "Superior A",
        exercicios: [
          "Supino Reto com Barra",
          "Remada Curvada com Barra",
          "Desenvolvimento com Halteres",
          "Puxada Frontal Aberta",
          "Rosca Direta com Barra",
          "Tríceps na Polia com Corda",
        ],
      },
      {
        nome: "Inferior A",
        exercicios: [
          "Agachamento Livre com Barra",
          "Levantamento Terra Romeno",
          "Leg Press 45º",
          "Mesa Flexora",
          "Panturrilha em Pé",
        ],
      },
      {
        nome: "Superior B",
        exercicios: [
          "Supino Inclinado com Halteres",
          "Remada Baixa com Triângulo",
          "Elevação Lateral com Halteres",
          "Puxada Frontal Neutra",
          "Rosca Martelo",
          "Tríceps Francês com Halter",
        ],
      },
      {
        nome: "Inferior B",
        exercicios: [
          "Agachamento Búlgaro",
          "Hip Thrust com Barra",
          "Cadeira Extensora",
          "Cadeira Flexora",
          "Panturrilha Sentado",
          "Prancha Abdominal",
        ],
      },
    ],
  },
];

export function prescricaoPadrao(nome: string, grupo?: string | null): PrescricaoPadrao {
  const canonico = grupoCanonico(grupo, nome);
  if (canonico === "abdomen") return { series: 3, repsMin: 12, repsMax: 20, descansoSeg: 45 };
  if (canonico === "panturrilha") return { series: 3, repsMin: 12, repsMax: 15, descansoSeg: 45 };
  if (ehExercicioComposto(nome)) return { series: 4, repsMin: 6, repsMax: 10, descansoSeg: 120 };
  return { series: 3, repsMin: 10, repsMax: 15, descansoSeg: 60 };
}
