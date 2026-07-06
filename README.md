# IZONE ASR Benchmark

A Bun/TypeScript harness for measuring how faithfully speech-to-text models transcribe Vietnamese IELTS learners. The benchmark treats the verbatim transcript as authoritative and never runs grammar correction before evaluation.

The first provider adapter targets OpenAI batch transcription. The experiment and result contracts are provider-neutral so Google, Azure, Deepgram, or a self-hosted Whisper adapter can be added without changing the metrics.

## What it measures

- Word Error Rate (micro average, per-answer median, and P90)
- Character Error Rate
- Grammar-preservation error rate for function words and heuristic `-s`, `-es`, and `-ed` inflections
- Filler/repetition retention F1
- Insertion rate as a transcript-level hallucination proxy
- Proper-noun recall from each sample's short term list
- Final transcription latency and failed requests

These automated metrics are screening signals. False-start classification, acoustic hallucination review, and downstream IELTS band agreement still need human labels or the scoring system's output.

## Requirements

- Bun 1.3+
- An OpenAI API key for real transcription calls
- Audio accepted by the Transcriptions API (`mp3`, `mp4`, `mpeg`, `mpga`, `m4a`, `wav`, or `webm`), at most 25 MB per file

## Setup

```bash
bun install
cp .env.example .env
```

Set `OPENAI_API_KEY` in `.env`. Bun loads `.env` automatically.

## Reviewer application

The repository also contains a Vite+ / TanStack Start reviewer application backed by Cloudflare D1. oRPC provides the typed API between the React routes and Worker runtime.

```bash
bun run db:migrate:local
bun run db:seed:local
bun run dev
```

Open `http://localhost:3000`. The included `seed.sql` is demonstration data, not benchmark evidence.

Dashboard reads are public. Review writes require the `REVIEW_TOKEN` Worker secret. For local development, create an ignored `.dev.vars` file:

```text
REVIEW_TOKEN=replace-with-a-long-random-value
```

## Quick test of one recording

```bash
bun run transcribe data/audio/answer-001.webm \
  --model gpt-4o-transcribe \
  --prompt-mode context \
  --question "Tell me about a memorable trip you took." \
  --terms "Da Nang,IELTS" \
  --logprobs
```

Prompt modes are deliberately separate experiment arms:

- `none`: no contextual biasing
- `verbatim`: retention instructions plus examples of fillers/repetition
- `context`: verbatim prompt plus the IELTS question and a short term list

## Build a dataset manifest

Copy the example and add one JSON object per line:

```bash
cp data/samples.example.jsonl data/samples.jsonl
```

```json
{
  "id": "answer-001",
  "audioPath": "audio/answer-001.webm",
  "reference": "I go went to Da Nang um about two year ago.",
  "question": "Tell me about a memorable trip.",
  "terms": ["Da Nang"],
  "metadata": { "bandGroup": "5.0-6.0", "device": "Android" }
}
```

`audioPath` is resolved relative to the manifest. Keep original audio outside Git; `data/audio/` is ignored by default. The reference should preserve errors, fillers, repetitions, code-switching, and `[inaudible]` markers according to one frozen annotation policy.

## Run the bake-off

The included config compares GPT-4o Transcribe across prompt arms and GPT-4o Mini Transcribe with context:

```bash
bun run benchmark \
  --manifest data/samples.jsonl \
  --config configs/openai.json \
  --out runs/pilot-001/results.jsonl \
  --concurrency 2
```

Each completed request is appended immediately, so successful outputs remain available if a later request fails. API errors are recorded as result rows instead of aborting the complete run.

Then calculate the report:

```bash
bun run evaluate \
  --manifest data/samples.jsonl \
  --results runs/pilot-001/results.jsonl \
  --out runs/pilot-001/report.json
```

Do not change prompts, terms, or normalization rules after looking at the frozen test-set result. Tune on a speaker-disjoint development set and run the test set only for final comparisons.

### Publish a benchmark run to D1

Convert the manifest and raw results into an idempotent SQL import. Metrics are recalculated during export.

```bash
bun run export-d1 \
  --manifest data/samples.jsonl \
  --results runs/pilot-001/results.jsonl \
  --out runs/pilot-001/d1-import.sql

wrangler d1 execute izone-asr-reviews \
  --remote \
  --file=runs/pilot-001/d1-import.sql
```

Set `metadata.audioUrl` in a sample to expose an original-audio player in the review screen. Use an authenticated or appropriately access-controlled object URL for real learner recordings.

## Cloudflare deployment

Create and bind the production database:

```bash
wrangler login
wrangler d1 create izone-asr-reviews
```

Replace `REPLACE_WITH_D1_DATABASE_ID` in `wrangler.jsonc` with the returned ID, then run:

```bash
bun run db:migrate:remote
bun run db:seed:remote       # demo only; omit for real data
wrangler secret put REVIEW_TOKEN
bun run deploy
```

Cloudflare Access or another identity layer is recommended before exposing identifiable student data. The shared review key protects writes, but it is not a substitute for user authentication or authorization.

## Output contract

Every result records the raw authoritative transcript and versioned configuration:

```json
{
  "sampleId": "answer-001",
  "experimentId": "openai-4o-context",
  "provider": "openai",
  "model": "gpt-4o-transcribe",
  "configurationVersion": "asr-config-v1",
  "status": "ok",
  "verbatimTranscript": "I go went to Da Nang um about two year ago.",
  "language": "en",
  "words": [],
  "segments": [],
  "latencyMs": 1240,
  "promptMode": "context"
}
```

GPT transcription models do not provide word timestamps through this endpoint, so `words` and `segments` remain empty. If timestamped alignment is required, add a separate `whisper-1` arm rather than fabricating timing data.

## Development

```bash
bun run typecheck
bun test
vp check
bun run build
```

Key code:

- `src/providers/openai.ts`: provider API boundary
- `src/prompt.ts`: versioned prompt arms
- `src/metrics/text.ts`: IELTS-specific metric counts
- `src/evaluation.ts`: aggregate report
- `src/server/router.ts`: oRPC procedures and D1 queries
- `src/routes/`: TanStack Start reviewer routes
- `migrations/`: versioned D1 schema
- `configs/openai.json`: experiment matrix

## Next adapters

Add providers behind the same `Sample -> TranscriptResult` boundary. Preserve provider-native raw responses in an optional debug artifact, but normalize only the fields required by this contract. Do not introduce a readable/corrected transcript into the benchmark path.

OpenAI API behavior in this implementation follows the official [speech-to-text guide](https://developers.openai.com/api/docs/guides/speech-to-text).
