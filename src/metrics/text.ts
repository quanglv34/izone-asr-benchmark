import { levenshteinAlignment, levenshteinDistance } from "./alignment";
import type { MetricCounts } from "../types";

const GRAMMAR_WORDS = new Set([
  "a",
  "an",
  "the",
  "not",
  "no",
  "don't",
  "doesn't",
  "didn't",
  "isn't",
  "aren't",
  "wasn't",
  "weren't",
  "is",
  "am",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "can",
  "could",
  "will",
  "would",
  "shall",
  "should",
  "may",
  "might",
  "must",
  "i",
  "me",
  "my",
  "mine",
  "you",
  "your",
  "he",
  "him",
  "his",
  "she",
  "her",
  "it",
  "its",
  "we",
  "us",
  "our",
  "they",
  "them",
  "their",
  "in",
  "on",
  "at",
  "to",
  "for",
  "from",
  "of",
  "with",
  "by",
  "about",
  "as",
  "into",
  "than",
]);
const FILLERS = new Set(["um", "umm", "uh", "uhh", "er", "erm", "hmm", "hm"]);

export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(/[—–]/gu, " ")
    .replace(/[^\p{L}\p{N}'[\]-]+/gu, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  return normalized ? normalized.split(/\s+/u) : [];
}

function graphemes(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return Array.from(segmenter.segment(text), ({ segment }) => segment);
}

function hasMorphologyDifference(reference: string, hypothesis?: string): boolean {
  if (!hypothesis) return false;
  const suffixes = ["s", "es", "ed", "d"];
  return suffixes.some(
    (suffix) =>
      (reference.endsWith(suffix) && reference.slice(0, -suffix.length) === hypothesis) ||
      (hypothesis.endsWith(suffix) && hypothesis.slice(0, -suffix.length) === reference),
  );
}

function isGrammarToken(token: string): boolean {
  return GRAMMAR_WORDS.has(token) || (token.length > 3 && /(?:s|es|ed)$/u.test(token));
}

function disfluencyEvents(tokens: string[]): string[] {
  const events: string[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;
    if (FILLERS.has(token)) events.push(`filler:${token}`);
    if (index > 0 && token === tokens[index - 1]) events.push(`repeat:${token}`);
  }
  return events;
}

function multisetMatches(reference: string[], hypothesis: string[]): number {
  const available = new Map<string, number>();
  for (const item of hypothesis) available.set(item, (available.get(item) ?? 0) + 1);
  let matches = 0;
  for (const item of reference) {
    const count = available.get(item) ?? 0;
    if (count > 0) {
      matches += 1;
      available.set(item, count - 1);
    }
  }
  return matches;
}

export function calculateMetrics(
  referenceText: string,
  hypothesisText: string,
  terms: string[] = [],
): MetricCounts {
  const reference = tokenize(referenceText);
  const hypothesis = tokenize(hypothesisText);
  const alignment = levenshteinAlignment(reference, hypothesis);
  const referenceDisfluencies = disfluencyEvents(reference);
  const hypothesisDisfluencies = disfluencyEvents(hypothesis);
  let substitutions = 0;
  let deletions = 0;
  let insertions = 0;
  let grammarReference = 0;
  let grammarErrors = 0;

  for (const operation of alignment) {
    if (operation.type === "substitution") substitutions += 1;
    if (operation.type === "deletion") deletions += 1;
    if (operation.type === "insertion") insertions += 1;
    if (operation.reference && isGrammarToken(operation.reference)) {
      grammarReference += 1;
      if (operation.type !== "equal") grammarErrors += 1;
    } else if (
      operation.reference &&
      operation.type === "substitution" &&
      hasMorphologyDifference(operation.reference, operation.hypothesis)
    ) {
      grammarReference += 1;
      grammarErrors += 1;
    }
  }

  const normalizedReference = normalizeText(referenceText);
  const normalizedHypothesis = normalizeText(hypothesisText);
  const referenceCharacters = graphemes(normalizedReference);
  const hypothesisCharacters = graphemes(normalizedHypothesis);
  const referenceTerms = terms.filter((term) => normalizedReference.includes(normalizeText(term)));
  const properNounMatches = referenceTerms.filter((term) =>
    normalizedHypothesis.includes(normalizeText(term)),
  ).length;

  return {
    referenceWords: reference.length,
    substitutions,
    deletions,
    insertions,
    referenceChars: referenceCharacters.length,
    characterErrors: levenshteinDistance(referenceCharacters, hypothesisCharacters),
    grammarReference,
    grammarErrors,
    disfluencyReference: referenceDisfluencies.length,
    disfluencyHypothesis: hypothesisDisfluencies.length,
    disfluencyMatches: multisetMatches(referenceDisfluencies, hypothesisDisfluencies),
    properNounReference: referenceTerms.length,
    properNounMatches,
  };
}

export function safeRate(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

export function f1(
  matches: number,
  referenceTotal: number,
  hypothesisTotal: number,
): number | null {
  if (referenceTotal === 0 && hypothesisTotal === 0) return null;
  const precision = hypothesisTotal === 0 ? 0 : matches / hypothesisTotal;
  const recall = referenceTotal === 0 ? 0 : matches / referenceTotal;
  return precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
}
