// Outlook and Teams without an account link: drafts that open filled in, and files the person saves from Microsoft 365.
// Nothing here talks to Microsoft. A draft is a link the person opens; a file is read in this browser.
const q = o => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&"); // %20, never +
const pad = n => String(n).padStart(2, "0");
export const stampOf = d => { const o = -d.getTimezoneOffset(), a = Math.abs(o); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00${o < 0 ? "-" : "+"}${pad(Math.floor(a / 60))}:${pad(a % 60)}`; };
export const people = to => String(to || "").split(/[;,\s]+/).filter(x => /^[^\s@;,]+@[^\s@;,]+$/.test(x));
const host = kind => kind === "home" ? "https://outlook.live.com" : "https://outlook.office.com";
export const LONG = 3500; // past this a link may be cut short, so the text is pasted instead
export const links = {
  event: (m, kind) => `${host(kind)}/calendar/0/deeplink/compose?${q({ path: "/calendar/action/compose", rru: "addevent", subject: m.subject, body: m.body, startdt: stampOf(m.start), enddt: stampOf(m.end), to: people(m.to).join(",") })}`,
  mail: (m, kind) => `${host(kind)}/mail/deeplink/compose?${q({ to: people(m.to).join(";"), subject: m.subject, body: m.body })}`,
  meeting: m => `https://teams.microsoft.com/l/meeting/new?${q({ subject: m.subject, startTime: stampOf(m.start), endTime: stampOf(m.end), content: m.body, attendees: people(m.to).join(",") })}`,
  chat: m => `https://teams.microsoft.com/l/chat/0/0?${q({ users: people(m.to).join(","), message: m.body })}`,
  email: m => `mailto:${people(m.to).map(x => encodeURIComponent(x).replace(/%40/g, "@")).join(",")}?${q({ subject: m.subject, body: String(m.body || "").replace(/\n/g, "\r\n") })}`
};

