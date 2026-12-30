import { test } from "node:test";
import assert from "node:assert/strict";
import { prepare, defaults, hard } from "../src/lib/matching/rules";
import { reason } from "../src/lib/matching/eligibility";
function fake(i: number) {
  return {
    id: String(i).padStart(4, "0"),
    created_at: "",
    raw: {
      handle: "u" + i,
      age2027: "25",
      gender: "a",
      genderPref: "any",
      ageRange: "21-30",
      hobbies: "books, coffee",
      languages: "Malay",
      relationship_goal: "A serious relationship",
    },
    original: {},
    currentAge: 25,
    adult: true,
    consent: true,
    reviewed: true,
    state: "active",
  };
}
test("mutual gates and unknowns", () => {
  const a = fake(1),
    b = fake(2);
  assert.equal(hard(prepare(a), prepare(b), defaults), "");
  b.raw.genderPref = "b";
  assert.match(hard(prepare(a), prepare(b), defaults), /Gender/);
  b.raw.genderPref = "";
  assert.match(hard(prepare(a), prepare(b), defaults), /review/);
  for (const change of [
    { adult: false },
    { consent: false },
    { state: "withdrawn" },
    { reviewed: false },
  ])
    assert.ok(reason({ ...a, ...change }));
});

import { score } from "../src/lib/matching/score";
test("weaker direction controls the score, missing evidence is separate", () => {
  const a = fake(1),
    b = fake(2);
  b.raw.hobbies = "books";
  const d = score(prepare(a), prepare(b), defaults, true);
  assert.ok(d.left < d.right && d.score === d.left && d.coverage < 50);
  assert.deepEqual(d.shared, ["books"]);
});

import { generate, optimize } from "../src/lib/matching/optimize";
import type { Snapshot } from "../src/lib/studio";
test("global optimum beats greedy and cardinality is optional", () => {
  assert.deepEqual(
    optimize(
      [
        [0, 1, 10],
        [0, 2, 9],
        [1, 3, 9],
      ],
      false,
    ),
    [
      [0, 2],
      [1, 3],
    ],
  );
  assert.equal(
    optimize(
      [
        [0, 1, 10],
        [0, 2, 4],
        [1, 3, 4],
      ],
      true,
    ).length,
    2,
  );
});
const sample = (n: number) =>
  ({
    people: Array.from({ length: n }, (_, i) => fake(i)),
    pairs: [],
  }) as unknown as Snapshot;
test("odd pool, threshold, locks and no candidates", () => {
  const data = sample(5);
  data.pairs.push({
    id: "1",
    a: "0000",
    b: "0001",
    status: "locked",
    notes: "",
    detail: score(prepare(fake(0)), prepare(fake(1)), defaults),
  });
  const result = generate(data, defaults);
  assert.equal(result.pairs.length, 1);
  assert.equal(result.unmatched.length, 1);
  assert.ok(!result.pairs.some((m) => [m.a, m.b].includes("0000")));
  const two = sample(2);
  two.people[0].raw.hobbies = "painting";
  assert.equal(generate(two, { ...defaults, threshold: 100 }).pairs.length, 0);
  two.people[1].consent = false;
  assert.equal(generate(two, defaults).pairs.length, 0);
});
for (const n of [194, 300])
  test("deterministic ties " + n, () => {
    const data = sample(n),
      a = generate(data, defaults);
    assert.equal(a.pairs.length, n / 2);
    assert.equal(new Set(a.pairs.flatMap((p) => [p.a, p.b])).size, n);
    data.people.reverse();
    assert.deepEqual(generate(data, defaults), a);
  });

test("optimality on small mixed graphs against exhaustive search", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const e: [number, number, number][] = [];
    for (let i = 0; i < 8; i++)
      for (let j = i + 1; j < 8; j++) {
        const w = ((i + seed) * 13 + (j + 3) * seed * 7 + i * j) % 23;
        if (w > 7) e.push([i, j, w]);
      }
    function brute(mask: number): number {
      if (!mask) return 0;
      const i = Math.floor(Math.log2(mask));
      const rest = mask ^ (1 << i);
      let best = brute(rest);
      for (const [a, b, w] of e)
        if (b === i && rest & (1 << a))
          best = Math.max(best, w + brute(rest ^ (1 << a)));
      return best;
    }
    assert.equal(
      optimize(e, false).reduce(
        (n, [a, b]) => n + e.find((x) => x[0] === a && x[1] === b)![2],
        0,
      ),
      brute(255),
    );
  }
});
