import { protection, personal, permitted } from "./age";
import { prioritize, category } from "./adaptive";
import { maxWeightMatching } from "maximum-weight-matching";
import { reason } from "./eligibility";
import { hard, prepare, type Settings, type Prepared } from "./rules";
import { score } from "./score";
import type { Snapshot } from "../studio";
export function optimize(edges: [number, number, number][], count: boolean) {
  if (!edges.length) return [];
  const mates = maxWeightMatching(edges, count, true);
  const result: [number, number][] = [];
  mates.forEach((j, i) => {
    if (j === -1) return;
    if (i === j || mates[j] !== i) throw Error("Solver inconsistency");
    if (i < j) result.push([i, j]);
  });
  return result;
}
export function candidates(data: Snapshot, s: Settings, manual = false) {
  const reserved = new Set(
    data.pairs
      .filter(
        (m) =>
          ["approved", "locked"].includes(m.status) ||
          (manual && m.status === "suggested"),
      )
      .flatMap((m) => [m.a, m.b]),
  );
  const rejected = new Set(
    data.pairs
      .filter((m) => m.status === "rejected")
      .flatMap((m) => [m.a + ":" + m.b, m.b + ":" + m.a]),
  );
  const pool = data.people
    .filter((p) => !reason(p, s) && !reserved.has(p.id))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(prepare);
  function compatible(a: Prepared, b: Prepared) {
    if (rejected.has(a.id + ":" + b.id)) return "Previously rejected";
    const blocked = hard(a, b, s);
    return blocked;
  }
  function evaluate(a: Prepared, b: Prepared) {
    const blocked = compatible(a, b);
    if (blocked) return blocked;
    const d = score(a, b, s);
    if (!d.coverage) return "Insufficient answers";
    if (d.score < s.threshold) return "Below threshold";
    return d.score;
  }
  function failure(a: Prepared, b: Prepared) {
    const result = evaluate(a, b);
    return typeof result === "string" ? result : "";
  }
  return { pool, failure, compatible, reserved };
}
export function* stages(data: Snapshot, s: Settings, unmatchedOnly = false) {
  const { pool, compatible, reserved } = candidates(data, s, unmatchedOnly);
  const eligible = pool.length,
    excluded = data.people.length - eligible;
  const combinations = (eligible * (eligible - 1)) / 2;
  yield "checking" as const;
  let ageBlocked = 0;
  const allowed: number[] = [];
  const reasons = pool.map(() => new Set<string>());
  for (let i = 0; i < eligible; i++)
    for (let j = i + 1; j < eligible; j++) {
      const why = compatible(pool[i], pool[j]);
      if (why) {
        if (why === protection) ageBlocked++;
        reasons[i].add(why);
        reasons[j].add(why);
      } else allowed.push(i * eligible + j);
    }
  yield "scoring" as const;
  const edges: [number, number, number][] = [];
  const connected = new Set<number>();
  for (const index of allowed) {
    const i = Math.floor(index / eligible),
      j = index % eligible;
    const d = score(pool[i], pool[j], s);
    if (d.coverage && d.score >= s.threshold) {
      edges.push([i, j, d.score]);
      connected.add(i);
      connected.add(j);
    } else {
      const why = d.coverage ? "Below threshold" : "Insufficient answers";
      reasons[i].add(why);
      reasons[j].add(why);
    }
  }
  yield "optimising" as const;
  const taken = new Set<number>();
  const graph = prioritize(edges, eligible, s, optimize);
  const pairs = graph.pairs.map(([i, j]) => {
    const a = pool[i],
      b = pool[j];
    if (!a || !b || i === j || taken.has(i) || taken.has(j))
      throw Error("Invalid edge");
    taken.add(i);
    taken.add(j);
    const detail = score(a, b, s, true);
    if (!detail.coverage || detail.score < s.threshold)
      throw Error("Invalid selected score");
    const fallback = graph.fallback(i, j);
    const selection =
      (fallback
        ? "Fallback · reconsidering the full graph improved the overall result."
        : "Preferred candidate · selected by global optimisation.") +
      " Acceptable options for each person: " +
      graph.counts[i] +
      " and " +
      graph.counts[j] +
      ".";
    if (fallback)
      detail.warnings.push(
        "Fallback match. Check both profiles before approval.",
      );
    return {
      a: a.id,
      b: b.id,
      detail: {
        ...detail,
        fallback,
        selection,
        category: category(detail.score, s),
        explanation: explanation(detail),
      },
    };
  });

  const unmatched = pool.flatMap((p, i) =>
    taken.has(i)
      ? []
      : [
          {
            id: p.id,
            why: !permitted(
              data.people.find((x) => x.id === p.id)!,
              s.caps,
            ).length
              ? personal + " · No ages remain within the protection rules."
              : connected.has(i)
                ? (eligible % 2 ? "Odd pool. " : "") +
                  (s.adaptive && !s.fallback
                    ? "Shortlist or other assignments limited the available pairs."
                    : "Compatible candidates assigned to other pairs.")
                : Array.from(reasons[i]).join("; ") ||
                  "No other available respondent",
          },
        ],
  );
  return {
    pairs,
    unmatched,
    eligible,
    excluded,
    combinations,
    reserved: reserved.size,
    stats: {
      ageBlocked,
      mandatory: combinations - allowed.length,
      below: allowed.length - edges.length,
      priority: graph.priority,
      excellent: pairs.filter((p) => p.detail.category === "Excellent").length,
      strong: pairs.filter((p) => p.detail.category === "Strong").length,
      fallback: pairs.filter((p) => p.detail.fallback).length,
    },
  };
}
import { explanation } from "./explain";
export function generate(data: Snapshot, s: Settings, unmatchedOnly = false) {
  const it = stages(data, s, unmatchedOnly);
  let step = it.next();
  while (!step.done) step = it.next();
  return step.value;
}
