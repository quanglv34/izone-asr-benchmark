import { ORPCError, os } from "@orpc/server";
import { z } from "zod";
import type {
  AppContext,
  ExperimentSummaryRow,
  SampleDetailRow,
  SampleQueueRow,
  TranscriptDetailRow,
} from "./types";

const base = os.$context<AppContext>();

const dashboard = base.handler(async ({ context }) => {
  const [experiments, samples, totals] = await context.db.batch([
    context.db.prepare(`
      SELECT e.id, e.provider, e.model, e.prompt_mode,
        COUNT(DISTINCT t.sample_id) AS transcript_count,
        COUNT(r.id) AS review_count,
        AVG(t.wer) AS average_wer,
        AVG(t.grammar_error_rate) AS average_grammar_error_rate,
        AVG(t.disfluency_f1) AS average_disfluency_f1,
        AVG(t.latency_ms) AS average_latency_ms
      FROM experiments e
      LEFT JOIN transcripts t ON t.experiment_id = e.id
      LEFT JOIN reviews r ON r.sample_id = t.sample_id AND r.experiment_id = t.experiment_id
      GROUP BY e.id ORDER BY average_wer ASC
    `),
    context.db.prepare(`
      SELECT s.id, s.question, s.reference, s.band_group, s.device, s.environment,
        COUNT(DISTINCT t.experiment_id) AS transcript_count,
        COUNT(r.id) AS review_count,
        SUM(CASE WHEN r.verdict IN ('major_error', 'hallucination') THEN 1 ELSE 0 END) AS flagged_count
      FROM samples s
      LEFT JOIN transcripts t ON t.sample_id = s.id
      LEFT JOIN reviews r ON r.sample_id = t.sample_id AND r.experiment_id = t.experiment_id
      GROUP BY s.id ORDER BY flagged_count DESC, review_count ASC, s.id ASC
    `),
    context.db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM samples) AS samples,
        (SELECT COUNT(*) FROM experiments) AS experiments,
        (SELECT COUNT(*) FROM transcripts WHERE status = 'ok') AS transcripts,
        (SELECT COUNT(*) FROM reviews) AS reviews
    `),
  ]);

  return {
    experiments: experiments!.results as unknown as ExperimentSummaryRow[],
    samples: samples!.results as unknown as SampleQueueRow[],
    totals: (totals!.results[0] ?? {
      samples: 0,
      experiments: 0,
      transcripts: 0,
      reviews: 0,
    }) as Record<string, number>,
  };
});

const getSample = base
  .input(z.object({ id: z.string().min(1) }))
  .handler(async ({ context, input }) => {
    const [sample, transcripts] = await context.db.batch([
      context.db.prepare("SELECT * FROM samples WHERE id = ?").bind(input.id),
      context.db
        .prepare(`
      SELECT t.experiment_id, e.provider, e.model, e.prompt_mode, t.status,
        t.verbatim_transcript, t.language, t.latency_ms, t.wer, t.cer,
        t.grammar_error_rate, t.disfluency_f1, t.insertion_rate, t.proper_noun_recall,
        r.verdict, r.reviewer, r.notes, r.updated_at AS reviewed_at
      FROM transcripts t
      JOIN experiments e ON e.id = t.experiment_id
      LEFT JOIN reviews r ON r.sample_id = t.sample_id AND r.experiment_id = t.experiment_id
      WHERE t.sample_id = ? ORDER BY t.wer ASC
    `)
        .bind(input.id),
    ]);
    const row = sample!.results[0] as unknown as SampleDetailRow | undefined;
    if (!row) throw new ORPCError("NOT_FOUND", { message: "Sample not found" });
    return { sample: row, transcripts: transcripts!.results as unknown as TranscriptDetailRow[] };
  });

const saveReview = base
  .input(
    z.object({
      sampleId: z.string().min(1),
      experimentId: z.string().min(1),
      reviewer: z.string().trim().min(2).max(80),
      verdict: z.enum(["accurate", "minor_error", "major_error", "hallucination"]),
      notes: z.string().trim().max(2000),
      reviewKey: z.string().min(1),
    }),
  )
  .handler(async ({ context, input }) => {
    if (!context.reviewToken || input.reviewKey !== context.reviewToken) {
      throw new ORPCError("UNAUTHORIZED", { message: "Invalid review key" });
    }
    await context.db
      .prepare(`
    INSERT INTO reviews (sample_id, experiment_id, reviewer, verdict, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(sample_id, experiment_id) DO UPDATE SET
      reviewer = excluded.reviewer, verdict = excluded.verdict,
      notes = excluded.notes, updated_at = excluded.updated_at
  `)
      .bind(input.sampleId, input.experimentId, input.reviewer, input.verdict, input.notes)
      .run();
    return { saved: true };
  });

export const appRouter = { dashboard, sample: { get: getSample }, reviews: { save: saveReview } };
export type AppRouter = typeof appRouter;
