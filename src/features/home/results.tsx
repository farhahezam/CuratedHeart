import { useState, type ReactNode } from "react";
import { active, type Pair, type Save, type Snapshot } from "@/lib/studio";
import { reviewIssue } from "@/lib/matching/review";
import type { Settings } from "@/lib/matching/rules";
export function Results({
  data,
  settings,
  save,
  render,
}: {
  data: Snapshot;
  settings: Settings;
  save: Save;
  render: (m: Pair) => ReactNode;
}) {
  const [min, limit] = useState(0),
    [status, filter] = useState("Active"),
    [run, choose] = useState(""),
    [priority, sort] = useState(false),
    [page, go] = useState(0),
    [ids, set] = useState<string[]>([]);
  const visible = data.pairs
    .filter((m) => (!run || m.run === run) && m.detail.score >= min)
    .map((m) => ({
      m,
      issue:
        active(m) && m.status !== "approved"
          ? reviewIssue(data, m, settings)
          : "",
    }))
    .filter(
      ({ m, issue }) =>
        status === "All" ||
        (status === "Active" && active(m)) ||
        (status === "Needs review" && issue) ||
        status === m.status,
    )
    .sort(
      (a, b) =>
        (priority ? Number(!!b.issue) - Number(!!a.issue) : 0) ||
        b.m.detail.score - a.m.detail.score,
    );
  const current = visible.slice(page * 10, page * 10 + 10);
  const selected = visible.filter(({ m }) => ids.includes(m.id) && active(m));
  const safe = selected.filter(
    ({ m, issue }) => m.status !== "approved" && !issue,
  );
  const reject = selected.filter(({ m }) => m.status !== "approved");
  const lock = selected.filter(({ m }) => !m.locked && m.status !== "locked");
  function apply(action: string, list: typeof selected, label: string) {
    if (
      confirm(
        label +
          " " +
          list.length +
          " of " +
          selected.length +
          " selected matches? " +
          (action === "rejected"
            ? "Rejected pairs are excluded from future runs."
            : "No messages will be sent."),
      )
    )
      save("bulk", { action, settings, ids: list.map(({ m }) => m.id) });
  }
  const summary = data.runs?.find((r) =>
    run ? r.id === run : r.status === "completed" && r.mode !== "manual",
  );
  function reset() {
    go(0);
    set([]);
  }
  return (
    <>
      <section className="panel block">
        <h2>Review matches ♡</h2>
        {summary?.stats && (
          <div className="blank">
            <strong>{run ? "Selected run" : "Latest completed run"}</strong>
            <p>
              {summary.combinations} combinations ·{" "}
              {summary.stats.ageBlocked ?? "—"} young adult restrictions ·{" "}
              {summary.stats.mandatory} blocked by mandatory checks or
              exclusions · {summary.stats.below} below minimum or lacking
              evidence · {summary.stats.priority} high-priority candidates
            </p>
            <p>
              {summary.generated} suggestions · {summary.stats.excellent}{" "}
              excellent · {summary.stats.strong} strong ·{" "}
              {summary.generated -
                summary.stats.excellent -
                summary.stats.strong}{" "}
              acceptable · {summary.stats.fallback} fallback ·{" "}
              {summary.unmatched} unmatched
            </p>
          </div>
        )}
        <details>
          <summary>View previous matching runs</summary>
          {data.runs?.map((r) => (
            <p key={r.id}>
              {new Date(r.started).toLocaleString("en-GB")} · {r.mode} ·{" "}
              {r.status} · {r.eligible ?? "–"} eligible · {r.excluded ?? "–"}{" "}
              excluded · {r.combinations ?? "–"} comparisons ·{" "}
              {r.generated ?? "–"} pairs · {r.unmatched ?? "–"} unmatched{" "}
              <button
                className="textlink"
                onClick={() => {
                  reset();
                  choose(r.id);
                  filter("All");
                }}
              >
                Show results
              </button>
            </p>
          ))}
        </details>
        <div className="filters">
          <label>
            Run
            <select
              value={run}
              onChange={(e) => {
                reset();
                choose(e.target.value);
                filter(e.target.value ? "All" : "Active");
              }}
            >
              <option value="">All runs</option>
              {data.runs?.map((r) => (
                <option key={r.id} value={r.id}>
                  {new Date(r.started).toLocaleString("en-GB")} · {r.mode}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              value={status}
              onChange={(e) => {
                reset();
                filter(e.target.value);
              }}
            >
              {[
                "Active",
                "Needs review",
                "suggested",
                "approved",
                "locked",
                "rejected",
                "removed",
                "All",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Minimum alignment %
            <input
              type="number"
              min="0"
              max="100"
              value={min}
              onChange={(e) => {
                reset();
                limit(+e.target.value);
              }}
            />
          </label>
          <label>
            Sort
            <select onChange={(e) => sort(e.target.value === "Review first")}>
              <option>Highest score</option>
              <option>Review first</option>
            </select>
          </label>
        </div>
        <div className="actions">
          <button
            className="btn"
            onClick={() => set(current.map((x) => x.m.id))}
          >
            Select visible
          </button>
          <button
            className="btn"
            onClick={() => set(visible.map((x) => x.m.id))}
          >
            Select all at {min}% or higher
          </button>
          <button className="textlink" onClick={() => set([])}>
            Clear
          </button>
          <button
            className="textlink"
            onClick={() => {
              reset();
              filter("Needs review");
            }}
          >
            Review uncertain matches
          </button>
        </div>
        <p>
          {visible.length} results · {selected.length} active selected ·{" "}
          {safe.length} ready for approval. Check warnings individually.
        </p>
        <div className="actions">
          <button
            className="btn pink"
            disabled={!safe.length}
            onClick={() => apply("approved", safe, "Approve")}
          >
            Approve selected
          </button>
          <button
            className="btn"
            disabled={!reject.length}
            onClick={() => apply("rejected", reject, "Reject")}
          >
            Reject selected
          </button>
          <button
            className="btn"
            disabled={!lock.length}
            onClick={() => apply("locked", lock, "Lock")}
          >
            Lock selected
          </button>
        </div>
      </section>
      {current.map(({ m, issue }) => (
        <div key={m.id}>
          {active(m) && (
            <label>
              <input
                type="checkbox"
                checked={ids.includes(m.id)}
                onChange={(e) =>
                  set(
                    e.target.checked
                      ? [...ids, m.id]
                      : ids.filter((id) => id !== m.id),
                  )
                }
              />{" "}
              Select match {m.locked ? "· Locked" : ""}
            </label>
          )}
          {issue && <p className="blank">Needs review · {issue}</p>}
          {render(m)}
        </div>
      ))}
      <div className="actions">
        <button className="btn" disabled={!page} onClick={() => go(page - 1)}>
          Previous
        </button>
        Page {page + 1} of {Math.max(1, Math.ceil(visible.length / 10))}
        <button
          className="btn"
          disabled={(page + 1) * 10 >= visible.length}
          onClick={() => go(page + 1)}
        >
          Next
        </button>
      </div>
    </>
  );
}
