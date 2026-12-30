export interface SequenceData {
  n: number;
  result: number;
}

export interface SequenceConfig {
  a: number; // Common difference
  b: number; // Constant / Initial offset (f(0))
}

export enum GameState {
  IDLE = 'IDLE',
  EXPERIMENTING = 'EXPERIMENTING',
  EXPLORING = 'EXPLORING',
  GUESSING_FORMULA = 'GUESSING_FORMULA',
  CHALLENGING_POSITIONS = 'CHALLENGING_POSITIONS',
  COMPLETED = 'COMPLETED'
}

export interface ChallengeQuestion {
  n: number;
  expected: number;
  userAnswer: string;
  label?: string;
  unit?: string;
  isCorrect?: boolean;
}

export type ExpertVisualSvgKey =
  | 'teatro'
  | 'tinaco'
  | 'lectura'
  | 'dron'
  | 'alcancia'
  | 'elevador'
  | 'piscina'
  | 'cine'
  | 'escalera'
  | 'bici'
  | 'tren'
  | 'solar'
  | 'plantas'
  | 'reciclaje'
  | 'videojuego'
  | 'helado'
  | 'impresora'
  | 'estadio'
  | 'horno'
  | 'descarga'
  | 'biblioteca'
  | 'globo'
  | 'musica'
  | 'carpinteria';

export interface ExpertProblem {
  id: string;
  number: number;
  title: string;
  category: string;
  difficulty: 'Básico' | 'Intermedio' | 'Reto';
  story: string;
  nLabel: string;
  fnLabel: string;
  nUnit: string;
  fnUnit: string;
  a: number;
  b: number;
  initialPoints: number[];
  questions: Array<{
    n: number;
    prompt: string;
    unit: string;
  }>;
  hint: string;
  explanation: string;
  imageSrc?: string;
  svgKey?: ExpertVisualSvgKey;
  imageAlt: string;
}
