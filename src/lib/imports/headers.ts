import { keys, labels, choices } from "./fields";
export const builtin = "Malaysian Sapphic Matchmaking Form";
export const original = [
  "Timestamp",
  "What’s your name/nickname? (Please do not share your full name)",
  "What’s your Twitter user? (I can’t match you if you leave this blank and make sure I’m able to dm you or you can follow me!!!!!) eg: @username",
  "What’s your age in 2027?",
  "How tall are you?",
  "Where do you live? (Only mention general area or state eg: Town or Town, State) NO SHORTFORMS",
  "Are you okay with LDR (long distance relationship)?",
  "What are you looking for?",
  "What language(s) do you speak?",
  "What’s your sexuality?",
  "What's your pronouns? (Tick what applies)",
  "What do you identify as?",
  "What’s your role?",
  "What's your love language? (What you give to others)",
  "Do you drink alcohol?",
  "Do you smoke?",
  "Are you religious?",
  "Are you out or in the closet?",
  "What are YOUR green flags?",
  "What are YOUR red flags?",
  "How would you describe your personality? (Tick what applies)",
  "What’s your preferred age range? (eg. 21-25)",
  "What's your preferred height range?",
  "What’s your sexuality preference in a partner? (If you don’t have a preference please tick all)",
  "What’s your type? (If you don’t have a preference please tick all)",
  "What are you looking for?",
  "Are you okay with a partner who drinks?",
  "Are you okay with a partner who smokes?",
  "Do you want a partner who's religious?",
  "Do you want a partner who is out or closeted?",
  "What are your green flags in a partner?",
  "What are your red flags in a partner?",
  "What personalities are you into? (Tick what applies)",
  "What's your hobbies?",
  "What's your music taste?",
  "What fandoms are you in? (Shows, movies, books, celebrities etc)",
  "Describe your ideal first date",
  "Anything you wanna say to me?",
  "What's your gender?",
  "What's your preferred gender to date?",
];
export type Layout = {
  name: string;
  version: string;
  headers: string[];
  mapping: string[];
  occurrences: number[];
  is_default: boolean;
};

