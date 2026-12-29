// Combines two copies of the same records that both changed since they last matched.
// base is the last copy both sides agreed on. Anything changed on one side only is taken from that side.
// Only a detail that was changed differently on both sides is a clash, and pick(path) decides those.
const obj = v => v !== null && typeof v === "object" && !Array.isArray(v);
export function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!obj(a) || !obj(b)) return false;
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
  return ka.length === kb.length && ka.every(k => same(a[k], b[k]));
}
const listed = l => Array.isArray(l) && l.every(x => obj(x) && x.id != null), plain = l => Array.isArray(l) && l.every(x => typeof x !== "object");
// Where someone is on the screen, or a value worked out again on each device: never worth a question.
const MINOR = new Set(["seg", "layout", "startedAt", "log", "lastFolderBackup"]), LATER = new Set(["updatedAt", "createdAt", "spent"]);

export function merge3(base, mine, theirs, pick = () => "mine") {
  const clashes = [];
  function go(b, m, t, path) {
    if (same(m, t)) return m;
    const known = b !== undefined && b !== null;
    if (known && same(b, m)) return t;
    if (known && same(b, t)) return m;
    if (m === undefined || t === undefined) return m === undefined ? t : m; // added on one side, or edited on one and deleted on the other: keep it
    const key = path.at(-1);
    if (MINOR.has(key)) return m;
    if (LATER.has(key)) return m > t ? m : t;
    if (obj(m) && obj(t)) {
      if ("h" in m && "t" in m && "h" in t && Object.keys(m).length === 2) return m.t >= t.t ? m : t; // what each side last agreed on
      const out = {}, from = obj(b) ? b : {};
      for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) { const v = take(from[k], m[k], t[k], [...path, k]); if (v !== undefined) out[k] = v; }
      return out;
    }
    if (listed(m) && listed(t)) {
      const at = l => new Map((listed(l) ? l : []).map(x => [x.id, x])), B = at(b), M = at(m), T = at(t), out = [];
      for (const id of new Set([...M.keys(), ...T.keys()])) { const v = take(B.get(id), M.get(id), T.get(id), [...path, { id }]); if (v !== undefined) out.push(v); }
      return out;
    }
    if (plain(m) && plain(t)) { const o = plain(b) ? b : []; return [...m.filter(x => t.includes(x) || !o.includes(x)), ...t.filter(x => !m.includes(x) && !o.includes(x))]; }
    if (typeof m === "string" && typeof t === "string") { // one side only wrote more
      const o = typeof b === "string" ? b : "", a = m.trim(), c = t.trim();
      if (a.includes(o.trim()) && c.includes(o.trim())) { if (a.includes(c)) return m; if (c.includes(a)) return t; }
    }
    clashes.push({ path, mine: m, theirs: t });
    return pick(path, m, t) === "theirs" ? t : m;
  }
  // Something both sides had: gone from one and untouched on the other means it was deleted.
  function take(b, m, t, path) {
    if (b !== undefined) { if (m === undefined && same(b, t)) return undefined; if (t === undefined && same(b, m)) return undefined; }
    return go(b, m, t, path);
  }
  return { value: go(base ?? undefined, mine, theirs, []), clashes };
}

// Puts new values into the objects already on screen, so a form that is open keeps writing to the live record.
export function graft(old, now) {
  if (listed(old) && listed(now)) { const at = new Map(old.map(x => [x.id, x])); old.splice(0, old.length, ...now.map(x => at.has(x.id) ? graft(at.get(x.id), x) : x)); return old; }
  if (!obj(old) || !obj(now)) return now;
  for (const k of Object.keys(old)) if (!(k in now)) delete old[k];
  for (const k of Object.keys(now)) old[k] = graft(old[k], now[k]);
  return old;
}

/* ---------- a clash in words ---------- */
const WORDS = { a: "Answer", q: "Question", due: "Due date", text: "Wording", every: "How often you meet", kind: "What to keep in mind", done: "Kept", start: "Your first day", autolock: "Lock after", bfit: "Buddy fit" };
export function describe(root, path) {
  let v = root, who = "";
  for (const p of path) {
    v = obj(p) ? (Array.isArray(v) ? v.find(x => x?.id === p.id) : undefined) : v?.[p];
    const label = obj(v) && (v.name || v.full || v.text || v.topic || v.title || v.q || v.theme || v.label); if (label) who = String(label);
  }
  const key = [...path].reverse().find(p => typeof p === "string" && !/^\d/.test(p)) || "Record";
  const what = WORDS[key] || key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, c => c.toUpperCase()).toLowerCase().replace(/^./, c => c.toUpperCase());
  return { who, what };
}
export const show = v => typeof v === "boolean" ? (v ? "Yes" : "No") : v === "" || v == null ? "Empty" : typeof v === "object" ? (Array.isArray(v) ? `A list of ${v.length}` : "Several details") : String(v);
