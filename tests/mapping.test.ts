import { test } from "node:test";
import assert from "node:assert/strict";
import Papa from "papaparse";
import { strToU8, zipSync } from "fflate";
import {
  detect,
  builtin,
  occurrences,
  validMapping,
} from "../src/lib/imports/headers";
import { mapRow, keys } from "../src/lib/imports/fields";
import { parse } from "../src/lib/imports/parse";
import { normalize, issues, preferredAge } from "../src/lib/imports/normalize";
import {
  prepare,
  defaults,
  hard,
  criteria,
  value,
} from "../src/lib/matching/rules";
import { generate } from "../src/lib/matching/optimize";
import type { Snapshot } from "../src/lib/studio";
const h = `Timestamp
What’s your name/nickname? (Please do not share your full name)
What’s your Twitter user? (I can’t match you if you leave this blank and make sure I’m able to dm you or you can follow me!!!!!) eg: @username
What’s your age in 2027?
How tall are you?
Where do you live? (Only mention general area or state eg: Town or Town, State) NO SHORTFORMS
Are you okay with LDR (long distance relationship)?
What are you looking for?
What language(s) do you speak?
What’s your sexuality?
What's your pronouns? (Tick what applies)
What do you identify as?
What’s your role?
What's your love language? (What you give to others)
Do you drink alcohol?
Do you smoke?
Are you religious?
Are you out or in the closet?
What are YOUR green flags?
What are YOUR red flags?
How would you describe your personality? (Tick what applies)
What’s your preferred age range? (eg. 21-25)
What's your preferred height range?
What’s your sexuality preference in a partner? (If you don’t have a preference please tick all)
What’s your type? (If you don’t have a preference please tick all)
What are you looking for?
Are you okay with a partner who drinks?
Are you okay with a partner who smokes?
Do you want a partner who's religious?
Do you want a partner who is out or closeted?
What are your green flags in a partner?
What are your red flags in a partner?
What personalities are you into? (Tick what applies)
What's your hobbies?
What's your music taste?
What fandoms are you in? (Shows, movies, books, celebrities etc)
Describe your ideal first date
Anything you wanna say to me?
What's your gender?
What's your preferred gender to date?`.split("\n");
const row = h.map(() => "");
Object.assign(row, {
  1: "Fictional",
  2: "@example",
  3: "24",
  4: "151-160 cm",
  7: "A serious relationship",
  8: "English, Malay",
  9: "A",
  12: "Switch",
  13: "time, gifts",
  18: "honest, kind",
  19: "one, two",
  20: "kind, friendly",
  21: "Within 4 years of my age",
  22: "151-160 cm",
  23: "A, B",
  24: "kind, thoughtful",
  25: "Switch",
  30: "honest",
  32: "friendly",
  33: "reading, chess",
  34: "folk, pop",
  37: "Private, for review",
  38: "X",
  39: "Y, X",
});
const csv = (rows: string[][]) =>
  new TextEncoder().encode(Papa.unparse(rows)).buffer;
