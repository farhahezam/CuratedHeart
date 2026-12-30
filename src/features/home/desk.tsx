"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { progress } from "@/app/rounds/actions";
import { reason } from "@/lib/matching/eligibility";
import { active } from "@/lib/studio";
import { AgeQueue, Eligibility, Letters } from "./queues";
import { Matches } from "./matches";
import { defaults, schema } from "@/lib/matching/rules";
import Link from "next/link";
import { useState, useTransition } from "react";
import { mutate } from "@/app/rounds/actions";
import type { Snapshot, Save } from "@/lib/studio";
import { Importer } from "./importer";
import { People } from "./people";
import { preview } from "@/lib/imports/normalize";
const tabs = [
  "Lovely Souls",
  "Import",
  "Eligibility",
  "Age verification",
  "Match Studio",
  "Love Letters",
  "Settings",
];
export default function Desk({ data, tab }: { data: Snapshot; tab?: string }) {
  const last = schema.safeParse(data.last);
  const [settings, set] = useState(last.success ? last.data : defaults),
    [preset, name] = useState(last.success ? "#last" : "");
  const [section, show] = useState(tabs.includes(tab || "") ? tab : tabs[0]);
  const [message, tell] = useState(""),
    [busy, start] = useTransition();
  const router = useRouter();
  const job = data.runs?.find(
    (r) => !["completed", "failed"].includes(r.status),
  );
  const [live, update] = useState({ id: "", status: "" });
  const labels: Record<string, string> = {
    preparing: "Preparing respondents",
    checking: "Checking mutual preferences",
    scoring: "Calculating compatibility",
    optimising: "Optimising pairings",
    saving: "Saving suggested matches",
    stale: "This run was interrupted. Start a new run to retry.",
  };
  useEffect(() => {
    if (!job) return;
    let stopped = false;
    const timer = setInterval(async () => {
      if (Date.now() - Date.parse(job.started) > 600000) {
        update({ id: job.id, status: "stale" });
        clearInterval(timer);
        return;
      }
      const status = await progress(data.id, job.id).catch(() => undefined);
      if (stopped || !status) return;
      if (["completed", "failed"].includes(status)) {
        clearInterval(timer);
        router.refresh();
      } else update({ id: job.id, status });
    }, 1200);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [data.id, job, router]);
  const fixed = new Set(
    data.pairs
      .filter((m) => active(m) && m.status !== "suggested")
      .flatMap((m) => [m.a, m.b]),
  );
  const eligible = data.people.filter(
    (p) => !fixed.has(p.id) && !reason(p, settings),
  ).length;
  const review = data.people.filter(
    (p) => p.state === "active" && reason(p, settings),
  ).length;
  const save: Save = (op, input) =>
    start(async () => {
      try {
        const options = input as { mode?: string; auto?: boolean };
        if (op === "generate" || options.auto) {
          const replacing =
            options.mode !== "unmatched" &&
            data.pairs.some((m) => m.status === "suggested");
          if (
            !confirm(
              (options.auto ? "Import selected rows and " : "") +
                "Find matches at " +
                settings.threshold +
                "% or higher? " +
                (settings.high
                  ? "Prioritise excellent pairs."
                  : settings.count
                    ? "Prioritise the most acceptable pairs, then compatibility."
                    : "Prioritise total compatibility.") +
                (replacing ? " Replace all unlocked suggestions." : "") +
                " Approved and locked pairs stay.",
            )
          )
            return;
          input = { ...options, settings, replace: replacing };
        }
        const result = await mutate(data.id, data.revision, op, input);
        tell(result);
        if (result.startsWith("Saved") && op === "import")
          show(result.endsWith("Started") ? "Match Studio" : "Imported");
      } catch {
        tell("Couldn’t save. Refresh and try again with a smaller batch.");
      }
      window.scrollTo(0, 0);
    });
  return (
    <main className="home desk">
      <header>
        <Link className="textlink" href="/dashboard">
          ← Home · Switch round
        </Link>
        <h1>{data.name}</h1>
        {data.status === "archived" && (
          <p>Restore this round in Love Rounds to make changes.</p>
        )}
      </header>
      <div className="actions">
        {tabs.map((t) => (
          <button
            className={"btn " + (t === section ? "pink" : "")}
            key={t}
            onClick={() => {
              show(t);
              tell("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {job && (
        <p role="status" className="blank">
          {labels[live.id === job.id ? live.status : job.status]} · You can
          leave this page.
        </p>
      )}
      {!job && data.runs?.[0]?.status === "failed" && (
        <p className="blank">
          Matching stopped. Check your round and try again. Previous results are
          safe.
        </p>
      )}
      {(busy || message) && (
        <p className="blank" role="status">
          {busy
            ? "Saving…"
            : message.replace(
                /( · )?Started$/,
                job ? "" : " Check run history for results.",
              )}
        </p>
      )}
      <fieldset
        disabled={
          busy ||
          (!!job && !(live.id === job.id && live.status === "stale")) ||
          data.status === "archived"
        }
        key={data.revision}
      >
        {section === "Age verification" ? (
          <AgeQueue data={data} save={save} settings={settings} />
        ) : section === "Eligibility" ? (
          <Eligibility data={data} save={save} settings={settings} />
        ) : section === "Love Letters" ? (
          <Letters settings={settings} data={data} />
        ) : section === "Imported" ? (
          <section className="panel block">
            <h2>Import complete ♡</h2>
            <p>
              Round totals · {eligible} eligible · {review} need review ·{" "}
              {data.pairs.filter(active).length * 2} already matched
            </p>
            <div className="actions">
              <button
                className="btn pink"
                disabled={eligible < 2}
                onClick={() => {
                  show("Match Studio");
                  save("generate", { mode: "all" });
                }}
              >
                Find Matches Automatically ♡
              </button>
              <button className="btn" onClick={() => show(tabs[0])}>
                View Respondents
              </button>
              <button className="btn" onClick={() => show("Age verification")}>
                Verify current ages
              </button>
              <button className="btn" onClick={() => show("Eligibility")}>
                Review Import Issues
              </button>
            </div>
          </section>
        ) : section === tabs[0] ? (
          <People settings={settings} data={data} save={save} />
        ) : section === "Import" ? (
          <>
            <Importer
              layouts={data.layouts}
              busy={busy}
              preview={(rows) => preview(rows, data.people)}
              save={(headers, mapping, rows, mode, skip, options) =>
                save("import", {
                  ...options,
                  settings,
                  replace: false,
                  headers,
                  mapping,
                  rows: rows.filter((_, i) => !skip.includes(i)),
                  mode,
                })
              }
            />
            <details className="panel block">
              <summary>Import history</summary>
              {data.batches.map((b, i) => (
                <p key={i}>
                  {new Date(b.date).toLocaleDateString("en-GB")} ·{" "}
                  {b.counts.added} added · {b.counts.updated} updated ·{" "}
                  {b.counts.skipped} skipped
                </p>
              ))}
            </details>
          </>
        ) : (
          <Matches
            data={data}
            save={save}
            settings={settings}
            set={set}
            preset={preset}
            name={name}
            configure={section === "Settings"}
          />
        )}
      </fieldset>
    </main>
  );
}
