export interface AppContext {
  db: D1Database;
  reviewToken: string | undefined;
}

export interface SampleDetailRow {
  id: string;
  audio_path: string;
  audio_url: string | null;
  reference: string;
  question: string | null;
  terms_json: string;
  metadata_json: string;
  band_group: string | null;
  device: string | null;
  environment: string | null;
}

export interface ExperimentSummaryRow {
  id: string;
  provider: string;
  model: string;
  prompt_mode: string;
  transcript_count: number;
  review_count: number;
  average_wer: number | null;
  average_grammar_error_rate: number | null;
  average_disfluency_f1: number | null;
  average_latency_ms: number | null;
}

export interface SampleQueueRow {
  id: string;
  question: string | null;
  reference: string;
  band_group: string | null;
  device: string | null;
  environment: string | null;
  transcript_count: number;
  review_count: number;
  flagged_count: number;
}

export interface TranscriptDetailRow {
  experiment_id: string;
  provider: string;
  model: string;
  prompt_mode: string;
  status: string;
  verbatim_transcript: string;
  language: string;
  latency_ms: number;
  wer: number | null;
  cer: number | null;
  grammar_error_rate: number | null;
  disfluency_f1: number | null;
  insertion_rate: number | null;
  proper_noun_recall: number | null;
  verdict: string | null;
  reviewer: string | null;
  notes: string | null;
  reviewed_at: string | null;
}
