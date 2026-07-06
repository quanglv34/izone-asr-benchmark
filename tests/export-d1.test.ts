import { afterAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { exportD1Command } from "../src/commands/export-d1";
import type { TranscriptResult } from "../src/types";

const directory = await mkdtemp(join(tmpdir(), "izone-asr-export-"));
afterAll(() => rm(directory, { recursive: true, force: true }));

test("exports benchmark rows and calculated metrics as D1 SQL", async () => {
  const manifest = join(directory, "samples.jsonl");
  const results = join(directory, "results.jsonl");
  const output = join(directory, "import.sql");
  await Bun.write(
    manifest,
    `${JSON.stringify({
      id: "sample'one",
      audioPath: "audio.webm",
      reference: "um I I agree",
      terms: [],
      metadata: { bandGroup: "5.0-6.0" },
    })}\n`,
  );
  const result: TranscriptResult = {
    sampleId: "sample'one",
    experimentId: "verbatim",
    provider: "openai",
    model: "test-model",
    configurationVersion: "test-v1",
    status: "ok",
    verbatimTranscript: "um I I agree",
    language: "en",
    words: [],
    segments: [],
    latencyMs: 100,
    promptMode: "verbatim",
  };
  await Bun.write(results, `${JSON.stringify(result)}\n`);

  await exportD1Command(
    new Map([
      ["manifest", manifest],
      ["results", results],
      ["out", output],
    ]),
  );

  const sql = await Bun.file(output).text();
  expect(sql).toContain("sample''one");
  expect(sql).toContain("INSERT OR REPLACE INTO transcripts");
  expect(sql).toContain("COMMIT;");
  expect(sql).toContain("0,\n        0");
});
