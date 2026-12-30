"use client";
import { ageStatus, ceilings } from "@/lib/matching/age";
import { Results } from "./results";
import { useState, useTransition } from "react";
import { active, type Snapshot, type Save, type Pair } from "@/lib/studio";
import { reason } from "@/lib/matching/eligibility";
import {
  criteria,
  defaults,
  schema,
  type Settings,
} from "@/lib/matching/rules";
import { explanation } from "@/lib/matching/explain";
import { inspect } from "@/app/rounds/actions";
import { Pet } from "@/components/art";
import { keys, labels } from "@/lib/imports/fields";
type Report = Awaited<ReturnType<typeof inspect>>;
const percent = (n: number | null) =>
  n === null ? "Unknown" : Math.round(n * 100) + "%";
export function Matches({
  data,
  save,
  configure,
  settings,
  set,
  preset,
  name,
}: {
  data: Snapshot;
  save: Save;
  configure: boolean;
  settings: Settings;
  set: (s: Settings) => void;
  preset: string;
  name: (n: string) => void;
}) {
  const [checking, start] = useTransition(),
    [report, tell] = useState<Report>(),
    [person, pick] = useState("");
  const pairs = data.pairs.filter(active),
    fixed = pairs.filter((m) => m.status !== "suggested");
  const available = data.people.filter(
    (p) =>
      !reason(p, settings) && !fixed.some((m) => m.a === p.id || m.b === p.id),
  );
  const excluded = data.people.filter((p) => reason(p, settings));
  const free = available.filter(
    (p) => !pairs.some((m) => m.a === p.id || m.b === p.id),
  );
  const find = (id: string) => data.people.find((p) => p.id === id)!;
  const title = (id: string) => {
    const r = find(id)?.raw;
    return r ? (r.nickname || "Unnamed") + " · " + r.handle : "Removed";
  };
  function change(s: Settings) {
    set(s);
    tell(undefined);
  }
  function compare(id?: string) {
    start(async () => {
      try {
        tell(await inspect(data.id, settings, id));
      } catch {
        tell({
          message: "Unable to preview. Refresh and try again.",
          unmatched: [],
          options: [],
        });
      }
    });
  }
  function review(m: Pair) {
    const d = m.detail;
    return (
      <article className="panel block" key={m.id}>
        <span className="sample">{m.status}</span>
        <div className="duo">
          {[m.a, m.b].map((id, i) => (
            <div className="profile" key={id}>
              <Pet kind={i} />
              <b>{title(id)}</b>
              <p>{i === 0 ? d.left : d.right}% preference alignment</p>
            </div>
          ))}
        </div>
        <h2>
          {d.score}% alignment · {d.coverage}% coverage
        </h2>
        {d.category && (
          <p>
            <strong>
              {d.category} compatibility {d.fallback ? "· Fallback" : ""}
            </strong>{" "}
            · {d.selection}
          </p>
        )}
        <p>{explanation(d)}</p>
        <p>Shared interests · {d.shared.join(", ") || "None confirmed"}</p>
        <details>
          <summary>How the score works</summary>
          <p>
            The lower directional score sets the result. Missing comparisons are
            left out. This measures preferences, not a prediction.
          </p>
          {d.rows.map((r) => (
            <p key={r.label}>
              {r.label} · {percent(r.left)} / {percent(r.right)} · weight{" "}
              {r.weight}
            </p>
          ))}
        </details>
        <details>
          <summary>View details · Compare all answers</summary>
          {keys.map((k, i) => (
            <div key={k}>
              <strong>{labels[i]}</strong>
              <div className="duo">
                {[m.a, m.b].map((id) => (
                  <p key={id}>{find(id).raw[k] || "—"}</p>
                ))}
              </div>
            </div>
          ))}
        </details>
        {active(m) && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save("notes", {
                  id: m.id,
                  notes: new FormData(e.currentTarget).get("notes"),
                });
              }}
            >
              <label>
                Private matchmaker notes
                <textarea
                  name="notes"
                  maxLength={2000}
                  defaultValue={m.notes}
                />
              </label>
              <button className="textlink">Save notes</button>
            </form>
            <div className="actions">
              {[
                ["approved", "Approve"],
                ["locked", "Lock"],
                ["rejected", "Reject"],
                ["removed", "Unmatch"],
              ]
                .filter(
                  ([op]) =>
                    !(
                      (op === "locked" && m.status !== "suggested") ||
                      (op === "approved" && m.status === "approved")
                    ),
                )
                .map(([op, label]) => (
                  <button
                    key={op}
                    className={op === "approved" ? "btn pink" : "btn"}
                    onClick={() => {
                      if (
                        confirm(
                          label +
                            " this match? " +
                            (op === "rejected"
                              ? "This pair will be excluded from later suggestions."
                              : "No message will be sent."),
                        )
                      )
                        save(op, { id: m.id, settings });
                    }}
                  >
                    {label}
                  </button>
                ))}
            </div>
          </>
        )}
      </article>
    );
  }
  return (
    <>
      <section className="panel block">
        <h2>{configure ? "Matching settings" : "Match Studio"} ♡</h2>
        <p>
          {data.people.length} total · {available.length} available ·{" "}
          {
            data.people.filter(
              (p) => reason(p, settings) && p.state === "active",
            ).length
          }{" "}
          need review · {excluded.length} excluded · {fixed.length} locked or
          approved
        </p>
        <details>
          <summary>Review exclusions</summary>
          {excluded.map((p) => (
            <p key={p.id}>
              {title(p.id)} · {reason(p, settings)}
            </p>
          ))}
        </details>
        <div className="filters">
          <label>
            Preset
            <select
              value={preset}
              onChange={(e) => {
                name(e.target.value);
                const v = schema.safeParse(
                  e.target.value === "#last"
                    ? data.last
                    : data.presets[e.target.value],
                );
                change(v.success ? v.data : defaults);
              }}
            >
              <option value="">Studio defaults</option>
              {schema.safeParse(data.last).success && (
                <option value="#last">Last run</option>
              )}
              {Object.keys(data.presets).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Minimum compatibility (%)
            <input
              type="number"
              min="1"
              max="100"
              value={settings.threshold}
              onChange={(e) =>
                change({ ...settings, threshold: +e.target.value })
              }
            />
          </label>
          <label>
            Optimisation objective
            <select
              value={
                settings.high ? "high" : settings.count ? "count" : "quality"
              }
              onChange={(e) =>
                change({
                  ...settings,
                  high: e.target.value === "high",
                  count: e.target.value === "count",
                })
              }
            >
              <option value="high">Most excellent matches first</option>
              <option value="quality">Best total alignment</option>
              <option value="count">Most pairs above minimum</option>
            </select>
          </label>
        </div>
        <details open={configure}>
          <summary>Young Adult Protection ♡</summary>
          <p>
            Adults only · Always on. Both people must meet each other’s age
            preferences and the limits below. Lower a limit to be more
            selective.
          </p>
          <div className="filters">
            {ceilings.map((cap, i) => (
              <label key={i}>
                Maximum partner age for age {18 + i}
                <select
                  value={settings.caps[i]}
                  onChange={(e) => {
                    const caps: Settings["caps"] = [...settings.caps];
                    caps[i] = +e.target.value;
                    change({ ...settings, caps });
                  }}
                >
                  {Array.from({ length: cap - 17 }, (_, j) => (
                    <option key={j}>{18 + j}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <p>
            {
              data.people.filter(
                (p) =>
                  p.state === "active" &&
                  ageStatus(p) &&
                  !ageStatus(p).startsWith("Underage"),
              ).length
            }{" "}
            need age verification ·{" "}
            {data.runs?.find((r) => r.stats)?.stats?.ageBlocked ?? "—"}{" "}
            combinations blocked by age protection in the latest automatic run.
          </p>
        </details>
        <details open={configure}>
          <summary>Adaptive filtering and fallback</summary>
          <p>
            Shortlist the highest scores above the preferred mark when someone
            has more options than the trigger. People with fewer options keep
            every acceptable candidate. Fallback can revisit the entire pool
            above the minimum.
          </p>
          {(
            [
              ["adaptive", "Enable adaptive filtering"],
              ["fallback", "Enable fallback matching"],
              ["tier", "Use a second, more selective tier"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={settings[key]}
                onChange={(e) =>
                  change({ ...settings, [key]: e.target.checked })
                }
              />
              {label}
            </label>
          ))}
          <div className="filters">
            {(
              [
                ["preferred", "Preferred / excellent (%)"],
                ["strong", "Strong starts at (%)"],
                ["trigger", "Candidate count trigger"],
                ["limit", "Preferred maximum candidates"],
                ["tierTrigger", "Second trigger"],
                ["tierScore", "Second threshold (%)"],
              ] as const
            ).map(([key, label]) =>
              key.startsWith("tier") && !settings.tier ? null : (
                <label key={key}>
                  {label}
                  <input
                    type="number"
                    min={key === "trigger" ? 0 : 1}
                    max={
                      ["trigger", "limit", "tierTrigger"].includes(key)
                        ? 10000
                        : 100
                    }
                    value={settings[key]}
                    onChange={(e) =>
                      change({ ...settings, [key]: +e.target.value })
                    }
                  />
                </label>
              ),
            )}
          </div>
          <button
            className="btn"
            onClick={() => {
              name("");
              change(defaults);
            }}
          >
            Restore defaults
          </button>
        </details>
        <details open={configure}>
          <summary>Adjust weights and dealbreakers</summary>
          <p>
            Required must pass both ways. Preferred adds points when both
            answers are clear. Ignored has no effect. Use 0–100 for importance.
            Age preferences always use verified current ages. Partner type
            compares with identity and partner role with role. Ignore a
            comparison when those labels mean different things.
          </p>
          {criteria.map(([label], i) => (
            <div className="filters" key={label}>
              <label>
                {label}
                <select
                  disabled={i === 1}
                  value={settings.rules[i].mode}
                  onChange={(e) =>
                    change({
                      ...settings,
                      rules: settings.rules.map((r, j) =>
                        j === i
                          ? { ...r, mode: e.target.value as typeof r.mode }
                          : r,
                      ),
                    })
                  }
                >
                  {["Required", "Preferred", "Ignored"].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label>
                Weight
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  disabled={settings.rules[i].mode === "Ignored"}
                  value={settings.rules[i].weight}
                  onChange={(e) =>
                    change({
                      ...settings,
                      rules: settings.rules.map((r, j) =>
                        j === i ? { ...r, weight: +e.target.value } : r,
                      ),
                    })
                  }
                />
              </label>
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const a = String(f.get("a")),
                b = String(f.get("b"));
              if (a !== b && confirm("Exclude this pair from this preset?"))
                change({ ...settings, blocks: [...settings.blocks, [a, b]] });
            }}
          >
            <div className="duo">
              {["a", "b"].map((k) => (
                <label key={k}>
                  Person {k.toUpperCase()}
                  <select name={k} required>
                    {data.people.map((p) => (
                      <option value={p.id} key={p.id}>
                        {title(p.id)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <button className="btn">Add confirmed dealbreaker</button>
          </form>
          {settings.blocks.map(([a, b], i) => (
            <button
              key={i}
              className="textlink"
              onClick={() => {
                if (confirm("Remove this exclusion?"))
                  change({
                    ...settings,
                    blocks: settings.blocks.filter((_, j) => i !== j),
                  });
              }}
            >
              Remove exclusion · {title(a)} / {title(b)}
            </button>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = String(
                new FormData(e.currentTarget).get("preset"),
              ).trim();
              if (
                !Object.hasOwn(data.presets, n) ||
                confirm("Replace the shared preset?")
              ) {
                name(n);
                save("preset", { name: n, settings });
              }
            }}
          >
            <label>
              Shared preset name
              <input
                pattern="[^#].*"
                name="preset"
                required
                maxLength={50}
                key={preset}
                defaultValue={preset === "#last" ? "" : preset}
              />
            </label>
            <button className="btn">Save preset</button>
          </form>
          <button
            className="textlink"
            onClick={() => {
              name("");
              change(defaults);
            }}
          >
            Restore defaults
          </button>
        </details>
        <div className="actions">
          <button className="btn" disabled={checking} onClick={() => compare()}>
            Preview settings
          </button>
          <button
            className="btn pink"
            disabled={
              checking ||
              available.length < 2 ||
              !schema.safeParse(settings).success
            }
            onClick={() => save("generate", { mode: "all" })}
          >
            Find Matches Automatically ♡
          </button>
          {pairs.length > 0 && (
            <>
              <button
                className="btn"
                disabled={free.length < 2}
                onClick={() => save("generate", { mode: "unmatched" })}
              >
                Regenerate unmatched only
              </button>
              <button
                className="btn"
                disabled={available.length < 2}
                onClick={() => save("generate", { mode: "all" })}
              >
                Regenerate unlocked suggestions
              </button>
            </>
          )}
        </div>
        {!schema.safeParse(settings).success && (
          <p>
            Use thresholds from 1 to 100. Preferred must cover the minimum and
            strong marks. Use a larger second trigger, a second threshold at
            least as high as preferred, a positive shortlist size and at least
            one positive weight.
          </p>
        )}
        {available.length < 2 && (
          <p className="blank">
            Review adult status, consent and answers for at least two available
            people in Eligibility.
          </p>
        )}
        <details>
          <summary>Alternatives and manual pairing</summary>
          <label>
            Compare someone
            <select
              value={person}
              onChange={(e) => {
                pick(e.target.value);
                tell(undefined);
              }}
            >
              <option value="">Choose a person</option>
              {available.map((p) => (
                <option key={p.id} value={p.id}>
                  {title(p.id)}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn"
            disabled={!person || checking}
            onClick={() => compare(person)}
          >
            Check alternatives
          </button>
        </details>
        {checking && <p role="status">Checking preferences…</p>}
        {report && (
          <div className="blank">
            <strong>{report.message}</strong>
            {report.unmatched.map((x) => (
              <p key={x.id}>
                {title(x.id)} · {x.why}
              </p>
            ))}
            {report.options.map((x) => (
              <div className="pair" key={x.id}>
                {title(x.id)} · {x.why || x.score + "%"}
                {!x.why && (
                  <button
                    className="btn"
                    disabled={
                      ![x.id, person].every((id) =>
                        free.some((p) => p.id === id),
                      )
                    }
                    onClick={() => {
                      if (confirm("Pair and lock these two respondents?"))
                        save("manual", { a: person, b: x.id, settings });
                    }}
                  >
                    Pair
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      {!configure && (
        <>
          <section className="panel block">
            <h2>Round results</h2>
            <div className="filters">
              {[
                ["Respondents", data.people.length],
                ["Eligible", available.length],
                ["Suggested", pairs.length - fixed.length],
                ["Matched", 2 * pairs.length],
                ["Unmatched", free.length],
                [
                  "Average alignment",
                  pairs.length
                    ? Math.round(
                        pairs.reduce((n, m) => n + m.detail.score, 0) /
                          pairs.length,
                      ) + "%"
                    : "—",
                ],
                [
                  "Need review",
                  excluded.filter((p) => p.state === "active").length,
                ],
              ].map(([label, v]) => (
                <div key={label} className="blank">
                  <strong>{v}</strong> {label}
                </div>
              ))}
            </div>
            <details>
              <summary>Unmatched · {free.length}</summary>
              {free.map((p) => (
                <p key={p.id}>
                  {title(p.id)} · {p.why || "Ready for the next run"}{" "}
                  <button
                    className="textlink"
                    onClick={() => {
                      pick(p.id);
                      compare(p.id);
                    }}
                  >
                    Check alternatives
                  </button>
                </p>
              ))}
            </details>
            {free.length > 0 && (
              <button className="textlink" onClick={() => compare()}>
                Explain unmatched respondents with these settings
              </button>
            )}
          </section>
          <Results
            data={data}
            settings={settings}
            save={save}
            render={review}
          />
        </>
      )}
    </>
  );
}
