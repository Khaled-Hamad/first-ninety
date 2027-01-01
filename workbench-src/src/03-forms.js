/* =====================================================================
   Form engine — renders schema sections bound to state paths
   ===================================================================== */
let FID = 0;
const FIELD_REG = {};
const TONE = {
  Heavy: 'bad', High: 'bad', 'Off track': 'bad', Overdue: 'bad', Declined: 'bad', 'Needs attention': 'bad',
  Some: 'watch', Medium: 'watch', Watch: 'watch', Developing: 'watch', Partially: 'watch', Pending: 'watch', Shadowing: 'watch', 'In progress': 'watch', Collecting: 'watch', Drafting: 'watch',
  Balanced: 'good', None: 'good', Low: 'good', 'On track': 'good', Meets: 'good', Exceeds: 'good', 'Ready now': 'good', 'Ready next cycle': 'good', Done: 'good', Agreed: 'good', Cleared: 'good', 'Drill passed': 'good', Passed: 'good', Synthesized: 'good', Shared: 'good', Approved: 'good', Completed: 'good', Active: 'good',
  Light: 'info', 'Not yet': 'muted', 'Not started': 'muted', Planned: 'muted'
};
function tone(v) { return TONE[v] || ''; }
function pill(v, extra) { return v ? '<span class="pill ' + (tone(v) || 'muted') + (extra ? ' ' + extra : '') + '">' + esc(v) + '</span>' : ''; }

