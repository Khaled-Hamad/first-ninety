// The last step for every PowerPoint and Word file, whichever part of the site made it. The file libraries leave small faults that LibreOffice
// overlooks and Microsoft Office does not. The one that matters most: the slides and the speaker notes must each have a theme of their own, or PowerPoint says it can't read the file.
import JSZip from "jszip";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/", THEME = "application/vnd.openxmlformats-officedocument.theme+xml", MAIN = { pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
const relsOf = (p: string) => p.replace(/([^/]+)$/, "_rels/$1.rels"), NO_TEXT = '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody>';
const full = (from: string, t: string) => { if (t[0] === "/") return t.slice(1); const o = from.split("/").slice(0, -1); for (const s of t.split("/")) if (s === "..") o.pop(); else if (s !== ".") o.push(s); return o.join("/"); };
const byNumber = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

// Every drawn item on a slide needs its own number.
function numbers(x: string) { let max = 0; x.replace(/<p:cNvPr\b[^>]*?\bid="(\d+)"/g, (m, n) => { max = Math.max(max, +n); return m; }); const seen = new Set<string>(); return x.replace(/(<p:cNvPr\b[^>]*?\bid=")(\d+)"/g, (m, a, n) => { if (!seen.has(n)) { seen.add(n); return m; } return `${a}${++max}"`; }); }
const shapes = (x: string) => numbers(x.replace(/<p:sp\b[^>]*>(?:(?!<\/p:sp>)[\s\S])*<\/p:sp>/g, s => /<p:txBody>|type="sldImg"/.test(s) ? s : s.replace(/<\/p:sp>$/, NO_TEXT + "</p:sp>"))
  .replace(/(<p:bgPr\b[^>]*>)((?:(?!<\/p:bgPr>)[\s\S])*)<\/p:bgPr>/g, (m, a, b) => /<a:effect(Lst|Dag)/.test(b) ? m : `${a}${b}<a:effectLst/></p:bgPr>`));
// An entry for a part that isn't there, or a kind of file that isn't used, is taken out.
const contents = (x: string, names: string[]) => { const has = new Set(names.map(n => "/" + n)), ext = new Set(names.map(n => n.split(".").pop()!.toLowerCase())), seen = new Set<string>();
  return x.replace(/<Override\b[^>]*\bPartName="([^"]+)"[^>]*\/>/g, (m, p) => has.has(p) && !seen.has(p) && seen.add(p) ? m : "").replace(/<Default\b[^>]*\bExtension="([^"]+)"[^>]*\/>/g, (m, e) => ext.has(e.toLowerCase()) ? m : "").replace(/image\/jpg"/g, 'image/jpeg"'); };

async function slides(z: JSZip) {
  const names = Object.keys(z.files), text = (p: string) => z.file(p)!.async("string"); let ct = await text("[Content_Types].xml");
  const themes = new Set<string>(), masters = names.filter(n => /^ppt\/(slide|notes|handout)Masters\/[^/]+\.xml$/.test(n)).sort((a, b) => Number(b.includes("slideMasters")) - Number(a.includes("slideMasters")) || byNumber(a, b));
  for (const m of masters) { const r = relsOf(m); if (!z.file(r)) continue; const x = await text(r), tag = x.match(new RegExp(`<Relationship\\b[^>]*Type="${REL}theme"[^>]*>`))?.[0], to = tag?.match(/Target="([^"]+)"/)?.[1]; if (!tag || !to) continue; const was = full(m, to); if (!themes.has(was)) { themes.add(was); continue; }
    let n = 1; while (z.file(`ppt/theme/theme${n}.xml`)) n++; const now = `ppt/theme/theme${n}.xml`; z.file(now, await text(was)); if (z.file(relsOf(was))) z.file(relsOf(now), await text(relsOf(was))); themes.add(now);
    z.file(r, x.replace(tag, tag.replace(`Target="${to}"`, `Target="../theme/theme${n}.xml"`))); ct = ct.replace("</Types>", `<Override PartName="/${now}" ContentType="${THEME}"/></Types>`); }
  // The page number: the library gives its place a number that only a stray item may have.
  const own = (await Promise.all(masters.filter(m => m.includes("slideMasters")).map(text))).some(x => x.includes('idx="4294967295"'));
  for (const n of names.filter(n => /^ppt\/(slides|slideLayouts|slideMasters)\/[^/]+\.xml$/.test(n))) { let x = shapes(await text(n)); if (own) x = x.replace(/(<p:ph type="sldNum"[^>]*idx=")4294967295"/g, `$1${n.includes("slideMasters") ? 4 : 12}"`).replace(/(type="slidenum">(?:(?!<\/a:fld>)[\s\S])*<a:t>)(?:null|100\d)(<\/a:t>)/g, "$1‹#›$2"); z.file(n, x); }
  z.file("[Content_Types].xml", ct);
}
async function pages(z: JSZip) {
  const st = z.file("word/styles.xml"); if (st) { const x = await st.async("string"), left = new Map<string, number>(); x.replace(/<w:style\b[^>]*w:styleId="([^"]+)"/g, (m, id) => { left.set(id, (left.get(id) ?? 0) + 1); return m; });
    // Of two styles with one name, the later one is ours.
    z.file("word/styles.xml", x.replace(/<w:style\b[^>]*w:styleId="([^"]+)"[^>]*>[\s\S]*?<\/w:style>/g, (m, id) => { const n = left.get(id)!; left.set(id, n - 1); return n > 1 ? "" : m; })); }
  let n = 0; for (const p of Object.keys(z.files).filter(p => /^word\/(document|header\d*|footer\d*)\.xml$/.test(p)).sort()) z.file(p, (await z.file(p)!.async("string")).replace(/(<wp:docPr\b[^>]*?\bid=")\d+"/g, (_, a) => `${a}${++n}"`));
}
// Writes the package again: the list of contents first, and no entries for empty folders.
async function pack(z: JSZip, type: string) { const o = new JSZip(), names = Object.values(z.files).filter(f => !f.dir).map(f => f.name), first = (n: string) => n === "[Content_Types].xml" ? 0 : n === "_rels/.rels" ? 1 : 2; z.file("[Content_Types].xml", contents(await z.file("[Content_Types].xml")!.async("string"), names));
  for (const n of names.sort((a, b) => first(a) - first(b))) { const d = await z.file(n)!.async("uint8array"); o.file(n, n.endsWith(".xlsx") ? await (await pack(await JSZip.loadAsync(d), "")).arrayBuffer() : d, { createFolders: false }); } return o.generateAsync({ type: "blob", mimeType: type, compression: "DEFLATE" }); }
export async function office(name: string, b: Blob): Promise<Blob> {
  const kind = name.split(".").pop()!.toLowerCase(); if (kind !== "pptx" && kind !== "docx") return b; const z = await JSZip.loadAsync(await b.arrayBuffer()); await (kind === "pptx" ? slides(z) : pages(z)); return pack(z, MAIN[kind]);
}
