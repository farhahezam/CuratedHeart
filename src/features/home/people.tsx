import { useState } from "react";
import { keys, labels } from "@/lib/imports/fields";
import {
  issues,
  normalize,
  handle,
  type Person,
} from "@/lib/imports/normalize";
import { ageStatus } from "@/lib/matching/age";
import { reason, mandatory } from "@/lib/matching/eligibility";
import type { Settings } from "@/lib/matching/rules";
import { active, type Snapshot, type Save } from "@/lib/studio";
const groups: Record<string, number[]> = {
  "About me": [0, 1, 2, 3, 4, 5, 6, 7, 8],
  Identity: [9, 10, 11, 12, 17, 38],
  Lifestyle: [13, 14, 15, 16],
  Personality: [18, 19, 20],
  "Partner preferences": [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 39],
  Interests: [33, 34, 35, 36],
  "Additional notes": [37],
};
export function Profile({
  p,
  save,
  close,
}: {
  p: Person;
  save: Save;
  close: () => void;
}) {
  const [raw, set] = useState(p.raw);
  const problems = issues(raw);
  const changed = raw !== p.raw;
  return (
    <section className="panel block">
      <button className="textlink" onClick={close}>
        ← All respondents
      </button>
      <h2>
        {p.raw.nickname || "Unnamed"} · {p.state}
      </h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (confirm("Save these answers and checks?"))
            save("edit", {
              id: p.id,
              raw,
              currentAge: f.get("currentAge")
                ? Number(f.get("currentAge"))
                : null,
              adult: f.has("adult"),
              consent: f.has("consent"),
              reviewed: f.has("reviewed"),
            });
        }}
      >
        {Object.entries(groups).map(([group, indexes]) => (
          <details key={group}>
            <summary>{group}</summary>
            {indexes.map((i) => (
              <label key={i}>
                {labels[i]}
                <textarea
                  value={raw[keys[i]] ?? ""}
                  maxLength={8000}
                  onChange={(e) => set({ ...raw, [keys[i]]: e.target.value })}
                />
              </label>
            ))}
          </details>
        ))}
        <details>
          <summary>Original answers and extra columns</summary>
          {Object.entries(p.original).map(([k, v]) => (
            <p key={k}>
              <b>{labels[keys.indexOf(k)] || k.replace(/^extra_\d+_/, "")}</b> ·{" "}
              {v}
            </p>
          ))}
        </details>
        <p>
          {ageStatus(p) || "Adult eligibility confirmed"} · Reported for{" "}
          {p.referenceYear ?? 2027} · {p.raw.age2027}
        </p>
        <label>
          Verified current age
          <input
            type="number"
            name="currentAge"
            min={1}
            max={120}
            defaultValue={p.currentAge ?? ""}
          />
        </label>
        <p>{problems.join(" · ")}</p>
        {[
          ["adult", "I independently verified their current age."],
          ["consent", "They agreed to take part in this round."],
          [
            "reviewed",
            "Required answers are clear. Leave unchecked if anything needs review.",
          ],
        ].map(([k, label]) => (
          <label key={k + String(changed)}>
            <input
              name={k}
              type="checkbox"
              defaultChecked={!changed && !!p[k as keyof Person]}
            />{" "}
            {label}
          </label>
        ))}
        <button className="btn pink">Save review</button>
      </form>
      <div className="actions">
        {[
          ["archived", "Archive"],
          ["withdrawn", "Withdraw"],
          ["active", "Restore for review"],
          ["delete", "Delete permanently"],
        ]
          .filter(([op]) => op !== p.state)
          .map(([op, label]) => (
            <button
              className="btn"
              key={op}
              onClick={() => {
                if (
                  confirm(
                    label +
                      "? This ends active pairings. Deletion permanently removes answers and match history.",
                  )
                )
                  save(op, { id: p.id });
              }}
            >
              {label}
            </button>
          ))}
      </div>
    </section>
  );
}
export function People({
  data,
  save,
  settings,
}: {
  data: Snapshot;
  save: Save;
  settings: Settings;
}) {
  const [filters, set] = useState<Record<string, string>>({}),
    [page, jump] = useState(0),
    [selected, select] = useState("");
  const person = data.people.find((p) => p.id === selected);
  if (person)
    return <Profile p={person} save={save} close={() => select("")} />;
  function field(k: string, options?: string[]) {
    const props = {
      value: filters[k] || "",
      onChange: (
        e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>,
      ) => {
        set({ ...filters, [k]: e.target.value });
        jump(0);
      },
    };
    return (
      <label>
        {k}
        {options ? (
          <select {...props}>
            <option value="">{k === "Sort" ? "Name" : "All"}</option>
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input {...props} />
        )}
      </label>
    );
  }
  const all = data.people.map((p) => {
    const { place, age } = normalize(p.raw);
    const pair = data.pairs.find(
      (m) => active(m) && (m.a === p.id || m.b === p.id),
    );
    return {
      p,
      place,
      age,
      Status: pair?.status || "unmatched",
      Eligibility:
        p.state !== "active"
          ? p.state
          : !reason(p, settings)
            ? "eligible"
            : "pending",
      Validation:
        p.reviewed && !mandatory(p.raw, settings) ? "reviewed" : "needs review",
    };
  });
  const results = all
    .filter(
      (x) =>
        ["Eligibility", "Status", "Validation"].every(
          (k) => !filters[k] || x[k as keyof typeof x] === filters[k],
        ) &&
        (!filters.Location || x.place === filters.Location) &&
        (!filters.Age || x.age === +filters.Age) &&
        [x.p.raw.nickname, x.p.raw.handle].some((v) =>
          (v || "").toLowerCase().includes(handle(filters.Search)),
        ),
    )
    .sort((a, b) =>
      filters.Sort === "Age"
        ? (a.age || 0) - (b.age || 0)
        : (a.p.raw.nickname || "").localeCompare(b.p.raw.nickname || ""),
    );
  return (
    <section className="panel block">
      <h2>Lovely Souls · {results.length}</h2>
      <p>Search nickname or username. Ages refer to 2027.</p>
      <div className="filters">
        {field("Search")}
        {field("Location", [
          ...new Set(all.map((x) => x.place).filter(Boolean)),
        ])}
        {field("Age")}
        {field("Eligibility", ["eligible", "pending", "withdrawn", "archived"])}
        {field("Validation", ["reviewed", "needs review"])}
        {field("Status", ["unmatched", "suggested", "approved", "locked"])}
        {field("Sort", ["Age"])}
      </div>
      {results
        .slice(page * 20, page * 20 + 20)
        .map(({ p, place, age, Eligibility, Status }) => (
          <button key={p.id} className="pair" onClick={() => select(p.id)}>
            <strong>
              {p.raw.nickname || "Unnamed"} · {p.raw.handle || "No handle"}
            </strong>
            <span>
              {place} · {age || "?"} in 2027 ·{" "}
              {ageStatus(p) || "Adult eligibility confirmed"} · {Eligibility} ·{" "}
              {Status}
            </span>
          </button>
        ))}
      {!results.length && (
        <p className="blank">
          No one here yet. Try another filter or import responses.
        </p>
      )}
      <div className="actions">
        <button className="btn" disabled={!page} onClick={() => jump(page - 1)}>
          Previous
        </button>
        Page {page + 1}
        <button
          className="btn"
          disabled={(page + 1) * 20 >= results.length}
          onClick={() => jump(page + 1)}
        >
          Next
        </button>
      </div>
      <details>
        <summary>Retention and deletion</summary>
        <p>
          Set a review period in days from import. Nothing is deleted until you
          confirm cleanup.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save("retention", {
              days: Number(new FormData(e.currentTarget).get("days")) || null,
            });
          }}
        >
          <label>
            Days (blank to disable)
            <input
              type="number"
              min="1"
              max="3650"
              name="days"
              defaultValue={data.days ?? ""}
            />
          </label>
          <button className="btn">Save period</button>
        </form>
        {data.days && (
          <button
            className="textlink"
            onClick={() => {
              if (
                confirm(
                  "Permanently delete all responses older than " +
                    data.days +
                    " days and their matches?",
                )
              )
                save("purge", {});
            }}
          >
            Delete expired responses
          </button>
        )}
      </details>
    </section>
  );
}
