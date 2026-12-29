/* =====================================================================
   Everyday speed: a quick log that reads the sentence, swipe to finish,
   and a Today that keeps itself up to date
   ===================================================================== */
function qlTouch(k) { const st = qlState(); (st.touched = st.touched || {})[k] = true; }
const qlWord = s => new RegExp('(?<![\\p{L}\\p{N}])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'u');
const QL_PRE = { win: 'win', action: 'action', todo: 'action', 'to do': 'action', task: 'action', blocker: 'blocker', blocked: 'blocker', private: 'private', note: 'note' };
/* the one person a sentence is about, or null when it could be two */
function qlPerson(text, team) {
  const firsts = {}; team.forEach(e => { const f = firstName(e.name).toLowerCase(); firsts[f] = (firsts[f] || 0) + 1; });
  const lead = /^\s*@?([^:,]{2,60})[:,]\s/u.exec(text), low = s => s.trim().toLowerCase();
  if (lead) { const l = low(lead[1]), hit = team.filter(e => low(e.name) === l || (firstName(e.name).toLowerCase() === l && firsts[l] === 1)); if (hit.length === 1) return { e: hit[0], lead: text.indexOf(lead[0]) + lead[0].length }; }
  const hits = team.filter(e => qlWord(e.name).test(text) || (firsts[firstName(e.name).toLowerCase()] === 1 && firstName(e.name).length > 1 && (qlWord(firstName(e.name)).test(text) || qlWord('@' + firstName(e.name).toLowerCase()).test(text.toLowerCase()))));
  return hits.length === 1 ? { e: hits[0], lead: 0 } : null;
}
/* "by Thursday", "due 15 Jan", "tomorrow" after a request */
function qlDue(text) {
  const t = text.toLowerCase(), now = todayISO(), asks = /^\s*(please\s+)?(remind|follow up|send|ask|book|check|call|share|schedule|give|review|prepare|finish|update|i['’]ll|i will|i need to|need to)\b/.test(t);
  const D = '(today|tomorrow|(?:next\\s+)?(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)(?:day)?|next week|end of (?:the )?week|(?:in )?\\d{1,2} (?:days?|weeks?)|\\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \\d{1,2})(?![a-z0-9])';
  const m = new RegExp('\\b(?:by|due|before|until|within)\\s+(?:on\\s+|the\\s+)?' + D).exec(t) || (asks ? new RegExp('\\b(?:on\\s+)?' + D).exec(t) : null); if (!m) return '';
  const w = m[1], day = parseISO(now).getDay(); let x;
  if (w === 'today') return now; if (w === 'tomorrow') return addDays(now, 1);
  if (w === 'next week') return addDays(weekStartISO(now, S.settings.weekStart), 7);
  if (/^end of/.test(w)) { const e = addDays(weekStartISO(now, S.settings.weekStart), 4); return e < now ? addDays(e, 7) : e; }
  if ((x = /(\d{1,2}) (day|week)/.exec(w))) return addDays(now, x[1] * (x[2] === 'week' ? 7 : 1));
  if ((x = /(?:next\s+)?(sun|mon|tue|wed|thu|fri|sat)/.exec(w)) && !/\d/.test(w)) { const g = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(x[1]); let n = (g - day + 7) % 7 || 7; if (/^next/.test(w) && addDays(now, n) < addDays(weekStartISO(now, S.settings.weekStart), 7)) n += 7; return addDays(now, n); }
  if ((x = /([a-z]{3})[a-z]* (\d{1,2})|(\d{1,2}) ([a-z]{3})/.exec(w))) {
    const mo = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(x[1] || x[4]) + 1, dd = Number(x[2] || x[3]), y = Number(now.slice(0, 4)); if (!mo || !dd) return '';
    const real = yy => { const d = new Date(yy, mo - 1, dd); return d.getMonth() === mo - 1 ? yy + '-' + pad2(mo) + '-' + pad2(dd) : ''; }, a = real(y); return a && a >= now ? a : real(y + 1);
  }
  return '';
}
/* What will be logged. Choices made by hand always win, and a private note never becomes a shared one. */
function qlRead(box) {
  const st = qlState(), hand = st.touched || {}, raw = String((st.draft || {}).text || ''), fixed = box && box.getAttribute('data-eid'), base = st.kind || 'note';
  const out = { eid: fixed || st.eid, kind: base, text: raw.trim(), due: '', owner: '', said: [] };
  if (base === 'feedback' || !raw.trim()) return out;
  let text = raw.trim(); const who = qlPerson(text, activeEngineers());
  if (who && !fixed && !hand.who) { if (who.e.id !== st.eid) out.said.push('who'); out.eid = who.e.id; }
  if (who && who.lead && (fixed ? who.e.id === fixed : out.eid === who.e.id)) text = text.slice(who.lead).trim();
  const pre = /^(win|action|to ?do|task|blocker|blocked|private|note)\s*:\s*/i.exec(text);
  if (pre && !hand.kind) { const k = QL_PRE[pre[1].toLowerCase()]; if (base !== 'private' || k === 'private') { out.kind = k; text = text.slice(pre[0].length); } }
  const due = qlDue(text);
  if (!pre && !hand.kind && base === 'note') { if (/^\s*(is\s+)?(blocked|stuck)\b/i.test(text)) out.kind = 'blocker'; else if (due) out.kind = 'action'; }
  if (out.kind === 'action') { if (due) out.due = due; if (/^\s*(remind me|i['’]ll|i will|i need to)\b/i.test(text)) out.owner = 'Manager'; }
  if (out.kind !== base) out.said.push('kind'); if (out.due) out.said.push('due');
  out.text = text ? text[0].toLocaleUpperCase() + text.slice(1) : text;
  return out;
}
function qlSay(el) {
  const box = qlBox(el), p = box && box.querySelector('.ql-read'); if (!p) return;
  if (box.classList.contains('ql-line')) { const st = qlState(), w = box.querySelector('.ql-who'), k = box.querySelector('.qll-kind'); if (w && w.value && w.value !== '__new') st.eid = w.value; if (k && k.value !== (st.kind || 'note')) { st.kind = k.value; qlTouch('kind'); } }
  const r = qlRead(box), e = engById(r.eid), K = QL_KINDS.find(k => k.id === r.kind);
  p.innerHTML = r.said.length && e ? icon(K.i) + '<span><b>' + esc(tx(K.l)) + '</b> for <b>' + esc(e.name) + '</b>' + (r.due ? ', due <b>' + esc(WEEKDAYS[parseISO(r.due).getDay()] + ' ' + fmtShort(r.due)) + '</b>' : '') + (r.owner === 'Manager' ? ', yours to do' : '') + '</span>' : '';
}
document.addEventListener('input', ev => { if (ev.target.matches && ev.target.matches('[data-ql-box] [data-ql="text"]')) qlSay(ev.target); });
document.addEventListener('change', ev => { const b = ev.target.closest && ev.target.closest('.ql-line'); if (b) { if (ev.target.matches('.qll-kind')) { qlState().kind = ev.target.value; qlTouch('kind'); } qlSay(b); } });

/* swipe an action to the right to finish it; the checkbox does the same */
document.addEventListener('pointerdown', ev => {
  const li = ev.target.closest && ev.target.closest('.todo-list .todo'); if (!li || li.dataset.swipe || ev.pointerType === 'mouse' || !FN || !isPhone()) return;
  const M = FN.motion, chk = li.querySelector('input[type=checkbox]'); if (!chk) return; li.dataset.swipe = '1'; let x = 0, from = 0, run = null;
  const need = () => Math.min(110, li.offsetWidth * .32), put = v => { x = v; li.style.transform = v ? 'translateX(' + v + 'px)' : ''; li.classList.toggle('armed', v >= need()); };
  const to = (goal, velocity, done) => { if (run) run.stop(); run = M.spring({ from: x, to: goal, velocity, response: .3, onframe: put, done: () => { run = null; if (done) done(); } }); };
  M.drag(li, 'x', { can: () => !li.classList.contains('is-done'), grab: () => { if (!run) return false; run.stop(); run = null; return true; }, begin: () => { from = x; },
    move: d => { const v = from + d; put(v < 0 ? -M.rubber(-v, li.offsetWidth) * .4 : v); },
    end: (d, v, cancelled) => {
      const go = !cancelled && x > 24 && x + M.project(v, .99) > need(); if (!go) return to(0, v);
      const finish = () => { chk.checked = true; chk.dispatchEvent(new Event('change', { bubbles: true })); }; if (M.reduced()) { put(0); finish(); } else to(li.offsetWidth + 40, v, finish);
    } });
}, true);

/* the count on the app's icon, and a page that notices a new day */
let dayDrawn = todayISO();
const _renderDaily = render;
render = function () {
  _renderDaily.apply(this, arguments); dayDrawn = todayISO();
  if (S && FN && FN.badge) { let n = 0; try { n = S.meta.sample ? 0 : needsNow42(activeEngineers()).length + FN.owed().late; } catch (e) { n = 0; } FN.badge(n); }
};
const freshDay = () => { if (S && !document.hidden && dayDrawn !== todayISO() && !fnTyping()) render(); };
setInterval(freshDay, 60000); document.addEventListener('visibilitychange', freshDay); window.addEventListener('focus', freshDay);
