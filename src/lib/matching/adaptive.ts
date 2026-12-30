import type { Settings } from "./rules";
export type Edge = [number, number, number];
type Solver = (edges: Edge[], count: boolean) => [number, number][];
export function category(score: number, s: Settings) {
  return score < s.threshold
    ? "Below threshold"
    : score >= s.preferred
      ? "Excellent"
      : score >= s.strong
        ? "Strong"
        : "Acceptable";
}
// Edges contain only mutually acceptable comparisons. Vertices are ordered by stable id.
export function prioritize(
  edges: Edge[],
  n: number,
  s: Settings,
  solve: Solver,
) {
  const neighbors = Array.from({ length: n }, () => [] as number[]);
  const scores = new Map<number, number>();
  const key = (i: number, j: number) => Math.min(i, j) * n + Math.max(i, j);
  for (const [a, b, w] of edges) {
    neighbors[a].push(b);
    neighbors[b].push(a);
    scores.set(key(a, b), w);
  }
  const priority = new Set<number>();
  neighbors.forEach((list, i) => {
    const narrow = s.adaptive && list.length > s.trigger;
    const floor = narrow
      ? s.tier && list.length > s.tierTrigger
        ? s.tierScore
        : s.preferred
      : s.threshold;
    const weight = (j: number) => scores.get(key(i, j))!;
    // Prefer nearby stable ids on equal scores so large tied pools do not all target the first five people.
    if (narrow)
      list.sort(
        (a, b) =>
          weight(b) - weight(a) || Math.abs(a - i) - Math.abs(b - i) || a - b,
      );
    for (const j of narrow ? list.slice(0, s.limit) : list) {
      if (weight(j) >= floor) priority.add(key(i, j));
    }
  });
  // Union protects respondents with few options.
  const preferred = edges.filter(([a, b]) => priority.has(key(a, b)));
  const maxPairs = Math.floor(n / 2);
  const bonus = maxPairs * 100 + 1;
  function optimise(graph: Edge[]) {
    const pairs = solve(
      s.high
        ? graph.map(([a, b, w]) => [a, b, w + (w >= s.preferred ? bonus : 0)])
        : graph,
      s.count && !s.high,
    );
    let total = 0,
      excellent = 0;
    for (const [a, b] of pairs) {
      const w = scores.get(key(a, b))!;
      total += w;
      if (w >= s.preferred) excellent++;
    }
    return {
      pairs,
      objective:
        total + bonus * (s.high ? excellent : s.count ? pairs.length : 0),
    };
  }
  const initial = optimise(preferred);
  let best = initial;
  // A perfect score for every possible pair proves the global upper bound.
  if (
    s.fallback &&
    preferred.length < edges.length &&
    initial.objective < maxPairs * (100 + (s.count || s.high ? bonus : 0))
  ) {
    const full = optimise(edges);
    if (full.objective > initial.objective) best = full;
  }
  return {
    pairs: best.pairs,
    priority: priority.size,
    counts: neighbors.map((l) => l.length),
    fallback: (i: number, j: number) => !priority.has(key(i, j)),
  };
}
