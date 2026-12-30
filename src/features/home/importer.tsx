"use client";
import { useState } from "react";
import { check, parse, type Sheet } from "@/lib/imports/parse";
import { saveLayout } from "@/app/rounds/actions";
import {
  detect,
  sameDirection,
  validMapping,
  builtin,
  type Layout,
} from "@/lib/imports/headers";
import { keys, labels, mapRow } from "@/lib/imports/fields";
type Raw = Record<string, string>;
export function Importer({
  layouts,
  preview,
  save,
  busy,
}: {
  preview: (rows: Raw[]) => string[][];
  save: (
    headers: string[],
    mapping: string[],
    rows: string[][],
    mode: string,
    skip: number[],
    options: {
      ages: (number | null)[];
      adult: boolean;
      consent: boolean;
      auto: boolean;
    },
  ) => void;
  busy: boolean;
  layouts?: Layout[];
}) {
  const [ages, record] = useState<Record<number, string>>({});
  const [adult, verify] = useState(false),
    [consent, allow] = useState(false);
  const [detection, identify] = useState<ReturnType<typeof detect>>();
  const [saving, pending] = useState(false),
    [notice, notify] = useState("");
  const [sheets, set] = useState<Sheet[]>([]),
    [sheet, choose] = useState(0),
    [mapping, map] = useState<string[]>([]),
    [error, warn] = useState(""),
    [step, go] = useState(1),
    [mode, policy] = useState("skip"),
    [skip, exclude] = useState<number[]>([]),
    [progress, report] = useState(0);
  const [headers = [], ...rows] = sheets[sheet]?.data ?? [];
  function select(list: Sheet[], i: number) {
    verify(false);
    allow(false);
    record({});
    choose(i);
    go(2);
    warn("");
    exclude([]);
    try {
      const [headings, ...records] = check(list[i].data);
      const result = detect(headings, records, layouts);
      identify(result);
      notify("");
      map(result.mapping.map((k, n) => (result.review.includes(n) ? "?" : k)));
    } catch {
      map([]);
      warn(
        "This sheet needs a header and 1–1,000 responses, up to 80 columns and 8,000 characters per cell. Choose another sheet or export a smaller file.",
      );
    }
  }
  async function load(file?: File) {
    if (!file) return;
    warn("");
    report(1);
    set([]);
    go(1);
    try {
      if (file.size > 2000000 || !/\.(csv|xlsx)$/i.test(file.name))
        throw Error();
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const r = new FileReader();
        r.onprogress = (e) => report(Math.round((90 * e.loaded) / file.size));
        r.onload = () => resolve(r.result as ArrayBuffer);
        r.onerror = reject;
        r.readAsArrayBuffer(file);
      });
      const list = await parse(file.name, buffer);
      if (!list.length) throw Error();
      set(list);
      select(list, 0);
    } catch {
      warn(
        "Couldn’t read that file. Try a values-only UTF-8 CSV or XLSX under 2 MB. Check quotes and remove formulas.",
      );
    } finally {
      report(0);
    }
  }
  const used = mapping.filter((k) => k && k !== "?");
  const issues =
    step >= 2 && !error
      ? preview(rows.map((r) => mapRow(headers, mapping, r)))
      : [];
  function column(k: string, i: number) {
    const twin = detection?.twins.includes(i);
    return (
      <label className="mapping" key={i}>
        <span>
          {i + 1}. {headers[i]}
          <small>{rows.find((r) => r[i])?.[i]?.slice(0, 100)}</small>
        </span>
        <select
          value={k}
          onChange={(e) => {
            notify("");
            map(mapping.map((v, j) => (i === j ? e.target.value : v)));
          }}
        >
          <option disabled value="?">
            Choose a field
          </option>
          {!twin && <option value="">Keep as extra</option>}
          {keys.map((id, j) =>
            !twin || j === 7 || j === 25 ? (
              <option
                key={id}
                value={id}
                disabled={!sameDirection(detection?.recognized[i] ?? "", id)}
              >
                {labels[j]}
              </option>
            ) : null,
          )}
        </select>
      </label>
    );
  }
  const ready = validMapping(headers, mapping);
  return (
    <section className="panel block">
      <h2>Import responses · {step} of 3</h2>
      {step === 1 && (
        <label
          className="blank drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!progress) load(e.dataTransfer.files[0]);
          }}
        >
          Drop your Google Sheets export here or browse files. CSV or XLSX, 2 MB
          maximum. Save older XLS files as XLSX first. Files are read on this
          device.
          <input
            type="file"
            disabled={!!progress}
            accept=".csv,.xlsx"
            onChange={(e) => {
              load(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {progress > 0 && <progress max={100} value={progress} />}
      {error && <p role="alert">{error}</p>}
      {step === 2 && (
        <>
          <label>
            Worksheet
            <select
              value={sheet}
              onChange={(e) => select(sheets, +e.target.value)}
            >
              {sheets.map((s, i) => (
                <option key={i} value={i}>
                  {s.sheet}
                </option>
              ))}
            </select>
          </label>
          {!error && detection && (
            <div key={sheet}>
              <div className="blank">
                <h2>
                  {ready
                    ? "Your lovely souls are ready to import! ♡"
                    : "A few columns need your help"}
                </h2>
                <p>{detection.name}</p>
                <p>
                  {headers.length} columns ·{" "}
                  {detection.mapping.filter(Boolean).length} automatically
                  mapped · {mapping.filter((k) => k === "?").length} requiring
                  review · {mapping.filter((k) => !k).length} extra
                </p>
                <p>
                  {rows.length} responses ·{" "}
                  {issues.filter((x) => x.length).length} rows with validation
                  issues
                </p>
              </div>
              {detection.review.length > 0 && (
                <>
                  <p>
                    Check these questions against the sample answers. Choose a
                    matching field or explicitly keep an unfamiliar question as
                    extra.
                  </p>
                  {detection.review.map((i) => column(mapping[i], i))}
                </>
              )}
              {new Set(used).size !== used.length && (
                <p role="alert">Choose each field only once.</p>
              )}
              <details>
                <summary>Review column mapping</summary>
                {mapping.map((k, i) =>
                  detection.review.includes(i) ? null : column(k, i),
                )}
              </details>
              {layouts && (
                <details>
                  <summary>Save a shared mapping preset</summary>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget);
                      const name = String(form.get("name")).trim(),
                        version = String(form.get("version")).trim();
                      if (
                        layouts.some(
                          (l) => l.name === name && l.version === version,
                        ) &&
                        !confirm(
                          "Update this shared mapping for both matchmakers?",
                        )
                      )
                        return;
                      pending(true);
                      try {
                        const ok = await saveLayout({
                          name,
                          version,
                          is_default: form.has("preferred"),
                          headers,
                          mapping,
                        });
                        notify(
                          ok
                            ? "Mapping saved for future imports."
                            : "Couldn’t save the mapping. Check the name, version and fields.",
                        );
                      } catch {
                        notify("Couldn’t save the mapping. Please try again.");
                      } finally {
                        pending(false);
                      }
                    }}
                  >
                    <label>
                      Preset name
                      <input
                        name="name"
                        defaultValue={detection.saved?.name ?? builtin}
                        required
                        maxLength={80}
                      />
                    </label>
                    <label>
                      Questionnaire version
                      <input
                        name="version"
                        defaultValue={detection.saved?.version ?? "1"}
                        required
                        maxLength={40}
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="preferred"
                        defaultChecked={detection.saved?.is_default ?? true}
                      />{" "}
                      Make this the default for matching spreadsheets
                    </label>
                    <button className="btn" disabled={!ready || saving}>
                      Save mapping
                    </button>
                    <p role="status">{notice}</p>
                  </form>
                </details>
              )}
              <button
                className="btn pink"
                disabled={!ready || saving}
                onClick={() => go(3)}
              >
                Continue to preview
              </button>
            </div>
          )}
        </>
      )}
      {step === 3 && (
        <>
          <p>
            {rows.length} responses · {issues.filter((x) => !x.length).length}{" "}
            clear on form checks · {issues.filter((x) => x.length).length} need
            attention
          </p>
          <label>
            {rows.length} require adult and participation confirmation before
            matching. {rows.length - skip.length} selected. Existing usernames
            <select value={mode} onChange={(e) => policy(e.target.value)}>
              <option value="skip">Skip duplicates</option>
              <option value="update">
                Update existing answers and reset checks
              </option>
              <option value="review">Review manually before importing</option>
            </select>
          </label>
          <p>
            For repeats within this file, only the first included row is used.
            Uncheck a row to leave it out. Missing handles stay in review.
            Updates never replace paired respondents.
          </p>
          <div className="scroll">
            {issues.map((list, i) => (
              <details key={i}>
                <summary>
                  {i + 2}. {rows[i][mapping.indexOf("nickname")]} ·{" "}
                  {list.join(" · ") || "Clear"}
                </summary>
                <label>
                  <input
                    type="checkbox"
                    checked={!skip.includes(i)}
                    onChange={(e) => {
                      verify(false);
                      allow(false);
                      exclude(
                        e.target.checked
                          ? skip.filter((x) => x !== i)
                          : [...skip, i],
                      );
                    }}
                  />{" "}
                  Include this row
                </label>
                <label>
                  Verified current age (optional)
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={ages[i] ?? ""}
                    onChange={(e) => {
                      record({ ...ages, [i]: e.target.value });
                      verify(false);
                    }}
                  />
                </label>
                {headers.map((h, j) => (
                  <p key={j}>
                    {h} — {rows[i][j]}
                  </p>
                ))}
              </details>
            ))}
          </div>
          <p>
            Leave unchecked unless verified separately for every included
            person. Age in 2027 cannot confirm adulthood today. You can confirm
            current ages later in Age verification.
          </p>
          <label>
            <input
              type="checkbox"
              checked={adult}
              onChange={(e) => verify(e.target.checked)}
            />
            I checked each entered current age independently. Blank ages stay in
            Age verification.
          </label>
          <label>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => allow(e.target.checked)}
            />
            Everyone included has agreed to participate.
          </label>
          <div className="actions">
            {[true, false].map((auto) => (
              <button
                key={String(auto)}
                className={auto ? "btn pink" : "btn"}
                disabled={busy || skip.length === rows.length}
                onClick={() => {
                  if (
                    auto ||
                    confirm(
                      "Import the included responses using this duplicate policy?",
                    )
                  )
                    save(headers, mapping, rows, mode, skip, {
                      ages: rows.flatMap((_, i) =>
                        skip.includes(i)
                          ? []
                          : [ages[i] ? Number(ages[i]) : null],
                      ),
                      adult,
                      consent,
                      auto,
                    });
                }}
              >
                {auto ? "Import and Find Matches" : "Confirm import"}
              </button>
            ))}
          </div>
        </>
      )}
      {step > 1 && (
        <button
          className="textlink"
          disabled={busy}
          onClick={() => {
            verify(false);
            allow(false);
            record({});
            go(step - 1);
            warn("");
          }}
        >
          Back
        </button>
      )}
    </section>
  );
}
