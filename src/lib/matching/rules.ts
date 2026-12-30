import { ageFacts, ageConflict } from "./age";
import { z } from "zod";
import {
  normalize,
  clean,
  any,
  unknown,
  type Person,
} from "../imports/normalize";
export const criteria = [
  ["Gender", "genderPref", "gender", 0],
  ["Verified current age", "ageRange", "age2027", 0],
  ["Sexuality", "sexualityPref", "sexuality", 2],
  ["Smoking", "smokingPref", "smoking", 3],
  ["Alcohol", "alcoholPref", "alcohol", 3],
  ["Religion", "religionPref", "religion", 4],
  ["Openness", "opennessPref", "openness", 3],
  ["Personality", "personalityPref", "personality", 18],
  ["Relationship goals", "relationship_goal", "relationship_goal", 15],
  ["Green flags", "greenPref", "green", 15],
  ["Location and distance", "ldr", "location", 10],
  ["Partner type", "typePref", "identity", 5],
  ["Partner role", "preferred_partner_role", "role", 5],
  ["Hobbies", "hobbies", "hobbies", 4],
  ["Languages", "languages", "languages", 5],
  ["Music", "music", "music", 1.5],
  ["Fandoms", "fandoms", "fandoms", 1.5],
  ["Height", "heightRange", "height", 2],
  ["Love languages", "affection", "affection", 2],
  ["Ideal first date", "date", "date", 1],
] as const;
const current = z
  .object({
    caps: z
      .tuple([
        z.number().int().min(18).max(20),
        z.number().int().min(18).max(22),
        z.number().int().min(18).max(24),
      ])
      .default([20, 22, 24]),
    threshold: z.number().min(1).max(100),
    count: z.boolean(),
    high: z.boolean().default(false),
    adaptive: z.boolean().default(true),
    fallback: z.boolean().default(true),
    trigger: z.number().int().min(0).max(10000).default(5),
    limit: z.number().int().min(1).max(10000).default(5),
    preferred: z.number().min(1).max(100).default(90),
    strong: z.number().min(1).max(100).default(80),
    tier: z.boolean().default(false),
    tierTrigger: z.number().int().min(1).max(10000).default(15),
    tierScore: z.number().min(1).max(100).default(95),
    rules: z
      .array(
        z.object({
          mode: z.enum(["Required", "Preferred", "Ignored"]),
          weight: z.number().min(0).max(100),
        }),
      )
      .length(criteria.length),
    blocks: z.array(z.tuple([z.uuid(), z.uuid()])).max(500),
  })
  .refine(
    (s) =>
      s.preferred >= s.threshold &&
      s.strong <= s.preferred &&
      (!s.tier || (s.tierTrigger > s.trigger && s.tierScore >= s.preferred)),
  )
  .refine((s) => s.rules.some((r) => r.mode !== "Ignored" && r.weight > 0));
export type Settings = z.infer<typeof current>;
export const defaults: Settings = {
  caps: [20, 22, 24],
  threshold: 75,
  high: false,
  preferred: 90,
  strong: 80,
  trigger: 5,
  limit: 5,
  adaptive: true,
  fallback: true,
  tier: false,
  tierTrigger: 15,
  tierScore: 95,
  count: true,
  blocks: [],
  rules: criteria.map(([, , , weight]) => ({
    mode: !weight ? "Required" : "Preferred",
    weight,
  })),
};
// Preserve rule positions from previously saved 18-criterion presets.
export const schema = z
  .preprocess((input) => {
    if (
      input &&
      typeof input === "object" &&
      "rules" in input &&
      Array.isArray(input.rules) &&
      input.rules.length >= 18
    )
      return {
        ...input,
        ...(!("preferred" in input) && "threshold" in input
          ? { preferred: Math.max(90, Number(input.threshold)) }
          : {}),
        rules: [
          ...input.rules,
          ...defaults.rules
            .slice(input.rules.length)
            .map((r) => ({ ...r, mode: "Ignored" })),
        ],
      };
    return input;
  }, current)
  .transform((s) => ({
    ...s,
    rules: s.rules.map((r, i) =>
      i === 1 ? { ...r, mode: "Required" as const } : r,
    ),
  }));
