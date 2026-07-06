import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { requiredFlag } from "../args";
import { validateSample } from "../config";
import { evaluate } from "../evaluation";
import { readJsonl } from "../io";
import type { TranscriptResult } from "../types";

function csvEscape(value: string | number | boolean | null): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

function percentage(value: number | null): string {
  return value === null ? "" : `${(value * 100).toFixed(2)}%`;
}

export async function exportCsvCommand(flags: Map<string, string>): Promise<void> {
  const manifestPath = resolve(requiredFlag(flags, "manifest"));
  const resultsPath = resolve(requiredFlag(flags, "results"));
  const outputPath = resolve(flags.get("out") ?? `${dirname(resultsPath)}/report.csv`);
  const samples = (await readJsonl<unknown>(manifestPath)).map(validateSample);
  const results = await readJsonl<TranscriptResult>(resultsPath);
  const report = evaluate(samples, results);

  const headers = [
    "experiment_id",
    "provider",
    "model",
    "prompt_mode",
    "answers",
    "successful_answers",
    "failed_answers",
    "wer",
    "median_answer_wer",
    "p90_answer_wer",
    "cer",
    "grammar_preservation_error_rate",
    "disfluency_retention_f1",
    "hallucination_insertion_rate",
    "proper_noun_recall",
    "average_latency_ms",
  ];

  const rows = report.map((row) =>
    [
      csvEscape(row.experimentId),
      csvEscape(row.provider),
      csvEscape(row.model),
      csvEscape(row.promptMode),
      csvEscape(row.answers),
      csvEscape(row.successfulAnswers),
      csvEscape(row.failedAnswers),
      csvEscape(percentage(row.wer)),
      csvEscape(percentage(row.medianAnswerWer)),
      csvEscape(percentage(row.p90AnswerWer)),
      csvEscape(percentage(row.cer)),
      csvEscape(percentage(row.grammarPreservationErrorRate)),
      csvEscape(percentage(row.disfluencyRetentionF1)),
      csvEscape(percentage(row.hallucinationInsertionRate)),
      csvEscape(percentage(row.properNounRecall)),
      csvEscape(row.averageLatencyMs === null ? null : Math.round(row.averageLatencyMs)),
    ].join(","),
  );

  const csv = `${headers.join(",")}\n${rows.join("\n")}\n`;
  await mkdir(dirname(outputPath), { recursive: true });
  await Bun.write(outputPath, csv);
  console.log(outputPath);
}
