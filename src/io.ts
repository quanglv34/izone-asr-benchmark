import { appendFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await Bun.file(path).text()) as T;
}

export async function readJsonl<T>(path: string): Promise<T[]> {
  const text = await Bun.file(path).text();
  return text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      try {
        return JSON.parse(line) as T;
      } catch (error) {
        throw new Error(`Invalid JSONL at ${path}:${index + 1}`, { cause: error });
      }
    });
}

export async function appendJsonl(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await appendFile(path, `${JSON.stringify(value)}\n`, "utf8");
}

export function resolveAudioPath(manifestPath: string, audioPath: string): string {
  return resolve(dirname(resolve(manifestPath)), audioPath);
}
