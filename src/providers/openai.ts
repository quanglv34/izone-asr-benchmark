import { createReadStream } from "node:fs";
import OpenAI from "openai";
import { buildPrompt } from "../prompt";
import type { ExperimentConfig, Sample, TokenLogprob, TranscriptResult } from "../types";

export const CONFIGURATION_VERSION = "asr-config-v1";

export class OpenAITranscriber {
  readonly #client: OpenAI;

  constructor(apiKey = process.env.OPENAI_API_KEY) {
    if (!apiKey) throw new Error("OPENAI_API_KEY is required");
    this.#client = new OpenAI({ apiKey });
  }

  async transcribe(
    sample: Sample,
    audioPath: string,
    config: ExperimentConfig,
  ): Promise<TranscriptResult> {
    const startedAt = performance.now();
    const prompt = buildPrompt(config.promptMode, sample);

    try {
      const response = await this.#client.audio.transcriptions.create({
        file: createReadStream(audioPath),
        model: config.model,
        response_format: "json",
        ...(config.language ? { language: config.language } : {}),
        ...(prompt ? { prompt } : {}),
        ...(config.includeLogprobs ? { include: ["logprobs"] } : {}),
      });

      const withLogprobs = response as typeof response & { logprobs?: TokenLogprob[] };
      return {
        sampleId: sample.id,
        experimentId: config.id,
        provider: config.provider,
        model: config.model,
        configurationVersion: CONFIGURATION_VERSION,
        status: "ok",
        verbatimTranscript: response.text,
        language: config.language ?? "unknown",
        words: [],
        segments: [],
        latencyMs: Math.round(performance.now() - startedAt),
        promptMode: config.promptMode,
        ...(withLogprobs.logprobs ? { logprobs: withLogprobs.logprobs } : {}),
      };
    } catch (error) {
      return {
        sampleId: sample.id,
        experimentId: config.id,
        provider: config.provider,
        model: config.model,
        configurationVersion: CONFIGURATION_VERSION,
        status: "error",
        verbatimTranscript: "",
        language: config.language ?? "unknown",
        words: [],
        segments: [],
        latencyMs: Math.round(performance.now() - startedAt),
        promptMode: config.promptMode,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
