-- Demonstration data only. Replace it with exports from a frozen, adjudicated dataset.
INSERT OR REPLACE INTO experiments (id, provider, model, prompt_mode, configuration_version) VALUES
  ('openai-4o-no-prompt', 'openai', 'gpt-4o-transcribe', 'none', 'asr-config-v1'),
  ('openai-4o-verbatim', 'openai', 'gpt-4o-transcribe', 'verbatim', 'asr-config-v1'),
  ('openai-4o-context', 'openai', 'gpt-4o-transcribe', 'context', 'asr-config-v1'),
  ('openai-mini-context', 'openai', 'gpt-4o-mini-transcribe-2025-12-15', 'context', 'asr-config-v1');

INSERT OR REPLACE INTO samples (id, audio_path, reference, question, terms_json, metadata_json, band_group, device, environment) VALUES
  ('answer-001', 'audio/answer-001.webm', 'I go went to Da Nang um about two year ago with my family.', 'Tell me about a memorable trip you took.', '["Da Nang"]', '{"region":"Central"}', '5.0–6.0', 'Android', 'Quiet room'),
  ('answer-002', 'audio/answer-002.webm', 'Uh I I don''t think public transport are very convenient in my hometown.', 'How could transport in your hometown be improved?', '[]', '{"region":"Northern"}', '4.0–5.0', 'Windows laptop', 'Fan noise');

INSERT OR REPLACE INTO transcripts (sample_id, experiment_id, status, verbatim_transcript, language, latency_ms, wer, cer, grammar_error_rate, disfluency_f1, insertion_rate, proper_noun_recall) VALUES
  ('answer-001','openai-4o-no-prompt','ok','I went to Da Nang about two years ago with my family.','en',930,0.230,0.118,0.500,0.000,0.000,1.000),
  ('answer-001','openai-4o-verbatim','ok','I go, went to Da Nang, um, about two year ago with my family.','en',1140,0.000,0.020,0.000,1.000,0.000,1.000),
  ('answer-001','openai-4o-context','ok','I go—went to Da Nang, um, about two year ago with my family.','en',1210,0.000,0.018,0.000,1.000,0.000,1.000),
  ('answer-001','openai-mini-context','ok','I went to Da Nang, um, about two years ago with my family.','en',760,0.154,0.082,0.333,1.000,0.000,1.000),
  ('answer-002','openai-4o-no-prompt','ok','I don''t think public transport is very convenient in my hometown.','en',840,0.214,0.090,0.500,0.000,0.000,NULL),
  ('answer-002','openai-4o-verbatim','ok','Uh, I, I don''t think public transport are very convenient in my hometown.','en',1080,0.000,0.017,0.000,1.000,0.000,NULL),
  ('answer-002','openai-4o-context','ok','Uh, I, I don''t think public transport is very convenient in my hometown.','en',1160,0.071,0.038,0.250,1.000,0.000,NULL),
  ('answer-002','openai-mini-context','ok','I don''t think public transportation is very convenient in my hometown.','en',710,0.286,0.131,0.500,0.000,0.000,NULL);

INSERT OR REPLACE INTO reviews (sample_id, experiment_id, reviewer, verdict, notes) VALUES
  ('answer-001','openai-4o-no-prompt','Demo reviewer','major_error','Silently corrected go/went and two year, and deleted the filler.'),
  ('answer-002','openai-4o-context','Demo reviewer','major_error','Changed are to is, hiding a grammar error used by scoring.');
