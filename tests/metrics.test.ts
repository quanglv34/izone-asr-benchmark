import { describe, expect, test } from "bun:test";
import { calculateMetrics, f1, tokenize } from "../src/metrics/text";

describe("IELTS transcription metrics", () => {
  test("calculates substitutions, deletions, and insertions", () => {
    const metrics = calculateMetrics("I like this", "I love this today");
    expect(metrics.substitutions).toBe(1);
    expect(metrics.deletions).toBe(0);
    expect(metrics.insertions).toBe(1);
  });

  test("detects grammar normalization as an error", () => {
    const metrics = calculateMetrics(
      "He don't like crowded places",
      "He doesn't like crowded places",
    );
    expect(metrics.grammarErrors).toBeGreaterThanOrEqual(1);
    expect(metrics.grammarReference).toBeGreaterThanOrEqual(1);
  });

  test("measures filler and repetition retention", () => {
    const metrics = calculateMetrics("Um I I think", "Um I think");
    expect(metrics.disfluencyReference).toBe(2);
    expect(metrics.disfluencyHypothesis).toBe(1);
    expect(
      f1(metrics.disfluencyMatches, metrics.disfluencyReference, metrics.disfluencyHypothesis),
    ).toBeCloseTo(2 / 3);
  });

  test("keeps Vietnamese text and apostrophes during tokenization", () => {
    expect(tokenize("Tôi don't know.")).toEqual(["tôi", "don't", "know"]);
  });

  test("measures phrase-level proper noun recall", () => {
    const metrics = calculateMetrics("I went to Da Nang", "I went to Da Nang", [
      "Da Nang",
      "Hanoi",
    ]);
    expect(metrics.properNounMatches).toBe(1);
    expect(metrics.properNounReference).toBe(1);
  });
});
