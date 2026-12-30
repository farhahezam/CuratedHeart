import test from "node:test";
import assert from "node:assert/strict";
import { parse, exportCell } from "../src/lib/imports/parse";
import { detect } from "../src/lib/imports/headers";
import { mapRow, keys } from "../src/lib/imports/fields";
import { zipSync, strToU8 } from "fflate";
test("CSV positional mapping", async () => {
  const [s] = await parse(
    "a.csv",
    new TextEncoder().encode(
      '\ufeffWhat are you looking for?,Twitter username,What are you looking for?,extra\r\n"hi, 🌷\n世界",@TEST,Switch,kept',
    ).buffer,
  );
  const [h, r] = s.data;
  const a = mapRow(h, detect(h, [r]).mapping, r);
  assert.equal(keys.length, 40);
  assert.equal(a.relationship_goal, "hi, 🌷\n世界");
  assert.equal(a.preferred_partner_role, "Switch");
  assert.equal(a.extra_3_extra, "kept");
  assert.equal(exportCell(" =SUM()"), "' =SUM()");
  await assert.rejects(
    parse("x.csv", new TextEncoder().encode('a,b\n"bad').buffer),
  );
  await assert.rejects(parse("x.xlsx", new ArrayBuffer(23)));
});
test("two worksheets and formula rejection", async () => {
  const book = (cell: string) =>
    zipSync({
      "xl/workbook.xml": strToU8(
        '<workbook><sheets><sheet name="First" sheetId="1" r:id="rId1"/><sheet name="Second" sheetId="2" r:id="rId2"/></sheets></workbook>',
      ),
      "xl/_rels/workbook.xml.rels": strToU8(
        "<Relationships>" +
          [1, 2]
            .map(
              (i) =>
                '<Relationship Id="rId' +
                i +
                '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' +
                i +
                '.xml"/>',
            )
            .join("") +
          "</Relationships>",
      ),
      ...Object.fromEntries(
        [1, 2].map((i) => [
          "xl/worksheets/sheet" + i + ".xml",
          strToU8(
            '<worksheet><sheetData><row r="1"><c r="A1">' +
              cell +
              "<v>" +
              i +
              "</v></c></row></sheetData></worksheet>",
          ),
        ]),
      ),
    }).buffer as ArrayBuffer;
  assert.equal((await parse("x.xlsx", book("")))[1].data[0][0], "2");
  await assert.rejects(parse("x.xlsx", book("<f>1</f>")));
});

import { labels } from "../src/lib/imports/fields";
import Papa from "papaparse";
test("194 by 40 synthetic form with duplicate headings", async () => {
  const headers = labels.map((k, i) =>
    i === 7 || i === 25 ? "What are you looking for? *" : k,
  );
  const rows = Array.from({ length: 194 }, (_, i) =>
    headers.map((_, n) => (n === 2 ? "@user" + i : "example " + n)),
  );
  const [sheet] = await parse(
    "synthetic.csv",
    new TextEncoder().encode(Papa.unparse([headers, ...rows])).buffer,
  );
  assert.deepEqual(detect(sheet.data[0]).mapping, keys);
  assert.equal(sheet.data.length, 195);
  await assert.rejects(parse("test.xls", new ArrayBuffer(10)));
});
