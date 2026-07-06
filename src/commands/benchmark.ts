import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { numberFlag, requiredFlag } from "../args";
import { validateExperiments, validateSample } from "../config";
import { appendJsonl, readJson, readJsonl, resolveAudioPath } from "../io";
import { OpenAITranscriber } from "../providers/openai";
import type { ExperimentConfig, TranscriptResult } from "../types";

async function concurrentMap<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let nextIndex = 0;
  async function runWorker(): Promise<void> {
    while (nextIndex < items.length) {
      const item = items[nextIndex];
      nextIndex += 1;
      if (item !== undefined) await worker(item);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, runWorker));
}

export async function benchmarkCommand(flags: Map<string, string>): Promise<void> {
  const manifestPath = resolve(requiredFlag(flags, "manifest"));
  const configPath = resolve(requiredFlag(flags, "config"));
  const concurrency = numberFlag(flags, "concurrency", 2);
  const outputPath = resolve(
    flags.get("out") ?? `runs/${new Date().toISOString().replace(/[:.]/gu, "-")}/results.jsonl`,
  );
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is required");

  const samples = (await readJsonl<unknown>(manifestPath)).map(validateSample);
  const experiments = validateExperiments(await readJson<unknown>(configPath));
  const jobs = experiments.flatMap((experiment) =>
    samples.map((sample) => ({ experiment, sample })),
  );
  const transcriber = new OpenAITranscriber();
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, "", "utf8");

  let completed = 0;
  await concurrentMap(jobs, concurrency, async ({ experiment, sample }) => {
    const audioPath = resolveAudioPath(manifestPath, sample.audioPath);
    const result: TranscriptResult = await transcriber.transcribe(
      sample,
      audioPath,
      experiment as ExperimentConfig,
    );
    await appendJsonl(outputPath, result);
    completed += 1;
    console.error(
      `[${completed}/${jobs.length}] ${experiment.id} / ${sample.id}: ${result.status}`,
    );
  });

  console.log(outputPath);
}
