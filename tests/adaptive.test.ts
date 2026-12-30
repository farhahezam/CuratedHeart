import { test } from "node:test";
import assert from "node:assert/strict";
import { prioritize, category, type Edge } from "../src/lib/matching/adaptive";
import { defaults, schema } from "../src/lib/matching/rules";
import { optimize, generate } from "../src/lib/matching/optimize";
import type { Snapshot } from "../src/lib/studio";
function clique(n: number, w: number): Edge[] {
  const edges: Edge[] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) edges.push([i, j, w]);
  return edges;
}
for (const n of [4, 6, 8])
  test("acceptable options per person " + (n - 1), () => {
    const g = prioritize(clique(n, 85), n, defaults, optimize);
    assert.equal(g.counts[0], n - 1);
    assert.equal(g.priority, n <= 6 ? (n * (n - 1)) / 2 : 0);
    assert.equal(g.pairs.length, n / 2);
    assert.equal(g.fallback(...g.pairs[0]), n > 6);
  });
test("tied scores, preferred cutoff, extra tier and asymmetric candidate counts", () => {
  const edges = clique(8, 93);
  const g = prioritize(edges, 8, defaults, optimize);
  assert.ok(g.priority < edges.length && g.priority >= 20);
  assert.deepEqual(prioritize(edges, 8, defaults, optimize).pairs, g.pairs);
  assert.equal(
    prioritize(edges, 8, { ...defaults, tier: true, tierTrigger: 6 }, optimize)
      .priority,
    0,
  );
  edges.push([0, 8, 75]);
  assert.equal(prioritize(edges, 9, defaults, optimize).fallback(0, 8), false);
});
test("top five can strand two people, full graph can improve the result", () => {
  const edges = clique(6, 98);
  for (let i = 0; i < 6; i++) edges.push([i, 6, 93], [i, 7, 93]);
  edges.push([6, 7, 85]);
  const short = prioritize(
    edges,
    8,
    { ...defaults, fallback: false },
    optimize,
  );
  const full = prioritize(edges, 8, defaults, optimize);
  assert.equal(short.pairs.length, 4);
  assert.equal(full.pairs.length, 4);
  const low = clique(8, 85);
  assert.equal(
    prioritize(low, 8, { ...defaults, fallback: false }, optimize).pairs.length,
    0,
  );
  assert.equal(prioritize(low, 8, defaults, optimize).pairs.length, 4);
  const trap: Edge[] = [
    [0, 1, 99],
    [2, 3, 75],
    [0, 2, 94],
    [1, 3, 94],
  ];
  assert.equal(
    prioritize(
      trap,
      4,
      { ...defaults, trigger: 1, limit: 1, fallback: false },
      optimize,
    ).pairs.length,
    2,
  );
  const groups = [
    ...clique(7, 96),
    ...clique(7, 96).map(([a, b, w]): Edge => [a + 7, b + 7, w]),
    [0, 7, 91] as Edge,
  ];
  assert.equal(
    prioritize(groups, 14, { ...defaults, fallback: false }, optimize).pairs
      .length,
    6,
  );
  assert.equal(prioritize(groups, 14, defaults, optimize).pairs.length, 7);
});
test("high objective, disabled filtering and score categories", () => {
  const edges: Edge[] = [
    [0, 1, 99],
    [0, 2, 85],
    [1, 3, 86],
  ];
  assert.equal(
    prioritize(edges, 4, { ...defaults, high: true }, optimize).pairs.length,
    1,
  );
  assert.equal(
    prioritize(edges, 4, { ...defaults, count: false }, optimize).pairs.length,
    2,
  );
  assert.equal(
    prioritize(clique(8, 78), 8, { ...defaults, adaptive: false }, optimize)
      .priority,
    28,
  );
  assert.deepEqual(
    [74, 75, 80, 90].map((w) => category(w, defaults)),
    ["Below threshold", "Acceptable", "Strong", "Excellent"],
  );
  assert.equal(schema.safeParse({ ...defaults, limit: 0 }).success, false);
});
test("failed mandatory and withdrawn people never enter a shortlist", () => {
  const people = Array.from({ length: 8 }, (_, i) => ({
    id: String(i),
    raw: {
      handle: "fiction" + i,
      age2027: "25",
      ageRange: "21-29",
      gender: "a",
      genderPref: i ? "any" : "b",
      hobbies: "chess",
    },
    currentAge: 25,
    adult: true,
    consent: true,
    reviewed: true,
    state: i === 7 ? "withdrawn" : "active",
  }));
  const result = generate(
    { people, pairs: [] } as unknown as Snapshot,
    defaults,
  );
  assert.equal(result.stats.mandatory, 6);
  assert.equal(result.stats.priority, 15);
  assert.equal(result.eligible, 7);
  assert.equal(result.combinations, 21);
  assert.ok(result.pairs.every((p) => ![p.a, p.b].includes("0")));
});
