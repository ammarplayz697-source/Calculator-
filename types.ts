
export type CalculatorMode = 'standard' | 'scientific';

export interface CalculationHistory {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
}

export interface AIExplanation {
  explanation: string;
  steps: string[];
  tips?: string;
}
