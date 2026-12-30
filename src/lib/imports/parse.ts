import Papa from "papaparse";
import { Unzip, UnzipInflate, zipSync } from "fflate";
import read from "read-excel-file/browser";
export type Sheet = { sheet: string; data: string[][] };
const fail = (): never => {
  throw Error(
    "Check the file format, size and worksheet. Export a values-only copy as UTF-8 CSV if needed.",
  );
};
export function check(data: string[][]) {
  if (
    data.length < 2 ||
    data.length > 1001 ||
    data[0].length < 2 ||
    data[0].length > 80 ||
    !data[0].some((s) => s.trim()) ||
    data[0].some((s) => s.length > 500) ||
    data.some(
      (row) =>
        row.length > data[0].length ||
        row.some((s) => s.length > 8000 || s.includes("\0")),
    )
  )
    fail();
  return data;
}
function inspect(bytes: Uint8Array) {
  // Read only the entries we inspected, independent of the ZIP directory.
  const entries: Record<string, Uint8Array> = Object.create(null);
  let total = 0,
    count = 0,
    closed = 0;
  const archive = new Unzip((file) => {
    if (
      ++count > 300 ||
      /vbaProject|externalLinks|embeddings|\.\.\//i.test(file.name)
    )
      fail();
    if (
      Object.hasOwn(entries, file.name) ||
      file.name.includes("\\") ||
      file.name.startsWith("/") ||
      file.name === "__proto__"
    )
      fail();
    const pieces: Uint8Array[] = [];
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let xml = "";
    file.ondata = (err, chunk, final) => {
      total += chunk.length;
      if (err || total > 12000000) fail();
      pieces.push(chunk.slice());
      if (/\.(xml|rels)$/i.test(file.name)) {
        xml += decoder.decode(chunk, { stream: !final });
        if (final) {
          if (/<!DOCTYPE|<!ENTITY|<(?:\w+:)?f[\s/>]/i.test(xml)) fail();
          if (file.name.includes("worksheets/")) {
            for (const [, col, n] of xml.matchAll(
              /\b(?:r|ref)="(?:[^"]*:)?([A-Z]+)(\d+)"/g,
            ))
              if (
                +n > 1001 ||
                col.length > 2 ||
                (col.length === 2 && col > "CB")
              )
                fail();
          }
        }
      }
      if (final) {
        closed++;
        const out = new Uint8Array(pieces.reduce((n, p) => n + p.length, 0));
        let offset = 0;
        for (const p of pieces) {
          out.set(p, offset);
          offset += p.length;
        }
        entries[file.name] = out;
      }
    };
    file.start();
  });
  archive.register(UnzipInflate);
  for (let i = 0; i < bytes.length; i += 4096)
    archive.push(bytes.subarray(i, i + 4096), i + 4096 >= bytes.length);
  if (!count || closed !== count) fail();
  return zipSync(entries, { level: 0 }).buffer as ArrayBuffer;
}
export async function parse(
  name: string,
  buffer: ArrayBuffer,
): Promise<Sheet[]> {
  if (!buffer.byteLength || buffer.byteLength > 2000000) fail();
  if (/\.csv$/i.test(name)) {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    const result = Papa.parse<string[]>(text, {
      header: false,
      skipEmptyLines: "greedy",
      preview: 1002,
    });
    if (result.errors.length || result.meta.truncated) fail();
    return [{ sheet: "CSV", data: check(result.data) }];
  }
  if (!/\.xlsx$/i.test(name)) return fail();
  const safe = inspect(new Uint8Array(buffer));
  const sheets = await read(safe, { trim: false, worker: false });
  return sheets.map(({ sheet, data }) => ({
    sheet,
    data: data.map((row) =>
      row.map((v) => (v instanceof Date ? v.toISOString() : String(v ?? ""))),
    ),
  }));
}
export const exportCell = (s: string) =>
  /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(s) ? "'" + s : s;
