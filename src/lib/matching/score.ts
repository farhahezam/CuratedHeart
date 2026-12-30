import { criteria, value, type Prepared, type Settings } from "./rules";
import { any } from "../imports/normalize";
export function score(a: Prepared, b: Prepared, s: Settings, explain = false) {
  let sum = 0,
    x = 0,
    y = 0,
    used = 0;
  const rows: {
    label: string;
    left: number | null;
    right: number | null;
    weight: number;
  }[] = [];
  for (let i = 0; i < criteria.length; i++) {
    const { mode, weight } = s.rules[i];
    if (mode === "Ignored") continue;
    const [label, pref] = criteria[i];
    const left = value(a, b, i),
      right = value(b, a, i);
    if (explain) rows.push({ label, left, right, weight });
    sum += weight;
    if (
      !weight ||
      left === null ||
      right === null ||
      (a.unrestricted.has(pref) && b.unrestricted.has(pref))
    )
      continue;
    x += left * weight;
    y += right * weight;
    used += weight;
  }
  const left = used ? Math.round((x * 100) / used) : 0,
    right = used ? Math.round((y * 100) / used) : 0;
  return {
    score: Math.min(left, right),
    coverage: sum ? Math.round((used * 100) / sum) : 0,
    left,
    right,
    rows,
    warnings: explain
      ? [
          ...(used * 2 < sum
            ? ["Less than half the weighted information is available."]
            : []),
          ...([a, b].some((p) =>
            p.sets.redPref?.some(
              (t) => !any(t) && !/^(none|nil|tiada)$/.test(t),
            ),
          )
            ? [
                "Check free-text dealbreakers against the other person’s answers.",
              ]
            : []),
          ...(rows.some(
            (r) =>
              r.weight > 0 &&
              (r.left === 0 || r.right === 0) &&
              [
                "Relationship goals",
                "Sexuality",
                "Partner role",
                "Location and distance",
                "Partner type",
              ].includes(r.label),
          )
            ? ["A personal preference differs."]
            : []),
        ]
      : [],
    shared: explain
      ? ["hobbies", "music", "fandoms"].flatMap((k) =>
          (a.sets[k] || []).filter((v) => b.sets[k]?.includes(v) && !any(v)),
        )
      : [],
  };
}
export type Detail = ReturnType<typeof score>;
