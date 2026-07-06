import { expect, test } from "bun:test";
import { evaluate } from "../src/evaluation";
import type { Sample, TranscriptResult } from "../src/types";

test("aggregates results by experiment", () => {
  const samples: Sample[] = [{ id: "a", audioPath: "a.wav", reference: "um I I agree" }];
  const base: TranscriptResult = {
    sampleId: "a",
    experimentId: "verbatim",
    provider: "openai",
    model: "test",
    configurationVersion: "test",
    status: "ok",
    verbatimTranscript: "um I I agree",
    language: "en",
    words: [],
    segments: [],
    latencyMs: 100,
    promptMode: "verbatim",
  };
  const [report] = evaluate(samples, [base]);
  expect(report?.wer).toBe(0);
  expect(report?.disfluencyRetentionF1).toBe(1);
  expect(report?.averageLatencyMs).toBe(100);
});
