import type { ExperimentConfig, PromptMode, Sample } from "./types";

const PROMPT_MODES = new Set<PromptMode>(["none", "verbatim", "context"]);

export function validateSample(value: unknown): Sample {
  if (!value || typeof value !== "object") throw new Error("Sample must be an object");
  const sample = value as Partial<Sample>;
  if (!sample.id || !sample.audioPath || typeof sample.reference !== "string") {
    throw new Error("Sample requires id, audioPath, and reference");
  }
  if (sample.terms && !Array.isArray(sample.terms))
    throw new Error(`${sample.id}: terms must be an array`);
  return sample as Sample;
}

export function validateExperiments(value: unknown): ExperimentConfig[] {
  if (!Array.isArray(value) || value.length === 0)
    throw new Error("Config must be a non-empty array");
  const ids = new Set<string>();
  return value.map((item) => {
    if (!item || typeof item !== "object") throw new Error("Each experiment must be an object");
    const config = item as Partial<ExperimentConfig>;
    if (!config.id || !config.model || config.provider !== "openai" || !config.promptMode) {
      throw new Error("Experiment requires id, provider=openai, model, and promptMode");
    }
    if (ids.has(config.id)) throw new Error(`Duplicate experiment id: ${config.id}`);
    if (!PROMPT_MODES.has(config.promptMode))
      throw new Error(`Invalid promptMode: ${config.promptMode}`);
    ids.add(config.id);
    return config as ExperimentConfig;
  });
}