function optList(o, rec, ctx) {
  const arr = typeof o === 'function' ? o(rec, ctx) : (o || []);
  return arr.map(x => (x && typeof x === 'object') ? x : { v: x, l: x });
}
function selOpts(list, v, blank) {
  const cur = v == null ? '' : String(v);
  let html = blank ? '<option value=""' + (cur === '' ? ' selected' : '') + '>—</option>' : '';
  let found = cur === '';
  list.forEach(o => {
    if (blank && String(o.v) === '') return;
    const sel = String(o.v) === cur;
    if (sel) found = true;
    html += '<option value="' + esc(o.v) + '"' + (sel ? ' selected' : '') + '>' + esc(tx(o.l)) + '</option>';
  });
  if (!found) html += '<option value="' + esc(cur) + '" selected>' + esc(cur) + '</option>';
  return html;
}
function getIn(obj, key) {
  if (!obj) return undefined;
  if (key.indexOf('/') < 0) return obj[key];
  return key.split('/').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function renderSections(sections, base, rec, ctx) {
  ctx = ctx || {};
  sections = sections.filter(sec => !sec.when || sec.when(rec || {}));
  return sections.map((sec, i) =>
    '<section class="card form-sec">' +
    '<header class="sec-head"><h3>' + (ctx.numbered ? '<span class="sec-n">' + (i + 1) + '</span>' : '') + esc(tx(sec.title)) + '</h3>' +
    (sec.time ? '<span class="timebox">' + icon('timer') + esc(sec.time) + '</span>' : '') + '</header>' +
    (sec.help ? '<p class="sec-help">' + esc(tx(sec.help)) + '</p>' : '') +
    '<div class="fgrid">' + sec.fields.map(f => renderField(f, base, rec, ctx)).join('') + '</div>' +
    '</section>').join('');
}

function renderField(f, base, rec, ctx) {
  ctx = ctx || {};
  const path = base + '/' + f.k;
  const v = rec ? getIn(rec, f.k) : undefined;
  const id = 'f' + (++FID);
  const full = (f.w === 2 || ['rows', 'qa', 'rubric', 'idpSnap', 'commitSnap', 'pulse'].indexOf(f.t) >= 0) ? ' full' : '';
  const T = f.raw ? (x => x) : tx;
  const lab = f.l ? '<label class="lbl" for="' + id + '"' + (f.t === 'chips' ? ' id="' + id + 'l"' : '') + '>' + esc(T(f.l)) + (f.req ? '<span class="req" aria-hidden="true">*</span>' : '') + '</label>' : '';
  const help = f.help ? '<div class="help">' + esc(T(f.help)) + '</div>' : '';
  const rr = (f.rerender || f.rerenderOnChange) ? ' data-rerender="1"' : '';
  const ph = f.ph ? ' placeholder="' + esc(T(f.ph)) + '"' : '';
  let inner = '';
  switch (f.t) {
    case 'text': inner = '<input id="' + id + '" type="text" data-path="' + esc(path) + '" value="' + esc(v) + '"' + ph + rr + '>'; break;
    case 'textarea': inner = '<textarea id="' + id + '" rows="' + (f.rows || 3) + '" data-path="' + esc(path) + '"' + ph + '>' + esc(v) + '</textarea>' + draftBtn(f, path, ctx); break;
    case 'lines': inner = '<textarea id="' + id + '" rows="' + (f.rows || 4) + '" data-type="lines" data-path="' + esc(path) + '"' + ph + '>' + esc((v || []).join('\n')) + '</textarea>'; break;
    case 'date': inner = '<input id="' + id + '" type="date" data-path="' + esc(path) + '" value="' + esc(v) + '"' + rr + '>'; break;
    case 'number': inner = '<input id="' + id + '" type="number" step="any" data-type="number" data-path="' + esc(path) + '" value="' + (v == null ? '' : esc(v)) + '"' + ph + rr + '>'; break;
    case 'select': inner = '<select id="' + id + '" data-path="' + esc(path) + '"' + (f.num ? ' data-type="number"' : '') + rr + '>' + selOpts(optList(f.o, rec, ctx), v, !f.noBlank) + '</select>'; break;
    case 'chips': inner = chipsHTML(path, optList(f.o, rec, ctx), v, id + 'l'); break;
    case 'check':
      return '<div class="field' + full + ' t-check"><label class="check"><input type="checkbox" data-type="bool" data-path="' + esc(path) + '"' + (v ? ' checked' : '') + rr + '><span>' + esc(tx(f.l)) + '</span></label>' + help + '</div>';
    case 'rows': FIELD_REG[path] = f; inner = rowsHTML(f, path, Array.isArray(v) ? v : [], rec, ctx); break;
    case 'qa': inner = qaHTML(path, Array.isArray(v) ? v : [], f.bank); break;
    case 'pulse': inner = pulseHTML(path, v && typeof v === 'object' ? v : {}); break;
    case 'rubric': inner = rubricHTML(path, Array.isArray(v) ? v : [], rec, ctx); break;
    case 'idpSnap': inner = idpSnapHTML(ctx.eng); break;
    case 'commitSnap': inner = commitSnapHTML(ctx.eng); break;
    case 'evCount': inner = evCountHTML(rec, ctx); break;
    case 'html': inner = typeof f.html === 'function' ? f.html(rec, ctx) : (f.html || ''); break;
    default: inner = '';
  }
  return '<div class="field' + full + ' t-' + f.t + '">' + lab + inner + help + '</div>';
}

function chipsHTML(path, list, v, labelledBy) {
  return '<div class="chips" role="group"' + (labelledBy ? ' aria-labelledby="' + labelledBy + '"' : '') + '>' + list.map(o => {
    const on = String(v == null ? '' : v) === String(o.v);
    return '<button type="button" class="chip' + (on ? ' on' : '') + ' tone-' + (tone(o.v) || 'none') + '" data-chip="' + esc(o.v) + '" data-path="' + esc(path) + '" aria-pressed="' + on + '">' + esc(tx(o.l)) + '</button>';
  }).join('') + '</div>';
}
function draftBtn(f, path, ctx) {
  if (!f.draft) return '';
  return '<div class="draft-row"><button type="button" class="link-btn" data-act="draft" data-draft="' + esc(f.draft) + '" data-path="' + esc(path) + '" data-eid="' + esc(ctx.eng ? ctx.eng.id : '') + '">' + icon('spark') + 'Draft from records</button></div>';
}
function cellHTML(c, path, v, rec, ctx) {
  const al = ' aria-label="' + esc(tx(c.l)) + '"';
  switch (c.t) {
    case 'date': return '<input type="date" data-path="' + esc(path) + '" value="' + esc(v) + '"' + al + '>';
    case 'number': return '<input type="number" step="any" data-type="number" data-path="' + esc(path) + '" value="' + (v == null ? '' : esc(v)) + '"' + al + '>';
    case 'select': return '<select data-path="' + esc(path) + '"' + (c.num ? ' data-type="number"' : '') + al + (c.rerender ? ' data-rerender="1"' : '') + '>' + selOpts(optList(c.o, rec, ctx), v, true) + '</select>';
    case 'ro': return '<div class="ro">' + esc(v) + '</div>';
    default: return '<input type="text" data-path="' + esc(path) + '" value="' + esc(v) + '"' + al + (c.ph ? ' placeholder="' + esc(tx(c.ph)) + '"' : '') + '>';
  }
}
function rowsHTML(f, path, arr, rec, ctx) {
  const tmpl = f.cols.map(c => (c.w || 1) + 'fr').join(' ') + ' 36px';
  const minW = Math.max(520, f.cols.reduce((s, c) => s + (c.w || 1) * 70, 0));
  const head = '<div class="rows-head" style="grid-template-columns:' + tmpl + '">' + f.cols.map(c => '<span>' + esc(tx(c.l)) + '</span>').join('') + '<span></span></div>';
  const body = arr.map(r => '<div class="row" style="grid-template-columns:' + tmpl + '">' +
    f.cols.map(c => '<div class="rc rc-' + (c.t || 'text') + '"><span class="rc-l" aria-hidden="true">' + esc(tx(c.l)) + '</span>' + cellHTML(c, path + '/#' + r.id + '/' + c.k, getIn(r, c.k), rec, ctx) + '</div>').join('') +
    '<button type="button" class="icon-btn del" data-act="row-del" data-path="' + esc(path) + '" data-id="' + esc(r.id) + '" aria-label="Remove row" title="Remove">' + icon('trash') + '</button></div>').join('');
  const empty = arr.length ? '' : '<div class="rows-empty">Nothing recorded yet.</div>';
  return '<div class="rows" data-rows="' + esc(path) + '"><div class="rows-scroll"><div style="min-width:' + minW + 'px">' + (arr.length ? head : '') + body + '</div></div>' + empty +
    '<button type="button" class="btn small ghost" data-act="row-add" data-path="' + esc(path) + '">' + icon('plus') + esc(tx(f.add || 'Add')) + '</button></div>';
}
function newRow(f) {
  const r = { id: uid('r') };
  (f.cols || []).forEach(c => {
    if (c.def !== undefined) r[c.k] = typeof c.def === 'function' ? c.def() : c.def;
    else if (c.t === 'select' && Array.isArray(c.o) && /status/i.test(c.k)) r[c.k] = c.o[0];
    else if (c.t === 'date' && c.k === 'date') r[c.k] = todayISO();
    else if (c.k === 'needsMe') r[c.k] = 'No';
    else r[c.k] = '';
  });
  return r;
}
function qaHTML(path, arr, bank) {
  if (!arr.length) return '<div class="rows-empty">No questions in this record yet.' + (bank ? ' <button type="button" class="link-btn" data-act="qa-fill" data-path="' + esc(path) + '" data-bank="' + esc(bank) + '">' + icon('plus') + 'Add the questions from Settings</button>' : '') + '</div>';
  return '<div class="qa-list">' + arr.map((q, i) => {
    const id = 'f' + (++FID);
    return '<div class="qa"><label class="lbl" for="' + id + '"><span class="qn">' + (i + 1) + '</span>' + esc(q.q) + '</label>' +
      '<textarea id="' + id + '" rows="2" data-path="' + esc(path + '/#' + q.id + '/a') + '">' + esc(q.a) + '</textarea></div>';
  }).join('') + '</div>';
}
function rubricHTML(path, arr, rec, ctx) {
  const e = ctx.eng;
  if (!arr.length) {
    return '<div class="rows-empty">No rubric criteria loaded.</div><button type="button" class="btn small" data-act="rubric-load" data-path="' + esc(path) + '">' + icon('plus') + 'Load criteria for the selected tier</button>';
  }
  const tmpl = '3.2fr 1.4fr 3fr 1.1fr';
  return '<div class="rows"><div class="rows-scroll"><div style="min-width:620px">' +
    '<div class="rows-head" style="grid-template-columns:' + tmpl + '"><span>Criterion</span><span>Status</span><span>Evidence summary</span><span>Logged</span></div>' +
    arr.map(r => {
      const n = e ? evidenceFor(e, r.cid).length : 0;
      return '<div class="row" style="grid-template-columns:' + tmpl + '"><div class="ro">' + esc(r.text) + '</div>' +
        '<select data-path="' + esc(path + '/#' + r.id + '/status') + '" aria-label="Status">' + selOpts(optList(OPT.rubricStatus), r.status, true) + '</select>' +
        '<input type="text" data-path="' + esc(path + '/#' + r.id + '/evidence') + '" value="' + esc(r.evidence) + '" aria-label="Evidence summary">' +
        '<div class="ro center">' + (n ? '<span class="pill good">' + n + ' entr' + (n === 1 ? 'y' : 'ies') + '</span>' : '<span class="pill muted">none</span>') + '</div></div>';
    }).join('') + '</div></div>' +
    '<button type="button" class="btn small ghost" data-act="rubric-load" data-path="' + esc(path) + '">' + icon('reset') + 'Reload criteria from the rubric</button></div>';
}
function idpSnapHTML(e) {
  if (!e) return '';
  const goals = (e.idp.goals || []).filter(g => g.title);
  if (!goals.length) return '<div class="rows-empty">No IDP goals yet. <button type="button" class="link-btn" data-act="go-tab" data-tab="idp">Add goals in Development</button></div>';
  const tmpl = '3fr 1.6fr 1.6fr 0.9fr';
  return '<div class="rows"><div class="rows-scroll"><div style="min-width:560px"><div class="rows-head" style="grid-template-columns:' + tmpl + '"><span>IDP goal</span><span>Target</span><span>Status</span><span>%</span></div>' +
    goals.map(g => {
      const p = 'engineers/#' + e.id + '/idp/goals/#' + g.id;
      return '<div class="row" style="grid-template-columns:' + tmpl + '"><div class="ro">' + esc(g.title) + '</div><div class="ro">' + esc(fmtDate(g.due)) + '</div>' +
        '<select data-path="' + esc(p + '/status') + '" aria-label="Status">' + selOpts(optList(OPT.goalStatus), g.status, true) + '</select>' +
        '<input type="number" step="any" data-type="number" data-path="' + esc(p + '/progress') + '" value="' + (g.progress == null ? '' : esc(g.progress)) + '" aria-label="Progress percent"></div>';
    }).join('') + '</div></div></div>';
}
function commitSnapHTML(e) {
  if (!e) return '';
  const c = commitmentsOf(e);
  if (!c) return '<div class="rows-empty">No 360 commitments yet. <button type="button" class="link-btn" data-act="go-tab" data-tab="feedback">Open 360 feedback</button></div>';
  const p = 'engineers/#' + e.id + '/cycles/#' + c.id + '/synth';
  const s = c.synth;
  const keep = [s.keep1, s.keep2].filter(Boolean).map(k => '<li>' + esc(k) + '</li>').join('');
  const com = [1, 2].filter(i => s['c' + i]).map(i =>
    '<div class="commit-row"><span>' + esc(s['c' + i]) + (s['c' + i + 'due'] ? ' <span class="muted">· due ' + esc(fmtShort(s['c' + i + 'due'])) + '</span>' : '') + '</span>' +
    '<select data-path="' + esc(p + '/c' + i + 'status') + '" aria-label="Commitment status">' + selOpts(optList(OPT.commitStatus), s['c' + i + 'status'], true) + '</select></div>').join('');
  return '<div class="commit-box"><div><div class="mini-h">Keep</div><ul class="tight">' + (keep || '<li class="muted">—</li>') + '</ul></div><div><div class="mini-h">Commitments · ' + esc(c.type) + ' ' + esc(c.period) + '</div>' + (com || '<div class="muted">—</div>') + '</div></div>';
}
function evCountHTML(rec, ctx) {
  const e = ctx.eng;
  if (!e) return '';
  const all = (e.impact || []).length;
  const prevQ = sessionsOf(e, 'quarterly').filter(s => rec && s.id !== rec.id && s.date < (rec.date || '9999'))[0];
  const since = prevQ ? (e.impact || []).filter(i => i.date > prevQ.date).length : all;
  return '<div class="ro-box"><b>' + all + '</b> entries in the evidence log · <b>' + since + '</b> since ' + (prevQ ? 'the last check (' + esc(fmtShort(prevQ.date)) + ')' : 'the start') + ' <button type="button" class="link-btn" data-act="go-tab" data-tab="impact">Open evidence</button></div>';
}

function pulseHTML(path, v) {
  const dims = S.settings.pulseDims || [];
  if (!dims.length) return '';
  const lbl = S.settings.pulseLabel || 'Pulse';
  const sc = pulseScore({ pulse: v });
  return '<div class="pulse"><div class="pulse-head"><span class="lbl">' + esc(lbl) + ' check</span><span class="muted small">1 = strongly disagree · 5 = strongly agree</span>' +
    (sc != null ? '<span class="pill ' + pulseTone(sc) + '">' + esc(lbl) + ' ' + sc + ' / 100</span>' : '') + '</div>' +
    '<div class="dims">' + dims.map(d => '<div class="dim"><span>' + esc(d) + '</span>' + chipsHTML(path + '/' + segKey(d), [1, 2, 3, 4, 5].map(n => ({ v: n, l: String(n) })), v[d]) + '</div>').join('') + '</div></div>';
}

/* -------- read a control's value according to its declared type -------- */
function readValue(el) {
  const t = el.getAttribute('data-type');
  if (t === 'bool') return !!el.checked;
  if (t === 'number') return el.value === '' ? null : Number(el.value);
  if (t === 'lines') return el.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  return el.value;
}

/* =====================================================================
   Rule-based drafting from records ("Draft from records")
   ===================================================================== */
const DRAFT = {
  impact(c) {
    const e = c.eng; if (!e) return '';
    const since = addDays(todayISO(), -200);
    const items = (e.impact || []).filter(i => i.date >= since && i.title).sort(byDateDesc()).slice(0, 8);
    if (!items.length) return 'No impact entries logged in the last six months.';
    const line = i => '• ' + i.title + (i.result ? ' — ' + clip(i.result, 140) : '') + ' (' + fmtShort(i.date) + ')';
    const circles = (S.settings.impactCircles || []).filter(c => items.some(i => i.circle === c));
    if (!circles.length) return items.map(line).join('\n');
    const out = circles.map(c => c + ':\n' + items.filter(i => i.circle === c).map(line).join('\n'));
    const rest = items.filter(i => circles.indexOf(i.circle) < 0);
    if (rest.length) out.push('Other:\n' + rest.map(line).join('\n'));
    return out.join('\n\n');
  },
  values(c) {
    const e = c.eng; if (!e) return '';
    const vals = (S.settings.values || []).map(v => ({ v, items: (e.impact || []).filter(i => i.value === v && i.title).sort(byDateDesc()) })).filter(x => x.items.length);
    if (!vals.length) return 'No impact entries are tagged with a value yet — tag entries in the impact log.';
    return vals.map(x => x.v + ': ' + x.items.slice(0, 3).map(i => i.title).join('; ') + '.').join('\n');
  },
  priorities(c) {
    const e = c.eng; if (!e) return '';
    const ps = (e.priorities || []).filter(p => p.text);
    if (!ps.length) return 'No core priorities recorded — add them in Profile.';
    return ps.map(p => '• ' + p.text + (p.measure ? ' — measured by ' + p.measure : '') + (p.status ? ' (' + p.status + ')' : '')).join('\n');
  },
  scorecard(c) {
    const e = c.eng; if (!e) return '';
    const per = periodsOf(e).filter(p => scorecardRows(e, p).some(r => r.actual != null && !r.x.baseline)).pop();
    if (!per) return 'No scorecard results recorded yet (baseline month only).';
    const rows = scorecardRows(e, per).filter(r => r.actual != null && !r.x.baseline);
    return per + ':\n' + rows.map(r => '• ' + r.m.name + ': ' + fmtMetric(r.actual, r.m.unit) + ' vs target ' + fmtMetric(r.target, r.m.unit) + (r.status ? ' — ' + r.status : '')).join('\n');
  },
  feedback(c) {
    const e = c.eng; if (!e) return '';
    const cy = commitmentsOf(e) || latestCycle(e);
    if (!cy) return 'No 360 cycle recorded yet.';
    const s = cy.synth || {};
    const out = [cy.type + ' ' + cy.period + ' (' + (cy.responses || []).length + ' responses).'];
    const keep = [s.keep1, s.keep2].filter(Boolean); if (keep.length) out.push('Keep: ' + keep.join('; ') + '.');
    const com = [1, 2].filter(i => s['c' + i]).map(i => s['c' + i] + (s['c' + i + 'status'] ? ' (' + s['c' + i + 'status'] + ')' : '')); if (com.length) out.push('Commitments: ' + com.join('; ') + '.');
    const av = cycleAverages(cy, 'eng').filter(x => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (av.length) out.push('Highest rated: ' + av.slice(0, 2).map(x => x.dim + ' ' + x.avg.toFixed(1)).join(', ') + '. Lowest rated: ' + av.slice(-1).map(x => x.dim + ' ' + x.avg.toFixed(1)).join(', ') + '.');
    return out.join('\n');
  },
  themes(c) {
    const cy = c.rec; if (!cy) return '';
    const kind = c.kind || 'eng';
    const av = cycleAverages(cy, kind).filter(x => x.avg != null).sort((a, b) => b.avg - a.avg);
    const out = [];
    if (av.length) {
      out.push('Strongest: ' + av.slice(0, 3).map(x => x.dim + ' (' + x.avg.toFixed(1) + ')').join(', ') + '.');
      out.push('Lowest: ' + av.slice(-2).reverse().map(x => x.dim + ' (' + x.avg.toFixed(1) + ')').join(', ') + '.');
    }
    const st = (cy.responses || []).map(r => r.strengths).filter(Boolean);
    const dv = (cy.responses || []).map(r => r.develop).filter(Boolean);
    if (st.length) out.push('Strengths mentioned:\n' + st.map(x => '• ' + clip(x, 160)).join('\n'));
    if (dv.length) out.push('Development themes:\n' + dv.map(x => '• ' + clip(x, 160)).join('\n'));
    return out.join('\n') || 'No responses recorded yet.';
  },
  kpis() {
    const w = S.manager.wrapups.filter(x => x.sla != null || x.aging != null || x.reopen != null).sort(byDateDesc('weekOf'));
    if (!w.length) return 'No weekly wrap-up metrics recorded yet.';
    const a = w[0], b = w[1] || {};
    const tr = (cur, prev, unit) => cur == null ? 'n/a' : (fmtMetric(cur, unit) + (prev != null ? ' (prev ' + fmtMetric(prev, unit) + ')' : ''));
    return 'Week of ' + fmtDate(a.weekOf) + ':\n• 7-day SLA attainment: ' + tr(a.sla, b.sla, '%') + '\n• Aging backlog >5 days: ' + tr(a.aging, b.aging, '#') + '\n• Reopen rate: ' + tr(a.reopen, b.reopen, '%');
  },
  learned() {
    const out = [];
    activeEngineers().forEach(e => { const d = lastSession(e, 'discovery'); if (d && d.friction) lines(d.friction).forEach(l => out.push(l)); });
    if (!out.length) return 'No discovery friction points recorded.';
    const count = {}; out.forEach(l => { const k = l.toLowerCase(); count[k] = count[k] || { l, n: 0 }; count[k].n++; });
    return 'Friction points raised in discovery 1:1s:\n' + Object.values(count).sort((a, b) => b.n - a.n).slice(0, 8).map(x => '• ' + x.l + (x.n > 1 ? ' (' + x.n + ' people)' : '')).join('\n');
  },
  quickwin() { const m = S.manager.lifecycle.quickwin; return m && m.notes ? m.notes : 'Describe the quick win (add notes on the lifecycle item “One visible quick win delivered”).'; },
  standardized() {
    const sp = spofSkills();
    const lc = id => (S.manager.lifecycle[id] || {});
    return '• Skill matrix (0–3): ' + Math.round(matrixFill() * 100) + '% of ratings recorded across ' + activeEngineers().length + ' engineers and ' + S.settings.skills.length + ' skills.\n' +
      '• SPOFs: ' + sp.length + ' skill' + (sp.length === 1 ? '' : 's') + ' covered by fewer than ' + S.settings.spofMin + ' people; ' + sp.filter(s => spofPlan(s.id).backup).length + ' with a named backup.\n' +
      '• Role scorecards: ' + (lc('scorecards').done ? 'introduced ' + fmtShort(lc('scorecards').date) + ' after the baseline month' : 'baseline month in progress') + '.\n' +
      '• Blameless RCA standard: ' + (lc('rca').done ? 'introduced ' + fmtShort(lc('rca').date) : 'not yet introduced') + '.';
  },
  health() {
    const since = addDays(todayISO(), -28);
    const ws = []; activeEngineers().forEach(e => sessionsOf(e, 'weekly').filter(s => s.date >= since).forEach(s => ws.push(s)));
    if (!ws.length) return 'No weekly 1:1 pulses in the last four weeks.';
    const c = k => ws.filter(s => s.energy === k).length;
    const f = ws.filter(s => s.fatigue === 'High').length;
    const cov = activeEngineers().filter(e => { const l = lastSession(e, 'weekly'); return l && daysSince(l.date) <= 10; }).length;
    return 'Last four weeks (' + ws.length + ' weekly pulses): Heavy ' + c('Heavy') + ', Balanced ' + c('Balanced') + ', Light ' + c('Light') + '. High on-call fatigue reported ' + f + ' time' + (f === 1 ? '' : 's') + '.\nWeekly 1:1 cadence: ' + cov + ' of ' + activeEngineers().length + ' engineers met in the last 10 days.';
  },
  scoredist() {
    const d = scoreDistribution(curPeriod());
    const prev = allPeriods().filter(p => p < curPeriod()).pop();
    const dp = prev ? scoreDistribution(prev) : null;
    return curPeriod() + ': On track ' + d['On track'] + ', Watch ' + d.Watch + ', Off track ' + d['Off track'] + ' (metric results across the team).' + (dp ? '\n' + prev + ': On track ' + dp['On track'] + ', Watch ' + dp.Watch + ', Off track ' + dp['Off track'] + '.' : '');
  },
  spof() {
    const sp = spofSkills();
    if (!sp.length) return 'No single points of failure: every skill has at least ' + S.settings.spofMin + ' engineers at level ' + S.settings.spofLevel + '+.';
    return sp.map(k => { const p = spofPlan(k.id); const b = engById(p.backup); return '• ' + k.name + ': ' + coverage(k.id).count + ' qualified · backup ' + (b ? b.name : 'not assigned') + ' · ' + (p.status || 'Not started'); }).join('\n');
  },
  succession() {
    const r = activeEngineers().map(e => { const p = privOf(e.id); return p.succReady ? '• ' + e.name + ': ' + p.succReady + (p.succRole ? ' — ' + p.succRole : '') : ''; }).filter(Boolean);
    return r.length ? r.join('\n') : 'No succession readiness recorded yet (Private tab of each engineer).';
  },
  talent() {
    const out = [];
    activeEngineers().forEach(e => {
      const rd = readinessOf(e); const p = idpProgress(e);
      const passed = (e.idp.certs || []).filter(c => c.status === 'Passed').length;
      const bits = [];
      if (e.targetTier) bits.push('targeting ' + tierName(e.targetTier) + (rd ? ' (' + rd + ')' : ''));
      if (p != null) bits.push('IDP ' + Math.round(p) + '%');
      if (passed) bits.push(passed + ' certification' + (passed > 1 ? 's' : '') + ' passed');
      if (bits.length) out.push('• ' + e.name + ': ' + bits.join(', '));
    });
    return out.join('\n') || 'No talent data yet.';
  },
  oncall() {
    const since = addDays(todayISO(), -90);
    return activeEngineers().map(e => {
      const ws = sessionsOf(e, 'weekly').filter(s => s.date >= since);
      const hi = ws.filter(s => s.fatigue === 'High').length, hv = ws.filter(s => s.energy === 'Heavy').length;
      return '• ' + e.name + ': ' + ws.length + ' pulses, Heavy ' + hv + ', high fatigue ' + hi;
    }).join('\n');
  },
  capacity() {
    const n = activeEngineers().length;
    const byTier = S.settings.tiers.map(t => t.name + ' ' + activeEngineers().filter(e => e.tier === t.id).length).join(', ');
    return 'Headcount: ' + n + ' (' + byTier + ').\nCoverage: ' + S.settings.skills.filter(k => coverage(k.id).rated && !coverage(k.id).spof).length + ' of ' + S.settings.skills.length + ' skills covered by ' + S.settings.spofMin + '+ engineers.\nAdd shift pattern, utilization target and hours available per week.';
  },
  skillroad() {
    const weak = S.settings.skills.map(k => ({ k, c: coverage(k.id).count })).sort((a, b) => a.c - b.c).slice(0, 5);
    return weak.map(x => '• ' + x.k.name + ': ' + x.c + ' engineer' + (x.c === 1 ? '' : 's') + ' at level ' + S.settings.spofLevel + '+ — grow ' + Math.max(1, S.settings.spofMin + 1 - x.c) + ' more').join('\n');
  }
};
function fmtMetric(v, unit) { if (v == null || v === '') return '—'; const n = round1(Number(v)); return unit === '%' ? n + '%' : unit === 'hrs' ? n + ' h' : String(n); }
function scoreDistribution(period) {
  const d = { 'On track': 0, Watch: 0, 'Off track': 0 };
  activeEngineers().forEach(e => scorecardRows(e, period).forEach(r => { if (!r.x.baseline && d[r.status] != null) d[r.status]++; }));
  return d;
}
function cycleAverages(cy, kind) {
  const persp = S.settings.perspectives[kind] || [];
  const out = [];
  persp.forEach(p => p.dims.forEach(dim => {
    const vals = (cy.responses || []).filter(r => r.persp === p.id).map(r => num(r.ratings ? r.ratings[dim] : null)).filter(v => v != null);
    out.push({ persp: p.name, pid: p.id, dim, avg: vals.length ? avg(vals) : null, n: vals.length });
  }));
  return out;
}
