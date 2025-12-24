export enum AgentRole {
  DIRECTOR = 'Research Director',
  GENERATOR = 'Architecture Generator',
  EXECUTOR = 'Training Executor',
  ANALYZER = 'Performance Analyzer',
  SYNTHESIZER = 'Knowledge Synthesizer',
  WRITER = 'Paper Writer',
  SYSTEM = 'System',
  USER = 'User'
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface CodeExecutionResult {
  outcome: 'OUTCOME_OK' | 'OUTCOME_FAILED' | 'OUTCOME_DEADLINE_EXCEEDED';
  output: string;
}

export interface AgentResponse {
  text: string;
  executableCode?: string;
  codeExecutionResult?: CodeExecutionResult;
  groundingChunks?: GroundingChunk[];
  functionCalls?: any[];
}

export interface LogEntry {
  id: string;
  iteration: number; // Added to track history
  timestamp: number;
  role: AgentRole;
  content: string; // Markdown content
  type: 'info' | 'action' | 'error' | 'success';
  artifacts?: {
    code?: string;
    executionOutput?: string;
    citations?: string[];
  };
}

export interface LayerConfig {
  type: 'Conv2D' | 'Dense' | 'LSTM' | 'Attention' | 'Dropout';
  params: Record<string, string | number>;
}

export interface Architecture {
  id: string;
  iteration: number; // Added to track history
  name: string;
  description: string;
  layers: LayerConfig[];
}

export interface ExperimentResult {
  architectureId: string;
  iteration: number; // Added to track history
  finalAccuracy: number;
  trainingTime: number;
  convergenceEpoch: number;
  lossCurve: { epoch: number; loss: number; accuracy: number }[];
  status: 'completed' | 'failed';
}

export interface ResearchConfig {
  maxIterations: number;
  useSyntheticTraining: boolean; // Toggle between theoretical calc and numpy training
}

export interface ResearchState {
  config: ResearchConfig;
  currentIteration: number;
  // History is now derived from filtering these arrays by iteration index
  activeHypothesis: string | null; 
  generatedArchitectures: Architecture[];
  completedExperiments: ExperimentResult[];
  discoveredPrinciples: string[];
  breakthroughDetected: boolean;
  isRunActive: boolean;
  statusMessage: string;
  activeAgent: AgentRole | null;
  researchPaper: string | null;
  userInput: string; 
  userFiles: File[]; 
}