/* ---------- a calendar saved as an .ics file ---------- */
// Outlook writes Windows' own names for time zones.
const ZONES = { "Egypt": "Africa/Cairo", "Arab": "Asia/Riyadh", "Arabian": "Asia/Dubai", "Arabic": "Asia/Baghdad", "Jordan": "Asia/Amman", "Middle East": "Asia/Beirut", "Syria": "Asia/Damascus", "Israel": "Asia/Jerusalem", "West Bank": "Asia/Hebron", "Turkey": "Europe/Istanbul", "Libya": "Africa/Tripoli", "Sudan": "Africa/Khartoum", "Morocco": "Africa/Casablanca", "W. Central Africa": "Africa/Lagos", "E. Africa": "Africa/Nairobi", "South Africa": "Africa/Johannesburg", "GMT": "Europe/London", "Greenwich": "Atlantic/Reykjavik", "W. Europe": "Europe/Berlin", "Romance": "Europe/Paris", "Central Europe": "Europe/Budapest", "Central European": "Europe/Warsaw", "FLE": "Europe/Kyiv", "GTB": "Europe/Bucharest", "E. Europe": "Europe/Chisinau", "Russian": "Europe/Moscow", "Iran": "Asia/Tehran", "Azerbaijan": "Asia/Baku", "Georgian": "Asia/Tbilisi", "Pakistan": "Asia/Karachi", "India": "Asia/Kolkata", "Bangladesh": "Asia/Dhaka", "SE Asia": "Asia/Bangkok", "China": "Asia/Shanghai", "Singapore": "Asia/Singapore", "Tokyo": "Asia/Tokyo", "Korea": "Asia/Seoul", "AUS Eastern": "Australia/Sydney", "New Zealand": "Pacific/Auckland", "Eastern": "America/New_York", "Central": "America/Chicago", "Mountain": "America/Denver", "US Mountain": "America/Phoenix", "Pacific": "America/Los_Angeles", "Atlantic": "America/Halifax", "E. South America": "America/Sao_Paulo" };
const known = z => { try { new Intl.DateTimeFormat("en", { timeZone: z }); return z; } catch { return null; } };
const zone = id => { const s = String(id).trim(); return ZONES[s.replace(/ (Standard|Daylight) Time$/, "")] || known(s.replace(/^\/.*?\/(?=[A-Z][a-z]+\/)/, "")); };
const offset = (utc, z) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(utc).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - utc; };
// Wall-clock time somewhere, as a moment.
const moment = (wall, z) => { if (z == null) { const d = new Date(wall); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()); } if (typeof z === "number") return new Date(wall - z); const first = wall - offset(wall, z); return new Date(wall - offset(first, z)); };
const clean = s => s.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();
const DAY = 864e5, WD = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function* days(first, rule, till) { // the dates a repeating meeting falls on, as UTC midnights
  const r = Object.fromEntries(rule.split(";").map(x => x.split("="))), step = +r.INTERVAL || 1, max = +r.COUNT || Infinity, d0 = new Date(first), by = (r.BYDAY || "").split(",").filter(Boolean).map(x => /^([+-]?\d+)?(\w\w)$/.exec(x)).filter(Boolean);
  const end = r.UNTIL ? Date.UTC(+r.UNTIL.slice(0, 4), r.UNTIL.slice(4, 6) - 1, +r.UNTIL.slice(6, 8)) + (r.UNTIL.length > 8 ? DAY : 0) : Infinity, wk = Math.max(0, WD.indexOf(r.WKST || "MO")), week = t => Math.floor((t / DAY + 4 - wk) / 7), pos = (r.BYSETPOS || "").split(",").filter(Boolean).map(Number), md = (r.BYMONTHDAY || "").split(",").filter(Boolean).map(Number);
  let n = 0;
  for (let t = first; t <= Math.min(till, end) && n < max; t += DAY) {
    const d = new Date(t), w = WD[d.getUTCDay()], date = d.getUTCDate(), size = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(), months = (d.getUTCFullYear() - d0.getUTCFullYear()) * 12 + d.getUTCMonth() - d0.getUTCMonth();
    let hit = false;
    if (r.FREQ === "DAILY") hit = !((t - first) / DAY % step) && (!by.length || by.some(b => b[2] === w));
    else if (r.FREQ === "WEEKLY") hit = !((week(t) - week(first)) % step) && (by.length ? by.some(b => b[2] === w) : w === WD[d0.getUTCDay()]);
    else if (r.FREQ === "MONTHLY" || r.FREQ === "YEARLY") {
      if (r.FREQ === "YEARLY" ? months % (12 * step) : months % step) continue;
      if (by.length && pos.length) { const all = []; for (let i = 1; i <= size; i++) if (by.some(b => b[2] === WD[new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), i)).getUTCDay()])) all.push(i); hit = pos.some(p => all.at(p > 0 ? p - 1 : p) === date); }
      else if (by.length) hit = by.some(b => b[2] === w && (!b[1] || (+b[1] > 0 ? Math.ceil(date / 7) === +b[1] : Math.ceil((size - date + 1) / 7) === -b[1])));
      else hit = md.length ? md.some(x => x > 0 ? x === date : size + x + 1 === date) : date === d0.getUTCDate();
    } else hit = t === first;
    if (hit) { n++; yield t; }
  }
}
// The next time each meeting in the file takes place, soonest first.
export function readCalendar(text, now = Date.now(), ahead = 56) {
  if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error("not-calendar");
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n"), offsets = {}, raw = [], till = now + ahead * DAY; let e = null, tz = null, part = null, inner = 0, guessed = false;
  for (const l of lines) {
    const at = /^((?:[^":]|"[^"]*")*):(.*)$/s.exec(l); if (!at) continue; const [name, ...params] = at[1].match(/(?:[^";]|"[^"]*")+/g) || [], K = name?.toUpperCase(), v = at[2];
    const P = Object.fromEntries(params.map(x => { const i = x.indexOf("="); return [x.slice(0, i).toUpperCase(), x.slice(i + 1).replace(/^"|"$/g, "")]; }));
    if (K === "BEGIN") { const b = v.toUpperCase(); if (b === "VEVENT") e = { people: [], ex: [] }; else if (e) inner++; else if (b === "VTIMEZONE") tz = {}; else if (tz) part = b; continue; }
    if (K === "END") { const b = v.toUpperCase(); if (b === "VEVENT") { raw.push(e); e = null; inner = 0; } else if (e) inner--; else if (b === "VTIMEZONE") { if (tz.id && tz.off != null) offsets[tz.id] = tz.off; tz = null; } continue; }
    if (tz) { if (K === "TZID") tz.id = v.replace(/^"|"$/g, ""); if (K === "TZOFFSETTO" && (part === "STANDARD" || tz.off == null)) { const m = /^([+-])(\d\d)(\d\d)/.exec(v); if (m) tz.off = (m[1] === "-" ? -1 : 1) * (m[2] * 60 + +m[3]) * 6e4; } continue; }
    if (!e || inner) continue;
    const when = s => { const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(s.trim()); return m && { wall: Date.UTC(+m[1], m[2] - 1, +m[3], +m[4] || 0, +m[5] || 0), day: !m[4], z: m[7] ? 0 : P.TZID ?? null }; };
    if (K === "SUMMARY") e.title = clean(v); else if (K === "UID") e.uid = v; else if (K === "RRULE") e.rule = v.toUpperCase(); else if (K === "STATUS") e.off = v.toUpperCase() === "CANCELLED"; else if (K === "DURATION") { const m = /P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(v) || []; e.long = ((+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0)) * 6e4; }
    else if (K === "DTSTART") e.start = when(v); else if (K === "DTEND") e.end = when(v); else if (K === "RECURRENCE-ID") e.instead = when(v); else if (K === "EXDATE") e.ex.push(...v.split(",").map(when).filter(Boolean));
    else if (K === "ATTENDEE" || K === "ORGANIZER") e.people.push({ email: v.replace(/^mailto:/i, "").trim().toLowerCase(), name: P.CN || "" });
  }
  const spot = w => { let z = w.z; if (typeof z === "string") { const id = z; z = zone(id) ?? offsets[id] ?? null; if (z == null || typeof z === "number") guessed = true; } return moment(w.wall, z); };
  const moved = new Set(raw.filter(x => x.instead && x.uid).map(x => x.uid + +spot(x.instead))), best = new Map();
  for (const x of raw) {
    if (!x.start || x.start.day || x.off || !x.title) continue; // all-day entries aren't meetings
    const len = x.long || (x.end ? Math.max(0, spot(x.end) - spot(x.start)) : 0), mid = x.start.wall - x.start.wall % DAY, ex = new Set(x.ex.map(d => d.day ? "d" + d.wall : +spot(d)));
    for (const t of x.rule && !x.instead ? days(mid, x.rule, till + DAY) : [mid]) {
      const at = spot({ ...x.start, wall: t + x.start.wall % DAY }); if (+at + len < now) continue; if (+at > till) break;
      if (ex.has(+at) || ex.has("d" + t) || !x.instead && moved.has(x.uid + +at)) continue;
      const key = x.uid || x.title, had = best.get(key); if (!had || at < had.start) best.set(key, { title: x.title, start: at, mins: Math.round(len / 6e4), people: x.people, repeats: !!x.rule || !!x.instead });
      break;
    }
  }
  return { guessed, events: [...best.values()].sort((a, b) => a.start - b.start) };
}
const words = s => String(s || "").toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
const holds = (hay, needle) => needle.length > 0 && hay.some((_, i) => needle.every((w, k) => hay[i + k] === w));
// Who a meeting is with. who: [{ key, name, email }]. Only a clear answer counts.
export function matchTo(event, who) {
  const seen = new Set(event.people.map(p => p.email)), title = words(event.title);
  if (seen.size && seen.size <= 2) { const m = who.filter(w => w.email && seen.has(w.email.toLowerCase())); if (m.length === 1) return m[0].key; }
  const full = who.filter(w => words(w.name).length > 1 && holds(title, words(w.name))); if (full.length) return full.length === 1 ? full[0].key : "";
  if (seen.size > 2 && !/1\s*[:x-]\s*1|one.on.one/i.test(event.title)) return "";
  const short = who.filter(w => title.includes(words(w.name)[0])); return short.length === 1 && (/1\s*[:x-]\s*1|one.on.one|catch.?up|check.?in|sync/i.test(event.title) || title.length <= 4) ? short[0].key : "";
}

/* ---------- a Teams transcript, saved as .vtt or .docx ---------- */
async function unzip(buf, want) {
  const v = new DataView(buf); let e = v.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error("not-zip");
  for (let i = 0, p = v.getUint32(e + 16, true); i < v.getUint16(e + 10, true); i++) {
    const n = v.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(buf, p + 46, n));
    if (name === want) { const at = v.getUint32(p + 42, true), from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), bytes = buf.slice(from, from + v.getUint32(p + 20, true)); return v.getUint16(p + 10, true) ? new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() : new TextDecoder().decode(bytes); }
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  throw new Error("not-word");
}
const secs = s => s.split(":").reduce((a, x) => a * 60 + parseFloat(x), 0);
const T = String.raw`(?:\d{1,2}:)?\d{1,2}:\d{1,2}(?:[.,]\d+)?`;
function fromVtt(text) {
  const out = [], ents = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
  for (const block of text.replace(/\r\n?/g, "\n").split(/\n{2,}/)) {
    const l = block.split("\n"), i = l.findIndex(x => x.includes("-->")); if (i < 0) continue;
    const at = secs(new RegExp(T).exec(l[i])?.[0] || "0"), body = l.slice(i + 1).join(" "), tags = [...body.matchAll(/<v(?:\.[^\s>]*)?\s+([^>]*)>([\s\S]*?)(?=<\/v>|<v[\s.]|$)/g)];
    for (const [, who, say] of tags.length ? tags : [[0, "", body]]) out.push({ who: ents(who).trim(), at, text: ents(say.replace(/<[^>]*>/g, "")).trim() });
  }
  return out;
}
function fromLines(lines) {
  const out = [], head = new RegExp(`^(.{1,80}?)\\s+(${T})$`), span = new RegExp(`^(${T})\\s*-->`); let cur = null, name = false;
  for (const raw of lines) {
    const l = raw.trim(); if (!l) continue; let m;
    if ((m = span.exec(l))) { out.push(cur = { who: "", at: secs(m[1]), text: "" }); name = true; continue; }
    if ((m = head.exec(l)) && !/[.?!:,]$/.test(m[1])) { out.push(cur = { who: m[1].trim(), at: secs(m[2]), text: "" }); name = false; continue; }
    if (!cur) continue; if (name) { cur.who = l; name = false; continue; }
    cur.text += (cur.text ? " " : "") + l;
  }
  return out;
}
export async function readTranscript(name, buf) {
  let cues;
  if (/\.docx$/i.test(name)) {
    const xml = new DOMParser().parseFromString(await unzip(buf, "word/document.xml"), "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", lines = [];
    for (const p of xml.getElementsByTagNameNS(W, "p")) { let s = ""; for (const n of p.getElementsByTagNameNS(W, "*")) s += n.localName === "t" ? n.textContent : n.localName === "tab" && n.parentNode.localName === "r" ? "\t" : n.localName === "br" || n.localName === "cr" ? "\n" : ""; lines.push(...s.split("\n")); }
    cues = fromLines(lines);
  } else { const t = new TextDecoder().decode(buf).replace(/^\uFEFF/, ""); cues = /^WEBVTT/.test(t) ? fromVtt(t) : fromLines(t.split(/\r?\n/)); }
  const out = []; for (const c of cues) { if (!c.text) continue; const l = out.at(-1); if (l && l.who === c.who && c.at - l.to < 20) { l.text += " " + c.text; l.to = c.at; } else out.push({ ...c, to: c.at }); }
  if (!out.length) throw new Error("not-transcript");
  return { cues: out, speakers: [...new Set(out.map(c => c.who).filter(Boolean))], length: Math.max(...cues.map(c => c.at)) };
}
// Sentences that sound like someone took something on. side: the speaker's own promise, a request to the other, or both.
const OWN = /\b(i['’]?ll|i will|i['’]m going to|i am going to|i can (send|check|share|do|ask|look|take|get|set|write|arrange|help)|let me (send|check|share|ask|look|take|get|set|write|arrange|follow|come back|find|see if)|i need to|i have to|i promise)\b|(^|\s)(سأ\p{L}+|ه(?:ابعت|بعت|عمل|كلم|شوف|جهز|راجع|خلص)\p{L}*|حابعت|حعمل)(?!\p{L})/iu;
const ASK = /\b((can|could|would|will) you|please|you (will|should|need to|have to)|you['’]ll|i (need|want|would like) you to)\b|(^|\s)(ممكن (?:ت\p{L}+)|محتاجك|ياريت|يا ريت|لو سمحت)(?!\p{L})/iu;
const BOTH = /\b(action item|next step|we (need to|should|will|agreed)|we['’]ll|let['’]s|follow[- ]?up|deadline)\b|(^|\s)(لازم|اتفقنا)(?!\p{L})/iu;
const CHAT = /\b(let me know|let me share (my|the) screen|(can|could) you (hear|see|repeat|say)|i['’]ll be (honest|back|right)|let['’]s (start|begin|see|move|go)|thank you|see you|i will say)\b/i;
export function likely(cues, max = 40) {
  const out = [];
  for (const c of cues) for (const s of c.text.split(/(?<=[.!?؟])\s+/)) {
    const text = s.trim(); if (text.split(/\s+/).length < 4 || text.length > 300 || CHAT.test(text)) continue;
    const side = OWN.test(text) ? "own" : ASK.test(text) ? "ask" : BOTH.test(text) ? "both" : ""; if (side) out.push({ who: c.who, at: c.at, text, side });
  }
  return out.slice(0, max);
}
export const same = (a, b) => { const x = words(a), y = words(b); return !!x.length && !!y.length && (holds(x, y) || holds(y, x) || x[0] === y[0]); };
