#!/usr/bin/env bun
import { parseArgs } from "./args";
import { benchmarkCommand } from "./commands/benchmark";
import { evaluateCommand } from "./commands/evaluate";
import { exportCsvCommand } from "./commands/export-csv";
import { exportD1Command } from "./commands/export-d1";
import { transcribeCommand } from "./commands/transcribe";

const HELP = `IZONE ASR benchmark

Commands:
  transcribe <audio> [--model MODEL] [--prompt-mode none|verbatim|context]
             [--question TEXT] [--terms comma,separated] [--logprobs]
  benchmark --manifest data/samples.jsonl --config configs/openai.json
            [--out runs/run-001/results.jsonl] [--concurrency 2]
  evaluate  --manifest data/samples.jsonl --results runs/run-001/results.jsonl
            [--out runs/run-001/report.json]
  export-csv --manifest data/samples.jsonl --results runs/run-001/results.jsonl
            [--out runs/run-001/report.csv]
  export-d1 --manifest data/samples.jsonl --results runs/run-001/results.jsonl
            [--out runs/run-001/d1-import.sql]
`;

async function main(): Promise<void> {
  const [command, ...tokens] = Bun.argv.slice(2);
  if (!command || command === "help" || command === "--help") {
    console.log(HELP);
    return;
  }
  const { positionals, flags } = parseArgs(tokens);
  if (command === "transcribe") return transcribeCommand(positionals, flags);
  if (command === "benchmark") return benchmarkCommand(flags);
  if (command === "evaluate") return evaluateCommand(flags);
  if (command === "export-csv") return exportCsvCommand(flags);
  if (command === "export-d1") return exportD1Command(flags);
  throw new Error(`Unknown command: ${command}\n\n${HELP}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
