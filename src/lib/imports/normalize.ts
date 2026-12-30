import { choices } from "./fields";
export type Raw = Record<string, string>;
export const clean = (s = "") =>
  s
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ");
export const handle = (s = "") => s.trim().toLowerCase().replace(/^@/, "");
export const usable = (s = "") => /^[a-z0-9_]{1,15}$/.test(handle(s));
export const any = (s: string) =>
  /^(no preference|any|anyone|doesn't matter|i'm open to anything|tiada pilihan)$/i.test(
    clean(s).replace(/[.!]$/, ""),
  );
export const unknown = (s = "") =>
  !clean(s) || /^(prefer not to say|unknown|n\/a|unsure|-)$/i.test(clean(s));
export const tokens = (s = "") => [
  ...new Set(
    s
      .split(/[,;|\n]/)
      .map((x) => clean(x))
      .filter((x) => !unknown(x)),
  ),
];
const multi = new Set(
  "languages genderPref sexualityPref pronouns personality personalityPref affection green greenPref red redPref typePref hobbies music fandoms".split(
    " ",
  ),
);
export function selections(raw: Raw) {
  return Object.fromEntries(
    Object.entries(raw)
      .filter(([k]) => multi.has(k))
      .map(([k, v]) => [k, tokens(v)]),
  );
}
export function preferredAge(s: string, age: number | null) {
  const text = clean(s).replace(/[.!]$/, "");
  if (text === "same age") return age ? [age, age] : null;
  const m = text.match(
    /^(?:within (\d{1,2}) years? of my age|(?:someone who is )?not more than (\d{1,2}) years? older or younger)$/,
  );
  if (!m) return range(text);
  const offset = Number(m[1] ?? m[2]);
  return age ? [Math.max(1, age - offset), Math.min(120, age + offset)] : null;
}
export function height(s: string) {
  const v = clean(s);
  const m = v.match(/^(\d+(?:\.\d+)?)\s*(cm|m|in|inches)$/);
  const f = v.match(/^(\d)\s*(?:ft|')\s*(\d{1,2})?\s*(?:"|in|”)?$/);
  const n = m
    ? +m[1] * (m[2] === "m" ? 100 : m[2] === "cm" ? 1 : 2.54)
    : f && +(f[2] || 0) < 12
      ? (+f[1] * 12 + +(f[2] || 0)) * 2.54
      : 0;
  return n >= 40 && n <= 270 ? Math.round(n) : null;
}
export function range(s: string, tall = false) {
  const parts = clean(s)
    .replace(/[.!]$/, "")
    .split(/\s*(?:-|–|—|\bto\b)\s*/);
  if (parts.length > 2) return null;
  const unit = parts[1]?.match(/(cm|inches|in|m)$/)?.[1];
  const numbers = parts.map((x, i) =>
    tall
      ? height(x + (unit && !i && /^\d+(\.\d+)?$/.test(x) ? unit : ""))
      : /^\d{1,3}$/.test(x) && +x >= 1 && +x <= 120
        ? +x
        : null,
  );
  const [a, b = a] = numbers;
  return a && b && a <= b ? [a, b] : null;
}
const places: Raw = {
  kl: "kuala lumpur",
  "wp kuala lumpur": "kuala lumpur",
  penang: "pulau pinang",
  malacca: "melaka",
  johore: "johor",
  "n sembilan": "negeri sembilan",
};
export function normalize(r: Raw) {
  const place = clean(r.location).replace(/\./g, "");
  const age =
    /^\d{1,3}$/.test(clean(r.age2027)) && +r.age2027 > 0 && +r.age2027 <= 120
      ? +r.age2027
      : null;
  const norm = {
    height: height(r.height),
    heightBounds: range(r.height, true),
    ageRange: preferredAge(r.ageRange, age),
    heightRange: range(r.heightRange, true),
    selections: selections(r),
    hobbies: tokens(r.hobbies),
    languages: tokens(r.languages),
  };
  return {
    raw: r,
    age,
    place: Object.hasOwn(places, place) ? places[place] : place,
    norm,
  };
}
export function issues(r: Raw) {
  const { age, norm } = normalize(r);
  const list: string[] = [];
  if (!usable(r.handle))
    list.push(handle(r.handle) ? "Invalid username" : "Missing username");
  if (!age || age < 18) list.push("Invalid or underage 2027 age");
  if (!r.nickname?.trim()) list.push("Missing nickname");
  if (r.height && !norm.heightBounds) list.push("Check height and units");
  for (const k of ["ageRange", "heightRange"] as const)
    if (!unknown(r[k]) && !any(r[k]) && !norm[k])
      list.push(
        k === "ageRange" ? "Invalid age range" : "Invalid height range",
      );
  for (const [key, values] of Object.entries(choices))
    if (r[key] && !values.some((x) => clean(x) === clean(r[key])))
      list.push(
        "Unrecognised " +
          (key === "relationship_goal" ? "goal" : "partner role"),
      );
  if (unknown(r.genderPref) || unknown(r.ageRange))
    list.push("Missing preferences");
  return list;
}
export type Person = {
  currentAge?: number | null;
  referenceYear?: number;
  why?: string | null;
  id: string;
  raw: Raw;
  original: Raw;
  adult: boolean;
  consent: boolean;
  reviewed: boolean;
  state: string;
  created_at: string;
};
export function preview(rows: Raw[], people: Person[]) {
  const key = (raw: Raw) =>
    JSON.stringify(Object.entries(raw).sort(([a], [b]) => a.localeCompare(b)));
  const previous = new Set(
    people.filter((p) => !handle(p.raw.handle)).map((p) => key(p.original)),
  );
  const known = new Set(people.map((p) => handle(p.raw.handle)));
  const seen = new Set<string>();
  return rows.map((r) => {
    const h = handle(r.handle);
    const list = issues(r);
    if (h && seen.has(h)) list.push("Duplicate username");
    if (h ? known.has(h) : previous.has(key(r)))
      list.push("Previously imported");
    seen.add(h);
    return list;
  });
}
