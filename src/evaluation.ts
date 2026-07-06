import { calculateMetrics, f1, safeRate } from "./metrics/text";
import type { MetricCounts, Sample, TranscriptResult } from "./types";

const EMPTY_COUNTS: MetricCounts = {
  referenceWords: 0,
  substitutions: 0,
  deletions: 0,
  insertions: 0,
  referenceChars: 0,
  characterErrors: 0,
  grammarReference: 0,
  grammarErrors: 0,
  disfluencyReference: 0,
  disfluencyHypothesis: 0,
  disfluencyMatches: 0,
  properNounReference: 0,
  properNounMatches: 0,
};

function quantile(values: number[], fraction: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(fraction * sorted.length) - 1] ?? sorted[0] ?? null;
}

export function evaluate(samples: Sample[], results: TranscriptResult[]) {
  const sampleById = new Map(samples.map((sample) => [sample.id, sample]));
  const groups = Map.groupBy(results, (result) => result.experimentId);

  return [...groups.entries()].map(([experimentId, experimentResults]) => {
    const successful = experimentResults.filter((result) => result.status === "ok");
    const counts = { ...EMPTY_COUNTS };
    const answerWers: number[] = [];

    for (const result of successful) {
      const sample = sampleById.get(result.sampleId);
      if (!sample) throw new Error(`Result references unknown sample: ${result.sampleId}`);
      const metrics = calculateMetrics(sample.reference, result.verbatimTranscript, sample.terms);
      for (const key of Object.keys(counts) as (keyof MetricCounts)[]) counts[key] += metrics[key];
      answerWers.push(
        (metrics.substitutions + metrics.deletions + metrics.insertions) /
          Math.max(1, metrics.referenceWords),
      );
    }

    const first = experimentResults[0];
    const totalWordErrors = counts.substitutions + counts.deletions + counts.insertions;
    return {
      experimentId,
      provider: first?.provider ?? "unknown",
      model: first?.model ?? "unknown",
      promptMode: first?.promptMode ?? "unknown",
      answers: experimentResults.length,
      successfulAnswers: successful.length,
      failedAnswers: experimentResults.length - successful.length,
      wer: safeRate(totalWordErrors, counts.referenceWords),
      medianAnswerWer: quantile(answerWers, 0.5),
      p90AnswerWer: quantile(answerWers, 0.9),
      cer: safeRate(counts.characterErrors, counts.referenceChars),
      grammarPreservationErrorRate: safeRate(counts.grammarErrors, counts.grammarReference),
      disfluencyRetentionF1: f1(
        counts.disfluencyMatches,
        counts.disfluencyReference,
        counts.disfluencyHypothesis,
      ),
      hallucinationInsertionRate: safeRate(counts.insertions, counts.referenceWords),
      properNounRecall: safeRate(counts.properNounMatches, counts.properNounReference),
      averageLatencyMs: successful.length
        ? successful.reduce((sum, result) => sum + result.latencyMs, 0) / successful.length
        : null,
      counts,
    };
  });
}
