import { ageStatus } from "./age";
import { normalize, usable, type Person } from "../imports/normalize";
import { criteria, defaults, type Settings } from "./rules";
import { any, unknown } from "../imports/normalize";
export function mandatory(raw: Person["raw"], s: Settings) {
  const { age, norm } = normalize(raw);
  if (!usable(raw.handle)) return "Check username";
  if (!age || age < 18) return "Check age";
  for (let i = 0; i < s.rules.length; i++) {
    if (s.rules[i].mode !== "Required") continue;
    const [label, pref, attr] = criteria[i];
    if (unknown(raw[pref]) || unknown(raw[attr]))
      return label + " needs review";
    if (
      (pref === "ageRange" || pref === "heightRange") &&
      !any(raw[pref]) &&
      !norm[pref]
    )
      return label + " range needs review";
    if (attr === "height" && !norm.heightBounds) return "Check height units";
  }
  return "";
}
export function reason(p: Person, s: Settings = defaults) {
  if (p.state !== "active") return p.state;
  const issue = ageStatus(p);
  if (issue) return issue;
  if (!p.consent) return "Participation consent needed";
  if (!p.reviewed) return "Review answers";
  return mandatory(p.raw, s);
}
export function importRow(
  raw: Person["raw"],
  adult: boolean,
  consent: boolean,
  s: Settings,
  currentAge: number | null = null,
) {
  return {
    ...normalize(raw),
    currentAge,
    adult: adult && currentAge !== null && currentAge >= 18,
    consent,
    reviewed: !mandatory(raw, s),
  };
}
