import {
  ageStatus,
  ageFacts,
  ageConflict,
  permitted,
} from "@/lib/matching/age";
import { useState } from "react";
import type { Snapshot, Save } from "@/lib/studio";
import { mandatory, reason } from "@/lib/matching/eligibility";
import type { Settings } from "@/lib/matching/rules";
export function Eligibility({
  data,
  save,
  settings,
}: {
  data: Snapshot;
  save: Save;
  settings: Settings;
}) {
  const [ids, set] = useState<string[]>([]),
    [consent, allow] = useState(false);
  const waiting = data.people.filter(
    (p) => p.state === "active" && reason(p, settings),
  );
  function pick(next: string[]) {
    set(next);

    allow(false);
  }
  return (
    <section className="panel block">
      <h2>Eligibility · {waiting.length} waiting</h2>
      {!waiting.length ? (
        <p>All active responses are clear ♡</p>
      ) : (
        <>
          <p>
            Edit missing answers in Lovely Souls. Select only people whose
            confirmations you have checked. Saving also rechecks the required
            answers.
          </p>
          <div className="actions">
            <button
              className="btn"
              onClick={() =>
                pick(
                  waiting
                    .filter((p) => !mandatory(p.raw, settings))
                    .map((p) => p.id),
                )
              }
            >
              Select all with complete answers
            </button>
            <button className="textlink" onClick={() => pick([])}>
              Clear
            </button>
          </div>
          <div style={{ maxHeight: 360, overflow: "auto" }}>
            {waiting.map((p) => (
              <label key={p.id}>
                <input
                  type="checkbox"
                  checked={ids.includes(p.id)}
                  onChange={(e) =>
                    pick(
                      e.target.checked
                        ? [...ids, p.id]
                        : ids.filter((i) => i !== p.id),
                    )
                  }
                />
                {p.raw.nickname} {p.raw.handle} ·{" "}
                {[
                  ageStatus(p),
                  !p.consent && "Consent",
                  mandatory(p.raw, settings),
                ]
                  .filter(Boolean)
                  .join(" · ") || "Recheck answers"}
              </label>
            ))}
          </div>

          <label>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => allow(e.target.checked)}
            />
            Everyone selected has agreed to participate.
          </label>
          <button
            className="btn pink"
            disabled={!ids.length}
            onClick={() => {
              if (
                confirm(
                  "Record checked confirmations and recheck " +
                    ids.length +
                    " responses?",
                )
              )
                save("confirmations", { ids, adult: false, consent, settings });
            }}
          >
            Save and recheck {ids.length}
          </button>
        </>
      )}
    </section>
  );
}
export function Letters({
  data,
  settings,
}: {
  data: Snapshot;
  settings: Settings;
}) {
  const [ready, set] = useState(false),
    [notice, tell] = useState("");
  const recipients = data.pairs
    .filter((m) => {
      const a = data.people.find((p) => p.id === m.a),
        b = data.people.find((p) => p.id === m.b);
      return (
        m.status === "approved" &&
        a &&
        b &&
        !ageConflict(ageFacts(a), ageFacts(b), settings.caps)
      );
    })
    .flatMap((m) => m.delivery ?? [])
    .filter(
      (c) =>
        c.delivery === "unsent" &&
        !["declined", "denied"].includes(c.permission),
    );
  return (
    <section className="panel block">
      <h2>Love Letters ♡</h2>
      <p>
        {recipients.length} invitation drafts available. Ask for permission
        before introducing anyone. Copying a message never sends it or changes
        delivery status.
      </p>
      {!recipients.length ? (
        <p>Approve a suggestion to prepare invitations.</p>
      ) : (
        <button className="btn pink" onClick={() => set(true)}>
          Prepare all invitations
        </button>
      )}
      <p role="status">{notice}</p>
      {ready &&
        recipients.map((c) => {
          const raw = data.people.find((p) => p.id === c.person)?.raw;
          if (!raw) return null;
          const message =
            "Hi " +
            (raw.nickname || "there") +
            "! ♡ Aika here from curatedheart. I’ve found a potential match for you. Would you like an introduction and may I share your handle with them?";
          return (
            <article className="blank" key={c.person}>
              <b>{raw.handle}</b>
              <p>
                Permission · {c.permission} | Delivery · {c.delivery}
              </p>
              <p>{message}</p>
              <button
                className="btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(message);
                    tell("Copied for " + raw.handle);
                  } catch {
                    tell("Select the message and copy it manually.");
                  }
                }}
              >
                Copy invitation
              </button>{" "}
              <a
                className="textlink"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://x.com/" +
                  encodeURIComponent(raw.handle.replace(/^@/, ""))
                }
              >
                Open X
              </a>
            </article>
          );
        })}
    </section>
  );
}

export function AgeQueue({
  data,
  save,
  settings,
}: {
  data: Snapshot;
  save: Save;
  settings: Settings;
}) {
  const [all, toggle] = useState(false);
  const [ages, enter] = useState<Record<string, string>>({});
  const people = data.people.filter(
    (p) => p.state === "active" && (all || ageStatus(p)),
  );
  const changes = Object.entries(ages).map(([id, v]) => ({
    id,
    currentAge: v ? Number(v) : null,
  }));
  return (
    <section className="panel block">
      <h2>Age verification ♡</h2>
      <p>
        Enter current ages only after checking them independently. Leave unknown
        ages blank. Never enter a birthday or upload identification. Edit
        ambiguous preferences in Lovely Souls.
      </p>
      <label>
        <input
          type="checkbox"
          checked={all}
          onChange={(e) => toggle(e.target.checked)}
        />
        Include confirmed adults
      </label>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (
            confirm(
              "Save " +
                changes.length +
                " age checks? Confirm that every entered current age was verified independently. Clearing a saved age withdraws confirmation. Affected pairings may end.",
            )
          )
            save("verifyAges", { people: changes });
        }}
      >
        <div className="scroll">
          {people.map((p) => {
            const permittedAges = permitted(p, settings.caps);
            return (
              <div key={p.id} className="blank">
                <b>
                  {p.raw.nickname} · {p.raw.handle}
                </b>
                <p>
                  {ageStatus(p) || "Adult eligibility confirmed"} · Reported for{" "}
                  {p.referenceYear ?? 2027} · {p.raw.age2027 || "Unknown"}
                </p>
                {!ageStatus(p) && (
                  <p>
                    {permittedAges.length
                      ? "Permitted partner ages · " +
                        permittedAges
                          .filter((n, i, a) => !i || n !== a[i - 1] + 1)
                          .map((n) => {
                            let end = n;
                            while (permittedAges.includes(end + 1)) end++;
                            return n === end ? String(n) : n + "–" + end;
                          })
                          .join(", ")
                      : "No permitted ages remain within their preference."}
                  </p>
                )}
                <label>
                  Verified current age
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={
                      ages[p.id] ??
                      (p.adult || (p.currentAge && p.currentAge < 18)
                        ? (p.currentAge ?? "")
                        : "")
                    }
                    onChange={(e) => enter({ ...ages, [p.id]: e.target.value })}
                  />
                </label>
              </div>
            );
          })}
        </div>
        {!people.length && <p>No ages waiting for review ♡</p>}
        <button className="btn pink" disabled={!changes.length}>
          Save {changes.length} age checks
        </button>
      </form>
    </section>
  );
}
