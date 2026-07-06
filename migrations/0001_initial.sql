PRAGMA foreign_keys = ON;

CREATE TABLE samples (
  id TEXT PRIMARY KEY,
  audio_path TEXT NOT NULL,
  audio_url TEXT,
  reference TEXT NOT NULL,
  question TEXT,
  terms_json TEXT NOT NULL DEFAULT '[]',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  band_group TEXT,
  device TEXT,
  environment TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE experiments (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  prompt_mode TEXT NOT NULL,
  configuration_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE transcripts (
  sample_id TEXT NOT NULL REFERENCES samples(id) ON DELETE CASCADE,
  experiment_id TEXT NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK(status IN ('ok', 'error')),
  verbatim_transcript TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  latency_ms INTEGER NOT NULL DEFAULT 0,
  wer REAL,
  cer REAL,
  grammar_error_rate REAL,
  disfluency_f1 REAL,
  insertion_rate REAL,
  proper_noun_recall REAL,
  error TEXT,
  raw_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (sample_id, experiment_id)
);

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sample_id TEXT NOT NULL,
  experiment_id TEXT NOT NULL,
  reviewer TEXT NOT NULL,
  verdict TEXT NOT NULL CHECK(verdict IN ('accurate', 'minor_error', 'major_error', 'hallucination')),
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(sample_id, experiment_id),
  FOREIGN KEY(sample_id, experiment_id) REFERENCES transcripts(sample_id, experiment_id) ON DELETE CASCADE
);

CREATE INDEX idx_transcripts_experiment ON transcripts(experiment_id);
CREATE INDEX idx_reviews_verdict ON reviews(verdict);
