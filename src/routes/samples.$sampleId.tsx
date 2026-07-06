import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Clock3,
  Headphones,
  KeyRound,
  MessageSquareText,
  Save,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { api } from "../lib/orpc";

export const Route = createFileRoute("/samples/$sampleId")({
  loader: ({ params }) => api.sample.get({ id: params.sampleId }),
  component: SampleReview,
});

function percent(value: number | null) {
  return value === null ? "—" : `${(value * 100).toFixed(1)}%`;
}

function SampleReview() {
  const { sample, transcripts } = Route.useLoaderData();
  const router = useRouter();
  const [reviewKey, setReviewKey] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>, experimentId: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const reviewer = form.get("reviewer");
    const verdict = form.get("verdict");
    const notes = form.get("notes");
    setSaving(experimentId);
    setMessage(null);
    try {
      await api.reviews.save({
        sampleId: String(sample.id),
        experimentId,
        reviewer: typeof reviewer === "string" ? reviewer : "",
        verdict: (typeof verdict === "string" ? verdict : "accurate") as
          | "accurate"
          | "minor_error"
          | "major_error"
          | "hallucination",
        notes: typeof notes === "string" ? notes : "",
        reviewKey,
      });
      setMessage(`Review saved for ${experimentId}`);
      await router.invalidate();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save review");
    } finally {
      setSaving(null);
    }
  }

  return (
    <main>
      <Link className="back-link" to="/">
        <ArrowLeft size={16} /> Back to queue
      </Link>
      <section className="sample-header">
        <div>
          <span className="eyebrow">Answer {String(sample.id)}</span>
          <h1>{String(sample.question ?? "IELTS speaking response")}</h1>
          <div className="tags">
            <span>{String(sample.band_group ?? "Unbanded")}</span>
            <span>{String(sample.device ?? "Unknown device")}</span>
            <span>{String(sample.environment ?? "Unknown environment")}</span>
          </div>
        </div>
        <label className="key-field">
          <KeyRound size={17} />
          <span>Review key</span>
          <input
            type="password"
            value={reviewKey}
            onChange={(event) => setReviewKey(event.target.value)}
            placeholder="Required to save"
          />
        </label>
      </section>

      {sample.audio_url ? (
        <section className="audio-bar">
          <Headphones size={20} />
          <div>
            <strong>Original learner audio</strong>
            <small>Listen before judging transcript fidelity.</small>
          </div>
          <audio controls src={String(sample.audio_url)} />
        </section>
      ) : null}

      <section className="gold-card">
        <span className="kicker">Adjudicated gold reference</span>
        <blockquote>{String(sample.reference)}</blockquote>
        <p>Errors, repetitions, fillers, and incomplete phrases are intentionally preserved.</p>
      </section>

      {message ? (
        <div className="toast" role="status">
          <MessageSquareText size={17} />
          {message}
        </div>
      ) : null}

      <section className="transcript-grid">
        {transcripts.map((item) => (
          <article className="transcript-card" key={item.experiment_id}>
            <header>
              <div>
                <span className="provider">{item.provider}</span>
                <h2>{item.model}</h2>
                <small>{item.prompt_mode.replace("_", " ")} prompt</small>
              </div>
              <span className="latency">
                <Clock3 size={14} />
                {item.latency_ms} ms
              </span>
            </header>
            <div className="metric-strip">
              <span>
                WER <strong>{percent(item.wer)}</strong>
              </span>
              <span>
                Grammar <strong>{percent(item.grammar_error_rate)}</strong>
              </span>
              <span>
                Disfluency <strong>{percent(item.disfluency_f1)}</strong>
              </span>
              <span>
                Insertions <strong>{percent(item.insertion_rate)}</strong>
              </span>
            </div>
            <div className="transcript-text">
              {item.verbatim_transcript || <em>No transcript returned</em>}
            </div>
            {item.verdict ? (
              <div className={`existing-review ${item.verdict}`}>
                <Check size={16} />
                <span>
                  <strong>{item.verdict.replace("_", " ")}</strong> by {item.reviewer}
                  <small>{item.notes || "No notes"}</small>
                </span>
              </div>
            ) : (
              <div className="unreviewed">
                <TriangleAlert size={16} /> Awaiting human review
              </div>
            )}
            <form
              className="review-form"
              onSubmit={(event) => void submit(event, item.experiment_id)}
            >
              <div className="form-row">
                <label>
                  Reviewer
                  <input
                    name="reviewer"
                    defaultValue={item.reviewer ?? ""}
                    required
                    minLength={2}
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Verdict
                  <select name="verdict" defaultValue={item.verdict ?? "accurate"}>
                    <option value="accurate">Accurate</option>
                    <option value="minor_error">Minor error</option>
                    <option value="major_error">Major error</option>
                    <option value="hallucination">Hallucination</option>
                  </select>
                </label>
              </div>
              <label>
                Review notes
                <textarea
                  name="notes"
                  defaultValue={item.notes ?? ""}
                  rows={3}
                  placeholder="Describe grammar correction, missing filler, substitution, or unsupported words…"
                />
              </label>
              <button disabled={saving === item.experiment_id || !reviewKey} type="submit">
                <Save size={16} />
                {saving === item.experiment_id ? "Saving…" : "Save review"}
              </button>
            </form>
          </article>
        ))}
      </section>
    </main>
  );
}