function book(rows: string[][]) {
  const column = (i: number) => String.fromCharCode(65 + (i % 26));
  const xml = rows
    .map(
      (fields, n) =>
        '<row r="' +
        (n + 1) +
        '">' +
        fields
          .map(
            (v, i) =>
              '<c r="' +
              (i >= 26 ? "A" : "") +
              column(i) +
              (n + 1) +
              '" t="inlineStr"><is><t>' +
              v +
              "</t></is></c>",
          )
          .join("") +
        "</row>",
    )
    .join("");
  return zipSync({
    "xl/workbook.xml": strToU8(
      '<workbook><sheets><sheet name="Aika" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    ),
    "xl/worksheets/sheet1.xml": strToU8(
      "<worksheet><sheetData>" + xml + "</sheetData></worksheet>",
    ),
  }).buffer as ArrayBuffer;
}
for (const name of ["first.csv", "changed filename.CSV", "Workbook.xlsx"])
  test("40 exact questions · " + name, async () => {
    const [{ data }] = await parse(
      name,
      name.endsWith(".xlsx") ? book([h, row]) : csv([h, row]),
    );
    assert.deepEqual(data[0], h);
    const result = detect(data[0], data.slice(1));
    assert.equal(result.name, builtin);
    assert.deepEqual(result.mapping, keys);
    assert.deepEqual(result.review, []);
    const raw = mapRow(data[0], result.mapping, data[1]);
    assert.equal(raw.message, "Private, for review");
    assert.equal(raw.preferred_partner_role, "Switch");
    assert.equal(raw.relationship_goal, "A serious relationship");
    assert.deepEqual(issues(raw), []);
  });
test("punctuation, spacing, instructions, typographic variants and bounded typos", () => {
  for (const headers of [
    h.map(
      (s) =>
        "\uFEFF   " +
        s
          .replaceAll("’", "'")
          .toUpperCase()
          .replaceAll(" ", " \n ")
          .replaceAll("?", "") +
        " *",
    ),
    h.map((s) => s.replace(/\([^)]*\)/g, "").replaceAll("'", "’")),
    h.map((s) => s.replace("personality", "personlity")),
  ]) {
    assert.deepEqual(detect(headers).mapping, keys);
  }
});
test("reorder, missing, mixed categories and ambiguous duplicate handling", () => {
  assert.deepEqual(
    detect([...h].reverse(), [[...row].reverse()]).mapping,
    [...keys].reverse(),
  );
  const shuffled = [...h];
  [shuffled[7], shuffled[12]] = [shuffled[12], shuffled[7]];
  assert.deepEqual(
    detect(shuffled).mapping,
    shuffled.map((_, i) => keys[i === 7 ? 12 : i === 12 ? 7 : i]),
  );
  const ambiguous = detect([h[7], h[1], h[25]]);
  assert.deepEqual(ambiguous.review, [0, 2]);
  assert.ok(!validMapping([h[7]], [""]));
  assert.deepEqual(
    detect(
      [h[7], h[25]],
      [
        ["Top", "Casual/fling"],
        ["Casual/fling", "Top"],
      ],
    ).review,
    [0, 1],
  );
  assert.deepEqual(
    detect(h.filter((_, i) => i !== 7)).mapping,
    keys.filter((_, i) => i !== 7),
  );
  const switched = [...row];
  [switched[7], switched[25]] = [row[25], row[7]];
  assert.equal(detect(h, [switched]).mapping[7], "preferred_partner_role");
});
test("direction stays separate, unknown stays visible", () => {
  for (const [x, y] of [
    [18, 30],
    [19, 31],
    [9, 23],
    [38, 39],
    [3, 21],
    [14, 26],
    [15, 27],
    [4, 22],
    [16, 28],
    [20, 32],
  ]) {
    assert.deepEqual(detect([h[y], h[x]]).mapping, [keys[y], keys[x]]);
    assert.equal(validMapping([h[y], h[x]], [keys[x], keys[y]]), false);
  }
  assert.deepEqual(detect([...h, "A new optional question"]).review, [40]);
  assert.deepEqual(
    detect(["What are your green flags (in a partner)?"]).mapping,
    ["greenPref"],
  );
});
test("reuse custom layout by heading and occurrence, default wins", () => {
  const headings = ["When sent", "Chosen name", h[7], h[25], "Future field"];
  const layout = {
    name: "Custom",
    version: "3",
    headers: headings,
    mapping: ["timestamp", "nickname", keys[7], keys[25], ""],
    occurrences: occurrences(headings),
    is_default: true,
  };
  assert.deepEqual(layout.occurrences, [1, 1, 1, 2, 1]);
  const result = detect(
    headings,
    [],
    [{ ...layout, name: "old", is_default: false }, layout],
  );
  assert.deepEqual(result.mapping, layout.mapping);
  assert.equal(result.name, "Custom · 3");
  assert.deepEqual(result.review, []);
  assert.equal(
    detect([...headings].reverse(), [], [layout]).mapping[3],
    "nickname",
  );
});
test("relative preferences, bounds, structured lists and notes", () => {
  for (const text of [
    "Within 4 years of my age.",
    "Someone who is not more than 4 years older or younger.",
  ])
    assert.deepEqual(preferredAge(text, 24), [20, 28]);
  assert.deepEqual(preferredAge("Same age", 24), [24, 24]);
  assert.deepEqual(preferredAge("18 to 23", 24), [18, 23]);
  assert.deepEqual(preferredAge("21-25.", 24), [21, 25]);
  assert.deepEqual(
    normalize({ heightRange: "151-160 cm." }).norm.heightRange,
    [151, 160],
  );
  assert.deepEqual(
    issues({ ...mapRow(h, keys, row), ageRange: "No preference." }),
    [],
  );
  assert.ok(
    issues({ ...mapRow(h, keys, row), ageRange: "close to mine" }).includes(
      "Invalid age range",
    ),
  );
  assert.equal(preferredAge("a bit older", 24), null);
  const raw = mapRow(h, detect(h).mapping, row),
    { norm } = normalize(raw);
  for (const k of [
    "languages",
    "affection",
    "genderPref",
    "sexualityPref",
    "personality",
    "green",
    "red",
    "typePref",
    "hobbies",
    "music",
  ])
    assert.equal(norm.selections[k].length, 2);
  assert.equal(norm.selections.message, undefined);
  assert.deepEqual(norm.heightBounds, [151, 160]);
  assert.equal(norm.height, null);
  assert.deepEqual(
    normalize({ heightRange: "161-170 cm" }).norm.heightRange,
    [161, 170],
  );
});
test("mapped answers flow into bidirectional matching", () => {
  const raw = mapRow(h, detect(h).mapping, row);
  const a = {
    id: "a",
    raw,
    original: raw,
    currentAge: 24,
    adult: true,
    consent: true,
    reviewed: true,
    state: "active",
    created_at: "",
  };
  const b: typeof a = { ...a, id: "b", raw: { ...raw, handle: "@other" } };
  const data = { people: [a, b], pairs: [] } as unknown as Snapshot;
  assert.equal(generate(data, defaults).pairs.length, 1);
  assert.equal(
    value(
      prepare(a),
      prepare(b),
      criteria.findIndex((x) => x[1] === "heightRange"),
    ),
    1,
  );
  b.raw.height = "156-165 cm";
  assert.equal(
    value(
      prepare(a),
      prepare(b),
      criteria.findIndex((x) => x[1] === "heightRange"),
    ),
    null,
  );
  b.currentAge = 29;
  b.raw.message = "any";
  assert.match(hard(prepare(a), prepare(b), defaults), /age preference/i);
  b.currentAge = 24;
  b.raw.genderPref = "Y";
  assert.match(hard(prepare(a), prepare(b), defaults), /Gender/);
  b.raw.genderPref = "";
  assert.match(hard(prepare(a), prepare(b), defaults), /review/);
});
