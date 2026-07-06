import { resolve } from "node:path";
import { requiredFlag } from "../args";
import { OpenAITranscriber } from "../providers/openai";
import type { ExperimentConfig, PromptMode, Sample } from "../types";

export async function transcribeCommand(
  positionals: string[],
  flags: Map<string, string>,
): Promise<void> {
  const audioPath = positionals[0];
  if (!audioPath) throw new Error("Usage: bun run transcribe <audio-file> [options]");
  const promptMode = (flags.get("prompt-mode") ?? "context") as PromptMode;
  if (!(["none", "verbatim", "context"] as string[]).includes(promptMode)) {
    throw new Error("--prompt-mode must be none, verbatim, or context");
  }

  const sample: Sample = {
    id: flags.get("id") ?? "manual",
    audioPath,
    reference: "",
    ...(flags.get("question") ? { question: flags.get("question")! } : {}),
    ...(flags.get("terms")
      ? {
          terms: flags
            .get("terms")!
            .split(",")
            .map((term) => term.trim()),
        }
      : {}),
  };
  const config: ExperimentConfig = {
    id: "manual",
    provider: "openai",
    model: flags.get("model") ?? "gpt-4o-transcribe",
    promptMode,
    language: flags.get("language") ?? "en",
    includeLogprobs: flags.get("logprobs") === "true",
  };

  requiredFlag(new Map([["api-key", process.env.OPENAI_API_KEY ?? ""]]), "api-key");
  const result = await new OpenAITranscriber().transcribe(sample, resolve(audioPath), config);
  console.log(JSON.stringify(result, null, 2));
  if (result.status === "error") process.exitCode = 1;
}
