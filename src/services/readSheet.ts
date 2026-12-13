import Papa from "papaparse";

/* Reads a CSV or Excel (.xlsx) file in the browser and returns it as CSV text, so the
   server only ever reads CSV. Excel: the first sheet whose header row has "Question ID",
   otherwise the first sheet. No extra library: an .xlsx file is a zip of XML files, and
   the browser can unzip it (DecompressionStream). */

const td = new TextDecoder();

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** The files inside a zip, read from its central directory. */
async function unzip(buf: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const v = new DataView(buf);
  const bytes = new Uint8Array(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("This file is not an Excel file.");
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const out = new Map<string, Uint8Array>();
  for (let n = 0; n < count; n++) {
    const method = v.getUint16(p + 10, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const extraLen = v.getUint16(p + 30, true);
    const commentLen = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const name = td.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const raw = bytes.subarray(start, start + size);
    if (/^xl\/(sharedStrings|workbook|worksheets\/sheet\d+)\.xml$|^xl\/_rels\/workbook\.xml\.rels$/.test(name)) out.set(name, method === 8 ? await inflate(raw) : raw);
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

const xml = (b?: Uint8Array) => new DOMParser().parseFromString(b ? td.decode(b) : "<x/>", "application/xml");
const kids = (el: Element | Document, tag: string) => Array.from(el.getElementsByTagName(tag));
const colIndex = (ref: string) => {
  const letters = ref.replace(/\d+/g, "");
  let n = 0;
  for (const c of letters) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
};

async function xlsxRows(buf: ArrayBuffer): Promise<string[][]> {
  const files = await unzip(buf);
  const shared = kids(xml(files.get("xl/sharedStrings.xml")), "si").map((si) => kids(si, "t").map((t) => t.textContent ?? "").join(""));
  // Sheets in workbook order.
  const rels = new Map(kids(xml(files.get("xl/_rels/workbook.xml.rels")), "Relationship").map((r) => [r.getAttribute("Id"), r.getAttribute("Target") ?? ""]));
  const sheets = kids(xml(files.get("xl/workbook.xml")), "sheet")
    .map((s) => {
      const target = rels.get(s.getAttribute("r:id")) ?? "";
      return files.get(`xl/${target.replace(/^\/?xl\//, "")}`);
    })
    .filter(Boolean) as Uint8Array[];
  if (!sheets.length) sheets.push(...[...files.entries()].filter(([k]) => k.startsWith("xl/worksheets/")).map(([, v]) => v));
  const read = (b: Uint8Array) =>
    kids(xml(b), "row").map((row) => {
      const out: string[] = [];
      for (const c of kids(row, "c")) {
        const t = c.getAttribute("t");
        const v = c.getElementsByTagName("v")[0]?.textContent ?? "";
        const value = t === "s" ? shared[Number(v)] ?? "" : t === "inlineStr" ? kids(c, "t").map((x) => x.textContent ?? "").join("") : v;
        out[colIndex(c.getAttribute("r") ?? "A1")] = value;
      }
      return Array.from(out, (x) => x ?? "");
    });
  const all = sheets.map(read);
  return all.find((rows) => (rows[0] ?? []).some((h) => /question id/i.test(h))) ?? all[0] ?? [];
}

/** CSV text and row count for a CSV or .xlsx file. */
export async function sheetAsCsv(file: File): Promise<{ csv: string; rows: number }> {
  if (/\.xlsx$/i.test(file.name)) {
    const rows = (await xlsxRows(await file.arrayBuffer())).filter((r) => r.some((c) => c.trim()));
    return { csv: Papa.unparse(rows), rows: Math.max(0, rows.length - 1) };
  }
  if (/\.xls$/i.test(file.name)) throw new Error("Save the file as .xlsx or CSV first.");
  const text = (await file.text()).replace(/^\uFEFF/, "");
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" });
  return { csv: text, rows: Math.max(0, parsed.data.length - 1) };
}