export function prepare(p: Person) {
  const { raw, place, norm } = normalize(p.raw);
  const facts = ageFacts(p);
  norm.ageRange = facts.range;
  const sets: Record<string, string[]> = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [
      k,
      norm.selections[k] ?? (unknown(v) ? [] : [clean(v)]),
    ]),
  );
  const unrestricted = new Set(Object.keys(raw).filter((k) => any(raw[k])));
  const long = new Set(
    Object.keys(sets).filter((k) =>
      sets[k].some((s) => s.split(" ").length > 3),
    ),
  );
  return {
    id: p.id,
    raw,
    place: unknown(place) ? "" : place,
    norm,
    age: facts.age,
    facts,
    sets,
    unrestricted,
    long,
  };
}
export type Prepared = ReturnType<typeof prepare>;
export function value(a: Prepared, b: Prepared, i: number): number | null {
  const [, pref, attr] = criteria[i];
  const wanted = a.sets[pref]?.[0],
    actual = b.sets[attr]?.[0];
  if (pref === "ldr") {
    if (!a.place || !b.place) return null;
    if (a.place === b.place) return 1;
    if (a.unrestricted.has(pref) || /^(yes|ya)$/.test(wanted)) return 1;
    return /^(no|tidak)$/.test(wanted) ? 0 : null;
  }
  if (!wanted) return null;
  if (a.unrestricted.has(pref)) return 1;
  if (!actual && pref !== "ageRange") return null;
  if (pref === "ageRange" || pref === "heightRange") {
    const range = a.norm[pref];
    const bounds =
      pref === "ageRange"
        ? b.age
          ? [b.age, b.age]
          : null
        : b.norm.heightBounds;
    if (!range || !bounds) return null;
    if (bounds[0] >= range[0] && bounds[1] <= range[1]) return 1;
    if (bounds[1] < range[0] || bounds[0] > range[1]) return 0;
    return null;
  }
  if (pref === "relationship_goal" && b.unrestricted.has(attr)) return 1;
  const left = a.sets[pref],
    right = b.sets[attr];
  if (!left?.length || !right?.length) return null;
  if (["smokingPref", "alcoholPref"].includes(pref)) {
    const x = wanted,
      y = actual;
    if (!["yes", "no"].includes(y) || !["yes", "no"].includes(x)) return null;
    return Number(x === "yes" || y === "no");
  }
  if (pref === "date") return wanted === actual ? 1 : null;
  let shared = 0;
  for (const v of left) if (right.includes(v)) shared++;
  if (["greenPref", "personalityPref"].includes(pref)) {
    // Exact supplied tags are tentative evidence, never infer prose meaning.
    if (a.long.has(pref) || b.long.has(attr)) return null;
    return shared ? shared / left.length : null;
  }
  if (["hobbies", "music", "fandoms", "languages", "affection"].includes(pref))
    return shared / left.length;
  return Number(shared > 0);
}
export function hard(a: Prepared, b: Prepared, settings: Settings) {
  const issue = ageConflict(a.facts, b.facts, settings.caps);
  if (issue) return issue;
  if (
    settings.blocks.some(
      ([x, y]) => (x === a.id && y === b.id) || (y === a.id && x === b.id),
    )
  )
    return "Confirmed dealbreaker";
  for (const x of [a, b]) {
    const y = x === a ? b : a;
    if (
      x.sets.redPref?.some(
        (t) =>
          !any(t) && !/^(none|nil|tiada)$/.test(t) && y.sets.red?.includes(t),
      )
    )
      return "Explicit dealbreaker";
    // A direct refusal survives all presets, including manual pairing.
    for (const key of ["smokingPref", "alcoholPref", "ldr"]) {
      if (!/^(no|tidak)$/.test(x.sets[key]?.[0])) continue;
      if (
        key === "ldr"
          ? !x.place || !y.place || x.place !== y.place
          : !/^(no|tidak)$/.test(y.sets[key.slice(0, -4)]?.[0])
      )
        return "Explicit lifestyle restriction";
    }
  }
  for (let i = 0; i < criteria.length; i++) {
    if (i === 1 || settings.rules[i].mode !== "Required") continue;
    const ab = value(a, b, i),
      ba = value(b, a, i);
    if (ab !== 1 || ba !== 1)
      return (
        criteria[i][0] +
        (ab === null || ba === null
          ? " needs review"
          : " does not align both ways")
      );
  }
  return "";
}
