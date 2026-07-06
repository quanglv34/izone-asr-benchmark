export type PromptMode = "none" | "verbatim" | "context";

export interface Sample {
  id: string;
  audioPath: string;
  reference: string;
  question?: string;
  terms?: string[];
  metadata?: Record<string, string | number | boolean | null>;
}

export interface ExperimentConfig {
  id: string;
  provider: "openai";
  model: string;
  promptMode: PromptMode;
  language?: string;
  includeLogprobs?: boolean;
}

export interface TokenLogprob {
  token: string;
  logprob: number;
  bytes?: number[];
}

export interface TranscriptResult {
  sampleId: string;
  experimentId: string;
  provider: string;
  model: string;
  configurationVersion: string;
  status: "ok" | "error";
  verbatimTranscript: string;
  language: string;
  words: unknown[];
  segments: unknown[];
  latencyMs: number;
  promptMode: PromptMode;
  logprobs?: TokenLogprob[];
  error?: string;
}

export interface AlignmentOperation {
  type: "equal" | "substitution" | "deletion" | "insertion";
  reference?: string;
  hypothesis?: string;
}

export interface MetricCounts {
  referenceWords: number;
  substitutions: number;
  deletions: number;
  insertions: number;
  referenceChars: number;
  characterErrors: number;
  grammarReference: number;
  grammarErrors: number;
  disfluencyReference: number;
  disfluencyHypothesis: number;
  disfluencyMatches: number;
  properNounReference: number;
  properNounMatches: number;
}
