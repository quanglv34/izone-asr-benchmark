import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { requiredFlag } from "../args";
import { validateSample } from "../config";
import { evaluate } from "../evaluation";
import { readJsonl } from "../io";
import type { TranscriptResult } from "../types";

function percentage(value: number | null): string {
  return value === null ? "n/a" : `${(value * 100).toFixed(2)}%`;
}

export async function evaluateCommand(flags: Map<string, string>): Promise<void> {
  const manifestPath = resolve(requiredFlag(flags, "manifest"));
  const resultsPath = resolve(requiredFlag(flags, "results"));
  const outputPath = resolve(flags.get("out") ?? `${dirname(resultsPath)}/report.json`);
  const samples = (await readJsonl<unknown>(manifestPath)).map(validateSample);
  const results = await readJsonl<TranscriptResult>(resultsPath);
  const report = evaluate(samples, results);

  await mkdir(dirname(outputPath), { recursive: true });
  await Bun.write(
    outputPath,
    JSON.stringify({ generatedAt: new Date().toISOString(), experiments: report }, null, 2),
  );
  console.table(
    report.map((row) => ({
      experiment: row.experimentId,
      WER: percentage(row.wer),
      "Grammar error": percentage(row.grammarPreservationErrorRate),
      "Disfluency F1": percentage(row.disfluencyRetentionF1),
      "Insertion rate": percentage(row.hallucinationInsertionRate),
      "Proper noun recall": percentage(row.properNounRecall),
      "Avg latency ms": row.averageLatencyMs === null ? "n/a" : Math.round(row.averageLatencyMs),
      failures: row.failedAnswers,
    })),
  );
  console.log(outputPath);
}
