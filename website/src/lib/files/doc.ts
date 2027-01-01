// One description of a document. The page shows it, and Word and PowerPoint files are made from it.
export type Tone = "good" | "watch" | "bad" | "none";
export type Block =
  | { k: "p"; t: string } | { k: "list"; l: string[] } | { k: "h"; t: string }
  | { k: "facts"; l: [string, string, Tone?][] } | { k: "bars"; l: { t: string; v: number; s: string; tone?: Tone; at?: number }[] }
  | { k: "table"; head: string[]; rows: (string | { t: string; tone: Tone })[][]; w?: number[] }
  | { k: "trend"; t: string; unit: string; target: number | null; l: { d: string; v: number }[] };
export type Sec = { t: string; b: Block[] };
export type Doc = { file: string; title: string; sub: string; secs: Sec[] };
export type Look = { primary: string; accent: string; head: string; body: string; footer: string; logo: string; name: string };
export const LOOK: Look = { primary: "0B1C4D", accent: "1F6FE5", head: "Calibri", body: "Calibri", footer: "", logo: "", name: "" };
export const TONES: Record<Tone, string> = { good: "128A5B", watch: "B86E00", bad: "CF2F3F", none: "566079" };
const has = (b: Block) => b.k === "p" || b.k === "h" ? !!b.t.trim() : b.k === "table" ? b.rows.length > 0 : b.l.length > 0;
// Empty parts are left out, so a file never has blank headings.
export const clean = (d: Doc): Doc => ({ ...d, secs: d.secs.map(s => ({ ...s, b: s.b.filter(has) })).map(s => ({ ...s, b: s.b.filter((b, i) => b.k !== "h" || (s.b[i + 1] && s.b[i + 1].k !== "h")) })).filter(s => s.b.length) });
export const asText = (d: Doc) => [d.title, d.sub, ...d.secs.map(s => [s.t, ...s.b.map(b => b.k === "p" || b.k === "h" ? b.t : b.k === "list" ? b.l.map(x => "- " + x).join("\n") : b.k === "facts" ? b.l.map(x => `- ${x[1]}: ${x[0]}`).join("\n") : b.k === "bars" ? b.l.map(x => `- ${x.t}: ${x.s}`).join("\n") : b.k === "trend" ? "" : b.rows.map(r => "- " + r.map(c => typeof c === "string" ? c : c.t).filter(Boolean).join(", ")).join("\n"))].filter(Boolean).join("\n"))].filter(Boolean).join("\n\n");
// Text written by hand: lines starting with a dash become a list.
export function prose(t: unknown): Block[] { const out: Block[] = []; for (const line of String(t ?? "").split("\n").map(x => x.trim()).filter(Boolean)) { const m = /^[-•*]\s+(.*)/.exec(line), last = out.at(-1); if (m) { if (last?.k === "list") last.l.push(m[1]); else out.push({ k: "list", l: [m[1]] }); } else out.push({ k: "p", t: line }); } return out; }
export const x = (s: unknown) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const rtl = (s: string) => /^[^A-Za-z\u0590-\u08ff]*[\u0590-\u08ff]/.test(s);
export const bytes = (data: string) => Uint8Array.from(atob(data.split(",")[1] ?? ""), c => c.charCodeAt(0));
export const mix = (a: string, b: string, t: number) => [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("").toUpperCase();
const lum = (h: string) => [0, 2, 4].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
// Dark enough to read on white, and to carry white text.
export const dark = (h: string, min = 4.5) => { let c = h; for (let i = 0; i < 40 && 1.05 / (lum(c) + .05) < min; i++) c = mix(c, "000000", .07); return c; };
export function look(b?: Partial<Look>): Look { const hex = (v: string | undefined, d: string) => { const h = (v ?? "").replace("#", "").toUpperCase(); return /^[0-9A-F]{6}$/.test(h) ? h : d; }; return { ...LOOK, ...Object.fromEntries(Object.entries(b ?? {}).filter(([, v]) => v)), primary: dark(hex(b?.primary, LOOK.primary), 7), accent: dark(hex(b?.accent, LOOK.accent)) } as Look; }
export async function size(logo: string): Promise<{ w: number; h: number }> { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok({ w: i.naturalWidth || 1, h: i.naturalHeight || 1 }); i.onerror = no; i.src = logo; }); }
