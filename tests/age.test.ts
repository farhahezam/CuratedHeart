import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ageStatus,
  permitted,
  protection,
  personal,
  mutual,
} from "../src/lib/matching/age";
import { defaults, hard, prepare, schema } from "../src/lib/matching/rules";
import { generate, candidates } from "../src/lib/matching/optimize";
import { reason, importRow } from "../src/lib/matching/eligibility";
import type { Person } from "../src/lib/imports/normalize";
import type { Snapshot } from "../src/lib/studio";
function p(age: number | null, id = "a", ageRange = "No preference"): Person {
  return {
    id,
    adult: true,
    consent: true,
    reviewed: true,
    currentAge: age,
    state: "active",
    created_at: "",
    original: {},
    raw: {
      handle: id,
      age2027: "28",
      ageRange,
      gender: "X",
      genderPref: "any",
      hobbies: "painting",
      languages: "English",
      relationship_goal: "A serious relationship",
    },
  };
}
function round(...people: Person[]) {
  return { people, pairs: [] } as unknown as Snapshot;
}
for (const [a, b, allowed] of [
  [18, 18, true],
  [18, 19, true],
  [18, 20, true],
  [18, 21, false],
  [18, 25, false],
  [19, 22, true],
  [19, 23, false],
  [20, 24, true],
  [20, 25, false],
  [17, 18, false],
  [21, 45, true],
] as const) {
  test("current age boundaries " + a + " and " + b + " both ways", () => {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const one = p(x),
        two = p(y, "b");
      const data = round(one, two);
      const result = generate(data, defaults);
      assert.equal(result.pairs.length, Number(allowed));
      assert.equal(!hard(prepare(one), prepare(two), defaults), allowed);
      if (!allowed && a !== 17) {
        assert.equal(result.stats.ageBlocked, 1);
        assert.equal(result.stats.priority, 0);
        assert.ok(result.unmatched.every((m) => m.why.includes(protection)));
      }
    }
  });
}
test("future report and checkbox cannot substitute for current age", () => {
  for (const a of [
    p(null),
    { ...p(18), adult: false },
    p(17),
    p(18, "a", "maybe"),
  ]) {
    a.raw.age2027 = "18";
    assert.ok(reason(a));
    assert.equal(
      candidates(round(a, p(18, "b")), defaults, true).pool.length,
      1,
    );
  }
  assert.equal(importRow(p(null).raw, true, true, defaults).adult, false);
  assert.equal(ageStatus(p(17)), "Underage — ineligible");
});
test("intersects preferences without expanding and uses current age for relative ranges", () => {
  assert.deepEqual(permitted(p(18, "a", "18-25"), defaults.caps), [18, 19, 20]);
  assert.deepEqual(permitted(p(18, "a", "19-25"), defaults.caps), [19, 20]);
  const first = p(18, "a", "21-25");
  assert.deepEqual(permitted(first, defaults.caps), []);
  assert.match(
    generate(round(first), defaults).unmatched[0].why,
    /No ages remain/,
  );
  const a = p(18, "a", "19-25"),
    b = p(18, "b");
  assert.equal(hard(prepare(a), prepare(b), defaults), personal);
  b.raw.ageRange = "19-25";
  assert.equal(hard(prepare(a), prepare(b), defaults), mutual);
  a.raw.ageRange = "Within 1 year of my age";
  assert.equal(hard(prepare(a), prepare(p(20, "b")), defaults), personal);
  assert.equal(hard(prepare(a), prepare(p(19, "b")), defaults), "");
});
test("manual, regeneration, high score and fallback cannot bypass caps", () => {
  const data = round(p(18), p(25, "b"));
  const s = { ...defaults, trigger: 0, fallback: true, threshold: 1 };
  const manual = candidates(data, s, true);
  assert.equal(manual.failure(manual.pool[1], manual.pool[0]), protection);
  assert.equal(generate(data, s, true).pairs.length, 0);
  assert.equal(generate(data, s).pairs.length, 0);
  data.people[0].currentAge = 21;
  assert.equal(generate(data, s).pairs[0].detail.score, 100);
  assert.equal(schema.safeParse({ ...s, caps: [25, 22, 24] }).success, false);
  const strict = schema.parse({
    ...s,
    caps: [19, 22, 24],
    rules: s.rules.map((r, i) => (i === 1 ? { ...r, mode: "Ignored" } : r)),
  });
  assert.equal(strict.rules[1].mode, "Required");
  assert.equal(generate(round(p(18), p(20, "b")), strict).pairs.length, 0);
});
