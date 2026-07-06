import type { PromptMode, Sample } from "./types";

const VERBATIM_PROMPT = `Transcribe this English speech verbatim.

The speaker is a Vietnamese learner answering an IELTS Speaking question.
Preserve grammatical errors, missing articles, incorrect verb forms, repetitions,
false starts, filler words such as um and uh, hesitations, self-corrections, and
incomplete sentences. Example style: "Um, I I think it was, uh, quite good."

Do not correct, rewrite, summarize, or improve the speaker's English.
Do not infer words that are not clearly audible. Use [inaudible] when needed.`;

export function buildPrompt(
  mode: PromptMode,
  sample: Pick<Sample, "question" | "terms">,
): string | undefined {
  if (mode === "none") return undefined;
  if (mode === "verbatim") return VERBATIM_PROMPT;

  const sections = [VERBATIM_PROMPT];
  if (sample.question) sections.push(`IELTS question:\n${sample.question}`);
  if (sample.terms?.length) {
    sections.push(`Relevant proper nouns and topic terms:\n${sample.terms.join(", ")}`);
  }
  return sections.join("\n\n");
}
