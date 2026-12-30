import { reason } from "./eligibility";
import { hard, prepare, type Settings } from "./rules";
import { score } from "./score";
import type { Snapshot, Pair } from "../studio";
export function reviewIssue(data: Snapshot, m: Pair, s: Settings) {
  const a = data.people.find((p) => p.id === m.a),
    b = data.people.find((p) => p.id === m.b);
  if (!a || !b || reason(a, s) || reason(b, s)) return "Review eligibility";
  const x = prepare(a),
    y = prepare(b);
  const conflict = hard(x, y, s);
  if (conflict) return conflict;
  const d = score(x, y, s, true);
  if (d.score < s.threshold) return "Below current minimum";
  if (!m.detail.warnings || m.detail.coverage < 50)
    return "Check available information";
  return [...new Set([...m.detail.warnings, ...d.warnings])].join(" ");
}
