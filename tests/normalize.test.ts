import test from "node:test";
import assert from "node:assert/strict";
import {
  normalize,
  preview,
  range,
  height,
  issues,
} from "../src/lib/imports/normalize";
test("normalization preserves original and does not guess", () => {
  assert.equal(height("5' 7\""), 170);
  assert.equal(height("167"), null);
  assert.deepEqual(range("1.5–1.8m", true), [150, 180]);
  assert.equal(range("175-160 cm", true), null);
  assert.equal(normalize({ location: " K.L. " }).place, "kuala lumpur");
  const problems = preview([{ handle: "@Test" }, { handle: "test" }], []);
  assert.ok(problems[1].includes("Duplicate username"));
  assert.ok(issues({ age2027: "??", heightRange: "tall" }).length >= 4);
});
