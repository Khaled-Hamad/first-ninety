/* =====================================================================
   Bulk import & fill-in templates
   Read .xlsx / .csv / pasted rows → check every row (dry run) → import → undo.
   ===================================================================== */

/* ------------------------------ readers ------------------------------ */
function xEls(node, name) { return node ? Array.from(node.getElementsByTagNameNS('*', name)) : []; }
function xKids(node, name) { return node ? Array.from(node.children).filter(x => x.localName === name) : []; }
function colIndex(a) { const m = /^([A-Z]+)/i.exec(a || ''); if (!m) return -1; let n = 0; for (const ch of m[1].toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; }
function excelToISO(n) { const d = new Date(Math.round(n * 864e5) + Date.UTC(1899, 11, 30)); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
function isDateFmt(code) { const c = String(code || '').replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, ''); return /[dy]/i.test(c); }
async function readXlsx(buf) {
  const zip = await JSZip.loadAsync(buf);
  const P = new DOMParser();
  const xml = async path => { const f = zip.file(path); return f ? P.parseFromString(await f.async('string'), 'application/xml') : null; };
  const wb = await xml('xl/workbook.xml');
  if (!wb) throw new Error('This file is not an Excel workbook (.xlsx).');
  const rels = await xml('xl/_rels/workbook.xml.rels');
  const relMap = {}; xEls(rels, 'Relationship').forEach(r => { relMap[r.getAttribute('Id')] = r.getAttribute('Target'); });
  const sst = await xml('xl/sharedStrings.xml');
  const strings = xEls(sst, 'si').map(si => xEls(si, 't').filter(t => !t.parentNode || t.parentNode.localName !== 'rPh').map(t => t.textContent).join(''));
  const styles = await xml('xl/styles.xml');
  const custom = {}; xEls(styles, 'numFmt').forEach(n => { custom[n.getAttribute('numFmtId')] = n.getAttribute('formatCode') || ''; });
  const dateXf = new Set();
  xKids(xEls(styles, 'cellXfs')[0], 'xf').forEach((xf, i) => {
    const id = Number(xf.getAttribute('numFmtId') || 0);
    if ((id >= 14 && id <= 17) || id === 22 || (id >= 27 && id <= 36) || (id >= 50 && id <= 58) || (custom[id] && isDateFmt(custom[id]))) dateXf.add(i);
  });
  const sheets = [];
  for (const sh of xEls(wb, 'sheet')) {
    const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sh.getAttribute('r:id');
    let target = relMap[rid]; if (!target) continue;
    target = target.replace(/^\/+/, ''); if (!/^xl\//.test(target)) target = 'xl/' + target;
    const doc = await xml(target); if (!doc) continue;
    const rows = [];
    xEls(doc, 'row').forEach((row, ri) => {
      const rn = parseInt(row.getAttribute('r'), 10); const r = (isFinite(rn) ? rn : ri + 1) - 1;
      const arr = rows[r] || (rows[r] = []);
      xKids(row, 'c').forEach((c, ci) => {
        const a = c.getAttribute('r'); const col = a ? colIndex(a) : ci;
        const t = c.getAttribute('t'); const s = Number(c.getAttribute('s') || 0);
        const vEl = xKids(c, 'v')[0];
        let v = vEl ? vEl.textContent : '';
        if (t === 's') v = strings[Number(v)] || '';
        else if (t === 'inlineStr') { const is = xKids(c, 'is')[0]; v = is ? xEls(is, 't').map(x => x.textContent).join('') : ''; }
        else if (t === 'b') v = v === '1' ? 'TRUE' : 'FALSE';
        else if (t === 'str' || t === 'e') v = v || '';
        else if (v !== '') { const n = Number(v); v = isFinite(n) ? (dateXf.has(s) && n > 0 && n < 2958466 ? excelToISO(n) : n) : v; }
        if (col >= 0) arr[col] = v;
      });
    });
    const dense = []; for (let i = 0; i < rows.length; i++) dense.push(rows[i] || []);
    sheets.push({ name: sh.getAttribute('name') || 'Sheet', rows: dense });
  }
  return sheets;
}
function parseDelimited(text) {
  text = String(text || '').replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/).find(l => l.trim()) || '';
  const cands = [['\t', (first.match(/\t/g) || []).length], [';', (first.match(/;/g) || []).length], [',', (first.match(/,/g) || []).length]].sort((a, b) => b[1] - a[1]);
  const d = cands[0][1] ? cands[0][0] : ',';
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"' && cur === '') q = true;
    else if (ch === d) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.map(r => r.map(c => c.trim()));
}
async function readUpload(file) {
  const n = (file.name || '').toLowerCase();
  if (/\.(xlsx|xlsm)$/.test(n)) return readXlsx(await file.arrayBuffer());
  if (/\.xls$/.test(n)) throw new Error('Old .xls files cannot be read — in Excel use File → Save As → Excel Workbook (.xlsx).');
  if (/\.json$/.test(n)) throw new Error('This looks like a backup — restore it from Save & export → Backup & restore.');
  return [{ name: (file.name || 'Upload').replace(/\.[^.]+$/, ''), rows: parseDelimited(await file.text()) }];
}

/* ------------------------------ value helpers ------------------------------ */
function normH(s) { return String(s == null ? '' : s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function cellStr(v) { return v == null ? '' : String(v).replace(/\u00A0/g, ' ').trim(); }
function okDate(y, mo, d) { if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1900 || y > 2200) return { err: 'is not a valid date' }; return { v: y + '-' + pad2(mo) + '-' + pad2(d) }; }
function parseDateCell(v) {
  if (v == null || v === '') return { v: '' };
  if (typeof v === 'number') return v > 20000 && v < 80000 ? { v: excelToISO(v) } : { err: 'is not a date' };
  const s = cellStr(v);
  if (/^\d{5}(\.\d+)?$/.test(s)) return { v: excelToISO(Number(s)) };
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return okDate(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (m) {
    const a = +m[1], b = +m[2]; let y = +m[3]; if (y < 100) y += 2000;
    if (a > 12) return okDate(y, b, a);
    if (b > 12) return okDate(y, a, b);
    return Object.assign(okDate(y, b, a), { warn: 'read as day/month/year' });
  }
  const t = Date.parse(s);
  if (!isNaN(t)) { const d = new Date(t); return okDate(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
  return { err: 'is not a date (use YYYY-MM-DD)' };
}
function parseNum(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = cellStr(v).replace(/[%\s]/g, '');
  if (!s) return null;
  if (s.indexOf(',') >= 0 && s.indexOf('.') < 0) s = s.replace(',', '.');
  const n = Number(s.replace(/,/g, ''));
  return isFinite(n) ? n : null;
}
function listOf(c) { const L = typeof c.list === 'function' ? c.list() : c.list; return Array.isArray(L) ? L.map(String) : null; }
function matchList(s, list) {
  if (!list) return null;
  const raw = cellStr(s).toLowerCase(); const n = normH(s);
  if (!n) return list.find(x => String(x).trim().toLowerCase() === raw) || null;
  return list.find(x => normH(x) === n) || list.find(x => normH(x).indexOf(n) === 0) || null;
}
function findTier(v) {
  const s = cellStr(v); if (!s) return null;
  const tiers = S.settings.tiers; const n = normH(s);
  let t = tiers.find(x => normH(x.name) === n || x.id === s);
  if (t) return t;
  const num = s.match(/^L?\s*(\d{1,3})$/i);
  if (num) {
    const k = Number(num[1]);
    t = tiers.find(x => { const m = x.name.match(/(\d{2,3})\s*[–—-]\s*(\d{2,3})/); return m && k >= +m[1] && k <= +m[2]; }) || tiers.find(x => new RegExp('\\b' + k + '\\b').test(x.name));
    if (t) return t;
    if (k >= 1 && k <= tiers.length) return tiers[k - 1];
  }
  return tiers.find(x => normH(x.name).indexOf(n) >= 0) || tiers.find(x => n.indexOf(normH(x.name)) >= 0) || null;
}
function findPerson(o, allowMe) {
  const em = cellStr(o.email).toLowerCase(); const nm = normH(o.name);
  if (allowMe && /^(me|myself|manager|my 360|me manager|me the manager)$/.test(nm)) return 'me';
  if (em) {
    const e = S.engineers.find(x => String(x.alias || '').toLowerCase().split(/[\s,;/<>]+/).indexOf(em) >= 0);
    if (e) return e;
  }
  return nm ? (S.engineers.find(x => normH(x.name) === nm) || null) : null;
}
function normPeriod(v) {
  if (typeof v === 'number') return v > 20000 ? periodLabel(excelToISO(v), S.settings.periodMode) : null;
  const s = cellStr(v); let m;
  if ((m = s.match(/^FY\s*'?(\d{2}|\d{4})\s*[-/ ]?\s*Q\s*([1-4])$/i))) return 'FY' + m[1].slice(-2) + ' Q' + m[2];
  if ((m = s.match(/^Q\s*([1-4])\s*[-/ ]?\s*FY\s*'?(\d{2}|\d{4})$/i))) return 'FY' + m[2].slice(-2) + ' Q' + m[1];
  if ((m = s.match(/^(\d{4})\s*[-/ ]?\s*Q\s*([1-4])$/i))) return m[1] + ' Q' + m[2];
  if ((m = s.match(/^Q\s*([1-4])\s*[-/ ]?\s*(\d{4})$/i))) return m[2] + ' Q' + m[1];
  if ((m = s.match(/^(\d{4})-(\d{1,2})$/))) return periodLabel(m[1] + '-' + pad2(+m[2]) + '-01', S.settings.periodMode);
  const d = parseDateCell(s);
  return d.v ? periodLabel(d.v, S.settings.periodMode) : null;
}
const SESS_SYN = { weekly: ['weekly', 'weekly 1 1', 'tactical'], monthly: ['monthly', 'career', 'growth', 'monthly career'], quarterly: ['quarterly', 'impact check', 'promotion check'], discovery: ['discovery', 'intake', 'onboarding'], adhoc: ['check in', 'adhoc', 'ad hoc', 'other'] };
const QB_SYN = { discovery: ['discovery', 'intake', 'onboarding'], weekly: ['weekly', 'check in', 'pulse'], monthly: ['monthly', 'career', 'growth'], quarterly: ['quarterly', 'impact'], review: ['review', 'annual', 'mid year', 'connect', 'appraisal', 'reflection'], upward: ['upward', 'my manager', 'manager', 'skip level'] };
const LIST_SYN = { values: ['values', 'culture', 'culture attributes'], impactCircles: ['types of impact', 'impact types', 'circles', 'circles of impact', 'impact type'], impactCats: ['impact categories', 'categories', 'impact category'], competencies: ['competencies', 'development competencies', 'idp areas', 'competency'], pulseDims: ['pulse', 'pulse questions', 'thriving'], ratingScale: ['rating scale', 'ratings', 'calibration rating', 'calibration'], corePriorities: ['core priorities', 'priorities', 'core priority'] };
function synKey(s, syn, labels) {
  const n = normH(s); if (!n) return null;
  const byLabel = labels && labels.find(x => normH(x.l) === n || x.id.toLowerCase() === n.replace(/ /g, ''));
  if (byLabel) return byLabel.id;
  return Object.keys(syn).find(k => syn[k].some(a => n === a || n.indexOf(a) === 0)) || null;
}

/* ------------------------------ topics ------------------------------ */
const P_NAME = { k: 'name', h: 'Engineer', aliases: ['name', 'full name', 'employee', 'engineer', 'team member', 'person', 'member', 'staff', 'direct report'], w: 24, note: 'Name or email is required — the email is matched first' };
const P_MAIL = { k: 'email', h: 'Email or alias', aliases: ['email', 'e mail', 'alias', 'upn', 'email address', 'alias email', 'login', 'user'], w: 28, note: 'Optional — matched before the name when present' };
const EX1 = 'e.g. Alex Example', EX2 = 'e.g. Sam Sample';
function tierAt(i) { const t = S.settings.tiers[Math.min(i, S.settings.tiers.length - 1)]; return t ? t.name : ''; }
function dims360() {
  const seen = new Map();
  ['eng', 'mgr'].forEach(k => (S.settings.perspectives[k] || []).forEach(p => p.dims.forEach(d => { if (!seen.has(normH(d))) seen.set(normH(d), d); })));
  return Array.from(seen.values());
}
const YN = ['Yes', 'No'];
const IMPORT_TOPICS = [
  {
    id: 'people', sheet: 'Team', title: 'Team members', group: 'People', person: true,
    desc: 'Everyone on your team: role, tier, start date, location, shift and promotion target.',
    existing: 'Matched by email, then by name. Filled cells update the person; empty cells leave it as it is.',
    cols: () => [
      Object.assign({}, P_NAME, { h: 'Full name', note: 'Required for new people; existing people can be matched by email alone' }), P_MAIL,
      { k: 'title', h: 'Role title', aliases: ['title', 'job title', 'role', 'position'], w: 26 },
      { k: 'tier', h: 'Current tier', t: 'tier', list: () => S.settings.tiers.map(t => t.name), aliases: ['tier', 'level', 'grade', 'band', 'career stage', 'current level'], w: 24, note: 'Name of a tier in Settings (a level number such as 63 also works)' },
      { k: 'group', h: 'Group / pod', aliases: ['group', 'pod', 'squad', 'sub-team', 'subteam', 'department', 'queue'], w: 20, note: 'Optional — lets you filter long lists and reports by group' },
      { k: 'startDate', h: 'Joined the team', t: 'date', aliases: ['start date', 'joined', 'hire date', 'joining date'], w: 16 },
      { k: 'location', h: 'Location / time zone', aliases: ['location', 'time zone', 'timezone', 'office'], w: 20 },
      { k: 'shift', h: 'Shift / on-call', aliases: ['shift', 'on call', 'rotation'], w: 24 },
      { k: 'status', h: 'Status', t: 'enum', list: () => OPT.engStatus, w: 12 },
      { k: 'focus', h: 'Primary areas, products or accounts', aliases: ['focus', 'areas', 'products', 'accounts'], w: 34 },
      { k: 'aspiration', h: 'Career aspiration', aliases: ['aspiration', 'career goal'], w: 34 },
      { k: 'feedbackPref', h: 'Feedback preference', aliases: ['feedback preferences', 'recognition preference'], w: 28 },
      { k: 'targetTier', h: 'Target tier', t: 'tier', list: () => S.settings.tiers.map(t => t.name), aliases: ['target level', 'promotion target', 'next tier', 'next level'], w: 24 },
      { k: 'promoCycle', h: 'Target review cycle', aliases: ['review cycle', 'promotion cycle'], w: 20 }],
    examples: () => [
      { name: EX1, email: 'alex.example@contoso.com', title: 'Support Engineer', tier: tierAt(0), group: 'Mail flow pod', startDate: '2025-03-02', location: 'Cairo · EET', shift: 'Day shift · on-call 1 week in 6', status: 'Active', focus: 'Mail flow and hybrid', aspiration: 'Senior role within 18 months', feedbackPref: 'Direct, in private', targetTier: tierAt(1), promoCycle: periodLabel(addDays(todayISO(), 270), S.settings.periodMode) },
      { name: EX2, email: 'sam.sample@contoso.com', title: 'Senior Support Engineer', tier: tierAt(1), group: 'Compliance pod', startDate: '2022-09-18', location: 'Lisbon · WET', shift: 'Day shift', status: 'Active', focus: 'Compliance and eDiscovery', aspiration: 'Technical lead', feedbackPref: 'Written first, then a chat', targetTier: '', promoCycle: '' }],
    current: () => S.engineers.map(e => ({ name: e.name, email: e.alias, title: e.title, tier: tierName(e.tier), group: e.group || '', startDate: e.startDate, location: e.location, shift: e.shift, status: e.status, focus: e.focus, aspiration: e.aspiration, feedbackPref: e.feedbackPref, targetTier: tierName(e.targetTier), promoCycle: e.promoCycle })),
    apply(rows, opts, L) {
      rows.forEach(o => {
        const warn = o._warn.slice(); const f = {};
        ['title', 'group', 'location', 'shift', 'focus', 'aspiration', 'feedbackPref', 'promoCycle', 'startDate', 'status'].forEach(k => { if (o[k] !== '' && o[k] != null) f[k] = o[k]; });
        if (o.email) f.alias = o.email;
        ['tier', 'targetTier'].forEach(k => { if (o[k]) { const t = findTier(o[k]); if (t) f[k] = t.id; else warn.push(tx('Tier') + ' “' + o[k] + '” not found in Settings'); } });
        let e = findPerson(o);
        if (e) {
          if (o.name && normH(o.name) !== normH(e.name)) f.name = o.name;
          const changed = Object.keys(f).filter(k => String(e[k] == null ? '' : e[k]) !== String(f[k]));
          Object.assign(e, f);
          L.add(o._r, changed.length ? 'update' : 'skip', e.name, warn.join('; ') || (changed.length ? changed.length + ' detail' + (changed.length === 1 ? '' : 's') + ' updated' : 'Already up to date'), warn.length > 0);
          return;
        }
        if (!o.name) { L.add(o._r, 'error', o.email, 'A name is needed to add a new person'); return; }
        e = newEngineer(o.name, f); S.engineers.push(e);
        L.add(o._r, 'new', e.name, warn.join('; ') || 'Added to the team', warn.length > 0);
      });
    }
  },
  {
    id: 'skills', sheet: 'Skills', title: 'Skills & technologies', group: 'Framework',
    desc: 'The skill and technology catalogue used by the skill matrix and SPOF checks.',
    existing: 'Matched by name. Merge adds new skills and updates categories; Replace makes the catalogue exactly this list (history kept for names that stay).',
    modes: [['merge', 'Add new and update existing'], ['replace', 'Replace the whole catalogue']],
    cols: () => [
      { k: 'name', h: 'Skill / technology', req: true, aliases: ['skill', 'technology', 'name', 'skill name'], w: 36 },
      { k: 'cat', h: 'Category', list: () => skillCats(), aliases: ['type', 'group', 'skill category'], w: 16, note: 'Technical, Functional or any category of your own' },
      { k: 'desc', h: 'Description', aliases: ['definition', 'notes'], w: 50 }],
    examples: () => [{ name: 'e.g. Kubernetes operations', cat: 'Technical', desc: 'Deploying, scaling and troubleshooting clusters' }, { name: 'e.g. Executive communication', cat: 'Functional', desc: 'Clear updates for senior customer stakeholders' }],
    current: () => S.settings.skills.map(k => ({ name: k.name, cat: k.cat, desc: k.desc || '' })),
    apply(rows, opts, L) { catalogApply(rows, opts, L, 'skills', o => ({ name: o.name, cat: o.cat || 'Technical', desc: o.desc || '' }), 'sk'); }
  },
  {
    id: 'levels', sheet: 'Skill levels', title: 'Skill matrix levels', group: 'Records', person: true, extras: true,
    desc: 'Each person’s level per skill (0 none · 1 learning · 2 independent · 3 expert / can teach). One column per skill.',
    existing: 'Filled cells set the level; empty cells leave it unchanged; “-” clears it. Unknown skill columns can be added to the catalogue.',
    cols: () => [P_NAME, P_MAIL].concat(S.settings.skills.map(k => ({ k: 'sk_' + k.id, h: k.name, dyn: true, list: ['0', '1', '2', '3'], w: Math.max(10, Math.min(22, k.name.length + 2)) }))),
    examples: () => [EX1, EX2].map((n, j) => { const o = { name: n, email: '' }; S.settings.skills.slice(0, 6).forEach((k, i) => { o['sk_' + k.id] = String([3, 2, 1, 2, 0, 1][(i + j) % 6]); }); return o; }),
    current: () => S.engineers.map(e => { const o = { name: e.name, email: e.alias }; S.settings.skills.forEach(k => { const v = level(e, k.id); o['sk_' + k.id] = v == null ? '' : v; }); return o; }),
    apply(rows, opts, L) {
      const st = S.settings; const extraMap = {};
      const extras = new Set(); rows.forEach(o => Object.keys(o._extra).forEach(h => extras.add(h)));
      extras.forEach(h => {
        const ex = st.skills.find(k => normH(k.name) === normH(h));
        if (ex) extraMap[h] = ex.id;
        else if (opts.create) { const k = { id: uid('sk'), name: h, cat: 'Technical' }; st.skills.push(k); extraMap[h] = k.id; L.note('New skill added to the catalogue: ' + h); }
      });
      rows.forEach(o => {
        const e = findPerson(o);
        if (!e) { L.add(o._r, 'error', o.name || o.email, notFound()); return; }
        let n = 0; const warn = o._warn.slice();
        const set1 = (skId, v, label) => {
          const s = cellStr(v); if (s === '') return;
          if (/^(-|x|clear|n\/?a|none)$/i.test(s)) { delete e.skills[skId]; n++; return; }
          const num = parseNum(v);
          if (num == null || num < 0 || num > 3 || Math.round(num) !== num) { warn.push(label + ': “' + s + '” is not 0–3'); return; }
          e.skills[skId] = num; n++;
        };
        st.skills.forEach(k => { if (('sk_' + k.id) in o) set1(k.id, o['sk_' + k.id], k.name); });
        Object.keys(o._extra).forEach(h => { if (extraMap[h]) set1(extraMap[h], o._extra[h], h); else warn.push('column “' + h + '” ignored (no such skill)'); });
        L.add(o._r, n ? 'update' : 'skip', e.name, (n ? n + ' level' + (n === 1 ? '' : 's') + ' set' : 'No levels in this row') + (warn.length ? ' · ' + warn.join('; ') : ''), warn.length > 0);
      });
    }
  },
  {
    id: 'metrics', sheet: 'Scorecard KPIs', title: 'Scorecard metrics (KPIs)', group: 'Framework',
    desc: 'KPIs with unit, direction, default target, a target per tier and a definition.',
    existing: 'Matched by name. Merge adds and updates; Replace makes the scorecard exactly this list (history kept for names that stay).',
    modes: [['merge', 'Add new and update existing'], ['replace', 'Replace all metrics']],
    cols: () => [
      { k: 'name', h: 'Metric', req: true, aliases: ['kpi', 'metric name', 'measure', 'name'], w: 36 },
      { k: 'unit', h: 'Unit', t: 'enum', list: () => OPT.units, w: 9, note: '% · # · hrs · days · score' },
      { k: 'better', h: 'Better when', t: 'enum', list: () => OPT.better, aliases: ['better', 'direction', 'good when'], w: 12, note: 'higher or lower' },
      { k: 'target', h: 'Default target', t: 'num', aliases: ['target'], w: 14 }]
      .concat(S.settings.tiers.map(t => ({ k: 'tt_' + t.id, h: 'Target — ' + t.name, t: 'num', dyn: true, aliases: ['target ' + t.name, t.name], w: Math.max(14, Math.min(26, t.name.length + 10)) })))
      .concat([{ k: 'desc', h: 'Definition', aliases: ['description', 'how measured', 'notes'], w: 50 }]),
    examples: () => [Object.assign({ name: 'e.g. First-contact resolution', unit: '%', better: 'higher', target: '60', desc: 'Solved without a transfer or a second contact' }, ...S.settings.tiers.map((t, i) => ({ ['tt_' + t.id]: String(55 + i * 5) })))],
    current: () => S.settings.metrics.map(m => Object.assign({ name: m.name, unit: m.unit, better: m.better, target: m.target == null ? '' : m.target, desc: m.desc || '' }, ...S.settings.tiers.map(t => ({ ['tt_' + t.id]: m.tiers && m.tiers[t.id] != null ? m.tiers[t.id] : '' })))),
    apply(rows, opts, L) {
      catalogApply(rows, opts, L, 'metrics', o => {
        const m = { name: o.name, unit: o.unit || '#', better: o.better || 'higher', target: o.target === '' ? null : o.target, tiers: {}, desc: o.desc || '' };
        S.settings.tiers.forEach(t => { const v = o['tt_' + t.id]; if (v !== '' && v != null) m.tiers[t.id] = v; });
        return m;
      }, 'm', (cur, nw, o) => { Object.keys(nw).forEach(k => { if (k === 'tiers') Object.assign(cur.tiers = cur.tiers || {}, nw.tiers); else if (o[k] !== '' && o[k] != null) cur[k] = nw[k]; }); });
    }
  },
  {
    id: 'scores', sheet: 'Scorecard results', title: 'Scorecard results', group: 'Records', person: true,
    desc: 'Actual KPI results per person and period — paste them from your reporting tool. One column per metric.',
    existing: 'A result for the same person, period and metric is overwritten; empty cells are ignored.',
    cols: () => [P_NAME, P_MAIL,
      { k: 'period', h: 'Period', req: true, aliases: ['quarter', 'month', 'date'], w: 12, note: 'e.g. ' + curPeriod() + ', or any date in that quarter' },
      { k: 'baseline', h: 'Baseline month', t: 'enum', list: YN, aliases: ['baseline'], w: 10, note: 'Yes = baseline results, excluded from status' }]
      .concat(S.settings.metrics.map(m => ({ k: 'm_' + m.id, h: m.name, t: 'num', dyn: true, w: Math.max(12, Math.min(28, m.name.length + 2)) }))),
    examples: () => [EX1, EX2].map((n, j) => Object.assign({ name: n, email: '', period: curPeriod(), baseline: 'No' }, ...S.settings.metrics.map(m => ({ ['m_' + m.id]: m.target == null ? '' : String(round1(m.better === 'lower' ? m.target * (j ? 0.9 : 1.1) : m.target * (j ? 1.02 : 0.97))) })))),
    current: () => { const out = []; S.engineers.forEach(e => periodsOf(e).forEach(p => out.push(Object.assign({ name: e.name, email: e.alias, period: p, baseline: e.scorecard.some(x => x.period === p && x.baseline) ? 'Yes' : '' }, ...S.settings.metrics.map(m => { const x = scoreEntry(e, p, m.id); return { ['m_' + m.id]: x && x.actual != null ? x.actual : '' }; }))))); return out; },
    apply(rows, opts, L) {
      rows.forEach(o => {
        const e = findPerson(o); if (!e) { L.add(o._r, 'error', o.name || o.email, notFound()); return; }
        const per = normPeriod(o.period); if (!per) { L.add(o._r, 'error', e.name, 'Period “' + cellStr(o.period) + '” not understood — use e.g. ' + curPeriod()); return; }
        const warn = o._warn.slice(); let n = 0;
        if (/^FY/.test(per) !== (S.settings.periodMode !== 'calendar')) warn.push('period style differs from Settings (' + curPeriod() + ')');
        S.settings.metrics.forEach(m => {
          const v = o['m_' + m.id]; if (v === '' || v == null) return;
          let x = scoreEntry(e, per, m.id);
          if (!x) { x = { id: uid('sc'), period: per, metric: m.id, actual: null, target: null, baseline: false, comment: '' }; e.scorecard.push(x); }
          x.actual = v; if (o.baseline) x.baseline = o.baseline === 'Yes'; n++;
        });
        Object.keys(o._extra).forEach(h => warn.push('column “' + h + '” ignored (no such metric)'));
        L.add(o._r, n ? 'update' : 'skip', e.name + ' · ' + per, (n ? n + ' result' + (n === 1 ? '' : 's') : 'No results in this row') + (warn.length ? ' · ' + warn.join('; ') : ''), warn.length > 0);
      });
    }
  },
  {
    id: 'tiers', sheet: 'Tiers & rubric', title: 'Tiers & promotion rubric', group: 'Framework',
    desc: 'Your career ladder, lowest first, with the promotion criteria for each tier — one row per criterion.',
    existing: 'Merge adds tiers and criteria that are new. Replace rebuilds the ladder from the file (people stay on tiers whose names remain).',
    modes: [['merge', 'Add new tiers and criteria'], ['replace', 'Replace the ladder and rubric']],
    cols: () => [
      { k: 'tier', h: 'Tier', req: true, aliases: ['level', 'grade', 'band', 'career stage', 'tier name', 'level name'], w: 26 },
      { k: 'order', h: 'Order (1 = lowest)', t: 'num', aliases: ['order', 'rank', 'sequence'], w: 12 },
      { k: 'criterion', h: 'Promotion criterion', aliases: ['criterion', 'criteria', 'rubric', 'rubric criterion', 'expectation', 'behaviour', 'behavior'], w: 80 }],
    examples: () => [{ tier: 'e.g. Senior Engineer', order: '2', criterion: 'Owns complex and critical cases end to end' }, { tier: 'e.g. Senior Engineer', order: '2', criterion: 'Mentors at least one engineer to independence' }],
    current: () => { const out = []; S.settings.tiers.forEach((t, i) => { if (!(t.rubric || []).length) out.push({ tier: t.name, order: i + 1, criterion: '' }); (t.rubric || []).forEach(c => out.push({ tier: t.name, order: i + 1, criterion: c.text })); }); return out; },
    apply(rows, opts, L) {
      const st = S.settings; const groups = new Map();
      rows.forEach(o => {
        const n = normH(o.tier); let g = groups.get(n);
        if (!g) { g = { name: o.tier, order: o.order === '' ? null : o.order, crits: [], first: o._r }; groups.set(n, g); }
        if (g.order == null && o.order !== '') g.order = o.order;
        g.crits.push(o);
      });
      const findTierByName = name => st.tiers.find(t => normH(t.name) === normH(name));
      if (opts.mode === 'replace') {
        const ordered = Array.from(groups.values()).sort((a, b) => (a.order == null ? 999 : a.order) - (b.order == null ? 999 : b.order) || a.first - b.first);
        const next = ordered.map(g => {
          const ex = findTierByName(g.name); const id = ex ? ex.id : uid('t'); const seen = new Set(); const rubric = [];
          g.crits.forEach(o => {
            if (!o.criterion) { L.add(o._r, ex ? 'update' : 'new', g.name, ex ? tx('Tier') + ' kept' : tx('Tier') + ' added'); return; }
            const k = normH(o.criterion); if (seen.has(k)) { L.add(o._r, 'skip', g.name, 'Duplicate criterion'); return; } seen.add(k);
            const exC = ex && (ex.rubric || []).find(c => normH(c.text) === k);
            rubric.push({ id: exC ? exC.id : id + 'c' + uid(''), text: o.criterion });
            L.add(o._r, exC ? 'update' : 'new', g.name, clip(o.criterion, 90), o._warn.length > 0);
          });
          return { id, name: g.name, rubric };
        });
        const gone = st.tiers.filter(t => !next.some(x => x.id === t.id));
        const orphan = S.engineers.filter(e => gone.some(t => t.id === e.tier || t.id === e.targetTier));
        st.tiers = next;
        if (gone.length) L.note('Removed: ' + gone.map(t => t.name).join(', ') + (orphan.length ? ' — ' + orphan.length + ' ' + tx(orphan.length === 1 ? 'engineer needs' : 'engineers need') + ' a new tier' : ''));
      } else {
        groups.forEach(g => {
          let t = findTierByName(g.name); let isNew = false;
          if (!t) {
            t = { id: uid('t'), name: g.name, rubric: [] }; isNew = true;
            const pos = g.order != null && g.order >= 1 && g.order <= st.tiers.length ? g.order - 1 : st.tiers.length;
            st.tiers.splice(pos, 0, t);
          }
          g.crits.forEach(o => {
            if (!o.criterion) { L.add(o._r, isNew ? 'new' : 'skip', g.name, isNew ? tx('Tier') + ' added' : 'Already there'); return; }
            if ((t.rubric || []).some(c => normH(c.text) === normH(o.criterion))) { L.add(o._r, 'skip', g.name, 'Criterion already there'); return; }
            t.rubric.push({ id: t.id + 'c' + uid(''), text: o.criterion });
            L.add(o._r, 'new', g.name, clip(o.criterion, 90));
          });
        });
      }
    }
  },
  {
    id: 'questions', sheet: 'Questions', title: 'Conversation questions', group: 'Framework',
    desc: 'Question banks for discovery, weekly, monthly career and quarterly 1:1s, the review reflection and upward 1:1s.',
    existing: 'Add (default) appends new questions; Replace swaps each conversation in the file for the file’s questions.',
    modes: [['append', 'Add to the existing questions'], ['replace', 'Replace each conversation in the file']],
    cols: () => [
      { k: 'type', h: 'Conversation', req: true, list: () => QBANK_TYPES.map(q => q.l), aliases: ['session', 'session type', 'meeting', 'type', '1 1 type', 'conversation type'], w: 34 },
      { k: 'question', h: 'Question', req: true, aliases: ['questions', 'prompt', 'text'], w: 90 }],
    examples: () => [{ type: 'e.g. Weekly 1:1 check-in', question: 'What is one thing I could do this week to make your work easier?' }, { type: 'e.g. Monthly career 1:1', question: 'Which strength would you like to use more in your work?' }],
    current: () => { const out = []; QBANK_TYPES.forEach(q => ((S.settings.qbank || {})[q.id] || []).forEach(x => out.push({ type: q.l, question: x }))); return out; },
    apply(rows, opts, L) {
      const qb = S.settings.qbank = S.settings.qbank || {}; const cleared = new Set();
      rows.forEach(o => {
        const id = synKey(o.type, QB_SYN, QBANK_TYPES);
        if (!id) { L.add(o._r, 'error', o.type, 'Unknown conversation — use one of: ' + QBANK_TYPES.map(q => q.l).join(', ')); return; }
        if (opts.mode !== 'append' && !cleared.has(id)) { qb[id] = []; cleared.add(id); }
        const list = qb[id] = qb[id] || [];
        if (list.some(x => normH(x) === normH(o.question))) { L.add(o._r, 'skip', QBANK_TYPES.find(q => q.id === id).l, 'Already in the list'); return; }
        list.push(o.question); L.add(o._r, 'new', QBANK_TYPES.find(q => q.id === id).l, clip(o.question, 90));
      });
      if (cleared.size) L.note('Replaced: ' + Array.from(cleared).map(id => QBANK_TYPES.find(q => q.id === id).l).join(', '));
    }
  },
  {
    id: 'dims', sheet: '360 dimensions', title: '360 perspectives & dimensions', group: 'Framework',
    desc: 'Who gives feedback (perspectives) and what they rate 1–5 (dimensions) — for your team and for your own 360.',
    existing: 'Add (default) appends new dimensions; Replace swaps the dimensions of each perspective in the file. New perspectives are created.',
    modes: [['append', 'Add to the existing dimensions'], ['replace', 'Replace each perspective in the file']],
    cols: () => [
      { k: 'about', h: 'About', req: true, list: () => [tx('Engineer'), 'Me (manager)'], aliases: ['feedback about', 'subject', 'for'], w: 18, note: tx('Engineer') + ' or Me (manager)' },
      { k: 'perspective', h: 'Perspective', req: true, aliases: ['source', 'rater', 'rater group', 'respondent group'], w: 32 },
      { k: 'dimension', h: 'Dimension (rated 1–5)', aliases: ['dimension', 'question', 'behaviour', 'behavior', 'competency'], w: 60 }],
    examples: () => [{ about: 'e.g. ' + tx('Engineer'), perspective: 'Peer / cross-functional partner', dimension: 'Collaboration during escalations' }, { about: 'e.g. Me (manager)', perspective: 'Direct report (upward)', dimension: 'Removes blockers quickly' }],
    current: () => { const out = []; [['eng', tx('Engineer')], ['mgr', 'Me (manager)']].forEach(([k, a]) => (S.settings.perspectives[k] || []).forEach(p => { if (!p.dims.length) out.push({ about: a, perspective: p.name, dimension: '' }); p.dims.forEach(d => out.push({ about: a, perspective: p.name, dimension: d })); })); return out; },
    apply(rows, opts, L) {
      const cleared = new Set();
      rows.forEach(o => {
        const kind = /\b(me|manager|myself|mine)\b/i.test(o.about) ? 'mgr' : 'eng';
        const list = S.settings.perspectives[kind];
        let p = list.find(x => normH(x.name) === normH(o.perspective)); let made = false;
        if (!p) { p = { id: uid('pp'), name: o.perspective, dims: [] }; list.push(p); made = true; }
        const key = kind + p.id;
        if (opts.mode !== 'append' && !cleared.has(key)) { p.dims = []; cleared.add(key); }
        const who = (kind === 'mgr' ? 'Me · ' : tx('Engineer') + ' · ') + p.name;
        if (!o.dimension) { L.add(o._r, made ? 'new' : 'update', who, made ? 'Perspective added' : 'Perspective kept'); return; }
        if (p.dims.some(d => normH(d) === normH(o.dimension))) { L.add(o._r, 'skip', who, 'Already there'); return; }
        p.dims.push(o.dimension); L.add(o._r, 'new', who, o.dimension);
      });
    }
  },
  {
    id: 'feedback', sheet: '360 responses', title: '360 feedback responses', group: 'Records', person: true,
    desc: 'Collected 360 responses (for example from a survey export) with 1–5 ratings and written feedback. Use “Me” for your own 360.',
    existing: 'Responses are added to the matching cycle (same person, cycle and period), which is created when missing. Identical rows are skipped.',
    cols: () => [Object.assign({}, P_NAME, { h: 'Engineer (or Me)' }), P_MAIL,
      { k: 'cycle', h: 'Cycle', req: true, t: 'enum', list: () => OPT.cycleType, aliases: ['cycle type', 'round', 'review'], w: 16 },
      { k: 'period', h: 'Period', aliases: ['quarter', 'date'], w: 12, note: 'Defaults to the current period (' + curPeriod() + ')' },
      { k: 'perspective', h: 'Perspective', req: true, aliases: ['source', 'rater group', 'relationship', 'respondent type'], w: 28 },
      { k: 'respondent', h: 'Respondent (kept private)', aliases: ['respondent', 'from', 'reviewer', 'rater'], w: 22, note: 'Optional — never shown in shared exports' },
      { k: 'keep', h: fbLabel('keep'), aliases: ['keep', 'keep doing', 'strengths', 'strength', 'what went well'], w: 40 },
      { k: 'change', h: fbLabel('change'), aliases: ['change', 're think', 'rethink', 'development', 'improve', 'start change', 'even better if'], w: 40 }]
      .concat(dims360().map(d => ({ k: 'd_' + normH(d).replace(/ /g, '_'), h: d, t: 'num', dyn: true, dim: d, list: ['1', '2', '3', '4', '5'], w: Math.max(12, Math.min(30, d.length + 2)) }))),
    examples: () => { const p = (S.settings.perspectives.eng || [])[0]; return [Object.assign({ name: EX1, email: '', cycle: 'Mid-year pulse', period: curPeriod(), perspective: p ? p.name : '', respondent: '', keep: 'Calm, clear updates during the Sev A bridge', change: 'Share the runbook draft earlier so others can review' }, ...(p ? p.dims : []).map((d, i) => ({ ['d_' + normH(d).replace(/ /g, '_')]: String([5, 4, 4, 3][i % 4]) })))]; },
    current: () => { const out = []; const add = (who, email, kind, cy) => (cy.responses || []).forEach(r => { const p = (S.settings.perspectives[kind] || []).find(x => x.id === r.persp); out.push(Object.assign({ name: who, email, cycle: cy.type, period: cy.period, perspective: p ? p.name : '', respondent: r.who || '', keep: r.strengths || '', change: r.develop || '' }, ...Object.keys(r.ratings || {}).map(d => ({ ['d_' + normH(d).replace(/ /g, '_')]: r.ratings[d] == null ? '' : r.ratings[d] })))); }); S.engineers.forEach(e => (e.cycles || []).forEach(c => add(e.name, e.alias, 'eng', c))); (S.manager.self360 || []).forEach(c => add('Me', '', 'mgr', c)); return out; },
    apply(rows, opts, L) {
      const dimCols = this.cols().filter(c => c.dim);
      rows.forEach(o => {
        const who = findPerson(o, true); if (!who) { L.add(o._r, 'error', o.name || o.email, notFound(true)); return; }
        const kind = who === 'me' ? 'mgr' : 'eng';
        const label = who === 'me' ? 'My 360' : who.name;
        const persp = (S.settings.perspectives[kind] || []).find(p => normH(p.name) === normH(o.perspective)) || (S.settings.perspectives[kind] || []).find(p => normH(p.name).indexOf(normH(o.perspective)) === 0);
        if (!persp) { L.add(o._r, 'error', label, 'Perspective “' + o.perspective + '” is not set up for ' + (kind === 'mgr' ? 'your own 360' : tx('engineers')) + ' (Settings → 360 feedback)'); return; }
        const period = o.period ? (normPeriod(o.period) || cellStr(o.period)) : curPeriod();
        const list = who === 'me' ? S.manager.self360 : who.cycles;
        let cy = list.find(c => c.type === o.cycle && c.period === period); let made = false;
        if (!cy) { cy = newCycle(o.cycle); cy.period = period; list.push(cy); made = true; }
        const ratings = {}; const warn = o._warn.slice();
        dimCols.forEach(dc => {
          const v = o[dc.k]; if (v === '' || v == null) return;
          const d = persp.dims.find(x => normH(x) === normH(dc.dim));
          if (!d) { warn.push('“' + dc.h + '” is not rated by ' + persp.name); return; }
          if (v < 1 || v > 5) { warn.push(dc.h + ' must be 1–5'); return; }
          ratings[d] = Math.round(v);
        });
        Object.keys(o._extra).forEach(h => warn.push('column “' + h + '” ignored'));
        const resp = { id: uid('p'), persp: persp.id, who: o.respondent || '', ratings, strengths: o.keep || '', develop: o.change || '' };
        const sig = r => JSON.stringify([r.persp, r.who || '', r.strengths || '', r.develop || '', Object.keys(r.ratings || {}).sort().map(k => [k, r.ratings[k]])]);
        if ((cy.responses || []).some(r => sig(r) === sig(resp))) { L.add(o._r, 'skip', label, 'Already imported'); return; }
        cy.responses.push(resp);
        L.add(o._r, 'new', label, (made ? 'New ' + cy.type.toLowerCase() + ' ' + period + ' · ' : '') + persp.name + ' · ' + Object.keys(ratings).length + ' rating' + (Object.keys(ratings).length === 1 ? '' : 's') + (warn.length ? ' · ' + warn.join('; ') : ''), warn.length > 0);
      });
    }
  },
  {
    id: 'impact', sheet: 'Impact log', title: 'Impact log entries', group: 'Records', person: true,
    desc: 'Achievements and evidence with type of impact, category, value and the rubric criterion they support.',
    existing: 'An entry with the same person, date and title is completed (empty fields filled); otherwise a new entry is added.',
    cols: () => [P_NAME, P_MAIL,
      { k: 'date', h: 'Date', t: 'date', req: true, w: 12 },
      { k: 'title', h: 'What was achieved', req: true, aliases: ['title', 'achievement', 'impact', 'win'], w: 40 },
      { k: 'circle', h: 'Type of impact', t: 'enum', list: () => S.settings.impactCircles, aliases: ['circle', 'circle of impact', 'impact type'], w: 28 },
      { k: 'category', h: 'Category', t: 'enum', list: () => S.settings.impactCats, w: 24 },
      { k: 'value', h: 'Value demonstrated', t: 'enum', list: () => S.settings.values, aliases: ['value', 'culture'], w: 22 },
      { k: 'source', h: 'Source', t: 'enum', list: () => OPT.impactSource, w: 20 },
      { k: 'desc', h: 'Situation & action', aliases: ['situation', 'description', 'details'], w: 40 },
      { k: 'result', h: 'Measurable result', aliases: ['result', 'outcome'], w: 40 },
      { k: 'evidence', h: 'Evidence link or reference', aliases: ['evidence', 'link', 'reference'], w: 30 },
      { k: 'criterion', h: 'Rubric criterion it supports', aliases: ['criterion', 'rubric'], w: 40, note: 'Text of a criterion from the person’s target (or current) tier' }],
    examples: () => [{ name: EX1, email: '', date: addDays(todayISO(), -20), title: 'Led the Sev A bridge for a major customer', circle: (S.settings.impactCircles || [])[0] || '', category: (S.settings.impactCats || [])[0] || '', value: (S.settings.values || [])[0] || '', source: 'Manager observation', desc: 'Coordinated three teams through the outage', result: 'Service restored in 2 h; customer CSAT 5/5', evidence: 'Case 2612-0001', criterion: '' }],
    current: () => { const out = []; S.engineers.forEach(e => (e.impact || []).forEach(i => { const c = S.settings.tiers.reduce((f, t) => f || (t.rubric || []).find(x => x.id === i.criterion), null); out.push({ name: e.name, email: e.alias, date: i.date, title: i.title, circle: i.circle || '', category: i.category || '', value: i.value || '', source: i.source || '', desc: i.desc || '', result: i.result || '', evidence: i.evidence || '', criterion: c ? c.text : '' }); })); return out; },
    apply(rows, opts, L) {
      rows.forEach(o => {
        const e = findPerson(o); if (!e) { L.add(o._r, 'error', o.name || o.email, notFound()); return; }
        const warn = o._warn.slice(); let crit = '';
        if (o.criterion) {
          const pool = rubricOf(e).concat(...S.settings.tiers.map(t => t.rubric || []));
          const c = pool.find(x => normH(x.text) === normH(o.criterion)) || pool.find(x => normH(x.text).indexOf(normH(o.criterion).slice(0, 30)) === 0);
          if (c) crit = c.id; else warn.push('rubric criterion not found');
        }
        const f = { date: o.date, title: o.title, circle: o.circle, category: o.category, value: o.value, source: o.source, desc: o.desc, result: o.result, evidence: o.evidence, criterion: crit };
        const ex = e.impact.find(i => i.date === o.date && normH(i.title) === normH(o.title));
        if (ex) { Object.keys(f).forEach(k => { if (f[k] && !ex[k]) ex[k] = f[k]; }); L.add(o._r, 'update', e.name, clip(o.title, 70) + ' (completed)' + (warn.length ? ' · ' + warn.join('; ') : ''), warn.length > 0); return; }
        e.impact.push(Object.assign({ id: uid('i') }, f, { source: f.source || 'Manager observation' }));
        L.add(o._r, 'new', e.name, clip(o.title, 70) + (warn.length ? ' · ' + warn.join('; ') : ''), warn.length > 0);
      });
    }
  },
  {
    id: 'development', sheet: 'Development plans', title: 'Development plans (IDP)', group: 'Records', person: true,
    desc: 'IDP goals, certifications and stretch assignments — one row per item.',
    existing: 'An item with the same person, type and title is updated; otherwise it is added.',
    cols: () => [P_NAME, P_MAIL,
      { k: 'type', h: 'Item type', req: true, t: 'enum', list: ['Goal', 'Certification', 'Stretch assignment'], aliases: ['type', 'item'], w: 18 },
      { k: 'title', h: 'Title', req: true, aliases: ['goal', 'name', 'certification', 'assignment'], w: 40 },
      { k: 'area', h: 'Competency or kind', aliases: ['competency', 'area', 'kind'], w: 28, note: 'Goals: a competency from Settings. Stretch: Complex account, Pre-sales scoping, Incident command, Mentoring, Project lead or Other' },
      { k: 'actions', h: 'Key actions', w: 36 },
      { k: 'measure', h: 'Success measure', w: 30 },
      { k: 'date', h: 'Target or start date', t: 'date', aliases: ['target date', 'due', 'start', 'start date', 'date'], w: 16 },
      { k: 'status', h: 'Status', aliases: ['state'], w: 14, note: 'Goals: Not started, In progress, Done, Paused · Certifications: Planned, Studying, Booked, Passed, Paused · Stretch: Planned, Active, Completed' },
      { k: 'progress', h: 'Progress %', t: 'num', aliases: ['progress', 'percent'], w: 11 },
      { k: 'outcome', h: 'Outcome / passed on', aliases: ['outcome', 'passed on', 'result'], w: 30 }],
    examples: () => [
      { name: EX1, email: '', type: 'Goal', title: 'Lead three critical incidents end to end', area: (S.settings.competencies || [])[0] || '', actions: 'Shadow two bridges, then lead with a senior as backup', measure: 'Three incidents led; customer updates on time', date: addDays(todayISO(), 120), status: 'In progress', progress: '30', outcome: '' },
      { name: EX1, email: '', type: 'Certification', title: 'Azure Administrator Associate (AZ-104)', area: '', actions: '', measure: '', date: addDays(todayISO(), 90), status: 'Studying', progress: '', outcome: '' },
      { name: EX1, email: '', type: 'Stretch assignment', title: 'Incident commander for the next major release', area: 'Incident command', actions: '', measure: '', date: addDays(todayISO(), 30), status: 'Planned', progress: '', outcome: '' }],
    current: () => { const out = []; S.engineers.forEach(e => { const b = { name: e.name, email: e.alias }; (e.idp.goals || []).forEach(g => out.push(Object.assign({}, b, { type: 'Goal', title: g.title, area: g.area || '', actions: g.actions || '', measure: g.measure || '', date: g.due || '', status: g.status || '', progress: g.progress == null ? '' : g.progress, outcome: '' }))); (e.idp.certs || []).forEach(c => out.push(Object.assign({}, b, { type: 'Certification', title: c.name, area: '', actions: '', measure: '', date: c.due || '', status: c.status || '', progress: '', outcome: c.done || '' }))); (e.idp.stretch || []).forEach(s => out.push(Object.assign({}, b, { type: 'Stretch assignment', title: s.title, area: s.kind || '', actions: '', measure: '', date: s.start || '', status: s.status || '', progress: '', outcome: s.outcome || '' }))); }); return out; },
    apply(rows, opts, L) {
      rows.forEach(o => {
        const e = findPerson(o); if (!e) { L.add(o._r, 'error', o.name || o.email, notFound()); return; }
        const warn = o._warn.slice(); const idp = e.idp;
        const st = (list, def) => { if (!o.status) return def; const m = matchList(o.status, list); if (!m) warn.push('status “' + o.status + '” not recognised'); return m || def; };
        let arr, f, key;
        if (o.type === 'Goal') {
          arr = idp.goals = idp.goals || []; key = 'title';
          if (o.area && !matchList(o.area, S.settings.competencies)) warn.push('competency “' + o.area + '” is not in Settings');
          f = { title: o.title, area: matchList(o.area, S.settings.competencies) || o.area || '', actions: o.actions || '', measure: o.measure || '', due: o.date || '', status: st(OPT.goalStatus, 'Not started'), progress: o.progress === '' ? null : o.progress };
        } else if (o.type === 'Certification') {
          arr = idp.certs = idp.certs || []; key = 'name';
          const done = o.outcome ? parseDateCell(o.outcome).v || '' : '';
          f = { name: o.title, due: o.date || '', status: st(OPT.certStatus, 'Planned'), done };
        } else {
          arr = idp.stretch = idp.stretch || []; key = 'title';
          f = { title: o.title, kind: matchList(o.area, OPT.stretchKind) || (o.area ? 'Other' : ''), start: o.date || '', status: st(OPT.stretchStatus, 'Planned'), outcome: o.outcome || '' };
        }
        const ex = arr.find(x => normH(x[key]) === normH(o.title));
        if (ex) { Object.keys(f).forEach(k => { if (f[k] !== '' && f[k] != null) ex[k] = f[k]; }); L.add(o._r, 'update', e.name, o.type + ' · ' + clip(o.title, 60) + (warn.length ? ' · ' + warn.join('; ') : ''), warn.length > 0); return; }
        arr.push(Object.assign({ id: uid('r') }, f));
        L.add(o._r, 'new', e.name, o.type + ' · ' + clip(o.title, 60) + (warn.length ? ' · ' + warn.join('; ') : ''), warn.length > 0);
      });
    }
  },
  {
    id: 'sessions', sheet: '1-1 history', title: '1:1 history', group: 'Records', person: true,
    desc: 'Past 1:1s moved from another tool or notebook: date, type, top win, energy, notes and action items.',
    existing: 'A 1:1 of the same type on the same date is skipped, so re-uploading the file is safe.',
    cols: () => [P_NAME, P_MAIL,
      { k: 'date', h: 'Date', t: 'date', req: true, w: 12 },
      { k: 'type', h: '1:1 type', req: true, list: ['Weekly', 'Monthly', 'Quarterly', 'Discovery', 'Check-in'], aliases: ['type', 'session', 'session type', 'meeting'], w: 14 },
      { k: 'topWin', h: 'Top win', aliases: ['win', 'highlight'], w: 36 },
      { k: 'energy', h: 'Energy / workload', t: 'enum', list: () => OPT.energy, aliases: ['energy', 'workload'], w: 14 },
      { k: 'notes', h: 'Shared notes', aliases: ['notes', 'summary', 'discussion'], w: 50 },
      { k: 'actions', h: 'Action items', aliases: ['actions', 'next steps', 'follow ups'], w: 40, note: 'One per line, or separated by ;' }],
    examples: () => [{ name: EX1, email: '', date: addDays(todayISO(), -14), type: 'Weekly', topWin: 'Closed the long-running connector case', energy: 'Balanced', notes: 'Discussed the on-call swap and the new runbook', actions: 'Swap the next night rotation; Publish runbook v2' }],
    current: () => { const out = []; S.engineers.forEach(e => e.sessions.forEach(s => out.push({ name: e.name, email: e.alias, date: s.date, type: { weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Quarterly', discovery: 'Discovery', adhoc: 'Check-in' }[s.type] || s.type, topWin: s.topWin || '', energy: s.energy || '', notes: s.notes || '', actions: (s.actions || []).map(a => a.text).filter(Boolean).join('; ') }))); return out; },
    apply(rows, opts, L) {
      rows.forEach(o => {
        const e = findPerson(o); if (!e) { L.add(o._r, 'error', o.name || o.email, notFound()); return; }
        const type = synKey(o.type, SESS_SYN);
        if (!type) { L.add(o._r, 'error', e.name, '1:1 type “' + o.type + '” not recognised (Weekly, Monthly, Quarterly, Discovery or Check-in)'); return; }
        if (e.sessions.some(s => s.type === type && s.date === o.date)) { L.add(o._r, 'skip', e.name, SESSION_TYPES[type].label + ' on ' + fmtDate(o.date) + ' already recorded'); return; }
        const s = newSession(e, type); s.date = o.date;
        if (o.topWin) s.topWin = o.topWin; if (o.energy) s.energy = o.energy; if (o.notes) s.notes = o.notes;
        if (type === 'quarterly') s.period = periodLabel(o.date, S.settings.periodMode);
        String(o.actions || '').split(/\r?\n|;/).map(x => x.trim()).filter(Boolean).forEach(t => s.actions.push({ id: uid('r'), text: t, owner: '', due: '', status: 'Open' }));
        e.sessions.push(s);
        L.add(o._r, 'new', e.name, SESSION_TYPES[type].label + ' · ' + fmtDate(o.date) + (o._warn.length ? ' · ' + o._warn.join('; ') : ''), o._warn.length > 0);
      });
    }
  },
  {
    id: 'lists', sheet: 'Lists', title: 'Values & other lists', group: 'Framework',
    desc: 'Values, types of impact, impact categories, competencies, pulse questions, the calibration rating scale and default core priorities.',
    existing: 'Add (default) appends new items; Replace swaps each list that appears in the file.',
    modes: [['append', 'Add to the existing lists'], ['replace', 'Replace each list in the file']],
    cols: () => [
      { k: 'list', h: 'List', req: true, list: () => LIST_KEYS.map(x => x.l), aliases: ['list name', 'type'], w: 40 },
      { k: 'item', h: 'Item', req: true, aliases: ['value', 'name', 'text'], w: 70 }],
    examples: () => [{ list: 'e.g. Values / culture attributes', item: 'Customer focus' }, { list: 'e.g. Pulse questions (rated 1–5)', item: 'I have what I need to do my best work' }],
    current: () => { const out = []; LIST_KEYS.forEach(k => (S.settings[k.id] || []).forEach(v => out.push({ list: k.l, item: v }))); return out; },
    apply(rows, opts, L) {
      const cleared = new Set();
      rows.forEach(o => {
        const id = synKey(o.list, LIST_SYN, LIST_KEYS);
        if (!id) { L.add(o._r, 'error', o.list, 'Unknown list — use one of: ' + LIST_KEYS.map(x => x.l).join(', ')); return; }
        const lab = LIST_KEYS.find(x => x.id === id).l;
        if (opts.mode !== 'append' && !cleared.has(id)) { S.settings[id] = []; cleared.add(id); }
        const arr = S.settings[id] = S.settings[id] || [];
        if (arr.some(x => normH(x) === normH(o.item))) { L.add(o._r, 'skip', lab, 'Already in the list'); return; }
        arr.push(o.item); L.add(o._r, 'new', lab, o.item);
      });
      if (cleared.size) L.note('Replaced: ' + Array.from(cleared).map(id => LIST_KEYS.find(x => x.id === id).l).join(', '));
    }
  },
  {
    id: 'private', sheet: 'Confidential', title: 'Confidential: retention & calibration', group: 'Confidential', person: true,
    desc: 'Manager-only notes: flight risk, succession, retention plan, calibration rating and compensation recommendation.',
    existing: 'Filled cells update the person’s private tab; a note is added to the private log with today’s date.',
    cols: () => [P_NAME, P_MAIL,
      { k: 'flightRisk', h: 'Flight risk', t: 'enum', list: () => OPT.lmh, w: 12 },
      { k: 'succReady', h: 'Succession readiness', t: 'enum', list: () => OPT.succession, w: 22 },
      { k: 'succRole', h: 'Could step into', w: 28 },
      { k: 'retention', h: 'Retention plan', w: 40 },
      { k: 'rating', h: 'Calibration rating', list: () => S.settings.ratingScale, aliases: ['rating', 'impact rating'], w: 26 },
      { k: 'comp', h: 'Compensation recommendation', aliases: ['compensation', 'comp'], w: 30 },
      { k: 'calNotes', h: 'Calibration notes', w: 40 },
      { k: 'note', h: 'New private note', aliases: ['note', 'private note'], w: 40 }],
    examples: () => [{ name: EX1, email: '', flightRisk: 'Low', succReady: 'Ready in 1–2 years', succRole: 'Backup team lead', retention: 'Sponsor for the regional forum', rating: (S.settings.ratingScale || [])[1] || '', comp: 'Standard merit', calNotes: 'Strong second half', note: 'Asked about the principal path' }],
    current: () => S.engineers.map(e => { const p = privOf(e.id); return { name: e.name, email: e.alias, flightRisk: p.flightRisk || '', succReady: p.succReady || '', succRole: p.succRole || '', retention: p.retention || '', rating: p.rating || '', comp: p.comp || '', calNotes: p.calNotes || '', note: '' }; }),
    apply(rows, opts, L) {
      rows.forEach(o => {
        const e = findPerson(o); if (!e) { L.add(o._r, 'error', o.name || o.email, notFound()); return; }
        const p = privOf(e.id); const warn = o._warn.slice(); let n = 0;
        ['flightRisk', 'succReady', 'succRole', 'retention', 'comp', 'calNotes'].forEach(k => { if (o[k]) { p[k] = o[k]; n++; } });
        if (o.rating) { const m = matchList(o.rating, S.settings.ratingScale); if (!m) warn.push('rating is not on the scale in Settings — kept as typed'); p.rating = m || o.rating; n++; }
        if (o.note) { p.log.push({ id: uid('r'), date: todayISO(), cat: 'Other', note: o.note, follow: '' }); n++; }
        L.add(o._r, n ? 'update' : 'skip', e.name, (n ? 'Private tab updated' : 'Nothing to update') + (warn.length ? ' · ' + warn.join('; ') : ''), warn.length > 0);
      });
    }
  }
];
const TOPIC_GROUPS = [['People', 'Team'], ['Framework', 'Framework & configuration'], ['Records', 'Records'], ['Confidential', 'Confidential — manager only']];
function topicById(id) { return IMPORT_TOPICS.find(t => t.id === id) || null; }
function notFound(me) { return 'No ' + tx('engineer') + ' with this name or email' + (me ? ' (use “Me” for your own 360)' : '') + ' — import the Team sheet first'; }
/* shared merge/replace for catalogue lists (skills, metrics) */
function catalogApply(rows, opts, L, key, build, prefix, mergeFn) {
  const st = S.settings; const seen = new Set();
  const byName = n => st[key].find(x => normH(x.name) === n);
  if (opts.mode === 'replace') {
    const next = [];
    rows.forEach(o => {
      const n = normH(o.name); if (seen.has(n)) { L.add(o._r, 'skip', o.name, 'Duplicate in the file'); return; } seen.add(n);
      const ex = byName(n); const item = build(o);
      if (ex) { if (mergeFn) { const cur = clone(ex); mergeFn(cur, item, o); next.push(cur); } else next.push(Object.assign({}, ex, item, { cat: item.cat || ex.cat, desc: item.desc || ex.desc || '' })); }
      else next.push(Object.assign({ id: uid(prefix) }, item));
      L.add(o._r, ex ? 'update' : 'new', o.name, (ex ? 'Kept and updated' : 'Added') + (o._warn.length ? ' · ' + o._warn.join('; ') : ''), o._warn.length > 0);
    });
    const removed = st[key].filter(x => !seen.has(normH(x.name)));
    st[key] = next;
    if (removed.length) L.note('Removed (not in the file): ' + removed.map(x => x.name).join(', '));
    return;
  }
  rows.forEach(o => {
    const n = normH(o.name); if (seen.has(n)) { L.add(o._r, 'skip', o.name, 'Duplicate in the file'); return; } seen.add(n);
    const ex = byName(n); const item = build(o);
    if (ex) { if (mergeFn) mergeFn(ex, item, o); else { if (o.cat) ex.cat = item.cat; if (o.desc) ex.desc = item.desc; } L.add(o._r, 'update', o.name, 'Updated' + (o._warn.length ? ' · ' + o._warn.join('; ') : ''), o._warn.length > 0); }
    else { st[key].push(Object.assign({ id: uid(prefix) }, item)); L.add(o._r, 'new', o.name, 'Added' + (o._warn.length ? ' · ' + o._warn.join('; ') : ''), o._warn.length > 0); }
  });
}

/* ------------------------------ sheet analysis & dry run ------------------------------ */
const IGNORE_SHEETS = ['read me', 'readme', 'how to fill', 'instructions'];
function mapHeaders(row, topic) {
  const cols = topic.cols(); const index = new Map();
  cols.forEach(c => [c.h, tx(c.h)].concat(c.aliases || []).forEach(a => { const n = normH(a); if (n && !index.has(n)) index.set(n, c); }));
  const map = []; const used = new Set(); let stat = 0, dyn = 0, extra = 0;
  (row || []).forEach((cell, ci) => {
    const h = cellStr(cell); if (!h) return;
    const c = index.get(normH(h));
    if (c && !used.has(c.k)) { map[ci] = c; used.add(c.k); if (c.dyn) dyn++; else stat++; }
    else { map[ci] = { extra: h }; extra++; }
  });
  const reqOk = cols.filter(c => c.req).every(c => used.has(c.k)) && (!topic.person || used.has('name') || used.has('email'));
  return { map, used, reqOk, score: stat * 2 + dyn - (topic.extras ? 0 : extra) };
}
function analyseSheet(sh, forced) {
  const scan = t => { let best = null; for (let r = 0; r < Math.min(10, sh.rows.length); r++) { const m = mapHeaders(sh.rows[r], t); if (m.reqOk && (!best || m.score > best.score)) best = Object.assign(m, { headerRow: r }); } return best; };
  if (forced) { const t = topicById(forced); const m = t && scan(t); return m ? Object.assign(m, { topic: t }) : { topic: t, headerRow: -1, missing: true }; }
  const nm = normH(sh.name);
  const named = IMPORT_TOPICS.find(t => [t.sheet, t.title, t.id].some(n => normH(n) === nm || normH(tx(n)) === nm));
  if (named) { const m = scan(named); if (m) return Object.assign(m, { topic: named }); }
  let best = null;
  IMPORT_TOPICS.forEach(t => { const m = scan(t); if (m && m.score > 0 && (!best || m.score > best.score)) best = Object.assign(m, { topic: t }); });
  return best || { topic: null, headerRow: -1 };
}
function convertCell(v, c, o) {
  const s = cellStr(v);
  if (s === '') return '';
  if (c.t === 'date') { const d = parseDateCell(v); if (d.err) { o._warn.push(tx(c.h) + ' ' + d.err); return ''; } if (d.warn) o._warn.push(tx(c.h) + ' ' + d.warn); return d.v; }
  if (c.t === 'num') { const n = parseNum(v); if (n == null) { o._warn.push(tx(c.h) + ': “' + s + '” is not a number'); return ''; } return n; }
  if (c.t === 'enum') { const m = matchList(s, listOf(c)); if (!m) { o._warn.push(tx(c.h) + ': “' + s + '” is not an allowed value'); return ''; } return m; }
  return typeof v === 'number' ? String(v) : s;
}
function sheetObjects(sh, an) {
  const out = []; const cols = an.topic.cols();
  for (let i = an.headerRow + 1; i < sh.rows.length; i++) {
    const raw = sh.rows[i] || [];
    const cells = raw.map(cellStr);
    if (!cells.some(c => c !== '')) continue;
    const o = { _r: i + 1, _warn: [], _err: [], _extra: {} };
    if (/^e\.?\s?g\.?(\s|$)/i.test(cells.find(c => c !== ''))) { o._example = true; out.push(o); continue; }
    cols.forEach(c => { o[c.k] = ''; });
    an.map.forEach((c, ci) => { if (!c) return; if (c.extra) { if (cells[ci] !== '') o._extra[c.extra] = raw[ci]; return; } o[c.k] = convertCell(raw[ci], c, o); });
    cols.filter(c => c.req).forEach(c => { if (o[c.k] === '' || o[c.k] == null) o._err.push(tx(c.h) + ' is required'); });
    if (an.topic.person && !o.name && !o.email) o._err.push('Name or email is required');
    out.push(o);
  }
  return out;
}
function newLog() {
  const L = { rows: [], notes: [], counts: { new: 0, update: 0, skip: 0, error: 0 }, warns: 0, examples: 0 };
  L.add = (r, status, what, msg, warn) => { L.rows.push({ r, status, what: what || '', msg: msg || '', warn: !!warn }); L.counts[status] = (L.counts[status] || 0) + 1; if (warn) L.warns++; };
  L.note = m => L.notes.push(m);
  return L;
}
function runSheet(sh) {
  const L = newLog();
  if (!sh.an || !sh.an.topic || sh.an.headerRow < 0) return L;
  const objs = sheetObjects(sh, sh.an); const good = [];
  objs.forEach(o => {
    if (o._example) L.examples++;
    else if (o._err.length) L.add(o._r, 'error', o.name || o[Object.keys(o).find(k => k[0] !== '_')] || '', o._err.join('; '));
    else good.push(o);
  });
  sh.an.topic.apply(good, { mode: sh.mode, create: sh.create }, L);
  const extras = Array.from(new Set(sh.an.map.filter(c => c && c.extra).map(c => c.extra)));
  if (extras.length && !sh.an.topic.extras && ['levels', 'scores', 'feedback'].indexOf(sh.an.topic.id) < 0) L.note('Columns not used: ' + extras.join(', '));
  L.rows.sort((a, b) => a.r - b.r);
  return L;
}
/* Check every sheet in import order on one copy of the records, so later sheets see the people,
   skills and metrics that earlier sheets add — exactly as the real import will. */
function sortSheets() {
  const order = IMPORT_TOPICS.map(t => t.id);
  UI.imp.sheets.sort((a, b) => (a.an.topic ? order.indexOf(a.an.topic.id) : 99) - (b.an.topic ? order.indexOf(b.an.topic.id) : 99));
}
function dryRunAll() {
  const imp = UI.imp; if (!imp) return;
  const real = S; S = JSON.parse(JSON.stringify(real));
  const safe = sh => { try { return runSheet(sh); } catch (e) { console.error(e); const L = newLog(); L.note('Could not check this sheet: ' + e.message); return L; } };
  try {
    imp.sheets.forEach(sh => {
      sh.result = null;
      if (!sh.an.topic || sh.an.headerRow < 0) return;
      if (sh.include) sh.result = safe(sh);
      else { const keep = S; S = JSON.parse(JSON.stringify(S)); sh.result = safe(sh); S = keep; }
    });
  } finally { S = real; }
}
function prepareSheets(sheets, fileName, forced) {
  const out = sheets.map(sh => {
    const ign = IGNORE_SHEETS.indexOf(normH(sh.name)) >= 0;
    const an = ign ? { topic: null, headerRow: -1 } : analyseSheet(sh, forced);
    return { name: sh.name, rows: sh.rows, an, include: !!(an.topic && an.headerRow >= 0), ignored: ign, mode: an.topic && an.topic.modes ? an.topic.modes[0][0] : '', create: true, result: null };
  });
  UI.imp = { fileName, sheets: out };
  sortSheets(); dryRunAll();
}

/* ------------------------------ templates ------------------------------ */
function templateBook(topics, mode) {
  const wb = new XWorkbook(mode === 'current' ? 'Manager 360 — current data' : 'Manager 360 — import templates', [S.settings.teamName, mode === 'current' ? 'Current data ' + stamp() : 'Import template'].filter(Boolean).join(' · '));
  const single = topics.length === 1;
  if (!single) readmeSheet(wb, topics, mode);
  topics.forEach(t => dataSheet(wb, t, mode));
  if (single) readmeSheet(wb, topics, mode);
  return wb;
}
function dataSheet(wb, t, mode) {
  const cols = t.cols();
  const rows = mode === 'current' ? t.current() : t.examples();
  const tab = { People: '0F2A44', Framework: '1B4F72', Records: '2E7D6B', Confidential: 'C62828' }[t.group];
  const sh = wb.sheet(tx(t.sheet), { tab });
  const columns = cols.map(c => ({ h: tx(c.h) + (c.req ? ' *' : ''), w: c.w || 16, t: mode === 'current' ? (c.t === 'date' ? 'date' : c.t === 'num' ? 'num' : 'text') : 'text', list: listOf(c) }));
  const data = rows.map(r => cols.map(c => { const v = r[c.k]; return v == null ? '' : (mode === 'current' && c.t === 'num' && v !== '' ? Number(v) : v); }));
  const res = sh.table(columns, data, { name: t.id, freeze: true });
  if (mode !== 'current') for (let r = res.r0 + 1; r <= res.r1; r++) { const row = sh.data.get(r); if (row) row.forEach(cell => { cell.s = XS.muted; }); }
  return sh;
}
function readmeSheet(wb, topics, mode) {
  const sh = wb.sheet(topics.length === 1 ? 'How to fill' : 'Read me', { tab: 'E8833A' });
  sh.colsW([24, 34, 11, 70]);
  sh.title(mode === 'current' ? 'Manager 360 — current data for bulk editing' : 'Manager 360 — import templates', [S.settings.orgName, S.settings.teamName, frameworkName(S.settings.framework)].filter(Boolean).join(' · '), 4);
  sh.section('How to use');
  [
    mode === 'current' ? '1. These sheets hold what is in the workbench today. Edit, add or remove rows, then upload the file again.' : '1. Fill the sheets you need — you can delete the others. Keep the header row (row 1) as it is.',
    '2. Grey rows that start with “e.g.” are examples. They are skipped on upload — type over them or add your rows below.',
    '3. Columns marked * are required. Use the drop-down lists where offered. Dates as YYYY-MM-DD or real Excel dates.',
    '4. In the workbench open Import & templates and choose this file. Every row is checked and shown first — nothing changes until you click Import.',
    '5. Sheets are recognised by name or by their headers, so one workbook can hold several sheets. People are matched by email, then by name.',
    '6. An import can be undone with one click until you close the page.'
  ].forEach(x => { sh.set(sh.r, 0, tx(x), XS.text); sh.merges.push([sh.r, 0, sh.r, 3]); sh.r++; });
  sh.blank();
  sh.section('Sheets');
  sh.table([{ h: 'Sheet', w: 24, t: 'bold' }, { h: 'What it holds', w: 34 }, { h: 'Group', w: 11 }, { h: 'When the item already exists', w: 70 }],
    topics.map(t => [tx(t.sheet), tx(t.desc), t.group, tx(t.existing)]), { name: 'sheets' });
  sh.section('Columns');
  const rows = [];
  topics.forEach(t => t.cols().forEach(c => {
    const L = listOf(c);
    rows.push([tx(t.sheet), tx(c.h), c.req ? 'Yes' : '', [c.note ? tx(c.note) : '', c.t === 'date' ? 'Date (YYYY-MM-DD)' : c.t === 'num' ? 'Number' : '', L && L.length ? 'Choose: ' + L.join(' · ') : '', c.dyn ? 'One column per item in Settings' : ''].filter(Boolean).join(' — ')]);
  }));
  sh.table([{ h: 'Sheet', w: 24 }, { h: 'Column', w: 34 }, { h: 'Required', w: 11 }, { h: 'Format, choices and notes', w: 70 }], rows, { name: 'columns' });
  return sh;
}
async function downloadTemplates(kind, topicId) {
  setTerms(S.settings);
  const fname = s => safeName(s) + '.xlsx';
  setProgress('Preparing the template…');
  try {
    if (kind === 'pack') {
      const z = new JSZip(); const dir = z.folder('Manager360 import templates');
      for (const t of IMPORT_TOPICS) dir.file(fname('Manager360 import - ' + tx(t.sheet)), await templateBook([t], 'sample').blob());
      dir.file('Manager360-Import-Templates (all sheets).xlsx', await templateBook(IMPORT_TOPICS, 'sample').blob());
      deliverDownload(await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), 'Manager360-Import-Templates.zip', 'Downloading the templates pack — one workbook per topic plus the all-in-one file.');
      return;
    }
    if (kind === 'all') { deliverDownload(await templateBook(IMPORT_TOPICS, 'sample').blob(), 'Manager360-Import-Templates.xlsx', 'Downloading all templates in one workbook.'); return; }
    if (kind === 'all-current') { deliverDownload(await templateBook(IMPORT_TOPICS.filter(t => t.group !== 'Confidential'), 'current').blob(), fname('Manager360 current data ' + todayISO()), 'Downloading your current data (confidential sheet excluded).'); return; }
    const t = topicById(topicId); if (!t) return;
    const cur = kind === 'current';
    deliverDownload(await templateBook([t], cur ? 'current' : 'sample').blob(), fname((cur ? 'Manager360 current - ' : 'Manager360 import - ') + tx(t.sheet)), tx(t.title) + (cur ? ' — downloading your current data.' : ' — downloading the template.'));
  } finally { hideProgress(); }
}

/* ------------------------------ view ------------------------------ */
const STATUS_UI = { new: ['good', 'New'], update: ['info', 'Update'], skip: ['muted', 'Skipped'], error: ['bad', 'Problem'] };
VIEWS.import = function () {
  const imp = UI.imp;
  const steps = '<section class="card imp-hero"><div class="kicker">Bulk import</div><h2>Fill a template in Excel, upload it, check, import</h2>' +
    '<ol class="imp-steps"><li><b>Download</b> a template — or the current data to bulk-edit.</li><li><b>Fill</b> it in Excel. Grey “e.g.” rows are examples and are skipped.</li><li><b>Upload</b> and review every row. Nothing changes until you click Import — and you can undo.</li></ol></section>';
  const tplRows = TOPIC_GROUPS.map(([g, gl]) => '<tr class="grp"><th colspan="2">' + esc(tx(gl)) + '</th></tr>' + IMPORT_TOPICS.filter(t => t.group === g).map(t =>
    '<tr><td><b>' + esc(tx(t.title)) + '</b> <span class="muted small">· sheet “' + esc(tx(t.sheet)) + '”</span><div class="muted small">' + esc(tx(t.desc)) + '</div></td>' +
    '<td class="btn-cell"><button type="button" class="btn tiny" data-act="tpl" data-kind="sample" data-topic="' + t.id + '">' + ftIcon('xlsx') + 'Template</button><button type="button" class="btn tiny" data-act="tpl" data-kind="current" data-topic="' + t.id + '">Current data</button></td></tr>').join('')).join('');
  const tplCard = '<section class="card"><header class="sec-head"><h3>' + icon('matrix') + 'Templates</h3><span class="muted small">Excel, with instructions and drop-down choices</span></header>' +
    '<div class="btn-row"><button type="button" class="btn primary" data-act="tpl" data-kind="all">' + icon('save') + 'All templates in one workbook</button>' +
    '<button type="button" class="btn" data-act="tpl" data-kind="pack">' + ftIcon('zip') + 'Templates pack (.zip, one file per topic)</button>' +
    '<button type="button" class="btn" data-act="tpl" data-kind="all-current">Current data (for bulk editing)</button></div>' +
    '<div class="table-scroll"><table class="plain tpl-table"><tbody>' + tplRows + '</tbody></table></div></section>';
  const topicOpts = sel => '<option value="">Detect from the headers</option>' + IMPORT_TOPICS.map(t => '<option value="' + t.id + '"' + (sel === t.id ? ' selected' : '') + '>' + esc(tx(t.title)) + '</option>').join('');
  const upCard = '<section class="card"><header class="sec-head"><h3>' + icon('upload') + 'Upload</h3></header>' +
    '<div class="drop" data-drop="1"><p><b>Drop a filled template here</b> or choose it — .xlsx, .csv or .txt. One workbook can hold several sheets.</p>' +
    '<label class="btn primary file-btn">' + icon('upload') + 'Choose file<input type="file" accept=".xlsx,.xlsm,.csv,.tsv,.txt" data-act-change="imp-file" hidden></label></div>' +
    '<details class="paste"><summary>Or paste rows copied from Excel (header row included)</summary><div class="fgrid">' +
    '<div class="field"><label class="lbl" for="imp-paste-topic">These rows are</label><select id="imp-paste-topic">' + topicOpts(UI.pasteTopic || '') + '</select></div>' +
    '<div class="field full"><label class="lbl" for="imp-paste">Rows</label><textarea id="imp-paste" rows="6" placeholder="Copy the cells in Excel (including the header row) and paste here"></textarea></div></div>' +
    '<button type="button" class="btn" data-act="imp-paste">Check pasted rows</button></details></section>';
  let prev = '';
  if (imp) {
    const total = imp.sheets.filter(s => s.include && s.result).reduce((n, s) => n + s.result.counts.new + s.result.counts.update, 0);
    const go = '<div class="btn-row imp-go"><button type="button" class="btn primary" data-act="imp-run"' + (total ? '' : ' disabled') + '>' + icon('check') + 'Import ' + total + ' change' + (total === 1 ? '' : 's') + '</button>' +
      '<button type="button" class="btn" data-act="imp-cancel">Cancel</button><span class="muted small">Problems and skipped rows are left out. You can undo the import afterwards.</span></div>';
    prev = '<section class="card imp-prev"><header class="sec-head"><h3>Check: ' + esc(imp.fileName) + '</h3><span class="muted small">' + imp.sheets.length + ' sheet' + (imp.sheets.length === 1 ? '' : 's') + ' · checked in import order, so later sheets see the people and items added above</span></header>' +
      go + imp.sheets.map((s, i) => sheetBlock(s, i)).join('') + go + '</section>';
  }
  const done = UI.impDone ? '<div class="banner info">' + icon('check') + '<div>' + esc(UI.impDone) + '</div></div>' : '';
  return { title: 'Import & templates', sub: 'Bring in your team, skills, KPIs, levels, questions, 360 feedback and records in bulk', html: done + (imp ? prev : '') + steps + upCard + tplCard + (imp ? '' : '') };
};
function sheetBlock(s, i) {
  const t = s.an.topic;
  const opts = '<option value="">— not imported —</option>' + IMPORT_TOPICS.map(x => '<option value="' + x.id + '"' + (t && t.id === x.id ? ' selected' : '') + '>' + esc(tx(x.title)) + '</option>').join('');
  let head = '<div class="imp-sheet-head"><label class="check"><input type="checkbox" data-act-change="imp-include" data-i="' + i + '"' + (s.include ? ' checked' : '') + (t && s.an.headerRow >= 0 ? '' : ' disabled') + '><span><b>' + esc(s.name) + '</b></span></label>' +
    '<label class="inline">as <select data-act-change="imp-topic" data-i="' + i + '" aria-label="Import this sheet as">' + opts + '</select></label>';
  if (t && t.modes) head += '<label class="inline">mode <select data-act-change="imp-mode" data-i="' + i + '" aria-label="Import mode">' + t.modes.map(m => '<option value="' + m[0] + '"' + (s.mode === m[0] ? ' selected' : '') + '>' + esc(tx(m[1])) + '</option>').join('') + '</select></label>';
  if (t && t.id === 'levels') head += '<label class="check inline"><input type="checkbox" data-act-change="imp-create" data-i="' + i + '"' + (s.create ? ' checked' : '') + '><span>Add unknown skill columns to the catalogue</span></label>';
  head += '</div>';
  if (s.ignored) return '<div class="imp-sheet muted-sheet">' + head + '<p class="muted small">Instructions sheet — not imported.</p></div>';
  if (!t) return '<div class="imp-sheet muted-sheet">' + head + '<p class="muted small">Not recognised. Pick what this sheet contains, or leave it out.</p></div>';
  if (s.an.headerRow < 0) return '<div class="imp-sheet">' + head + '<p class="bad-text small">The required columns for “' + esc(tx(t.title)) + '” were not found: ' + esc(t.cols().filter(c => c.req).map(c => tx(c.h)).join(', ') || 'Name or email') + '.</p></div>';
  const R = s.result || newLog();
  const c = R.counts;
  const pills = '<div class="imp-counts">' + [['new', c.new], ['update', c.update], ['skip', c.skip], ['error', c.error]].filter(x => x[1]).map(x => '<span class="pill ' + STATUS_UI[x[0]][0] + '">' + x[1] + ' ' + STATUS_UI[x[0]][1].toLowerCase() + '</span>').join('') +
    (R.warns ? '<span class="pill watch">' + R.warns + ' with notes</span>' : '') + (R.examples ? '<span class="pill">' + R.examples + ' example row' + (R.examples === 1 ? '' : 's') + ' skipped</span>' : '') + (!R.rows.length ? '<span class="muted small">No data rows found below the header' + (R.examples ? ' apart from the examples' : '') + '.</span>' : '') +
    '<span class="muted small">' + (s.include ? '' : 'Left out of this import · ') + 'Header row ' + (s.an.headerRow + 1) + ' · ' + esc(tx(t.existing)) + '</span></div>';
  const notes = R.notes.length ? '<ul class="imp-notes">' + R.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' : '';
  const shown = R.rows.slice(0, 150);
  const table = R.rows.length ? '<div class="table-scroll imp-scroll"><table class="plain imp-table"><thead><tr><th>Row</th><th>Result</th><th>Item</th><th>Details</th></tr></thead><tbody>' +
    shown.map(r => '<tr class="st-' + r.status + '"><td>' + r.r + '</td><td><span class="pill ' + STATUS_UI[r.status][0] + '">' + STATUS_UI[r.status][1] + '</span>' + (r.warn ? ' <span class="pill watch" title="Imported with a note">note</span>' : '') + '</td><td>' + esc(r.what) + '</td><td>' + esc(r.msg) + '</td></tr>').join('') +
    '</tbody></table></div>' + (R.rows.length > shown.length ? '<p class="muted small">…and ' + (R.rows.length - shown.length) + ' more rows.</p>' : '') : '';
  return '<div class="imp-sheet">' + head + pills + notes + table + '</div>';
}

/* ------------------------------ actions ------------------------------ */
async function importFiles(files) {
  const f = files && files[0]; if (!f) return;
  try {
    setProgress('Reading ' + f.name + '…');
    const sheets = await readUpload(f);
    prepareSheets(sheets, f.name, '');
    UI.impDone = '';
    if (!UI.imp.sheets.some(s => s.include)) toast('No sheet in this file matched a template — pick what each sheet contains below.', 'bad');
  } catch (e) { console.error(e); toast('Could not read the file: ' + e.message, 'bad'); }
  finally { hideProgress(); }
  go('import');
}
function recheck() { if (!UI.imp) return; sortSheets(); dryRunAll(); render(); }
Object.assign(CHANGE_ACTS, {
  'imp-file': async el => { const files = el.files; await importFiles(files); el.value = ''; },
  'imp-topic': el => {
    const i = Number(el.getAttribute('data-i')); const s = UI.imp.sheets[i]; if (!s) return;
    s.an = el.value ? analyseSheet(s, el.value) : { topic: null, headerRow: -1 };
    s.mode = s.an.topic && s.an.topic.modes ? s.an.topic.modes[0][0] : '';
    s.include = !!(s.an.topic && s.an.headerRow >= 0); s.ignored = false;
    recheck(i);
  },
  'imp-mode': el => { const i = Number(el.getAttribute('data-i')); UI.imp.sheets[i].mode = el.value; recheck(i); },
  'imp-create': el => { const i = Number(el.getAttribute('data-i')); UI.imp.sheets[i].create = el.checked; recheck(i); },
  'imp-include': el => { const i = Number(el.getAttribute('data-i')); UI.imp.sheets[i].include = el.checked; recheck(i); }
});
Object.assign(ACTIONS, {
  'tpl': (b, d) => downloadTemplates(d.kind, d.topic).catch(e => toast('Could not build the template: ' + e.message, 'bad')),
  'imp-paste': () => {
    const text = ($('#imp-paste') || {}).value || ''; const topic = ($('#imp-paste-topic') || {}).value || '';
    UI.pasteTopic = topic;
    const rows = parseDelimited(text);
    if (rows.filter(r => r.some(c => c)).length < 2) { toast('Paste the header row and at least one data row.', 'bad'); return; }
    prepareSheets([{ name: topic ? tx(topicById(topic).sheet) : 'Pasted rows', rows }], 'Pasted rows', topic);
    UI.impDone = ''; render();
  },
  'imp-cancel': () => { UI.imp = null; render(); },
  'imp-run': () => {
    const imp = UI.imp; if (!imp) return;
    const snap = JSON.stringify(S); const sum = [];
    imp.sheets.filter(s => s.include && s.an.topic && s.an.headerRow >= 0).forEach(s => {
      const R = runSheet(s);
      sum.push(tx(s.an.topic.title) + ': ' + [R.counts.new ? R.counts.new + ' new' : '', R.counts.update ? R.counts.update + ' updated' : ''].filter(Boolean).join(', ') || tx(s.an.topic.title) + ': no changes');
    });
    UI.undo = { label: 'import of ' + imp.fileName, snap };
    UI.imp = null;
    UI.impDone = 'Imported from ' + imp.fileName + ' — ' + sum.join(' · ') + '. Use Undo at the top if this was not what you wanted.';
    touch(); render(); toast('Import complete.');
  },
  'undo': () => {
    if (!UI.undo) return;
    const label = UI.undo.label;
    S = migrate(JSON.parse(UI.undo.snap)); UI.undo = null; UI.impDone = '';
    touch(); render(); toast('Undone: ' + label + '.');
  },
  'undo-dismiss': () => { UI.undo = null; render(); }
});
document.addEventListener('dragover', ev => { const z = ev.target.closest && ev.target.closest('[data-drop]'); if (z) { ev.preventDefault(); z.classList.add('over'); } });
document.addEventListener('dragleave', ev => { const z = ev.target.closest && ev.target.closest('[data-drop]'); if (z) z.classList.remove('over'); });
document.addEventListener('drop', ev => { const z = ev.target.closest && ev.target.closest('[data-drop]'); if (!z) return; ev.preventDefault(); z.classList.remove('over'); importFiles(ev.dataTransfer && ev.dataTransfer.files); });