export function canonical(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['‘’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
function short(s: string) {
  return canonical(
    s
      .normalize("NFKC")
      .replace(/language\(s\)/gi, "languages")
      .replace(/\([^()]*\)/g, (note) =>
        /partner|prefer|to date/i.test(note) && !/tick all/i.test(note)
          ? note.slice(1, -1)
          : " ",
      )
      .replace(/(?:eg\s*:\s*@username|no shortforms)\s*[?*]*$/i, ""),
  );
}
const aliases: Record<string, string[]> = {
  handle: [
    "twitter handle",
    "Twitter",
    "X username",
    "What's your Twitter username?",
    "What is your Twitter user?",
  ],
  nickname: [
    "name",
    "nickname",
    "name/nickname",
    "What is your name or nickname?",
  ],
  age2027: ["your age in 2027", "How old are you in 2027?"],
  languages: ["what language do you speak"],
  ldr: ["Are you okay with long distance relationships?"],
  green: ["your green flags"],
  red: ["your red flags"],
  genderPref: ["preferred gender", "gender preference"],
  typePref: ["preferred type"],
  hobbies: ["what are your hobbies"],
  pronouns: ["what are your pronouns"],
};
const duplicate = short(original[7]);
const variants = new Map<string, string>();
for (const [i, k] of keys.entries()) {
  for (const h of [original[i], labels[i], ...(aliases[k] ?? [])]) {
    for (const variant of [canonical(h), short(h)])
      if (variant !== duplicate) variants.set(variant, k);
  }
}
// Only allow a small change in a single word. Direction cues and numbers must survive intact.
function similar(a: string, b: string) {
  const x = a.split(" "),
    y = b.split(" ");
  if (x.length !== y.length || a.length < 12) return false;
  let changes = 0;
  for (let i = 0; i < x.length; i++) {
    const u = x[i],
      v = y[i];
    if (u === v || (u === "whats" && v === "what")) continue;
    if (
      ++changes > 1 ||
      Math.min(u.length, v.length) < 4 ||
      Math.abs(u.length - v.length) > 1 ||
      /\d/.test(u + v)
    )
      return false;
    let j = 0;
    while (j < Math.min(u.length, v.length) && u[j] === v[j]) j++;
    if (
      u.slice(j + Number(u.length >= v.length)) !==
      v.slice(j + Number(v.length >= u.length))
    )
      return false;
  }
  return true;
}
function recognize(h: string) {
  const full = canonical(h),
    q = short(h);
  const exact = variants.get(full) ?? variants.get(q);
  if (exact) return exact;
  const candidates = new Set<string>();
  for (const [v, k] of variants) if (similar(q, v)) candidates.add(k);
  return candidates.size === 1 ? [...candidates][0] : "";
}
export function occurrences(headers: string[]) {
  const seen = new Map<string, number>();
  return headers.map((h) => {
    const key = canonical(h),
      n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return n;
  });
}
function evidence(rows: string[][], i: number) {
  const matches = new Set<string>();
  for (const row of rows) {
    const answer = canonical(row[i] ?? "");
    if (!answer) continue;
    for (const [k, values] of Object.entries(choices))
      if (values.some((x) => canonical(x) === answer)) matches.add(k);
  }
  return matches;
}
// A stored alias may resolve a new heading but cannot flip a known question's direction.
const partnerFields = new Set(
  keys.filter((key, i) => (i >= 21 && i <= 32) || key === "genderPref"),
);
export function sameDirection(detected: string, saved: string) {
  return !detected || partnerFields.has(detected) === partnerFields.has(saved);
}
export function detect(
  headers: string[],
  rows: string[][] = [],
  layouts: Layout[] = [],
) {
  const signature = headers.map(canonical);
  const counts = occurrences(headers);
  const twins = headers.flatMap((h, i) => (short(h) === duplicate ? [i] : []));
  const auto = headers.map((h, i) => (twins.includes(i) ? "" : recognize(h)));
  const known = new Set(auto.filter(Boolean)).size >= 12;
  // Match on headings, never on filenames. Prefer an exact layout, then a default among equally close matches.
  const candidates = layouts
    .map((l) => {
      const stored = l.headers.map(canonical);
      const indexes = signature.map((h, i) =>
        stored.findIndex((v, j) => v === h && l.occurrences[j] === counts[i]),
      );
      const hits = indexes.filter((j) => j >= 0).length;
      return {
        l,
        indexes,
        similarity: hits / Math.max(headers.length, stored.length),
        same:
          stored.length === headers.length && indexes.every((j, i) => i === j),
      };
    })
    .filter((x) => x.similarity >= 0.8)
    .sort(
      (a, b) =>
        b.similarity - a.similarity ||
        Number(b.same) - Number(a.same) ||
        Number(b.l.is_default) - Number(a.l.is_default),
    );
  const saved = candidates[0];
  const mapping = auto.slice(),
    review = new Set<number>();
  const extras = new Set<number>();
  for (let i = 0; i < headers.length; i++) {
    if (twins.includes(i)) continue;
    const j = saved?.indexes[i] ?? -1;
    if (saved && j >= 0) {
      const k = saved.l.mapping[j];
      if (k && keys.includes(k) && sameDirection(auto[i], k)) mapping[i] = k;
      else if (!k && !mapping[i]) extras.add(i);
    }
    if (!mapping[i] && !extras.has(i)) review.add(i);
  }
  for (const i of twins) {
    const answers = evidence(rows, i);
    const context = [7, 25].find(
      (n) => mapping[i - 1] === keys[n - 1] && mapping[i + 1] === keys[n + 1],
    );
    const stored = saved?.same ? saved.l.mapping[i] : undefined;
    if (answers.size === 1) mapping[i] = [...answers][0];
    else if (!answers.size) {
      if (stored && [keys[7], keys[25]].includes(stored)) mapping[i] = stored;
      else if (context) mapping[i] = keys[context];
      else if (
        known &&
        twins.length === 2 &&
        twins[0] === 7 &&
        twins[1] === 25 &&
        auto.every((k, n) => !k || keys[n] === k)
      )
        mapping[i] = keys[i];
    }
  }
  if (twins.length === 2) {
    const [missing, other] = twins
      .slice()
      .sort((a, b) => mapping[a].length - mapping[b].length);
    if (!mapping[missing] && mapping[other] && !evidence(rows, missing).size)
      mapping[missing] = mapping[other] === keys[7] ? keys[25] : keys[7];
  }
  const collisions = mapping.filter((k, i) => k && mapping.indexOf(k) !== i);
  mapping.forEach((key, i) => {
    if (collisions.includes(key) || (twins.includes(i) && !key)) {
      review.add(i);
      mapping[i] = "";
    }
  });
  return {
    mapping,
    recognized: auto,
    review: [...review],
    twins,
    name: saved
      ? saved.l.name + " · " + saved.l.version
      : known
        ? builtin
        : "Custom questionnaire",
    saved: saved?.l,
  };
}

export function validMapping(headers: string[], mapping: string[]) {
  const used = mapping.filter(Boolean);
  return (
    headers.length === mapping.length &&
    used.length > 0 &&
    new Set(used).size === used.length &&
    used.every((k) => keys.includes(k)) &&
    headers.every(
      (h, i) => !mapping[i] || sameDirection(recognize(h), mapping[i]),
    ) &&
    headers.every(
      (h, i) =>
        short(h) !== duplicate || [keys[7], keys[25]].includes(mapping[i]),
    )
  );
}
