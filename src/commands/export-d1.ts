import { dirname, resolve } from "node:path";
import { requiredFlag } from "../args";
import { validateSample } from "../config";
import { readJsonl } from "../io";
import { calculateMetrics, f1, safeRate } from "../metrics/text";
import type { Sample, TranscriptResult } from "../types";

function sqlText(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "NULL";
  return `'${String(value).replaceAll("'", "''")}'`;
}

function sqlNumber(value: number | null): string {
  return value === null || !Number.isFinite(value) ? "NULL" : String(value);
}

function metadataString(sample: Sample, key: string): string | null {
  const value = sample.metadata?.[key];
  return typeof value === "string" ? value : null;
}

export async function exportD1Command(flags: Map<string, string>): Promise<void> {
  const manifestPath = resolve(requiredFlag(flags, "manifest"));
  const resultsPath = resolve(requiredFlag(flags, "results"));
  const outputPath = resolve(flags.get("out") ?? `${dirname(resultsPath)}/d1-import.sql`);
  const samples = (await readJsonl<unknown>(manifestPath)).map(validateSample);
  const results = await readJsonl<TranscriptResult>(resultsPath);
  const sampleById = new Map(samples.map((sample) => [sample.id, sample]));
  const experiments = new Map(results.map((result) => [result.experimentId, result]));
  const statements = ["PRAGMA foreign_keys = ON;", "BEGIN TRANSACTION;"];

  for (const sample of samples) {
    statements.push(`INSERT OR REPLACE INTO samples
      (id, audio_path, audio_url, reference, question, terms_json, metadata_json, band_group, device, environment)
      VALUES (${sqlText(sample.id)}, ${sqlText(sample.audioPath)}, ${sqlText(metadataString(sample, "audioUrl"))},
        ${sqlText(sample.reference)}, ${sqlText(sample.question)}, ${sqlText(JSON.stringify(sample.terms ?? []))},
        ${sqlText(JSON.stringify(sample.metadata ?? {}))}, ${sqlText(metadataString(sample, "bandGroup"))},
        ${sqlText(metadataString(sample, "device"))}, ${sqlText(metadataString(sample, "environment"))});`);
  }

  for (const result of experiments.values()) {
    statements.push(`INSERT OR REPLACE INTO experiments
      (id, provider, model, prompt_mode, configuration_version)
      VALUES (${sqlText(result.experimentId)}, ${sqlText(result.provider)}, ${sqlText(result.model)},
        ${sqlText(result.promptMode)}, ${sqlText(result.configurationVersion)});`);
  }

  for (const result of results) {
    const sample = sampleById.get(result.sampleId);
    if (!sample) throw new Error(`Result references unknown sample: ${result.sampleId}`);
    const counts = calculateMetrics(sample.reference, result.verbatimTranscript, sample.terms);
    const wordErrors = counts.substitutions + counts.deletions + counts.insertions;
    statements.push(`INSERT OR REPLACE INTO transcripts
      (sample_id, experiment_id, status, verbatim_transcript, language, latency_ms,
       wer, cer, grammar_error_rate, disfluency_f1, insertion_rate, proper_noun_recall, error, raw_json)
      VALUES (${sqlText(result.sampleId)}, ${sqlText(result.experimentId)}, ${sqlText(result.status)},
        ${sqlText(result.verbatimTranscript)}, ${sqlText(result.language)}, ${result.latencyMs},
        ${sqlNumber(safeRate(wordErrors, counts.referenceWords))},
        ${sqlNumber(safeRate(counts.characterErrors, counts.referenceChars))},
        ${sqlNumber(safeRate(counts.grammarErrors, counts.grammarReference))},
        ${sqlNumber(f1(counts.disfluencyMatches, counts.disfluencyReference, counts.disfluencyHypothesis))},
        ${sqlNumber(safeRate(counts.insertions, counts.referenceWords))},
        ${sqlNumber(safeRate(counts.properNounMatches, counts.properNounReference))},
        ${sqlText(result.error)}, ${sqlText(JSON.stringify(result))});`);
  }

  statements.push("COMMIT;");
  await Bun.write(outputPath, `${statements.join("\n")}\n`);
  console.log(outputPath);
}
