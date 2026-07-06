import { Link, createFileRoute } from "@tanstack/react-router";
import { Activity, AudioLines, CheckCircle2, FlaskConical, Gauge, ShieldAlert } from "lucide-react";
import { api } from "../lib/orpc";

export const Route = createFileRoute("/")({
  loader: () => api.dashboard(),
  component: Dashboard,
});

function percent(value: number | null) {
  return value === null ? "—" : `${(value * 100).toFixed(1)}%`;
}

function Dashboard() {
  const data = Route.useLoaderData();
  const totals = data.totals;
  return (
    <main>
      <section className="hero">
        <div>
          <span className="eyebrow">
            <FlaskConical size={15} /> Model bake-off
          </span>
          <h1>
            Review what the learner <em>actually said.</em>
          </h1>
          <p>
            Compare verbatim outputs, catch silent grammar correction, and adjudicate high-impact
            ASR errors.
          </p>
        </div>
        <div className="hero-note">
          <ShieldAlert size={20} />
          <span>
            <strong>Core rule</strong>Readable transcripts never enter scoring or evaluation.
          </span>
        </div>
      </section>

      <section className="stats-grid" aria-label="Dataset totals">
        <Stat icon={<AudioLines />} label="Gold samples" value={totals.samples ?? 0} />
        <Stat icon={<FlaskConical />} label="Experiment arms" value={totals.experiments ?? 0} />
        <Stat icon={<Activity />} label="Transcripts" value={totals.transcripts ?? 0} />
        <Stat icon={<CheckCircle2 />} label="Human reviews" value={totals.reviews ?? 0} />
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <span className="kicker">Performance</span>
            <h2>Experiment scorecard</h2>
          </div>
          <span className="legend">
            <i /> Lower WER is better
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Configuration</th>
                <th>WER</th>
                <th>Grammar error</th>
                <th>Disfluency F1</th>
                <th>Latency</th>
                <th>Reviewed</th>
              </tr>
            </thead>
            <tbody>
              {data.experiments.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.model}</strong>
                    <small>
                      {item.prompt_mode.replace("_", " ")} · {item.provider}
                    </small>
                  </td>
                  <td>
                    <Metric
                      value={percent(item.average_wer)}
                      tone={item.average_wer !== null && item.average_wer < 0.15 ? "good" : ""}
                    />
                  </td>
                  <td>{percent(item.average_grammar_error_rate)}</td>
                  <td>{percent(item.average_disfluency_f1)}</td>
                  <td>
                    {item.average_latency_ms === null
                      ? "—"
                      : `${Math.round(item.average_latency_ms)} ms`}
                  </td>
                  <td>
                    {item.review_count}/{item.transcript_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <span className="kicker">Adjudication</span>
            <h2>Review queue</h2>
          </div>
          <span className="queue-count">{data.samples.length} answers</span>
        </div>
        <div className="queue-list">
          {data.samples.map((sample) => (
            <Link
              className="queue-row"
              key={sample.id}
              to="/samples/$sampleId"
              params={{ sampleId: sample.id }}
            >
              <span className="sample-id">{sample.id}</span>
              <span className="sample-copy">
                <strong>{sample.question ?? "IELTS speaking answer"}</strong>
                <small>{sample.reference}</small>
              </span>
              <span className="sample-meta">
                {sample.band_group ?? "Unbanded"}
                <small>{sample.device ?? "Unknown device"}</small>
              </span>
              <span className={sample.flagged_count > 0 ? "status flagged" : "status"}>
                {sample.flagged_count > 0
                  ? `${sample.flagged_count} flagged`
                  : `${sample.review_count}/${sample.transcript_count} reviewed`}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <article className="stat-card">
      <span>{icon}</span>
      <div>
        <strong>{value}</strong>
        <small>{label}</small>
      </div>
    </article>
  );
}

function Metric({ value, tone }: { value: string; tone: string }) {
  return (
    <span className={`metric ${tone}`}>
      <Gauge size={14} />
      {value}
    </span>
  );
}
