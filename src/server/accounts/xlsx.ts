import { inflateRawSync } from "node:zlib";

/** Đọc trang tính đầu tiên của tệp .xlsx thành bảng chữ. Không chạy công thức hay macro. */
export function parseXlsx(file: Buffer): string[][] {
  const files = unzip(file);
  const read = (name: string) => files.get(name)?.().toString("utf8") ?? "";
  const workbook = read("xl/workbook.xml");
  const rid = workbook.match(/<(?:\w+:)?sheet\b[^>]*\br:id="([^"]+)"/)?.[1];
  const rel = [...read("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0])
    .find((tag) => attr(tag, "Id") === rid);
  const target = rel ? attr(rel, "Target").replace(/^\//, "") : "worksheets/sheet1.xml";
  const sheet = read(target.startsWith("xl/") ? target : `xl/${target}`);
  if (!sheet) throw new Error("Không đọc được trang tính trong tệp Excel.");
  const shared = [...read("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));

  const rows: string[][] = [];
  for (const [, rowXml] of sheet.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row: string[] = [];
    for (const [, attrs, body = ""] of (rowXml ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const letters = attrs.match(/\br="([A-Z]+)\d+"/)?.[1];
      const col = letters ? [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : row.length;
      if (col > 50) continue;
      const type = attrs.match(/\bt="(\w+)"/)?.[1];
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? "";
      while (row.length < col) row.push("");
      row[col] = type === "s" ? shared[Number(v)] ?? "" : type === "inlineStr" ? textOf(body) : decode(v);
    }
    rows.push(row);
    if (rows.length > 5000) throw new Error("Tệp quá nhiều dòng.");
  }
  return rows;
}

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
const textOf = (xml: string) =>
  decode([...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t\b[^>]*?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));
const decode = (s: string) => s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (_, e: string) => {
  if (e[0] === "#") return String.fromCodePoint(parseInt(e.slice(e[1] === "x" ? 2 : 1), e[1] === "x" ? 16 : 10));
  return ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" } as Record<string, string>)[e.toLowerCase()];
});

function unzip(buf: Buffer) {
  const bad = () => new Error("Tệp không phải Excel .xlsx hợp lệ.");
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw bad();
  const out = new Map<string, () => Buffer>();
  let p = buf.readUInt32LE(end + 16);
  for (let i = 0; i < buf.readUInt16LE(end + 10); i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw bad();
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    out.set(name, () => {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      return method === 0 ? data : inflateRawSync(data, { maxOutputLength: 10_000_000 }); // chặn tệp nén độc hại
    });
    p += 46 + nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return out;
}
