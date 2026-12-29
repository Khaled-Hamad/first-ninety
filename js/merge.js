// Keeps the notebook (people, 1:1s, promises) and the team records in step.
// Each side remembers what it last agreed on, inside its own copy. So an edit or a deletion is only passed on
// by the side where it really happened, and an older copy from another device never undoes newer work.
const J = JSON.stringify;
const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const norm = n => String(n || "").trim().toLowerCase().replace(/\s+/g, " ");
const TYPE = { "person-1": "discovery", "person-4": "monthly", "person-5": "quarterly" };

// B is the notebook, M the team records, make builds blank records on the team side, plan holds the meeting templates.
export function merge(B, M, make, plan, uid) {
  const out = { book: false, work: false };
  if (!M || M.meta.sample) return out; // the fictional team never mixes with real people
  const bs = (B.link ||= { seen: {} }).seen, ms = (M.fn ||= { seen: {} }).seen, now = Date.now();
  const agree = (key, v) => { const h = hash(J(v)); if (bs[key]?.h !== h) { bs[key] = { h, t: now }; out.book = true; } if (ms[key]?.h !== h) { ms[key] = { h, t: now }; out.work = true; } };
  const forget = key => { if (bs[key]) { delete bs[key]; out.book = true; } if (ms[key]) { delete ms[key]; out.work = true; } };
  // Compares both values and copies the one that changed to the other side.
  function settle(key, b, m, toWork, toBook) {
    if (J(b) === J(m)) return agree(key, b);
    const sb = bs[key], sm = ms[key], bc = !sb || sb.h !== hash(J(b)), mc = !sm || sm.h !== hash(J(m));
    if (bc || (!mc && sb.t >= sm.t)) { if (bc || !mc) { toWork(b); out.work = true; return agree(key, b); } }
    toBook(m); out.book = true; agree(key, m);
  }

  /* ---- you and your manager ---- */
  const me = B.prep.me, st = M.settings, blank = (v, d) => !v || v === d ? "" : v;
  if (!ms.me) { // first time: each side fills the other's gaps
    const f = [["full", "managerName"], ["role", "managerTitle", "People Manager"], ["team", "teamName", "My team"], ["mgrName", "myManager"]];
    for (const [a, b, d] of f) { const x = me[a] || "", y = blank(st[b], d); if (!x && y) { me[a] = y; out.book = true; } }
    if (!me.full && me.first) { me.full = me.first; out.book = true; }
  }
  settle("me", [me.full || "", me.role || "", me.team || "", me.mgrName || "", B.start], [st.managerName || "", blank(st.managerTitle, "People Manager"), blank(st.teamName, "My team"), st.myManager || "", st.day1],
    v => { st.managerName = v[0]; st.managerTitle = v[1] || "People Manager"; st.teamName = v[2] || "My team"; st.myManager = v[3]; st.day1 = v[4]; },
    v => { me.full = v[0]; me.first ||= v[0].split(" ")[0]; me.role = v[1]; me.team = v[2]; me.mgrName = v[3]; if (/^\d{4}-\d\d-\d\d$/.test(v[4])) B.start = v[4]; });

  /* ---- people ---- */
  const engine = id => M.engineers.find(e => e.id === id), dropPerson = p => {
    B.people = B.people.filter(q => q !== p); B.sessions = B.sessions.filter(x => x.pid !== p.id); B.promises = B.promises.filter(q => q.who !== p.name); delete B.dates[p.id]; delete B.prep.topics[p.id]; out.book = true;
  }, dropEngineer = e => {
    M.engineers = M.engineers.filter(x => x !== e); delete M.private[e.id]; Object.values(M.manager.spof).forEach(s => { if (s.primary === e.id) s.primary = ""; if (s.backup === e.id) s.backup = ""; }); out.work = true;
  };
  const taken = new Set(B.people.map(p => p.eid).filter(Boolean));
  for (const p of [...B.people]) {
    if (!p.eid) { const twin = M.engineers.find(e => !taken.has(e.id) && norm(e.name) === norm(p.name)); p.eid = twin ? twin.id : make.uid("e"); taken.add(p.eid); out.book = true; }
    let e = engine(p.eid);
    if (!e) {
      if (ms["e" + p.eid]) { dropPerson(p); forget("e" + p.eid); continue; } // deleted in the team records
      M.engineers.push(e = make.engineer(p.name, { id: p.eid })); out.work = true;
    }
    if (!ms["e" + e.id] && !bs["e" + e.id]) {
      if (!p.role && e.title) { p.role = e.title; out.book = true; } if (!p.joinDate && e.startDate) { p.joinDate = e.startDate; out.book = true; } if (e.status === "Moved on" && !p.gone) { p.gone = true; out.book = true; }
    }
    settle("e" + e.id, [p.name, p.role || "", p.joinDate || "", !!p.gone], [e.name, e.title || "", e.startDate || "", e.status === "Moved on"],
      v => { e.name = v[0]; e.title = v[1]; e.startDate = v[2]; if (v[3]) e.status = "Moved on"; else if (e.status === "Moved on") e.status = "Active"; },
      v => { B.promises.forEach(q => { if (q.who === p.name) q.who = v[0]; }); p.name = v[0]; p.role = v[1]; p.joinDate = v[2]; p.gone = v[3]; });
  }
  for (const e of [...M.engineers]) {
    if (B.people.some(p => p.eid === e.id)) continue;
    if (bs["e" + e.id]) { dropEngineer(e); forget("e" + e.id); continue; } // removed in the notebook
    B.people.push({ id: uid(), eid: e.id, name: e.name, role: e.title || "", joinDate: e.startDate || "", gone: e.status === "Moved on", kind: "none", every: 7 }); out.book = true;
    agree("e" + e.id, [e.name, e.title || "", e.startDate || "", e.status === "Moved on"]);
  }

  /* ---- finished meetings: questions and answers go across as they are ---- */
  function meeting(x, list, create) {
    const key = "s" + x.id, id = "fn-" + x.id, segs = plan[x.tpl].segs;
    let s = list.find(r => r.id === id);
    if (!s) { if (ms[key]) return; list.push(s = create(id)); s.date = x.date; s.qa = []; out.work = true; } // deleted over there: the notebook keeps its own copy
    const mine = [], order = k => { const m = /^(\d+)\.(\d+)$/.exec(k); return m ? m[1] * 1000 + +m[2] : (x.extra.find(e => e.id === k)?.seg ?? 99) * 1000 + 900; };
    Object.entries(x.answers).filter(([, a]) => a.a.trim()).sort((a, b) => order(a[0]) - order(b[0])).forEach(([k, a]) => mine.push([k, a.q, a.a]));
    Object.entries(x.notes).filter(([, t]) => t.trim()).forEach(([i, t]) => mine.push(["n" + i, "Notes: " + (segs[i]?.t || ""), t]));
    settle(key, [x.date, mine], [s.date, (s.qa || []).filter(q => String(q.a || "").trim()).map(q => [q.id, q.q, q.a])],
      v => { s.date = v[0]; s.qa = v[1].map(([i, q, a]) => ({ id: i, q, a })); },
      v => {
        x.date = v[0]; const had = new Set(mine.map(m => m[0]));
        for (const [k, q, a] of v[1]) {
          had.delete(k); const n = /^n(\d+)$/.exec(k);
          if (n) x.notes[n[1]] = a; else { if (!/^\d+\.\d+$/.test(k) && !x.extra.some(e => e.id === k)) x.extra.push({ id: k, seg: segs.length - 1, q }); x.answers[k] = { q, a }; }
        }
        for (const k of had) { const n = /^n(\d+)$/.exec(k); if (n) delete x.notes[n[1]]; else delete x.answers[k]; }
      });
  }
  const lists = p => engine(p.eid)?.sessions;
  for (const x of B.sessions.filter(x => x.done)) {
    if (x.track === "manager") meeting(x, M.manager.upward, id => ({ id, type: "Weekly sync", date: x.date, with: me.mgrName || "", wins: [], risks: [], asks: [] }));
    else if (x.track === "person") { const p = B.people.find(q => q.id === x.pid), e = p && engine(p.eid); if (e) meeting(x, e.sessions, id => Object.assign(make.session(e, TYPE[x.tpl] || "weekly"), { id })); }
  }
  // Meetings deleted in the notebook leave the team records too.
  for (const key of Object.keys(bs).filter(k => k[0] === "s" && !B.sessions.some(x => "s" + x.id === k))) {
    const id = "fn-" + key.slice(1), cut = l => { const i = l.findIndex(s => s.id === id); if (i >= 0) { l.splice(i, 1); out.work = true; } };
    M.engineers.forEach(e => cut(e.sessions)); cut(M.manager.upward); forget(key);
  }
  for (const p of B.people) { // 1:1s held only in the team records count towards the rhythm
    const log = (lists(p) || []).filter(s => !s.id.startsWith("fn-") && s.type !== "adhoc" && s.date).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 12).map(s => ({ id: s.id, t: s.type, d: s.date }));
    if (J(log) !== J(p.log || [])) { p.log = log; out.book = true; }
  }

  /* ---- promises and action items ---- */
  const asAction = q => [q.text, q.by === "me", q.due || "", !!q.done], asPromise = a => [a.text, a.owner !== "Engineer" && a.owner !== "Other", a.due || "", !!a.status && a.status !== "Open"];
  const write = a => v => { a.text = v[0]; if (asPromise(a)[1] !== v[1]) a.owner = v[1] ? "Manager" : "Engineer"; a.due = v[2]; if (asPromise(a)[3] !== v[3]) a.status = v[3] ? "Done" : "Open"; };
  const read = q => v => { q.text = v[0]; q.by = v[1] ? "me" : "them"; q.due = v[2]; q.done = v[3]; };
  const cutPromise = q => { B.promises = B.promises.filter(x => x !== q); out.book = true; };
  for (const p of B.people) {
    const e = engine(p.eid); if (!e) continue;
    const find = id => { for (const s of e.sessions) { const a = (s.actions || []).find(a => a.id === id); if (a) return [s, a]; } return null; };
    for (const q of B.promises.filter(q => q.who === p.name)) {
      const own = !q.id.startsWith("a-"), aid = own ? "p-" + q.id : q.id.slice(2), key = "a" + aid; let hit = find(aid);
      const home = own && q.sid && e.sessions.find(s => s.id === "fn-" + q.sid);
      if (hit && home && hit[0].id === "fn-promises") { // the 1:1 it was made in is finished now
        hit[0].actions.splice(hit[0].actions.indexOf(hit[1]), 1); (home.actions ||= []).push(hit[1]); hit[0] = home; out.work = true;
      }
      if (!hit) {
        if (ms[key] && (!own || home || e.sessions.some(s => s.id === "fn-promises"))) { cutPromise(q); forget(key); continue; } // deleted in the team records
        if (!own) { q.id = q.id.slice(2) + "-kept"; out.book = true; continue; }
        if (q.done && !home) continue; // old, already kept
        let s = home || e.sessions.find(s => s.id === "fn-promises");
        if (!s) { e.sessions.push(s = { id: "fn-promises", type: "adhoc", date: new Date().toLocaleDateString("en-CA"), topic: "Promises", agendaShared: false, notes: "", actions: [], blockers: [], feedback: [] }); }
        const a = { id: aid, text: "", owner: "Manager", due: "", status: "Open" }; write(a)(asAction(q)); (s.actions ||= []).push(a); out.work = true; hit = [s, a];
      }
      settle(key, asAction(q), asPromise(hit[1]), write(hit[1]), read(q));
    }
    for (const s of e.sessions) for (const a of [...(s.actions || [])]) {
      const own = a.id.startsWith("p-"), pid = own ? a.id.slice(2) : "a-" + a.id, key = "a" + a.id;
      if (!String(a.text || "").trim() || B.promises.some(q => q.id === pid)) continue;
      if (bs[key]) { if (own) s.actions.splice(s.actions.indexOf(a), 1); else a.status = a.status === "Done" ? "Done" : "Dropped"; out.work = true; forget(key); if (!own) a.fnDropped = true; continue; }
      if (own || a.fnDropped || asPromise(a)[3]) continue;
      const q = { id: pid, text: "", by: "me", who: p.name, due: "", done: false, sid: null }; read(q)(asPromise(a)); B.promises.push(q); out.book = true; agree(key, asAction(q));
    }
  }
  for (const e of M.engineers) { // the holder for promises made outside a 1:1 goes once it's empty
    const i = e.sessions.findIndex(s => s.id === "fn-promises" && !s.actions?.length && !String(s.notes || "").trim()); if (i >= 0) { e.sessions.splice(i, 1); out.work = true; }
  }
  return out;
}
