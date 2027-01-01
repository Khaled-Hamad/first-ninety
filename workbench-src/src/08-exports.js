/* =====================================================================
   Exports — Excel (own writer), Word (docx), PowerPoint (PptxGenJS)
   ===================================================================== */
const BR = { navy: '0F2A44', blue: '1B4F72', ink: '1B2A3A', slate: '46535F', grey: '5B6675', orange: 'E8833A', paper: 'F2F5F8', line: 'D9E1E8', zebra: 'F7F9FB', good: '2E7D32', watch: 'B26A00', bad: 'C62828', goodBg: 'E6F4EA', watchBg: 'FFF4E0', badBg: 'FDECEC', infoBg: 'EAF2F8', l0: 'F4CCCC', l1: 'FCE8B2', l2: 'D9EAD3', l3: '93C47D' };
const DIR_TEAM = 'Team/';
const DIR_CONF = 'Confidential - manager only/';
function engDir(e) { return safeName(tx('Engineers')) + '/' + safeName(e.name) + '/'; }
function clean(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, ''); }
function stamp() { return fmtDate(todayISO()); }
function toneHex(v) { const t = tone(v); return t === 'good' ? BR.goodBg : t === 'watch' ? BR.watchBg : t === 'bad' ? BR.badBg : t === 'info' ? BR.infoBg : null; }
function cellVal(c, v) {
  if (v == null || v === '') return '';
  if (c.t === 'date') return fmtDate(v);
  if (c.t === 'select' && typeof c.o === 'function') { const o = optList(c.o, null, {}).find(x => String(x.v) === String(v)); return o ? o.l : String(v); }
  return String(v);
}
function rowsFilled(f, arr) { return (arr || []).filter(r => f.cols.some(c => r[c.k] !== '' && r[c.k] != null && r[c.k] !== 'Open' && r[c.k] !== 'No' && r[c.k] !== 'Not started') || f.cols.some(c => c.t === 'text' && r[c.k])); }
function scalarFields(sections) { const out = []; sections.forEach(s => s.fields.forEach(f => { if (['text', 'textarea', 'date', 'number', 'select', 'chips', 'check'].indexOf(f.t) >= 0) out.push(f); })); return out; }
function fieldText(f, v) {
  if (f.t === 'check') return v ? 'Yes' : '';
  if (v == null || v === '') return '';
  if (f.t === 'date') return fmtDate(v);
  if (f.t === 'select' && typeof f.o === 'function') { const o = optList(f.o, null, {}).find(x => String(x.v) === String(v)); return o ? o.l : String(v); }
  return String(v);
}

/* =============================== WORD =============================== */
const DW = 9638;
function D() { return window.docx; }
function run(text, o) { return new (D().TextRun)(Object.assign({ text: clean(text), font: 'Segoe UI' }, o || {})); }
function dPara(text, o, po) { return new (D().Paragraph)(Object.assign({ children: [run(text, o)], spacing: { after: 60 } }, po || {})); }
function dText(text, o) {
  const d = D(); const out = [];
  String(text == null ? '' : text).split(/\r?\n/).forEach(l => {
    const t = l.trim(); if (!t) return;
    const m = t.match(/^[•\-*]\s+(.*)$/);
    if (m) out.push(new d.Paragraph({ numbering: { reference: 'm360-bullets', level: 0 }, children: [run(m[1], o)], spacing: { after: 40 } }));
    else out.push(new d.Paragraph({ children: [run(t, o)], spacing: { after: 60 } }));
  });
  if (!out.length) out.push(new d.Paragraph({ children: [run('—', Object.assign({ color: '8A96A3' }, o || {}))] }));
  return out;
}
function dH(text, level) { const d = D(); return new d.Paragraph({ heading: [d.HeadingLevel.HEADING_1, d.HeadingLevel.HEADING_2, d.HeadingLevel.HEADING_3][(level || 1) - 1], children: [run(tx(text))], keepNext: true }); }
function dBullets(items, o) { const d = D(); return items.filter(Boolean).map(t => new d.Paragraph({ numbering: { reference: 'm360-bullets', level: 0 }, children: [run(t, o)], spacing: { after: 40 } })); }
function dNote(text) { return dPara(tx(text), { color: BR.grey, italics: true, size: 18 }); }
function dSpacer() { return new (D().Paragraph)({ children: [], spacing: { after: 80 } }); }
function bordersAll(color) { const d = D(); const b = { style: d.BorderStyle.SINGLE, size: 4, color: color || BR.line }; return { top: b, bottom: b, left: b, right: b, insideHorizontal: b, insideVertical: b }; }
function dCell(children, width, o) {
  const d = D(); o = o || {};
  return new d.TableCell({
    width: { size: width, type: d.WidthType.DXA }, children: Array.isArray(children) ? children : [children],
    shading: o.fill ? { fill: o.fill, type: d.ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 50, bottom: 50, left: 90, right: 90 }, verticalAlign: o.vcenter ? d.VerticalAlign.CENTER : undefined
  });
}
function dKV(pairs, w1) {
  const d = D(); w1 = w1 || 2700;
  const rows = pairs.filter(p => p && p[1] != null && String(p[1]).trim() !== '').map(p => new d.TableRow({
    cantSplit: true,
    children: [dCell(dPara(tx(p[0]), { bold: true, size: 19 }), w1, { fill: BR.paper }), dCell(p[2] === 'pill' ? [dPara(p[1], { bold: true, size: 19 })] : dText(p[1], { size: 19 }), DW - w1, { fill: p[2] === 'pill' ? toneHex(p[1]) : null })]
  }));
  if (!rows.length) return dNote('Nothing recorded yet.');
  return new d.Table({ width: { size: DW, type: d.WidthType.DXA }, columnWidths: [w1, DW - w1], layout: d.TableLayoutType.FIXED, borders: bordersAll(), rows });
}
function dTable(headers, rows, weights, o) {
  const d = D(); o = o || {};
  const tot = weights.reduce((s, w) => s + w, 0);
  const widths = weights.map(w => Math.floor(DW * w / tot));
  widths[widths.length - 1] += DW - widths.reduce((s, w) => s + w, 0);
  if (!rows.length) return dNote(o.empty || 'Nothing recorded yet.');
  const head = new d.TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => dCell(dPara(tx(h), { bold: true, color: 'FFFFFF', size: 18 }), widths[i], { fill: BR.blue, vcenter: true })) });
  const body = rows.map((r, ri) => new d.TableRow({
    cantSplit: true,
    children: r.map((c, i) => {
      const obj = (c && typeof c === 'object') ? c : { text: c };
      const fill = obj.tone ? toneHex(obj.text) : (obj.fill || (ri % 2 ? BR.zebra : null));
      return dCell(dText(obj.text == null ? '' : String(obj.text), Object.assign({ size: 18 }, obj.bold ? { bold: true } : {})), widths[i], { fill });
    })
  }));
  return new d.Table({ width: { size: DW, type: d.WidthType.DXA }, columnWidths: widths, layout: d.TableLayoutType.FIXED, borders: bordersAll(), rows: [head].concat(body) });
}
function dCallout(text, fill, color) {
  const d = D();
  return new d.Table({
    width: { size: DW, type: d.WidthType.DXA }, columnWidths: [DW], layout: d.TableLayoutType.FIXED,
    borders: { top: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: d.BorderStyle.SINGLE, size: 24, color: color || BR.blue }, insideHorizontal: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideVertical: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' } },
    rows: [new d.TableRow({ children: [dCell(dText(tx(text), { size: 18, color: BR.ink }), DW, { fill: fill || BR.infoBg })] })]
  });
}
function dRowsTable(f, arr) {
  const rows = (arr || []).filter(r => f.cols.some(c => c.t !== 'select' && r[c.k] !== '' && r[c.k] != null));
  return dTable(f.cols.map(c => c.l), rows.map(r => f.cols.map(c => ({ text: cellVal(c, getIn(r, c.k)), tone: /status|impact/i.test(c.k) }))), f.cols.map(c => c.w || 1));
}
/* schema → Word blocks. flat=true: one key/value table + row tables, no per-section headings */
function qaBlocks(arr) {
  const out = [];
  (arr || []).forEach((q, i) => { out.push(dPara((i + 1) + '. ' + q.q, { bold: true, size: 19 }, { keepNext: true, spacing: { before: 80, after: 30 } })); dText(q.a || '—', { size: 19 }).forEach(p => out.push(p)); });
  return out;
}
function pulseText(v) {
  const dims = (S.settings.pulseDims || []).filter(d => v && v[d] != null);
  if (!dims.length) return '';
  const sc = pulseScore({ pulse: v });
  return dims.map(d => d + ' ' + v[d]).join(' · ') + (sc != null ? ' — ' + (S.settings.pulseLabel || 'Pulse') + ' index ' + sc + '/100' : '');
}
function dSections(sections, rec, flat, skip) {
  const out = [];
  skip = skip || [];
  const sub = t => dPara(tx(t), { bold: true, color: BR.blue, size: 19 }, { spacing: { before: 120, after: 60 }, keepNext: true });
  const hasQA = f => f.t === 'qa' && (rec[f.k] || []).some(q => q.a && String(q.a).trim());
  const pulseOK = f => f.t === 'pulse' && pulseText(rec[f.k]);
  if (flat) {
    const kv = scalarFields(sections).filter(f => skip.indexOf(f.k) < 0).map(f => [f.l, fieldText(f, rec[f.k]), (f.t === 'chips' ? 'pill' : null)]);
    sections.forEach(sec => sec.fields.forEach(f => { if (pulseOK(f)) kv.push([(S.settings.pulseLabel || 'Pulse') + ' check', pulseText(rec[f.k])]); }));
    if (kv.some(p => p[1])) out.push(dKV(kv));
    sections.forEach(sec => sec.fields.forEach(f => {
      if (f.t === 'rows' && (rec[f.k] || []).length) { out.push(sub(f.l || sec.title)); out.push(dRowsTable(f, rec[f.k])); }
      if (hasQA(f)) { out.push(sub(sec.title)); qaBlocks(rec[f.k]).forEach(b => out.push(b)); }
    }));
    return out;
  }
  sections.forEach(sec => {
    const kv = sec.fields.filter(f => ['text', 'textarea', 'date', 'number', 'select', 'chips', 'check'].indexOf(f.t) >= 0 && skip.indexOf(f.k) < 0).map(f => [f.l, fieldText(f, rec[f.k]), f.t === 'chips' ? 'pill' : null]).filter(p => p[1]);
    sec.fields.forEach(f => { if (pulseOK(f)) kv.push([(S.settings.pulseLabel || 'Pulse') + ' check', pulseText(rec[f.k])]); });
    const rowsF = sec.fields.filter(f => f.t === 'rows' && (rec[f.k] || []).length);
    const qaF = sec.fields.filter(hasQA);
    if (!kv.length && !rowsF.length && !qaF.length) return;
    out.push(dH(sec.title, 2));
    if (kv.length) out.push(dKV(kv));
    rowsF.forEach(f => { if (f.l) out.push(sub(f.l)); out.push(dRowsTable(f, rec[f.k])); });
    qaF.forEach(f => qaBlocks(rec[f.k]).forEach(b => out.push(b)));
  });
  if (!out.length) out.push(dNote('Nothing recorded yet.'));
  return out;
}
async function dDoc(meta, children) {
  const d = D();
  const clsColor = meta.conf ? BR.bad : BR.blue;
  const B = typeof BRAND_ACT !== 'undefined' ? BRAND_ACT : null;
  const hdrText = [S.settings.orgName || (B && B.name), S.settings.teamName || 'Team'].filter(Boolean).join(' · ') + ' · Manager360   ';
  let hdr = [new d.Paragraph({ alignment: d.AlignmentType.RIGHT, children: [run(hdrText, { size: 16, color: BR.grey }), run(meta.cls || '', { size: 16, bold: true, color: clsColor })] })];
  if (!B && typeof M360_LOGO_WIDE !== 'undefined') hdr.unshift(new d.Paragraph({ spacing: { after: 40 }, children: [new d.ImageRun({ type: 'png', data: b64Bytes(M360_LOGO_WIDE), transformation: { width: 107, height: 28 }, altText: { title: 'Manager360', description: 'Manager360 logo', name: 'Manager360 logo' } })] }));
  if (B && B.logoBytes) { let lh = 30, lw = Math.round(lh * (B.logoR || 3)); if (lw > 170) { lw = 170; lh = Math.round(lw / (B.logoR || 3)); } hdr.unshift(new d.Paragraph({ spacing: { after: 40 }, children: [new d.ImageRun({ type: 'png', data: B.logoBytes, transformation: { width: lw, height: lh }, altText: { title: 'Logo', description: (B.name || 'Company') + ' logo', name: 'Logo' } })] })); }
  const footLead = (B && B.footer ? B.footer + ' · ' : '') + 'Generated ' + stamp() + ' · Page ';
  const title = [
    new d.Paragraph({ heading: d.HeadingLevel.TITLE, children: [run(tx(meta.title))] }),
    meta.sub ? new d.Paragraph({ children: [run(tx(meta.sub), { color: BR.slate, size: 21 })], spacing: { after: 60 } }) : null,
    new d.Paragraph({ children: [run(meta.line || ('Generated ' + stamp() + ' by ' + (S.settings.managerName || 'the manager')), { color: BR.grey, size: 17 })], border: { bottom: { color: BR.orange, space: 6, style: d.BorderStyle.SINGLE, size: 12 } }, spacing: { after: 200 } })
  ].filter(Boolean);
  if (meta.conf) title.push(dCallout('CONFIDENTIAL — manager only. Contains retention, succession and compensation notes. Do not share or merge into 1:1 documents.', BR.badBg, BR.bad), dSpacer());
  const doc = new d.Document({
    creator: S.settings.managerName || APP_NAME, title: meta.title, description: 'Generated by ' + APP_NAME,
    styles: {
      default: { document: { run: { font: 'Segoe UI', size: 20, color: BR.ink }, paragraph: { spacing: { after: 80, line: 270 } } } },
      paragraphStyles: [
        { id: 'Title', name: 'Title', basedOn: 'Normal', next: 'Normal', run: { font: 'Segoe UI Semibold', size: 40, color: BR.navy }, paragraph: { spacing: { after: 60 } } },
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Segoe UI Semibold', size: 28, color: BR.navy }, paragraph: { spacing: { before: 320, after: 120 }, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Segoe UI Semibold', size: 24, color: BR.blue }, paragraph: { spacing: { before: 240, after: 100 }, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Segoe UI Semibold', size: 21, color: BR.ink }, paragraph: { spacing: { before: 180, after: 80 }, outlineLevel: 2 } }
      ]
    },
    numbering: { config: [{ reference: 'm360-bullets', levels: [{ level: 0, format: d.LevelFormat.BULLET, text: '•', alignment: d.AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] }] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134, header: 567, footer: 567 } } },
      headers: { default: new d.Header({ children: hdr }) },
      footers: { default: new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [run(footLead, { size: 16, color: BR.grey }), new d.TextRun({ children: [d.PageNumber.CURRENT], size: 16, color: BR.grey, font: 'Segoe UI' }), run(' of ', { size: 16, color: BR.grey }), new d.TextRun({ children: [d.PageNumber.TOTAL_PAGES], size: 16, color: BR.grey, font: 'Segoe UI' })] })] }) },
      children: title.concat(children)
    }]
  });
  return d.Packer.toBlob(doc);
}
const CLS_SHARED = 'Shared record — no private notes';
const CLS_MGR = 'Manager & leadership';
const CLS_CONF = 'CONFIDENTIAL — manager only';

function engIntroKV(e) {
  return dKV([['Engineer', e.name], ['Role', [e.title, tierName(e.tier)].filter(Boolean).join(' · ')], ['Target tier', tierName(e.targetTier)], ['Manager', S.settings.managerName], ['Team', S.settings.teamName]]);
}
function sessionBlocks(e, s) {
  const T = SESSION_TYPES[s.type] || SESSION_TYPES.adhoc;
  const out = [dH(T.long + ' · ' + fmtDate(s.date), 2)];
  if (s.type === 'quarterly' && (s.rubric || []).length) {
    out.push(dPara(tx('Rubric check — ') + (tierName(s.targetTier) || tx('target tier')), { bold: true, color: BR.blue, size: 19 }, { keepNext: true }));
    out.push(dTable(['Criterion', 'Status', 'Evidence summary', 'Logged'], s.rubric.map(r => [r.text, { text: r.status || '—', tone: true }, r.evidence || '', String(evidenceFor(e, r.cid).length)]), [4, 1.4, 4, 1]));
  }
  dSections(T.sections, s, true, ['date']).forEach(b => out.push(b));
  return out;
}
async function docNotes(e) {
  const sess = e.sessions.slice().sort(byDateDesc());
  const oa = openActions(e);
  const ch = [engIntroKV(e), dH('Open action items', 1),
    dTable(['Action', 'Owner', 'Due', 'From'], oa.map(x => [x.a.text, x.a.owner || '', x.a.due ? fmtDate(x.a.due) : '', fmtShort(x.s.date)]), [5, 1.4, 1.6, 1.4], { empty: 'No open action items.' }),
    dH('Sessions (newest first)', 1),
    dNote(sess.length + ' sessions · ' + ['weekly', 'monthly', 'quarterly', 'discovery', 'adhoc'].map(t => sessionsOf(e, t).length + ' ' + SESSION_TYPES[t].label.toLowerCase()).filter(x => x[0] !== '0').join(' · '))];
  sess.forEach(s => sessionBlocks(e, s).forEach(b => ch.push(b)));
  if (!sess.length) ch.push(dNote('No 1:1s recorded yet.'));
  return dDoc({ title: '1:1 notes — ' + e.name, sub: 'Shared two-way record of weekly, monthly, quarterly and discovery 1:1s', cls: CLS_SHARED }, ch);
}
async function docIDP(e) {
  const i = e.idp; const c = commitmentsOf(e);
  const g = IDP_SECTIONS[0].fields[0], ce = IDP_SECTIONS[1].fields[0], st = IDP_SECTIONS[2].fields[0];
  const ch = [dKV([['Engineer', e.name], ['Role', [e.title, tierName(e.tier)].filter(Boolean).join(' · ')], ['Target tier', tierName(e.targetTier)], ['Career aspiration', e.aspiration], ['IDP finalized on', fmtDate(i.finalized)], ['Last reviewed', fmtDate(i.reviewed)], ['Average progress', idpProgress(e) == null ? '' : Math.round(idpProgress(e)) + '%']]),
    dH('Core priorities', 1), dTable(['Priority', 'How success is measured', 'Status'], (e.priorities || []).filter(x => x.text).map(x => [x.text, x.measure || '', { text: x.status || '', tone: true }]), [5, 4, 1.6], { empty: 'No core priorities recorded.' }),
    dH('Development goals', 1), dTable(['Goal', 'Competency', 'Key actions', 'Success measure', 'Target', 'Status', '%'], (i.goals || []).filter(x => x.title).map(x => [x.title, x.area || '', x.actions || '', x.measure || '', fmtDate(x.due), { text: x.status || '', tone: true }, x.progress == null ? '' : String(x.progress)]), [2.6, 1.6, 2.6, 2, 1.3, 1.3, 0.7]),
    dH('Certifications', 1), dRowsTable(ce, i.certs),
    dH('Stretch assignments', 1), dRowsTable(st, i.stretch),
    dH('360 commitments', 1),
    c ? dTable(['', 'Behavior / commitment', 'Due', 'Status'], [['Keep', c.synth.keep1 || '', '', ''], ['Keep', c.synth.keep2 || '', '', ''], ['Commit', c.synth.c1 || '', fmtDate(c.synth.c1due), { text: c.synth.c1status || '', tone: true }], ['Commit', c.synth.c2 || '', fmtDate(c.synth.c2due), { text: c.synth.c2status || '', tone: true }]].filter(r => r[1]), [1, 5, 1.4, 1.6]) : dNote('No 360 synthesis yet.')
  ];
  if (i.notes) { ch.push(dH('Notes', 1)); dText(i.notes).forEach(p => ch.push(p)); }
  ch.push(dH('Agreed', 1), dTable(['', 'Name', 'Date'], [['Engineer', e.name, ''], ['Manager', S.settings.managerName, '']], [1.5, 4, 2]));
  return dDoc({ title: 'Individual Development Plan — ' + e.name, sub: 'Goals, certifications, stretch assignments and 360 commitments', cls: CLS_SHARED }, ch);
}
async function docEvidence(e) {
  const rub = rubricOf(e); const lastQ = lastSession(e, 'quarterly');
  const ch = [dKV([['Engineer', e.name], ['Current tier', tierName(e.tier)], ['Target tier', tierName(e.targetTier)], ['Target review cycle', e.promoCycle], ['Promotion packet', e.packet], ['Evidence doc audited', fmtDate(e.evidenceAudit)], ['Latest readiness', readinessOf(e), 'pill']]),
    dH('Rubric coverage', 1),
    dTable(['Criterion', 'Evidence entries', 'Last quarterly check'], rub.map(c => { const q = lastQ && (lastQ.rubric || []).find(r => r.cid === c.id); return [c.text, { text: String(evidenceFor(e, c.id).length), tone: false }, { text: q && q.status ? q.status : '—', tone: true }]; }), [6, 1.6, 2], { empty: 'Set a target tier to compare evidence with its rubric.' })];
  const circ = (S.settings.impactCircles || []).map(c => [c, e.impact.filter(x => x.circle === c)]);
  if (circ.some(x => x[1].length)) { ch.push(dH('Impact by type', 1)); ch.push(dTable(['Type of impact', 'Entries', 'Most recent'], circ.map(x => [x[0], String(x[1].length), x[1].slice().sort(byDateDesc()).slice(0, 2).map(i => i.title).join('; ')]), [3, 1, 6])); }
  rub.forEach(c => {
    const ev = evidenceFor(e, c.id).sort(byDateDesc());
    ch.push(dH(c.text, 2));
    if (!ev.length) ch.push(dNote('No evidence logged against this criterion yet.'));
    ev.forEach(x => { ch.push(dPara(fmtDate(x.date) + ' — ' + (x.title || 'Untitled'), { bold: true, size: 19 }, { keepNext: true })); ch.push(dKV([['Type of impact', x.circle], ['Category', x.category], ['Value demonstrated', x.value], ['Situation & action', x.desc], ['Result', x.result], ['Evidence', x.evidence], ['Source', x.source]])); ch.push(dSpacer()); });
  });
  const unm = e.impact.filter(x => !x.criterion || !rub.some(c => c.id === x.criterion)).sort(byDateDesc());
  if (unm.length) { ch.push(dH('Other logged impact', 1)); ch.push(dTable(['Date', 'Impact', 'Result', 'Category'], unm.map(x => [fmtDate(x.date), x.title || '', x.result || '', x.category || '']), [1.4, 3, 4, 1.8])); }
  const qs = sessionsOf(e, 'quarterly');
  if (qs.length) { ch.push(dH('Quarterly impact & promotion checks', 1)); ch.push(dTable(['Date', 'Quarter', 'Readiness', 'Gaps to close'], qs.map(q => [fmtDate(q.date), q.period || '', { text: q.readiness || '', tone: true }, q.gaps || '']), [1.4, 1.2, 1.6, 5.5])); }
  return dDoc({ title: 'Promotion Evidence — ' + e.name, sub: 'Logged impact mapped to the ' + (tierName(e.targetTier || e.tier) || 'target tier') + ' rubric', cls: CLS_SHARED }, ch);
}
function cycleBlocks(cy, kind, showNames) {
  const out = [dH(cy.type + ' · ' + (cy.period || ''), 1)];
  const persp = S.settings.perspectives[kind] || [];
  const counts = persp.map(p => p.name + ': ' + (cy.responses || []).filter(r => r.persp === p.id).length).join(' · ');
  out.push(dKV([['Status', cy.status, 'pill'], ['Opened', fmtDate(cy.opened)], ['Responses', (cy.responses || []).length + ' (' + counts + ')']]));
  const av = cycleAverages(cy, kind).filter(x => x.n);
  out.push(dH('Ratings (1–5)', 2));
  out.push(dTable(['Perspective', 'Dimension', 'Average', 'Responses'], av.map(x => [x.persp, x.dim, x.avg.toFixed(1), String(x.n)]), [3, 4, 1.3, 1.3], { empty: 'No ratings recorded.' }));
  const st = (cy.responses || []).filter(r => r.strengths), dv = (cy.responses || []).filter(r => r.develop);
  const pn = id => (persp.find(p => p.id === id) || {}).name || '';
  out.push(dH(fbLabel('keep'), 2)); if (st.length) dBullets(st.map(r => r.strengths + ' (' + (showNames && r.who ? r.who + ', ' : '') + pn(r.persp) + ')')).forEach(p => out.push(p)); else out.push(dNote('None recorded.'));
  out.push(dH(fbLabel('change'), 2)); if (dv.length) dBullets(dv.map(r => r.develop + ' (' + (showNames && r.who ? r.who + ', ' : '') + pn(r.persp) + ')')).forEach(p => out.push(p)); else out.push(dNote('None recorded.'));
  const s = cy.synth || {};
  out.push(dH('Synthesis: 2 Keep + 2 Commit', 2));
  if (s.themes) dText(s.themes).forEach(p => out.push(p));
  out.push(dTable(['', 'Behavior / commitment', 'Due', 'Status'], [['Keep 1', s.keep1 || '', '', ''], ['Keep 2', s.keep2 || '', '', ''], ['Commit 1', s.c1 || '', fmtDate(s.c1due), { text: s.c1status || '', tone: true }], ['Commit 2', s.c2 || '', fmtDate(s.c2due), { text: s.c2status || '', tone: true }]].filter(r => r[1]), [1.2, 5, 1.4, 1.6], { empty: 'Synthesis not written yet.' }));
  return out;
}
async function doc360(e) {
  const cs = e.cycles.slice().sort(byDateDesc('opened'));
  const ch = [engIntroKV(e), dSpacer(), dCallout('Respondents are shown by perspective only. Ratings: 1 = rarely, 5 = consistently.')];
  (await dFbDash(e)).forEach(b => ch.push(b));
  cs.forEach(c => cycleBlocks(c, 'eng', false).forEach(b => ch.push(b)));
  if (!cs.length) ch.push(dNote('No 360 cycles recorded yet.'));
  return dDoc({ title: '360 feedback summary — ' + e.name, sub: 'Mid-year pulse and annual review', cls: CLS_SHARED }, ch);
}
async function docReview(e) {
  const r = e.reviews.slice().sort(byDateDesc())[0];
  const ch = [engIntroKV(e)];
  (await dPersonDash(e)).forEach(b => ch.push(b));
  if (r) {
    ch.push(dH(r.type + ' · ' + (r.period || '') + ' · ' + fmtDate(r.date), 1));
    dSections(REVIEW_SECTIONS.slice(1), r, false).forEach(b => ch.push(b));
  } else {
    ch.push(dCallout('No review recorded yet — this packet is drafted from the logged records.', BR.watchBg, BR.watch));
    ch.push(dH('Impact summary', 2)); dText(DRAFT.impact({ eng: e })).forEach(p => ch.push(p));
    ch.push(dH('Scorecard summary', 2)); dText(DRAFT.scorecard({ eng: e })).forEach(p => ch.push(p));
    ch.push(dH('360 summary', 2)); dText(DRAFT.feedback({ eng: e })).forEach(p => ch.push(p));
  }
  ch.push(dH('Appendix A — Scorecard', 1));
  const per = periodsOf(e).slice(-2);
  per.forEach(p => { ch.push(dPara(p, { bold: true, color: BR.blue })); ch.push(dTable(['Metric', 'Target', 'Actual', 'Status', 'Comment'], scorecardRows(e, p).filter(x => x.actual != null).map(x => [x.m.name, fmtMetric(x.target, x.m.unit), fmtMetric(x.actual, x.m.unit), { text: x.status, tone: true }, x.x.comment || '']), [3.4, 1.2, 1.2, 1.4, 3])); });
  if (!per.length) ch.push(dNote('No scorecard results yet.'));
  ch.push(dH('Appendix B — Skills (0–3)', 1));
  ch.push(dTable(['Skill', 'Category', 'Level'], S.settings.skills.filter(k => level(e, k.id) != null).map(k => [k.name, k.cat, String(level(e, k.id))]), [5, 2, 1]));
  ch.push(dH('Appendix C — Development goals', 1));
  ch.push(dTable(['Goal', 'Status', 'Progress'], (e.idp.goals || []).filter(g => g.title).map(g => [g.title, { text: g.status || '', tone: true }, g.progress == null ? '' : g.progress + '%']), [6, 1.6, 1.2]));
  ch.push(dH('Appendix D — Impact highlights', 1));
  ch.push(dTable(['Date', 'Impact', 'Result'], e.impact.slice().sort(byDateDesc()).slice(0, 10).map(x => [fmtDate(x.date), x.title || '', x.result || '']), [1.4, 3.6, 5]));
  ch.push(dCallout('Calibration ratings and compensation recommendations are kept in the confidential manager tracker, not in this packet.'));
  return dDoc({ title: 'Review packet — ' + e.name, sub: r ? r.type + ' · ' + (r.period || '') : 'Drafted from records', cls: CLS_SHARED }, ch);
}
async function docReadme() {
  const m = S.manager.readme;
  const ch = [];
  README_SECTIONS.slice(1).forEach(sec => sec.fields.forEach(f => { if (m[f.k]) { ch.push(dH(f.l, 2)); dText(m[f.k]).forEach(p => ch.push(p)); } }));
  if (!ch.length) ch.push(dNote('README not written yet.'));
  return dDoc({ title: 'Manager README — ' + (S.settings.managerName || ''), sub: 'How I work · ' + (S.settings.teamName || ''), line: 'Version ' + (m.version || '1.0') + (m.shared ? ' · shared ' + fmtDate(m.shared) : '') + ' · ' + (S.settings.managerTitle || ''), cls: 'Shared with the team' }, ch);
}
async function docUpward() {
  const ch = [];
  S.manager.upward.slice().sort(byDateDesc()).forEach(r => { ch.push(dH((r.type || 'Sync') + ' · ' + fmtDate(r.date), 1)); dSections(UPWARD_SECTIONS, r, true, ['date']).forEach(b => ch.push(b)); });
  if (!ch.length) ch.push(dNote('No upward 1:1s recorded yet.'));
  return dDoc({ title: 'Upward 1:1 log', sub: (S.settings.managerName || '') + ' with ' + (S.settings.myManager || 'my manager') + ' and stakeholders', cls: CLS_MGR }, ch);
}
async function docWrapups() {
  const ch = [];
  S.manager.wrapups.slice().sort(byDateDesc('weekOf')).forEach(w => {
    ch.push(dH('Week of ' + fmtDate(w.weekOf) + (w.done ? '' : ' (in progress)'), 1));
    ch.push(dKV([['7-day SLA attainment', fmtMetric(w.sla, '%')], ['Aging backlog > 5 days', fmtMetric(w.aging, '#')], ['Reopen rate', fmtMetric(w.reopen, '%')], ['Wins & kudos', w.kudos], ['On-call load shifts', w.oncall], ['SPOF shadowing notes', w.spofNotes], ['Top priority next week', w.priority], ['Commercial / stakeholder signal', w.signal]].map(p => p[1] === '—' ? [p[0], ''] : p)));
    const hy = (w.hygiene || []).filter(h => h.eng);
    if (hy.length) { ch.push(dPara('Ticket hygiene spot checks', { bold: true, color: BR.blue })); ch.push(dTable(['Engineer', 'Tickets checked', 'Issues found', 'Note'], hy.map(h => [(engById(h.eng) || {}).name || '', h.tickets == null ? '' : String(h.tickets), h.issues == null ? '' : String(h.issues), h.note || '']), [2.4, 1.4, 1.4, 4.5])); }
    const rs = (w.roadmapSnap || []).filter(r => r.name);
    if (rs.length) { ch.push(dPara('Roadmap snapshot', { bold: true, color: BR.blue })); ch.push(dTable(['Milestone', 'Owner', '% done', 'Due'], rs.map(r => [r.name, r.owner || '', r.pct == null ? '' : r.pct + '%', fmtDate(r.due)]), [4.5, 1.8, 1.2, 1.6])); }
  });
  if (!ch.length) ch.push(dNote('No wrap-ups recorded yet.'));
  return dDoc({ title: 'Weekly wrap-up log', sub: 'Fixed 15-minute end-of-week review', cls: CLS_MGR }, ch);
}
async function docExec(list) {
  const ch = [];
  list.slice().sort(byDateDesc()).forEach(r => {
    const T = EXEC_TYPES[r.type] || EXEC_TYPES.day90;
    ch.push(dH(T.label + ' · ' + fmtDate(r.date), 1));
    ch.push(dKV([['Status', r.delivered ? 'Delivered / agreed' : 'Draft'], ['Period', r.period || r.year || ''], ['Audience', r.audience || S.settings.myManager]]));
    dSections(T.sections.slice(1), r, false).forEach(b => ch.push(b));
  });
  if (!ch.length) ch.push(dNote('No executive reviews recorded yet.'));
  return dDoc({ title: list.length === 1 ? (EXEC_TYPES[list[0].type] || {}).label || 'Executive review' : 'Executive reviews', sub: (S.settings.teamName || '') + ' · ' + (S.settings.managerName || ''), cls: CLS_MGR }, ch);
}
async function docMy360() {
  const ch = [dCallout('Upward feedback from direct reports, peers, stakeholders and my manager. Translate every cycle into 2 Keep behaviors and 2 Action Commitments.')];
  S.manager.self360.slice().sort(byDateDesc('opened')).forEach(c => cycleBlocks(c, 'mgr', false).forEach(b => ch.push(b)));
  if (S.manager.self360.length === 0) ch.push(dNote('No 360 cycles recorded yet.'));
  return dDoc({ title: 'My 360 feedback — ' + (S.settings.managerName || ''), sub: S.settings.teamName || '', cls: CLS_MGR }, ch);
}
async function docConfidential() {
  const ch = [];
  S.engineers.forEach(e => {
    const p = privOf(e.id);
    ch.push(dH(e.name, 1));
    ch.push(dKV([['Flight risk', p.flightRisk, 'pill'], ['Succession readiness', p.succReady], ['Could step into', p.succRole], ['Retention plan', p.retention], ['Proposed calibration rating', p.rating], ['Compensation recommendation', p.comp], ['Calibration notes', p.calNotes]]));
    ch.push(dSpacer());
    const lg = (p.log || []).filter(x => x.note).sort(byDateDesc());
    if (lg.length) ch.push(dTable(['Date', 'Category', 'Note', 'Follow-up'], lg.map(x => [fmtDate(x.date), x.cat || '', x.note || '', x.follow || '']), [1.4, 1.6, 5, 2.2]));
  });
  if (!ch.length) ch.push(dNote('No engineers yet.'));
  return dDoc({ title: 'Private manager notes', sub: S.settings.teamName || '', cls: CLS_CONF, conf: true }, ch);
}

/* =============================== EXCEL =============================== */
function sessRowText(s) { return s.type === 'weekly' ? s.topWin : s.type === 'quarterly' ? (s.period || '') + ' ' + (s.gaps || '') : s.type === 'monthly' ? s.idpNotes : s.type === 'discovery' ? s.friction : s.topic; }
async function xlsxEngineer(e) {
  const wb = new XWorkbook(e.name + ' — Manager360 record', e.name + ' · ' + CLS_SHARED);
  const sum = wb.sheet('Summary', { tab: BR.navy });
  sum.colsW([30, 80]);
  sum.title(e.name + ' — Manager360 record', (S.settings.teamName || '') + ' · generated ' + stamp() + ' · ' + CLS_SHARED, 2);
  sum.section('Profile');
  sum.kv([['Name', e.name], ['Alias / email', e.alias], ['Role title', e.title], ['Tier', tierName(e.tier)], ['Target tier', tierName(e.targetTier)], ['Joined the team', e.startDate, 'date'], ['Location / time zone', e.location], ['Shift / on-call', e.shift], ['Status', e.status, 'tone'], ['Primary areas', e.focus], ['Career aspiration', e.aspiration], ['Feedback preference', e.feedbackPref], ['Target review cycle', e.promoCycle], ['Promotion packet', e.packet, 'tone'], ['Evidence doc audited', e.evidenceAudit, 'date'], ['Core priorities', (e.priorities || []).filter(x => x.text).map(x => '• ' + x.text + (x.status ? ' (' + x.status + ')' : '')).join('\n')], ['Latest ' + (S.settings.pulseLabel || 'pulse').toLowerCase() + ' index', (pulseOf(e) || {}).score == null ? '' : pulseOf(e).score + ' / 100']]);
  const c = cadence(e);
  sum.section('Activity');
  sum.kv([['Weekly 1:1s', String(sessionsOf(e, 'weekly').length) + ' · ' + c.weekly.label], ['Monthly career 1:1s', String(sessionsOf(e, 'monthly').length) + ' · ' + c.monthly.label], ['Quarterly checks', String(sessionsOf(e, 'quarterly').length) + ' · ' + c.quarterly.label], ['Discovery 1:1', c.discovery.label], ['Open action items', String(openActions(e).length)], ['IDP progress', idpProgress(e) == null ? '' : Math.round(idpProgress(e)) + '%'], ['Impact entries', String(e.impact.length)], ['360 cycles', String(e.cycles.length)], ['Reviews', String(e.reviews.length)], ['Promotion readiness', readinessOf(e), 'tone']]);

  const ss = e.sessions.slice().sort(byDateDesc());
  const sh = wb.sheet('1-1 Sessions', { tab: BR.blue }); sh.title('1:1 sessions', e.name + ' · weekly, monthly, quarterly, discovery and check-ins', 10);
  sh.table([{ h: 'Date', t: 'date', w: 13 }, { h: 'Type', w: 28 }, { h: 'Agenda shared', w: 10 }, { h: 'Top win / focus', w: 44 }, { h: 'Energy', t: 'tone', w: 11 }, { h: 'Fatigue', t: 'tone', w: 10 }, { h: 'Workload note', w: 28 }, { h: 'KB / runbook updates', w: 28 }, { h: 'Backup shadowing', w: 26 }, { h: 'Readiness', t: 'tone', w: 15 }, { h: 'Shared notes', w: 44 }, { h: 'Blockers', t: 'int', w: 9 }, { h: 'Actions', t: 'int', w: 9 }, { h: (S.settings.pulseLabel || 'Pulse') + ' index', t: 'int', w: 11 }, { h: 'Questions answered', w: 50 }],
    ss.map(s => [s.date, (SESSION_TYPES[s.type] || {}).long || s.type, s.agendaShared ? 'Yes' : 'No', sessRowText(s) || '', s.energy || '', s.fatigue || '', s.fatigueNote || '', s.kb || '', s.shadowing || '', s.readiness || '', s.notes || '', (s.blockers || []).filter(b => b.text).length, (s.actions || []).filter(a => a.text).length, pulseScore(s) == null ? '' : pulseScore(s), (s.qa || []).filter(q => q.a).map(q => q.q + ' → ' + q.a).join('\n')]), { freeze: true, name: 'Sessions' });
  const acts = []; ss.forEach(s => (s.actions || []).filter(a => a.text).forEach(a => acts.push([s.date, (SESSION_TYPES[s.type] || {}).label, a.text, a.owner || '', a.due || '', a.status || 'Open'])));
  const ah = wb.sheet('Action Items'); ah.title('Action items', e.name, 6);
  ah.table([{ h: 'Session date', t: 'date', w: 13 }, { h: 'Session', w: 18 }, { h: 'Action', w: 60 }, { h: 'Owner', w: 12, list: OPT.owner }, { h: 'Due', t: 'date', w: 13 }, { h: 'Status', t: 'tone', w: 12, list: OPT.actionStatus }], acts, { freeze: true, name: 'Actions' });
  const bl = []; ss.forEach(s => (s.blockers || []).filter(b => b.text).forEach(b => bl.push([s.date, b.text, b.type || '', b.needsMe || '', b.owner || '', b.status || ''])));
  const bh = wb.sheet('Blockers'); bh.title('Blockers & escalations', e.name, 6);
  bh.table([{ h: 'Date', t: 'date', w: 13 }, { h: 'Blocker', w: 55 }, { h: 'Type', w: 22, list: OPT.blockerType }, { h: 'Needs manager', w: 12, list: OPT.yesNo }, { h: 'Owner', w: 16 }, { h: 'Status', t: 'tone', w: 12, list: OPT.blockerStatus }], bl, { freeze: true, name: 'Blockers' });
  const fb = []; ss.forEach(s => (s.feedback || []).filter(f => f.situation || f.behavior || f.impact).forEach(f => fb.push([s.date, f.dir || '', f.kind || '', f.situation || '', f.behavior || '', f.impact || ''])));
  const fh = wb.sheet('Feedback SBI'); fh.title('Feedback (Situation – Behavior – Impact)', e.name, 6);
  fh.table([{ h: 'Date', t: 'date', w: 13 }, { h: 'Direction', w: 20 }, { h: 'Type', w: 13 }, { h: 'Situation', w: 40 }, { h: 'Behavior', w: 40 }, { h: 'Impact', w: 40 }], fb, { freeze: true, name: 'Feedback' });
  const disc = sessionsOf(e, 'discovery');
  const dh = wb.sheet('Discovery'); dh.title('Discovery 1:1', e.name + (disc[0] ? ' · ' + fmtDate(disc[0].date) : ' · not recorded'), 3);
  const qa = []; disc.forEach(d => (d.qa || []).forEach((q, i) => qa.push([d.date, (i + 1) + '. ' + q.q, q.a || ''])));
  disc.forEach(d => { if (d.friction) qa.push([d.date, 'Daily friction points flagged', d.friction]); if (d.protect) qa.push([d.date, 'What must not change (yet)', d.protect]); });
  dh.table([{ h: 'Date', t: 'date', w: 13 }, { h: 'Question', w: 55 }, { h: 'Answer', w: 80 }], qa, { freeze: true, name: 'Discovery' });

  const skh = wb.sheet('Skills', { tab: '2E7D6B' }); skh.title('Skill levels (0–3)', '0 none · 1 learning · 2 independent · 3 expert / can teach', 6);
  skh.table([{ h: 'Skill', w: 36, t: 'bold' }, { h: 'Category', w: 13 }, { h: 'Level', t: 'level', w: 8 }, { h: 'Meaning', w: 28 }, { h: 'Team coverage', t: 'int', w: 14 }, { h: 'Coverage flag', t: 'tone', w: 14 }],
    S.settings.skills.map(k => { const v = level(e, k.id); const cv = coverage(k.id); const sole = cv.count === 1 && cv.who[0].id === e.id; return [k.name, k.cat, v == null ? '' : v, v == null ? 'Not rated' : LEVELS[v].l.split('· ')[1], cv.count, sole ? 'Sole expert' : cv.spof ? 'Team SPOF' : 'OK']; }), { freeze: true, name: 'Skills' });
  const sch = wb.sheet('Scorecard'); sch.title('Role scorecard', 'Tier-calibrated targets · baseline (shadow month) results excluded from status', 8);
  const scRows = [];
  periodsOf(e).forEach(p => scorecardRows(e, p).filter(r => r.actual != null).forEach(r => scRows.push([p, r.m.name, r.m.unit, r.target, r.actual, r.status, r.x.baseline ? 'Yes' : 'No', r.x.comment || ''])));
  sch.table([{ h: 'Period', w: 12 }, { h: 'Metric', w: 32, t: 'bold' }, { h: 'Unit', w: 7 }, { h: 'Target', t: 'num', w: 9 }, { h: 'Actual', t: 'num', w: 9 }, { h: 'Status', t: 'tone', w: 12 }, { h: 'Baseline', w: 10 }, { h: 'Comment', w: 44 }], scRows, { freeze: true, name: 'Scorecard' });

  const ih = wb.sheet('IDP', { tab: '7A4E9E' }); ih.title('Individual Development Plan', 'Finalized ' + (fmtDate(e.idp.finalized) || '—') + ' · last reviewed ' + (fmtDate(e.idp.reviewed) || '—'), 7);
  ih.section('Development goals');
  ih.table([{ h: 'Goal', w: 36, t: 'bold' }, { h: 'Competency', w: 24, list: S.settings.competencies }, { h: 'Key actions', w: 40 }, { h: 'Success measure', w: 28 }, { h: 'Target date', t: 'date', w: 13 }, { h: 'Status', t: 'tone', w: 13, list: OPT.goalStatus }, { h: 'Progress %', t: 'int', w: 11 }],
    (e.idp.goals || []).filter(g => g.title).map(g => [g.title, g.area || '', g.actions || '', g.measure || '', g.due || '', g.status || '', g.progress == null ? '' : g.progress]), { freeze: true, name: 'Goals' });
  ih.section('Certifications');
  ih.table([{ h: 'Certification', w: 36 }, { h: 'Target date', t: 'date', w: 13 }, { h: 'Status', t: 'tone', w: 13, list: OPT.certStatus }, { h: 'Passed on', t: 'date', w: 13 }], (e.idp.certs || []).filter(x => x.name).map(x => [x.name, x.due || '', x.status || '', x.done || '']), { name: 'Certs' });
  ih.section('Stretch assignments');
  ih.table([{ h: 'Assignment', w: 36 }, { h: 'Type', w: 20, list: OPT.stretchKind }, { h: 'Start', t: 'date', w: 13 }, { h: 'Status', t: 'tone', w: 13, list: OPT.stretchStatus }, { h: 'Outcome', w: 40 }], (e.idp.stretch || []).filter(x => x.title).map(x => [x.title, x.kind || '', x.start || '', x.status || '', x.outcome || '']), { name: 'Stretch' });

  const rubName = id => { for (const t of S.settings.tiers) { const c = (t.rubric || []).find(r => r.id === id); if (c) return c.text; } return ''; };
  const imh = wb.sheet('Impact Log', { tab: 'B4532A' }); imh.title('Impact & evidence log', 'Promotion Evidence Doc source · target tier: ' + (tierName(e.targetTier) || '—'), 8);
  imh.table([{ h: 'Date', t: 'date', w: 13 }, { h: 'Impact', w: 36, t: 'bold' }, { h: 'Type of impact', w: 26, list: S.settings.impactCircles }, { h: 'Category', w: 22, list: S.settings.impactCats }, { h: 'Value', w: 20, list: S.settings.values }, { h: 'Source', w: 18 }, { h: 'Situation & action', w: 44 }, { h: 'Result', w: 40 }, { h: 'Evidence', w: 26 }, { h: 'Rubric criterion', w: 36 }],
    e.impact.slice().sort(byDateDesc()).map(x => [x.date, x.title || '', x.circle || '', x.category || '', x.value || '', x.source || '', x.desc || '', x.result || '', x.evidence || '', rubName(x.criterion)]), { freeze: true, name: 'Impact' });
  const qh = wb.sheet('Quarterly Checks'); qh.title('Quarterly impact & promotion checks', e.name, 7);
  const qr = []; sessionsOf(e, 'quarterly').forEach(q => (q.rubric || []).forEach(r => qr.push([q.date, q.period || '', tierName(q.targetTier), r.text, r.status || '', r.evidence || '', q.readiness || ''])));
  qh.table([{ h: 'Date', t: 'date', w: 13 }, { h: 'Quarter', w: 11 }, { h: 'Tier rubric', w: 18 }, { h: 'Criterion', w: 44 }, { h: 'Status', t: 'tone', w: 12, list: OPT.rubricStatus }, { h: 'Evidence summary', w: 44 }, { h: 'Readiness', t: 'tone', w: 16 }], qr, { freeze: true, name: 'Checks' });

  const fh3 = wb.sheet('360 Feedback', { tab: '2C6E9B' }); fh3.title('360 feedback', 'Respondents shown by perspective only · ratings 1–5', 7);
  const persp = S.settings.perspectives.eng;
  fh3.section('Responses');
  const rr = []; e.cycles.slice().sort(byDateDesc('opened')).forEach(cy => (cy.responses || []).forEach(r => { const p = persp.find(x => x.id === r.persp) || { name: '', dims: [] }; const vals = p.dims.map(d => num(r.ratings ? r.ratings[d] : null)).filter(v => v != null); rr.push([cy.type + ' ' + (cy.period || ''), p.name, p.dims.map(d => d + ': ' + (r.ratings && r.ratings[d] != null ? r.ratings[d] : '–')).join(' · '), vals.length ? round1(avg(vals)) : '', r.strengths || '', r.develop || '']); }));
  fh3.table([{ h: 'Cycle', w: 22 }, { h: 'Perspective', w: 26 }, { h: 'Ratings', w: 60 }, { h: 'Average', t: 'num', w: 10 }, { h: fbLabel('keep'), w: 40 }, { h: fbLabel('change'), w: 40 }], rr, { freeze: true, name: 'Responses' });
  fh3.section('Synthesis');
  fh3.table([{ h: 'Cycle', w: 22 }, { h: 'Status', t: 'tone', w: 14 }, { h: 'Keep 1', w: 30 }, { h: 'Keep 2', w: 30 }, { h: 'Commitment 1', w: 34 }, { h: 'Due 1', t: 'date', w: 12 }, { h: 'Status 1', t: 'tone', w: 15 }, { h: 'Commitment 2', w: 34 }, { h: 'Due 2', t: 'date', w: 12 }, { h: 'Status 2', t: 'tone', w: 15 }, { h: 'Themes', w: 50 }],
    e.cycles.map(cy => { const s = cy.synth || {}; return [cy.type + ' ' + (cy.period || ''), cy.status || '', s.keep1 || '', s.keep2 || '', s.c1 || '', s.c1due || '', s.c1status || '', s.c2 || '', s.c2due || '', s.c2status || '', s.themes || '']; }), { name: 'Synthesis' });
  const rh = wb.sheet('Reviews'); rh.title('Mid-year calibration & annual review', 'Ratings and compensation are kept in the confidential tracker', 8);
  rh.table([{ h: 'Type', w: 20 }, { h: 'Period', w: 11 }, { h: 'Date', t: 'date', w: 13 }, { h: 'Impact summary', w: 50 }, { h: 'Scorecard summary', w: 40 }, { h: '360 summary', w: 40 }, { h: 'Strengths', w: 34 }, { h: 'Growth areas', w: 34 }, { h: 'IDP adjustments', w: 30 }, { h: 'Readiness', t: 'tone', w: 15 }, { h: 'Next-period goals', w: 40 }, { h: 'Engineer comments', w: 34 }, { h: 'Shared on', t: 'date', w: 13 }],
    e.reviews.slice().sort(byDateDesc()).map(r => [r.type || '', r.period || '', r.date || '', r.impact || '', r.scorecard || '', r.feedback || '', r.strengths || '', r.growth || '', r.idpAdjust || '', r.readiness || '', r.nextGoals || '', r.engComments || '', r.shared || '']), { freeze: true, name: 'Reviews' });
  xlsxTimePerson(wb, e);
  { const d = xlsxDashPerson(wb, e); xMoveFirst(wb, [d.dash, d.heat]); wb.sheets = wb.sheets.filter(x => x !== d.data).concat([d.data]); }
  return wb.blob();
}
async function xlsxTeam() {
  const eng = activeEngineers();
  const wb = new XWorkbook((S.settings.teamName || 'Team') + ' — Manager360 workbook', (S.settings.teamName || '') + ' · ' + CLS_MGR);
  const ov = wb.sheet('Overview', { tab: BR.navy }); ov.colsW([34, 60]);
  const day = lifeDay(); const ph = phaseFor(day);
  ov.title((S.settings.teamName || 'Team') + ' — Manager360 workbook', 'Generated ' + stamp() + ' · ' + CLS_MGR, 2);
  ov.kv([['Manager', S.settings.managerName], ['Reports to', S.settings.myManager], ['Day 1', S.settings.day1, 'date'], ['Today', dayLabel() + ' · ' + ph.q + ' · ' + ph.name], ['Phase focus', ph.focus], ['Active engineers', String(eng.length)]]);
  let open = 0, od = 0; eng.forEach(e => openActions(e).forEach(x => { open++; if (x.a.due && x.a.due < todayISO()) od++; }));
  const d = scoreDistribution(curPeriod());
  ov.section('Key indicators');
  ov.kv([['Open action items', open + ' (' + od + ' overdue)'], ['SPOF skills', String(spofSkills().length)], ['Skill matrix completeness', Math.round(matrixFill() * 100) + '%'], ['IDPs finalized', eng.filter(e => e.idp.finalized).length + ' of ' + eng.length], ['Scorecard ' + curPeriod(), 'On track ' + d['On track'] + ' · Watch ' + d.Watch + ' · Off track ' + d['Off track']], ['Lifecycle milestones done', LIFECYCLE.filter(it => lifecycleStatus(it).done).length + ' of ' + LIFECYCLE.length]]);

  const ro = wb.sheet('Roster'); ro.title('Team roster', 'Cadence, actions, development and readiness', 14);
  ro.table([{ h: 'Engineer', w: 22, t: 'bold' }, { h: 'Role', w: 22 }, { h: 'Group', w: 18 }, { h: 'Tier', w: 16 }, { h: 'Target tier', w: 16 }, { h: 'Joined', t: 'date', w: 12 }, { h: 'Location', w: 16 }, { h: 'Status', t: 'tone', w: 10 }, { h: 'Last weekly', t: 'date', w: 12 }, { h: 'Weekly status', t: 'tone', w: 16 }, { h: 'Last monthly', t: 'date', w: 12 }, { h: 'Last quarterly', t: 'date', w: 12 }, { h: 'Open actions', t: 'int', w: 10 }, { h: 'IDP %', t: 'int', w: 8 }, { h: 'Readiness', t: 'tone', w: 15 }, { h: 'Impact entries', t: 'int', w: 10 }, { h: (S.settings.pulseLabel || 'Pulse') + ' index', t: 'int', w: 11 }, { h: 'Email or alias', w: 26 }],
    S.engineers.map(e => { const c = cadence(e); const ip = idpProgress(e); const pu = pulseOf(e); return [e.name, e.title || '', e.group || '', tierName(e.tier), tierName(e.targetTier), e.startDate || '', e.location || '', e.status || '', c.weekly.last, c.weekly.state === 'ok' ? 'On track' : c.weekly.state === 'due' ? 'Watch' : 'Off track', c.monthly.last, c.quarterly.last, openActions(e).length, ip == null ? '' : Math.round(ip), readinessOf(e), e.impact.length, pu ? pu.score : '', e.alias || '']; }), { freeze: true, freezeCol: 1, name: 'Roster' });
  { const rr = ro.tables[ro.tables.length - 1].ref.match(/\d+/g).map(Number); ro.dataBar(rr[0], 13, rr[1] - 1, 13, 0, 100, '0F6CBD'); ro.dataBar(rr[0], 16, rr[1] - 1, 16, 0, 100, '2AA0A4'); }

  const lc = wb.sheet('Lifecycle', { tab: 'E8833A' }); lc.title('1-year lifecycle plan', 'Day 1 = ' + fmtDate(S.settings.day1) + ' · today: ' + dayLabel(), 8);
  lc.table([{ h: 'Quarter', w: 9 }, { h: 'Phase', w: 30 }, { h: 'Milestone', w: 60, t: 'bold' }, { h: 'Due', t: 'date', w: 12 }, { h: 'Status', t: 'tone', w: 12 }, { h: 'Auto progress', w: 30 }, { h: 'Ticked on', t: 'date', w: 12 }, { h: 'Notes', w: 50 }],
    LIFECYCLE.map(it => { const st = lifecycleStatus(it); const p = PHASES.find(x => x.id === it.ph); const late = !st.done && st.dueDate < todayISO(); return [p.q, p.name + ' (Days ' + p.from + '–' + p.to + ')', it.t, st.dueDate, st.done ? 'Done' : late ? 'Overdue' : 'Planned', st.auto ? st.auto.progress + (st.auto.note ? ' ' + st.auto.note : '') : '', st.manual.date || '', st.manual.notes || '']; }), { freeze: true, name: 'Lifecycle' });

  const mx = wb.sheet('Skill Matrix', { tab: '2E7D6B' });
  mx.title('Skill matrix (0–3) & SPOF check', 'Coverage = engineers at level ' + S.settings.spofLevel + '+ · SPOF when fewer than ' + S.settings.spofMin, eng.length + 4);
  const r0 = mx.r;
  const cols = [{ h: 'Skill', w: 34, t: 'bold' }, { h: 'Category', w: 12 }].concat(eng.map(e => ({ h: e.name, w: Math.max(9, Math.min(16, e.name.length)), t: 'level' }))).concat([{ h: 'Coverage', w: 11, t: 'int' }, { h: 'SPOF', w: 9, t: 'tone' }]);
  const firstL = colName(2), lastL = colName(1 + eng.length), covC = colName(2 + eng.length);
  mx.table(cols, S.settings.skills.map((k, i) => {
    const r = r0 + 2 + i; const cv = coverage(k.id);
    const row = [k.name, k.cat].concat(eng.map(e => { const v = level(e, k.id); return v == null ? '' : v; }));
    row.push(eng.length ? { f: 'COUNTIF(' + firstL + r + ':' + lastL + r + ',">=' + S.settings.spofLevel + '")', v: cv.count } : cv.count);
    row.push(eng.length ? { f: 'IF(' + covC + r + '<' + S.settings.spofMin + ',IF(' + covC + r + '=0,"Gap","SPOF"),"OK")', v: cv.gap ? 'Gap' : cv.spof ? 'SPOF' : 'OK' } : '');
    return row;
  }), { freeze: true, freezeCol: 2, name: 'Matrix' });
  if (eng.length && S.settings.skills.length) mx.levelRules(r0 + 1, 2, r0 + S.settings.skills.length, 1 + eng.length);

  const sp = wb.sheet('SPOF Plan'); sp.title('SPOF backup plan', 'Backup owners, shadowing and live drills', 7);
  sp.table([{ h: 'Skill', w: 34, t: 'bold' }, { h: 'Coverage', t: 'int', w: 10 }, { h: 'Qualified now', w: 36 }, { h: 'Primary owner', w: 20 }, { h: 'Backup owner', w: 20 }, { h: 'Shadowing', t: 'tone', w: 15, list: OPT.shadow }, { h: 'Last drill', t: 'date', w: 12 }, { h: 'Runbook', w: 36 }],
    S.settings.skills.filter(k => coverage(k.id).spof || spofPlan(k.id).backup).map(k => { const p = spofPlan(k.id); const cv = coverage(k.id); return [k.name, cv.count, cv.who.map(e => e.name).join(', '), (engById(p.primary) || {}).name || '', (engById(p.backup) || {}).name || '', p.status || '', p.drill || '', p.runbook || '']; }), { freeze: true, name: 'SPOF' });

  const all = []; eng.forEach(e => e.sessions.forEach(s => all.push([e.name, s.date, (SESSION_TYPES[s.type] || {}).label || s.type, sessRowText(s) || '', s.energy || '', s.fatigue || '', s.agendaShared ? 'Yes' : 'No', s.notes || ''])));
  all.sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  const al = wb.sheet('All 1-1s'); al.title('All 1:1 sessions', 'Newest first', 8);
  al.table([{ h: 'Engineer', w: 20, t: 'bold' }, { h: 'Date', t: 'date', w: 12 }, { h: 'Type', w: 18 }, { h: 'Top win / focus', w: 50 }, { h: 'Energy', t: 'tone', w: 11 }, { h: 'Fatigue', t: 'tone', w: 10 }, { h: 'Agenda shared', w: 10 }, { h: 'Shared notes', w: 50 }], all, { freeze: true, freezeCol: 1, name: 'AllSessions' });
  const aa = []; eng.forEach(e => allActions(e).forEach(x => aa.push([e.name, x.s.date, x.a.text || '', x.a.owner || '', x.a.due || '', x.a.status || 'Open'])));
  const ax = wb.sheet('All Actions'); ax.title('All action items', 'Status can be updated in the workbench', 6);
  ax.table([{ h: 'Engineer', w: 20, t: 'bold' }, { h: 'Session date', t: 'date', w: 13 }, { h: 'Action', w: 60 }, { h: 'Owner', w: 12 }, { h: 'Due', t: 'date', w: 12 }, { h: 'Status', t: 'tone', w: 11, list: OPT.actionStatus }], aa.filter(r => r[2]), { freeze: true, freezeCol: 1, name: 'AllActions' });
  const sc = []; eng.forEach(e => periodsOf(e).forEach(p => scorecardRows(e, p).filter(r => r.actual != null).forEach(r => sc.push([e.name, tierName(e.tier), p, r.m.name, r.target, r.actual, r.status, r.x.baseline ? 'Yes' : 'No']))));
  const sx = wb.sheet('Scorecards'); sx.title('Role scorecards', 'Baseline rows are the calibration shadow month', 8);
  sx.table([{ h: 'Engineer', w: 20, t: 'bold' }, { h: 'Tier', w: 16 }, { h: 'Period', w: 11 }, { h: 'Metric', w: 32 }, { h: 'Target', t: 'num', w: 9 }, { h: 'Actual', t: 'num', w: 9 }, { h: 'Status', t: 'tone', w: 12 }, { h: 'Baseline', w: 10 }], sc, { freeze: true, freezeCol: 1, name: 'Scorecards' });
  const ip = []; eng.forEach(e => (e.idp.goals || []).filter(g => g.title).forEach(g => ip.push([e.name, g.title, g.area || '', g.due || '', g.status || '', g.progress == null ? '' : g.progress, e.idp.finalized || ''])));
  const ix = wb.sheet('IDP Status'); ix.title('Development plans', 'Goals across the team', 7);
  ix.table([{ h: 'Engineer', w: 20, t: 'bold' }, { h: 'Goal', w: 40 }, { h: 'Competency', w: 24 }, { h: 'Target', t: 'date', w: 12 }, { h: 'Status', t: 'tone', w: 13 }, { h: 'Progress %', t: 'int', w: 11 }, { h: 'IDP finalized', t: 'date', w: 13 }], ip, { freeze: true, freezeCol: 1, name: 'IDP' });
  const im = []; eng.forEach(e => e.impact.forEach(x => im.push([e.name, x.date, x.title || '', x.circle || '', x.category || '', x.value || '', x.result || '', x.source || ''])));
  im.sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  const iy = wb.sheet('Impact Log'); iy.title('Impact log — whole team', 'Newest first', 6);
  iy.table([{ h: 'Engineer', w: 20, t: 'bold' }, { h: 'Date', t: 'date', w: 12 }, { h: 'Impact', w: 40 }, { h: 'Type of impact', w: 26 }, { h: 'Category', w: 22 }, { h: 'Value', w: 20 }, { h: 'Result', w: 50 }, { h: 'Source', w: 18 }], im, { freeze: true, freezeCol: 1, name: 'TeamImpact' });
  const fs = []; eng.forEach(e => e.cycles.forEach(c => { const s = c.synth || {}; fs.push([e.name, c.type, c.period || '', c.status || '', (c.responses || []).length, s.keep1 || '', s.keep2 || '', s.c1 || '', s.c1status || '', s.c2 || '', s.c2status || '']); }));
  const fx = wb.sheet('360 Status'); fx.title('360 feedback cycles', 'Mid-year pulse and annual review', 11);
  fx.table([{ h: 'Engineer', w: 20, t: 'bold' }, { h: 'Cycle', w: 16 }, { h: 'Period', w: 10 }, { h: 'Status', t: 'tone', w: 13 }, { h: 'Responses', t: 'int', w: 10 }, { h: 'Keep 1', w: 28 }, { h: 'Keep 2', w: 28 }, { h: 'Commitment 1', w: 30 }, { h: 'Status 1', t: 'tone', w: 14 }, { h: 'Commitment 2', w: 30 }, { h: 'Status 2', t: 'tone', w: 14 }], fs, { freeze: true, freezeCol: 1, name: 'Cycles' });
  const up = wb.sheet('Upward 1-1s', { tab: '7A4E9E' }); up.title('Upward 1:1s', 'With ' + (S.settings.myManager || 'my manager') + ' and stakeholders', 9);
  up.table([{ h: 'Date', t: 'date', w: 12 }, { h: 'Type', w: 26 }, { h: 'With', w: 18 }, { h: 'Top wins', w: 44 }, { h: 'SLA / KPI trends', w: 36 }, { h: 'Risks', w: 44 }, { h: 'Asks', w: 36 }, { h: 'Signals', w: 36 }, { h: 'Support needed', w: 30 }],
    S.manager.upward.slice().sort(byDateDesc()).map(r => [r.date, r.type || '', r.with || '', (r.wins || []).filter(w => w.win).map(w => '• ' + w.win + (w.metric ? ' (' + w.metric + ')' : '')).join('\n'), r.kpis || '', (r.risks || []).filter(x => x.risk).map(x => '• ' + x.risk + (x.mitigation ? ' → ' + x.mitigation : '')).join('\n'), (r.asks || []).filter(x => x.ask).map(x => '• ' + x.ask + (x.status ? ' [' + x.status + ']' : '')).join('\n'), r.signals || '', r.support || '']), { freeze: true, name: 'Upward' });
  const wr = wb.sheet('Wrap-ups'); wr.title('Weekly 15-minute wrap-ups', 'Quality metrics and next-week focus', 9);
  wr.table([{ h: 'Week of', t: 'date', w: 12 }, { h: 'Completed', w: 11 }, { h: '7-day SLA %', t: 'pct', w: 12 }, { h: 'Aging >5 days', t: 'int', w: 12 }, { h: 'Reopen %', t: 'pct', w: 10 }, { h: 'Wins & kudos', w: 40 }, { h: 'On-call shifts', w: 30 }, { h: 'Top priority', w: 34 }, { h: 'Stakeholder signal', w: 34 }],
    S.manager.wrapups.slice().sort(byDateDesc('weekOf')).map(w => [w.weekOf, w.done ? 'Yes' : 'No', w.sla, w.aging, w.reopen, w.kudos || '', w.oncall || '', w.priority || '', w.signal || '']), { freeze: true, name: 'Wrapups' });
  const ex = wb.sheet('Exec Reviews'); ex.title('Executive reviews', 'Day-90, QBR, efficiency audit and next-year plan', 6);
  ex.table([{ h: 'Review', w: 34, t: 'bold' }, { h: 'Date', t: 'date', w: 12 }, { h: 'Period', w: 10 }, { h: 'Status', t: 'tone', w: 12 }, { h: 'Summary', w: 70 }, { h: 'Asks', w: 40 }],
    S.manager.exec.slice().sort(byDateDesc()).map(r => [(EXEC_TYPES[r.type] || {}).label || r.type, r.date, r.period || r.year || '', r.delivered ? 'Done' : 'Drafting', r.summary || r.kpis || r.capacity || r.notes || '', (r.asks || []).filter(a => a.ask).map(a => '• ' + a.ask).join('\n')]), { name: 'Exec' });
  xlsxTimeSheets(wb);
  const dsh = xlsxDashTeam(wb); xMoveFirst(wb, [dsh.dash, dsh.heat]); wb.sheets = wb.sheets.filter(x => x !== dsh.data).concat([dsh.data]);
  return wb.blob();
}
async function xlsxConfidential() {
  const wb = new XWorkbook('Private manager tracker', CLS_CONF);
  const t = wb.sheet('Private Tracker', { tab: 'C62828' });
  t.title('Private manager tracker', (S.settings.teamName || '') + ' · generated ' + stamp(), 8);
  t.banner('CONFIDENTIAL — manager only. Never merge into shared 1:1 notes, IDPs or review packets.', XS.conf, 8);
  t.table([{ h: 'Engineer', w: 22, t: 'bold' }, { h: 'Flight risk', t: 'tone', w: 12, list: OPT.lmh }, { h: 'Succession readiness', w: 20, list: OPT.succession }, { h: 'Could step into', w: 30 }, { h: 'Retention plan', w: 44 }, { h: 'Proposed rating', w: 24, list: S.settings.ratingScale }, { h: 'Compensation recommendation', w: 30 }, { h: 'Calibration notes', w: 44 }],
    S.engineers.map(e => { const p = privOf(e.id); return [e.name, p.flightRisk || '', p.succReady || '', p.succRole || '', p.retention || '', p.rating || '', p.comp || '', p.calNotes || '']; }), { freeze: true, freezeCol: 1, name: 'Private' });
  const l = wb.sheet('Private Log', { tab: 'C62828' });
  l.title('Private log', 'Retention signals, flight risk, succession, compensation, wellbeing', 5);
  const rows = []; S.engineers.forEach(e => (privOf(e.id).log || []).filter(x => x.note).forEach(x => rows.push([e.name, x.date || '', x.cat || '', x.note || '', x.follow || ''])));
  rows.sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  l.table([{ h: 'Engineer', w: 22, t: 'bold' }, { h: 'Date', t: 'date', w: 12 }, { h: 'Category', w: 18, list: OPT.privCat }, { h: 'Note', w: 70 }, { h: 'Follow-up', w: 36 }], rows, { freeze: true, freezeCol: 1, name: 'PrivateLog' });
  xMoveFirst(wb, [xlsxDashConf(wb)]);
  return wb.blob();
}

/* =============================== POWERPOINT =============================== */
/* layout helpers: rough text measuring so boxes are sized to their words (Segoe UI, with slack for stand-in fonts) */
function estLines(text, wIn, fs) { const n = String(text == null ? '' : text).length; return Math.max(1, Math.ceil(n * fs * 0.53 / 72 / Math.max(0.5, wIn))); }
function fitFs(text, wIn, max, min) { const n = Math.max(1, String(text == null ? '' : text).length); return Math.max(min || 12, Math.min(max, Math.floor(wIn * 72 / (n * 0.6)))); }
function itemText(it) { return it && typeof it === 'object' ? (it.b ? tx(it.b) + '  ' : '') + (it.t || '') : String(it == null ? '' : it); }
function itemH(it, iw, fs) { return estLines(clip(itemText(it), 150), iw, fs) * fs * 1.22 / 72 + 5 / 72; }
function panelH(items, w, fs) { const iw = w - 0.84; return 0.96 + (items || []).filter(Boolean).slice(0, 7).reduce((h, t) => h + itemH(t, iw, fs || 13), 0); }
function cap1(s) { s = String(s || ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
class Deck {
  constructor(title, footer) {
    const B = typeof BRAND_ACT !== 'undefined' ? BRAND_ACT : null;
    /* with a company template the template's master draws the background, logo and footer; otherwise the brand logo goes top right */
    this.tpl = !!(B && B.tplPptx);
    this.logo = B && B.logo && !this.tpl ? { data: B.logo.replace(/^data:/, ''), r: B.logoR || 3 } : (!B && typeof M360_LOGO_WIDE !== 'undefined' ? { data: M360_LOGO_WIDE.replace(/^data:/, ''), r: M360_LOGO_R } : null);
    if (this.logo) { let h = 0.36, w = h * this.logo.r; if (w > 1.9) { w = 1.9; h = w / this.logo.r; } this.logo.w = w; this.logo.h = h; }
    footer = clip([B && B.footer, S.settings.orgName || (B && B.name), tx(footer)].filter(Boolean).join(' · '), 120);
    const p = new PptxGenJS();
    p.layout = 'LAYOUT_WIDE';
    p.author = S.settings.managerName || APP_NAME; p.company = S.settings.teamName || ''; p.title = title; p.subject = 'Manager360';
    p.theme = { headFontFace: 'Segoe UI Semibold', bodyFontFace: 'Segoe UI' };
    if (this.tpl) p.defineSlideMaster({ title: 'M360_BODY', background: { color: 'FFFFFF' }, objects: [] });
    else p.defineSlideMaster({
      title: 'M360_BODY', background: { color: 'FFFFFF' },
      objects: [
        { rect: { x: 0, y: 0, w: 13.333, h: 0.1, fill: { color: BR.navy }, line: { color: BR.navy, width: 0 } } },
        { line: { x: 0.6, y: 6.98, w: 12.13, h: 0, line: { color: BR.line, width: 0.75 } } },
        { text: { text: clean(footer), options: { x: 0.6, y: 7.04, w: 11.3, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, color: BR.grey, margin: 0 } } }
      ].concat(this.logo ? [{ image: { x: 12.733 - this.logo.w, y: 0.2 + (0.36 - this.logo.h) / 2, w: this.logo.w, h: this.logo.h, data: this.logo.data } }] : []),
      slideNumber: { x: 12.03, y: 7.04, w: 0.7, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, color: BR.grey, align: 'right' }
    });
    this.p = p;
  }
  shape(name) { const S1 = this.p.ShapeType || this.p.shapes || {}; return S1[name] || S1[{ rect: 'RECTANGLE', roundRect: 'ROUNDED_RECTANGLE', ellipse: 'OVAL' }[name]] || name; }
  chartType(name) { const C = this.p.ChartType || this.p.charts || {}; return C[name] || C[name.toUpperCase()] || name; }
  cover(o) {
    const s = this.p.addSlide();
    if (this.tpl) {
      /* on a company template: title and subtitle only, placed by the template's title layout */
      const facts = (o.facts || []).slice(0, 4).map(f => tx(f.label) + ': ' + f.value).join(' · ');
      s.addText(clean(o.title), { objectName: 'M360_CTITLE', x: 0.95, y: 2.15, w: 11.5, h: 1.3, fontFace: 'Segoe UI Semibold', fontSize: 40, color: BR.navy, margin: 0, valign: 'top', fit: 'shrink' });
      const sub = [o.sub, facts, o.meta, o.meta2].filter(Boolean).map(clean);
      if (sub.length) s.addText(sub.map((t, i) => ({ text: t, options: { breakLine: i < sub.length - 1 } })), { objectName: 'M360_CSUB', x: 0.95, y: 3.6, w: 11.5, h: 1.6, fontFace: 'Segoe UI', fontSize: 18, color: BR.slate, margin: 0, valign: 'top' });
      return s;
    }
    s.background = { color: BR.navy };
    const soft = 'C9D8E6';
    if (this.logo) {
      const lw = this.logo.w * 1.3, lh = this.logo.h * 1.3;
      s.addShape(this.shape('roundRect'), { x: 0.95, y: 0.5, w: lw + 0.36, h: lh + 0.24, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF', width: 0 }, rectRadius: 0.08 });
      s.addImage({ data: this.logo.data, x: 0.95 + 0.18, y: 0.5 + 0.12, w: lw, h: lh });
    }
    if (o.conf) s.addText('MANAGER-ONLY CONTENT', { x: 9.6, y: 0.5, w: 3.1, h: 0.4, fontFace: 'Segoe UI Semibold', fontSize: 12, color: 'FFFFFF', align: 'center', fill: { color: BR.bad }, margin: 0 });
    if (!o.facts && !o.initials) {
      s.addShape(this.shape('rect'), { x: 0.6, y: 2.2, w: 0.12, h: 2.2, fill: { color: BR.orange }, line: { color: BR.orange, width: 0 } });
      s.addText(clean(tx(o.kicker || '')).toUpperCase(), { x: 0.95, y: 1.6, w: 11, h: 0.4, fontFace: 'Segoe UI Semibold', fontSize: 14, color: soft, charSpacing: 2, margin: 0 });
      s.addText(clean(o.title), { x: 0.95, y: 2.15, w: 11.5, h: 1.3, fontFace: 'Segoe UI Semibold', fontSize: 40, color: 'FFFFFF', margin: 0, valign: 'top', fit: 'shrink' });
      if (o.sub) s.addText(clean(o.sub), { x: 0.95, y: 3.5, w: 11.5, h: 0.9, fontFace: 'Segoe UI', fontSize: 20, color: 'D6E2EC', margin: 0, valign: 'top' });
      s.addText(clean(o.meta || ''), { x: 0.95, y: 6.3, w: 11.5, h: 0.4, fontFace: 'Segoe UI', fontSize: 12, color: soft, margin: 0 });
      return s;
    }
    /* person cover: initials disc, name block, a strip of key facts, prepared-by lines */
    const tw = o.initials ? 8.0 : 11.5;
    if (o.initials) {
      s.addShape(this.shape('ellipse'), { x: 9.3, y: 1.15, w: 3.1, h: 3.1, fill: { color: BR.navy }, line: { color: BR.orange, width: 2.25 } });
      s.addText(clean(o.initials), { shape: this.shape('ellipse'), x: 9.55, y: 1.4, w: 2.6, h: 2.6, fill: { color: BR.blue }, line: { color: BR.blue, width: 0 }, fontFace: 'Segoe UI Semibold', fontSize: 66, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 });
    }
    s.addText(clean(tx(o.kicker || '')).toUpperCase(), { x: 0.95, y: 1.42, w: tw, h: 0.4, fontFace: 'Segoe UI Semibold', fontSize: 14, color: soft, charSpacing: 2, margin: 0, valign: 'middle' });
    s.addShape(this.shape('rect'), { x: 0.6, y: 1.98, w: 0.1, h: 1.52, fill: { color: BR.orange }, line: { color: BR.orange, width: 0 } });
    s.addText(clean(o.title), { x: 0.95, y: 1.9, w: tw, h: 0.95, fontFace: 'Segoe UI Semibold', fontSize: fitFs(o.title, tw, 44, 28), color: 'FFFFFF', margin: 0, valign: 'middle', fit: 'shrink' });
    if (o.sub) s.addText(clean(o.sub), { x: 0.95, y: 2.95, w: tw, h: 0.55, fontFace: 'Segoe UI', fontSize: 20, color: 'D6E2EC', margin: 0, valign: 'middle' });
    const facts = (o.facts || []).slice(0, 4);
    if (facts.length) {
      const cw = 11.78 / facts.length;
      const vfs = Math.min.apply(null, facts.map(f => fitFs(f.value, cw - 0.5, 20, 13)));
      facts.forEach((f, i) => {
        const tx0 = 0.95 + i * cw;
        s.addText(clean(tx(f.label)), { x: tx0, y: 4.75, w: cw - 0.4, h: 0.32, fontFace: 'Segoe UI', fontSize: 12, color: soft, margin: 0, valign: 'middle' });
        s.addText(clean(f.value), { x: tx0, y: 5.1, w: cw - 0.4, h: 0.5, fontFace: 'Segoe UI Semibold', fontSize: vfs, color: 'FFFFFF', margin: 0, valign: 'middle', fit: 'shrink' });
      });
    }
    if (o.meta) s.addText(clean(o.meta), { x: 0.95, y: 6.22, w: 11.78, h: 0.32, fontFace: 'Segoe UI', fontSize: 12, color: soft, margin: 0, valign: 'middle' });
    if (o.meta2) s.addText(clean(o.meta2), { x: 0.95, y: 6.56, w: 11.78, h: 0.32, fontFace: 'Segoe UI', fontSize: 12, color: soft, margin: 0, valign: 'middle' });
    return s;
  }
  slide(kicker, title, note) {
    const s = this.p.addSlide({ masterName: 'M360_BODY' });
    s.addText(clean(tx(kicker || '')).toUpperCase(), { objectName: 'M360_KICKER', x: 0.6, y: 0.36, w: this.logo ? Math.max(6, 11.83 - this.logo.w) : 12, h: 0.32, fontFace: 'Segoe UI Semibold', fontSize: 12, color: BR.blue, charSpacing: 1.5, margin: 0 });
    const tt = clean(tx(title));
    s.addText(tt, { objectName: 'M360_TITLE', x: 0.6, y: 0.68, w: 12.13, h: 0.75, fontFace: 'Segoe UI Semibold', fontSize: tt.length > 140 ? 20 : tt.length > 70 ? 22 : 26, color: BR.navy, margin: 0, valign: 'top', fit: 'shrink' });
    if (note) s.addText(clean(tx(note)), { objectName: 'M360_NOTE', x: 0.6, y: 1.38, w: 12.13, h: 0.35, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0 });
    return s;
  }
  /* KPI tiles: value, label, optional sub-line; o.x / o.w place the row, item.wt widens a tile */
  cards(s, items, y, h, o) {
    o = o || {};
    const n = items.length, gap = 0.22, W = o.w || 12.13, X = o.x == null ? 0.6 : o.x;
    const unit = (W - gap * (n - 1)) / items.reduce((t, it) => t + (it.wt || 1), 0);
    h = h || 1.45;
    const vals = items.map(it => clean(String(it.value == null || it.value === '' ? '—' : it.value)));
    const textFs = Math.min.apply(null, items.map((it, i) => vals[i].length <= 5 ? 24 : fitFs(vals[i], unit * (it.wt || 1) - 0.4, 24, 14)));
    let x = X;
    items.forEach((it, i) => {
      const w = unit * (it.wt || 1), iw = w - 0.4, v = vals[i];
      s.addShape(this.shape('rect'), { x, y, w, h, fill: { color: BR.paper }, line: { color: BR.line, width: 0.75 } });
      s.addText(v, { x: x + 0.2, y: y + 0.12, w: iw, h: 0.62, fontFace: 'Segoe UI Semibold', fontSize: v.length <= 5 ? 28 : textFs, color: it.alert ? BR.bad : BR.navy, margin: 0, valign: 'bottom', fit: 'shrink' });
      s.addText(clean(tx(it.label)), { x: x + 0.2, y: y + 0.78, w: iw, h: 0.3, fontFace: 'Segoe UI Semibold', fontSize: 12, color: BR.ink, margin: 0, valign: 'top' });
      if (it.sub) s.addText(clip(clean(it.sub), Math.max(12, Math.floor(iw * 72 / (12 * 0.53)))), { x: x + 0.2, y: y + 1.07, w: iw, h: 0.28, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'top' });
      x += w + gap;
    });
  }
  bullets(s, items, o) {
    o = o || {};
    const list = items.filter(Boolean).slice(0, o.max || 8);
    if (!list.length) { this.empty(s, o); return; }
    s.addText(list.map((t, i) => ({ text: clip(clean(t), o.clip || 170), options: { bullet: { code: '25A0' }, breakLine: i < list.length - 1, paraSpaceAfter: 6 } })),
      { x: o.x == null ? 0.6 : o.x, y: o.y == null ? 1.85 : o.y, w: o.w || 12.13, h: o.h || 4.9, fontFace: 'Segoe UI', fontSize: o.fs || 15, color: BR.ink, valign: 'top', margin: 4, paraSpaceAfter: 6 });
  }
  empty(s, o) { o = o || {}; s.addText(o.emptyText || 'Nothing recorded yet.', { x: o.x == null ? 0.6 : o.x, y: o.y == null ? 1.85 : o.y, w: o.w || 12.13, h: 0.5, fontFace: 'Segoe UI', fontSize: 14, italic: true, color: BR.grey, margin: 0 }); }
  label(s, text, x, y, w) { s.addText(clean(tx(text)), { x, y, w, h: 0.32, fontFace: 'Segoe UI Semibold', fontSize: 13, color: BR.blue, margin: 0 }); }
  table(s, header, rows, o) {
    o = o || {};
    const max = o.max || 10;
    const shown = rows.slice(0, max);
    if (!shown.length) { this.empty(s, o); return; }
    const fs = o.fs || 12;
    const data = [header.map(h => ({ text: clean(tx(h)), options: { bold: true, color: 'FFFFFF', fill: { color: BR.blue }, fontFace: 'Segoe UI Semibold' } }))];
    shown.forEach((r, i) => data.push(r.map(c => {
      const obj = (c && typeof c === 'object') ? c : { text: c };
      const t = clip(clean(obj.text == null ? '' : String(obj.text)), o.clip || 120);
      const fill = obj.fill || (obj.tone ? toneHex(obj.text) : null) || (obj.flag && tone(obj.text) !== 'good' ? toneHex(obj.text) : null) || (i % 2 ? BR.zebra : 'FFFFFF');
      return { text: t, options: { fill: { color: fill }, bold: !!obj.bold, align: obj.align || 'left' } };
    })));
    s.addTable(data, { x: o.x == null ? 0.6 : o.x, y: o.y == null ? 1.85 : o.y, w: o.w || 12.13, colW: o.colW, fontFace: 'Segoe UI', fontSize: fs, color: BR.ink, border: { type: 'solid', pt: 0.5, color: BR.line }, valign: 'middle', margin: 0.05, rowH: o.rowH || 0.3, autoPage: false });
    if (rows.length > max) s.addText('+ ' + (rows.length - max) + ' more in the Excel record', { x: o.x == null ? 0.6 : o.x, y: o.moreY || 6.6, w: 6, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, italic: true, color: BR.slate, margin: 0 });
  }
  /* estimated height of a table built by table(): rows grow when a cell wraps */
  tableH(rows, colW, fs, rowH, max, tight) {
    const lh = fs * 1.2 / 72 + 0.1;
    const rh = n => tight ? n * fs * 1.25 / 72 + 0.12 : lh * n;
    return Math.max(rowH, lh) + rows.slice(0, max || 10).reduce((t, r) => t + Math.max(rowH, rh(Math.max.apply(null, r.map((c, j) => estLines((c && typeof c === 'object') ? c.text : c, colW[j] - 0.12, fs))))), 0);
  }
  bar(s, labels, series, o) {
    o = o || {};
    if (!labels.length) { this.empty(s, o); return; }
    s.addChart(this.chartType(o.type || 'bar'), series.map(x => ({ name: x.name, labels, values: x.values })), {
      x: o.x == null ? 0.6 : o.x, y: o.y == null ? 1.85 : o.y, w: o.w || 12.13, h: o.h || 4.9,
      barDir: o.dir || 'bar', barGrouping: o.stacked ? 'stacked' : 'clustered', barGapWidthPct: 60,
      chartColors: o.colors || [BR.blue, BR.orange, '8FB3D1'],
      catAxisLabelFontFace: 'Segoe UI', catAxisLabelFontSize: o.catFs || 11, catAxisLabelColor: BR.ink, catAxisOrientation: (o.dir || 'bar') === 'bar' ? 'maxMin' : 'minMax',
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: o.valFs || 11, valAxisLabelColor: BR.grey, valAxisMinVal: o.min == null ? 0 : o.min, valAxisMaxVal: o.max, valAxisMajorUnit: o.unit,
      valGridLine: { color: 'E5EAF0', style: 'solid', size: 0.5 }, catGridLine: { style: 'none' },
      showLegend: series.length > 1 || !!o.legend, legendPos: o.legendPos || 'b', legendFontFace: 'Segoe UI', legendFontSize: 12,
      showValue: o.values !== false && o.type !== 'line', dataLabelFontSize: o.lblFs || 11, dataLabelColor: BR.ink, dataLabelFormatCode: o.fmt || 'General', catAxisLabelFrequency: labels.length > 8 && (o.dir || 'bar') === 'col' ? 2 : 1,
      lineSize: 2, lineDataSymbol: 'circle', lineDataSymbolSize: 7
    });
  }
  text(s, text, o) { o = o || {}; s.addText(clean(text || ''), Object.assign({ x: 0.6, y: 1.85, w: 12.13, h: 4.9, fontFace: 'Segoe UI', fontSize: 15, color: BR.ink, valign: 'top', margin: 4 }, o)); }
  /* card with a title band and a bulleted list; items may be text or { b: 'Label', t: 'text' }; the list stops where the card ends */
  panel(s, title, items, x, y, w, h, color, fs) {
    fs = fs || 13;
    s.addShape(this.shape('rect'), { x, y, w, h, fill: { color: 'FFFFFF' }, line: { color: BR.line, width: 0.75 } });
    s.addShape(this.shape('rect'), { x, y, w, h: 0.52, fill: { color: BR.paper }, line: { color: BR.line, width: 0.75 } });
    s.addText(clean(tx(title)), { x: x + 0.22, y: y + 0.07, w: w - 0.44, h: 0.38, fontFace: 'Segoe UI Semibold', fontSize: 15, color: BR.navy, margin: 0, valign: 'middle' });
    if (items === null) return;
    const list = (items || []).filter(Boolean);
    if (!list.length) { s.addText('—', { x: x + 0.22, y: y + 0.7, w: w - 0.44, h: 0.4, fontSize: 13, color: BR.grey, margin: 0 }); return; }
    const iw = w - 0.84, avail = h - 0.74;
    const shown = []; let used = 0; const moreH = itemH('+ 9 more', iw, fs);
    for (let i = 0; i < list.length && shown.length < 7; i++) { const need = itemH(list[i], iw, fs); if (shown.length && used + need > avail) break; shown.push(list[i]); used += need; }
    if (shown.length < list.length) {
      while (shown.length > 1 && used + moreH > avail) used -= itemH(shown.pop(), iw, fs);
      shown.push({ more: '+ ' + (list.length - shown.length) + ' more' });
    }
    const runs = [];
    shown.forEach((t, i) => {
      const last = i === shown.length - 1, para = { bullet: { code: '25A0' }, paraSpaceAfter: 5 };
      if (t && t.more) runs.push({ text: t.more, options: { italic: true, color: BR.slate, breakLine: !last } });
      else if (t && typeof t === 'object') { runs.push({ text: clean(tx(t.b)) + '  ', options: { bold: true, bullet: false, paraSpaceAfter: 5 } }); runs.push({ text: clip(clean(t.t), 150), options: { breakLine: !last } }); }
      else runs.push({ text: clip(clean(t), 150), options: Object.assign({ breakLine: !last }, para) });
    });
    s.addText(runs, { x: x + 0.22, y: y + 0.66, w: w - 0.44, h: h - 0.78, fontFace: 'Segoe UI', fontSize: fs, color: BR.ink, valign: 'top', margin: 2 });
  }
  async blob() {
    const buf = await this.p.write({ outputType: 'arraybuffer' });
    try { return await tidyPptx(buf); } catch (err) { console.warn('PowerPoint tidy-up skipped', err); return new Blob([buf], { type: MIME_PPTX }); }
  }
}
/* Strict-schema tidy-up of the generated package, so PowerPoint never offers to "repair" a file:
   one paragraph-properties block per paragraph, notes master listed before the slides, two axes per chart, axis children in schema order */
const MIME_PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
function tidyParas(x) {
  return x.replace(/<a:p>([\s\S]*?)<\/a:p>/g, (m, body) => {
    const i = body.search(/<a:(r|br|fld)[\s>\/]/);
    if (i < 0) return m;
    return '<a:p>' + body.slice(0, i) + body.slice(i).replace(/<a:pPr\b[^>]*\/>|<a:pPr\b[^>]*>[\s\S]*?<\/a:pPr>/g, '') + '</a:p>';
  });
}
function tidyPresentation(x) {
  const m = x.match(/<p:notesMasterIdLst>[\s\S]*?<\/p:notesMasterIdLst>/);
  if (m && x.indexOf('</p:sldMasterIdLst>') >= 0 && x.indexOf(m[0]) > x.indexOf('</p:sldMasterIdLst>')) x = x.replace(m[0], '').replace('</p:sldMasterIdLst>', '</p:sldMasterIdLst>' + m[0]);
  return x;
}
function tidyChart(x) {
  if (x.indexOf('<c:serAx>') < 0) x = x.replace(/<c:(barChart|lineChart|areaChart)>([\s\S]*?)<\/c:\1>/g, (m, tag, body) => { let n = 0; return '<c:' + tag + '>' + body.replace(/<c:axId val="[^"]*"\/>/g, a => (++n <= 2 ? a : '')) + '</c:' + tag + '>'; });
  /* grouping before varyColors in every chart group */
  x = x.replace(/<c:(barChart|lineChart|areaChart)>([\s\S]*?)<\/c:\1>/g, (m, tag, body) => {
    const g = body.match(/<c:grouping val="[^"]*"\/>/), v = body.match(/<c:varyColors val="[^"]*"\/>/);
    if (g && v && v.index < g.index) body = body.replace(g[0], '').replace(v[0], g[0] + v[0]);
    if (!g && tag === 'lineChart') body = '<c:grouping val="standard"/>' + body;
    if (tag === 'lineChart') body = body.replace(/<c:invertIfNegative val="[^"]*"\/>/g, '');
    return '<c:' + tag + '>' + body + '</c:' + tag + '>';
  });
  /* inside a series: marker, then data-point colours, then data labels */
  const before = (body, keys, add) => { const at = keys.map(k => body.indexOf(k)).filter(k => k >= 0).sort((a, b) => a - b)[0]; return at == null ? body + add : body.slice(0, at) + add + body.slice(at); };
  const AFTER_PTS = ['<c:dLbls', '<c:trendline', '<c:errBars', '<c:cat>', '<c:val>', '<c:xVal', '<c:yVal', '<c:smooth', '<c:shape', '<c:extLst'];
  x = x.replace(/<c:ser>([\s\S]*?)<\/c:ser>/g, (m, body) => {
    const pts = body.match(/<c:dPt>[\s\S]*?<\/c:dPt>/g), mk = body.match(/<c:marker>[\s\S]*?<\/c:marker>/);
    if (!pts && !mk) return m;
    if (pts) { pts.forEach(d => { body = body.replace(d, ''); }); body = before(body, AFTER_PTS, pts.join('')); }
    if (mk) { body = body.replace(mk[0], ''); body = before(body, ['<c:dPt'].concat(AFTER_PTS), mk[0]); }
    return '<c:ser>' + body + '</c:ser>';
  });
  return x.replace(/<c:catAx>([\s\S]*?)<\/c:catAx>/g, (m, body) => {
    const t = body.match(/<c:tickLblSkip val="[^"]*"\/>/);
    if (!t) return m;
    body = body.replace(t[0], '');
    const at = ['<c:tickMarkSkip', '<c:noMultiLvlLbl', '<c:extLst'].map(k => body.indexOf(k)).filter(k => k >= 0)[0];
    body = at == null ? body + t[0] : body.slice(0, at) + t[0] + body.slice(at);
    return '<c:catAx>' + body + '</c:catAx>';
  });
}
async function tidyPptx(buf) {
  const z = await JSZip.loadAsync(buf);
  for (const n of Object.keys(z.files)) {
    let fn = null;
    if (/^ppt\/slides\/slide\d+\.xml$/.test(n)) fn = tidyParas;
    else if (n === 'ppt/presentation.xml') fn = tidyPresentation;
    else if (/^ppt\/charts\/chart\d+\.xml$/.test(n)) fn = tidyChart;
    if (fn) z.file(n, fn(await z.file(n).async('string')));
  }
  /* no content-type entries for parts that are not in the package (the library lists a few spare slide masters) */
  const ct = await z.file('[Content_Types].xml').async('string');
  z.file('[Content_Types].xml', ct.replace(/<Override\b[^>]*PartName="\/([^"]+)"[^>]*\/>/g, (m, p) => z.file(p) ? m : ''));
  return z.generateAsync({ type: 'blob', mimeType: MIME_PPTX, compression: 'DEFLATE' });
}
function lvlFill(v) { return v == null ? 'FFFFFF' : [BR.l0, BR.l1, BR.l2, BR.l3][v]; }

async function pptxEngineer(e) {
  const per = periodsOf(e).filter(p => scorecardRows(e, p).some(r => r.actual != null && !r.x.baseline)).pop() || curPeriod();
  const today = todayISO();
  const dk = new Deck('Talent review — ' + e.name, e.name + ' · Talent review ' + per + ' · ' + CLS_SHARED);
  const ip = idpProgress(e); const rd = readinessOf(e); const oa = openActions(e);
  dk.cover({
    kicker: 'Talent review · ' + per, title: e.name, sub: e.title || '', initials: initials(e.name),
    facts: [
      { label: 'Current level', value: tierName(e.tier) || '—' },
      { label: 'Target level', value: e.targetTier ? tierName(e.targetTier) : 'No move planned' },
      { label: 'Promotion readiness', value: rd || 'Not assessed' },
      { label: 'Joined', value: e.startDate ? fmtDate(e.startDate) : '—' }
    ],
    meta: 'Prepared by ' + (S.settings.managerName || 'the manager') + ' · ' + stamp(),
    meta2: [S.settings.orgName, S.settings.teamName, CLS_SHARED].filter(Boolean).join(' · ')
  });

  /* 1 · snapshot */
  const since = addDays(today, -90);
  const held = e.sessions.filter(s => s.date >= since).length;
  const overdue = oa.filter(x => x.a.due && x.a.due < today).length;
  let s = dk.slide('At a glance', e.name + ' — snapshot');
  dk.cards(s, [
    { value: held, label: '1:1s · 90 days', sub: sessionsOf(e, 'weekly').length + ' weekly in total' },
    { value: oa.length, label: 'Open actions', sub: overdue + ' overdue', alert: overdue > 0 },
    { value: ip == null ? '—' : Math.round(ip) + '%', label: 'IDP progress', sub: e.idp.finalized ? 'finalized ' + fmtShort(e.idp.finalized) : 'not finalized' },
    { value: e.impact.length, label: 'Impact entries', sub: 'evidence log' },
    { value: rd || '—', label: 'Promotion readiness', sub: e.targetTier ? 'for ' + tierName(e.targetTier) : 'no target level', wt: 1.5 }
  ], 1.75);
  dk.panel(s, 'Focus & aspiration', [e.focus ? { b: 'Focus', t: e.focus } : '', e.aspiration ? { b: 'Aspiration', t: e.aspiration } : '', e.shift ? { b: 'Shift / on-call', t: e.shift } : '', e.feedbackPref ? { b: 'Feedback preference', t: e.feedbackPref } : ''], 0.6, 3.48, 7.4, 3.32, BR.blue, 13);
  const wk = sessionsOf(e, 'weekly').slice(0, 6);
  dk.panel(s, 'Recent pulse · weekly 1:1s', null, 8.25, 3.48, 4.48, 3.32);
  if (wk.length) dk.table(s, ['Week of', 'Energy', 'Fatigue', S.settings.pulseLabel || 'Pulse'], wk.map(x => { const ps = pulseScore(x); return [fmtShort(x.date), { text: x.energy || '—', flag: true }, { text: x.fatigue || '—', flag: true }, { text: ps == null ? '—' : String(ps), align: 'center' }]; }), { x: 8.45, y: 4.16, w: 4.08, colW: [1.02, 1.12, 1.0, 0.94], fs: 12, rowH: 0.36, max: 6 });
  else dk.empty(s, { x: 8.47, y: 4.2, w: 4.0, emptyText: 'No weekly pulses yet.' });

  pSlideWellbeing(dk, e);
  /* 2 · scorecard */
  const rows = scorecardRows(e, per).filter(r => r.actual != null);
  const cnt = k => rows.filter(r => r.status === k).length;
  const hasCmt = rows.some(r => r.x.comment);
  const scNote = [rows.length ? cnt('On track') + ' of ' + rows.length + ' on track' + (cnt('Watch') ? ' · ' + cnt('Watch') + ' to watch' : '') + (cnt('Off track') ? ' · ' + cnt('Off track') + ' off track' : '') : '', 'targets calibrated for ' + (tierName(e.tier) || 'the role'), 'baseline (shadow month) results excluded'].filter(Boolean).join(' · ');
  s = dk.slide('Role scorecard', 'Scorecard — ' + per, cap1(scNote));
  dk.table(s, ['Metric', 'Target', 'Actual', 'Status'].concat(hasCmt ? ['Comment'] : []), rows.map(r => [{ text: r.m.name, bold: true }, { text: fmtMetric(r.target, r.m.unit), align: 'center' }, { text: fmtMetric(r.actual, r.m.unit), align: 'center' }, { text: r.status, tone: true, align: 'center' }].concat(hasCmt ? [r.x.comment || ''] : [])), { y: 1.95, colW: hasCmt ? [3.6, 1.3, 1.3, 1.5, 4.43] : [6.33, 1.8, 1.8, 2.2], fs: 12, rowH: 0.42, max: 10, emptyText: 'No scorecard results recorded for ' + per + '.' });

  /* 3 · skills */
  const skills = S.settings.skills;
  const mine = skills.map(k => level(e, k.id));
  const teamAvg = skills.map(k => round1(avg(activeEngineers().map(x => level(x, k.id)).filter(v => v != null))) || 0);
  s = dk.slide('Skill profile', 'Skills vs team average (0–3)', '0 none · 1 learning · 2 independent · 3 expert / can teach');
  dk.bar(s, skills.map(k => k.name), [{ name: e.name, values: mine.map(v => v || 0) }, { name: 'Team average', values: teamAvg }], { x: 0.6, y: 1.8, w: 8.35, h: 5.05, max: 3, unit: 1, catFs: 11 });
  const rated = skills.map((k, i) => ({ k, v: mine[i], t: teamAvg[i] })).filter(x => x.v != null);
  if (skills.length) {
    dk.cards(s, [{ value: rated.length ? rated.filter(x => x.v >= x.t).length + ' of ' + rated.length : '—', label: 'Skills at or above team average' }], 1.8, 1.15, { x: 9.25, w: 3.48 });
    const expert = rated.filter(x => x.v >= 3).map(x => x.k.name), grow = rated.filter(x => x.v <= 1).map(x => x.k.name);
    dk.panel(s, 'Can teach · level 3', expert.length ? expert : ['None yet'], 9.25, 3.15, 3.48, 1.75, null, 12);
    dk.panel(s, 'Build next · level 0–1', grow.length ? grow : ['Nothing below level 2'], 9.25, 5.1, 3.48, 1.75, null, 12);
  }

  /* 4 · impact */
  const allImp = e.impact.slice().sort(byDateDesc());
  const byType = allImp.some(x => x.circle);
  s = dk.slide('Impact', 'Impact highlights', plural(allImp.length, 'entry', 'entries') + ' in the evidence log' + (allImp.length ? ' · ' + allImp.filter(x => x.criterion).length + ' linked to promotion criteria' : ''));
  let iy = 1.95;
  if (allImp.length) {
    let groups = byType ? (S.settings.impactCircles || []).map(c => ({ label: c, n: allImp.filter(x => x.circle === c).length })) : [];
    if (!groups.length) { const m = {}; allImp.forEach(x => { if (x.category) m[x.category] = (m[x.category] || 0) + 1; }); groups = Object.keys(m).map(k => ({ label: k, n: m[k] })).sort((a, b) => b.n - a.n).slice(0, 4); }
    if (groups.length) { dk.cards(s, groups.slice(0, 4).map(g => ({ value: g.n, label: g.label })), 1.95, 1.12); iy = 3.32; }
  }
  dk.table(s, ['Date', 'Impact', 'Result', byType ? 'Type of impact' : 'Category'], allImp.map(x => [fmtShort(x.date), { text: x.title || '', bold: true }, x.result || '', (byType ? x.circle : x.category) || '']), { y: iy, colW: [1.1, 3.9, 4.7, 2.43], fs: 12, clip: 150, max: iy > 2 ? 5 : 8, emptyText: 'No impact logged yet.' });

  /* 5 · 360 */
  const cy = commitmentsOf(e) || latestCycle(e);
  s = dk.slide('360 feedback', cy ? cy.type + ' · ' + (cy.period || '') : '360 feedback', cy ? plural((cy.responses || []).length, 'response') + (cy.status ? ' · ' + cy.status : '') : '');
  if (cy) {
    const sy = cy.synth || {};
    const keep = [sy.keep1, sy.keep2], acts = [sy.c1 ? sy.c1 + (sy.c1status ? ' — ' + sy.c1status : '') : '', sy.c2 ? sy.c2 + (sy.c2status ? ' — ' + sy.c2status : '') : ''];
    const av = cycleAverages(cy, 'eng').filter(x => x.n);
    if (av.length) {
      dk.panel(s, 'Keep doing', keep, 0.6, 1.95, 5.0, 2.35, '2E7D6B', 14);
      dk.panel(s, 'Action commitments', acts, 0.6, 4.5, 5.0, 2.35, BR.orange, 14);
      dk.label(s, 'Average rating by dimension (1–5)', 5.95, 1.95, 6.78);
      dk.bar(s, av.map(x => x.dim), [{ name: 'Average rating', values: av.map(x => round1(x.avg)) }], { x: 5.95, y: 2.3, w: 6.78, h: 4.55, max: 5, unit: 1, catFs: 11, colors: [BR.blue] });
    } else {
      dk.panel(s, 'Keep doing', keep, 0.6, 1.95, 5.9, 2.35, '2E7D6B', 14);
      dk.panel(s, 'Action commitments', acts, 6.83, 1.95, 5.9, 2.35, BR.orange, 14);
      dk.empty(s, { y: 4.6, emptyText: 'Ratings not recorded yet.' });
    }
  } else dk.empty(s, { emptyText: 'No 360 cycle recorded yet.' });

  pSlide360Heat(dk, e);
  pSlideActivity(dk, e);
  /* 6 · development plan */
  const goals = (e.idp.goals || []).filter(g => g.title);
  const shownG = goals.slice(0, 5);
  s = dk.slide('Development', 'Growth plan (IDP)', (e.idp.finalized ? 'Finalized ' + fmtDate(e.idp.finalized) : 'IDP not finalized yet') + (ip != null && goals.length ? ' · ' + Math.round(ip) + '% overall progress' : ''));
  const gH = shownG.length > 3 ? 0.64 : 0.82, two = gH > 0.8;
  if (shownG.length) {
    shownG.forEach((g, i) => {
      const y = 1.95 + i * gH; const pct = Math.max(0, Math.min(100, num(g.progress) == null ? (g.status === 'Done' ? 100 : 0) : num(g.progress)));
      const meta = [g.area, g.due ? 'due ' + fmtDate(g.due) : ''].filter(Boolean).join(' · ');
      s.addText(clip(clean(g.title), 64), { x: 0.6, y, w: 5.45, h: two ? 0.4 : 0.5, fontFace: 'Segoe UI', fontSize: 14, color: BR.ink, margin: 0, valign: 'middle' });
      if (two && meta) s.addText(clip(clean(meta), 72), { x: 0.6, y: y + 0.38, w: 5.45, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' });
      const by = y + (two ? 0.27 : 0.16);
      s.addShape(dk.shape('rect'), { x: 6.25, y: by, w: 4.3, h: 0.18, fill: { color: 'E5EAF0' }, line: { color: 'E5EAF0', width: 0 } });
      if (pct > 0) s.addShape(dk.shape('rect'), { x: 6.25, y: by, w: 4.3 * pct / 100, h: 0.18, fill: { color: pct >= 100 ? BR.good : BR.blue }, line: { color: pct >= 100 ? BR.good : BR.blue, width: 0 } });
      s.addText(Math.round(pct) + '% · ' + (g.status || ''), { x: 10.7, y: by - 0.16, w: 2.03, h: 0.5, fontFace: 'Segoe UI', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' });
    });
  } else dk.empty(s, { emptyText: 'No development goals yet.' });
  const certs = (e.idp.certs || []).filter(c => c.name).map(c => c.name + ' — ' + (c.status || ''));
  const st = (e.idp.stretch || []).filter(c => c.title).map(c => c.title + ' — ' + (c.status || ''));
  const py = 1.95 + Math.max(1, shownG.length) * gH + 0.25;
  const ph = Math.min(6.85 - py, Math.max(1.55, panelH(certs.length ? certs : ['x'], 5.9, 13), panelH(st.length ? st : ['x'], 5.9, 13)));
  dk.panel(s, 'Certifications', certs.length ? certs : ['None planned'], 0.6, py, 5.9, ph, null, 13);
  dk.panel(s, 'Stretch assignments', st.length ? st : ['None yet'], 6.83, py, 5.9, ph, null, 13);

  /* 7 · promotion readiness */
  const rub = rubricOf(e); const lastQ = lastSession(e, 'quarterly');
  const crit = rub.map(c => { const q = lastQ && (lastQ.rubric || []).find(r => r.cid === c.id); return { c, n: evidenceFor(e, c.id).length, st: q && q.status ? q.status : '' }; });
  const meets = x => x.st === 'Meets' || x.st === 'Exceeds';
  s = dk.slide('Promotion readiness', e.targetTier ? 'Evidence vs ' + tierName(e.targetTier) + ' rubric' : 'Promotion readiness', (rd ? 'Latest readiness: ' + rd : 'Readiness not assessed yet') + (crit.length && lastQ ? ' · ' + crit.filter(meets).length + ' of ' + crit.length + ' criteria met at the last check (' + fmtShort(lastQ.date) + ')' : ''));
  const rRows = crit.map(x => [x.c.text, { text: String(x.n), align: 'center', fill: x.n ? BR.goodBg : BR.badBg }, { text: x.st || '—', tone: true, align: 'center' }]);
  const rCol = [8.33, 1.6, 2.2];
  dk.table(s, ['Criterion', 'Evidence', 'Last check'], rRows, { y: 1.95, colW: rCol, fs: 13, rowH: 0.45, emptyText: 'Set a target level to compare evidence with its rubric.' });
  if (crit.length) {
    const gy = 1.95 + dk.tableH(rRows, rCol, 13, 0.45, 10) + 0.3;
    const gaps = crit.filter(x => !meets(x)).map(x => clip(x.c.text, 72) + ' — ' + (x.n ? plural(x.n, 'evidence item') : 'no evidence yet') + (x.st ? ', last check ' + x.st.toLowerCase() : ''));
    if (6.85 - gy >= 1.3) dk.panel(s, 'Gaps to close before the review window', gaps.length ? gaps : ['Every criterion met at the last check — ready to package the promotion case.'], 0.6, gy, 12.13, Math.min(6.85 - gy, Math.max(1.3, panelH(gaps.length ? gaps : ['x'], 12.13, 13))), BR.orange, 13);
  }

  /* 8 · next steps and cadence */
  s = dk.slide('Next steps', 'Agreed next steps');
  const acts2 = oa.slice(0, 6).map(x => x.a.text + (x.a.due ? ' (due ' + fmtShort(x.a.due) + ')' : ''));
  const rv = e.reviews.slice().sort(byDateDesc())[0];
  const growth = (rv && rv.nextGoals ? lines(rv.nextGoals) : goals.filter(g => g.status !== 'Done').map(g => g.title)).concat(cy && cy.synth && cy.synth.c1 ? ['360: ' + cy.synth.c1] : []);
  const nh = Math.min(2.85, Math.max(1.9, panelH(acts2, 5.9, 13), panelH(growth, 5.9, 13)));
  dk.panel(s, 'Open action items', acts2.length ? acts2 : ['No open actions'], 0.6, 1.8, 5.9, nh, BR.blue, 13);
  dk.panel(s, 'Growth focus', growth.length ? growth : ['Agree growth goals in the next career 1:1'], 6.83, 1.8, 5.9, nh, BR.orange, 13);
  const cd = cadence(e); const lastCy = latestCycle(e); const ly = 1.8 + nh + 0.32;
  dk.label(s, 'Check-in cadence', 0.6, ly, 6);
  const lastTxt = c => c.last ? 'last ' + fmtShort(c.last) : 'none yet';
  dk.cards(s, [
    { value: cd.weekly.label, label: 'Weekly 1:1', sub: lastTxt(cd.weekly), alert: cd.weekly.state === 'over' },
    { value: cd.monthly.label, label: 'Monthly career 1:1', sub: cd.monthly.state === 'ok' ? 'every month' : lastTxt(cd.monthly), alert: cd.monthly.state === 'over' },
    { value: cd.quarterly.label, label: 'Quarterly impact check', sub: lastTxt(cd.quarterly), alert: cd.quarterly.state === 'over' },
    { value: lastCy ? (lastCy.status || 'Open') : 'Not started', label: '360 feedback', sub: lastCy ? lastCy.type + ' · ' + (lastCy.period || '') : 'no cycle yet' }
  ], ly + 0.4, 1.45);
  return dk.blob();
}

/* ------------------------------ team decks (v3.0 design) ------------------------------ */
function pts(t) { return lines(t).filter(l => !/:\s*$/.test(l)); }
function latestExec(type) { return S.manager.exec.filter(x => x.type === type).sort(byDateDesc())[0] || null; }
function rowsOf(arr, keys) { return (arr || []).filter(r => r[keys[0]]).map(r => keys.map(k => r[k] || '')); }
function wrapMetrics() {
  const w = S.manager.wrapups.filter(x => x.sla != null || x.aging != null || x.reopen != null).sort(byDateDesc('weekOf'));
  return { a: w[0] || null, b: w[1] || null };
}
function prevTxt(cur, prev, unit) { return prev != null && prev !== '' ? 'prev ' + fmtMetric(prev, unit) : 'first reading'; }
const DISC = 0.46;
function disc(dk, s, text, x, y, d) {
  d = d || DISC;
  s.addText(String(text), { shape: dk.shape('ellipse'), x, y, w: d, h: d, fill: { color: BR.blue }, line: { color: 'FFFFFF', width: 1.5 }, fontFace: 'Segoe UI Semibold', fontSize: 13, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 });
}
/* skill heat map: levels 0–3 per engineer, coverage column; first names, initials when the team is large */
function heatmapTable(dk, s, o) {
  o = o || {};
  const eng = activeEngineers();
  const skills = S.settings.skills;
  const big = eng.length > 8;
  if (eng.length > 12) {
    /* long teams: how many people sit at each level, so the slide stays readable at any size */
    const W = o.w || 12.13, nameW = Math.min(3.4, W * 0.4), covW = 0.9, rest = (W - nameW - covW) / 4;
    const rows = skillDist(eng).map(x => [{ text: x.k.name }].concat(x.d.map((v, i) => ({ text: v ? String(v) : '', fill: v ? lvlFill(i) : 'FFFFFF', align: 'center' }))).concat([{ text: String(x.cover) + (x.spof ? ' !' : ''), fill: x.spof ? BR.badBg : BR.goodBg, align: 'center', bold: true }]));
    dk.table(s, ['Skill', 'Level 0', 'Level 1', 'Level 2', 'Level 3', 'Cover'], rows, { x: o.x, y: o.y || 1.85, w: W, colW: [nameW, rest, rest, rest, rest, covW], fs: 12, rowH: o.rowH || 0.31, max: o.max || 15, clip: 40, moreY: 6.62 });
    return;
  }
  const header = ['Skill'].concat(eng.map(e => big ? initials(e.name) : firstName(e.name))).concat(['Cover']);
  const rows = skills.map(k => { const cv = coverage(k.id); return [{ text: k.name }].concat(eng.map(e => { const v = level(e, k.id); return { text: v == null ? '' : String(v), fill: lvlFill(v), align: 'center' }; })).concat([{ text: String(cv.count) + (cv.spof ? ' !' : ''), fill: cv.spof ? BR.badBg : BR.goodBg, align: 'center', bold: true }]); });
  const W = o.w || 12.13, nameW = Math.min(3.1, W * 0.36), covW = 0.75, rest = W - nameW - covW;
  dk.table(s, header, rows, { x: o.x, y: o.y || 1.85, w: W, colW: [nameW].concat(eng.map(() => rest / Math.max(1, eng.length))).concat([covW]), fs: 12, rowH: o.rowH || 0.31, max: o.max || 15, clip: 40, moreY: 6.62 });
}
/* timeline rail: a hairline with a numbered disc over each column; returns the column boxes */
function railCols(dk, s, n, y, gap) {
  gap = gap == null ? 0.3 : gap;
  const w = (12.13 - gap * (n - 1)) / n;
  s.addShape(dk.shape('rect'), { x: 0.6, y: y + DISC / 2 - 0.018, w: 12.13, h: 0.035, fill: { color: BR.line }, line: { color: BR.line, width: 0 } });
  const cols = [];
  for (let i = 0; i < n; i++) { const x = 0.6 + i * (w + gap); disc(dk, s, i + 1, x, y); cols.push({ x, w }); }
  return cols;
}
/* numbered statement cards stacked in a column (summary lines, wins, priorities) */
function stackCards(dk, s, items, x, y, w, hAvail, fs) {
  fs = fs || 15;
  const list = items.slice(0, 5); const n = list.length; const gap = 0.16;
  if (!n) return;
  const h = Math.max(0.82, Math.min(1.42, (hAvail - gap * (n - 1)) / n));
  list.forEach((it, i) => {
    const cy = y + i * (h + gap);
    const o = typeof it === 'object' ? it : { b: it };
    s.addShape(dk.shape('rect'), { x, y: cy, w, h, fill: { color: BR.paper }, line: { color: BR.line, width: 0.75 } });
    disc(dk, s, i + 1, x + 0.2, cy + (h - DISC) / 2);
    const tx0 = x + 0.86, tw = w - 1.06, two = !!o.t && h >= 1.0;
    if (two) {
      s.addText(clip(clean(o.b), 90), { x: tx0, y: cy + 0.12, w: tw, h: h * 0.5 - 0.1, fontFace: 'Segoe UI Semibold', fontSize: fs, color: BR.navy, margin: 0, valign: 'bottom', fit: 'shrink' });
      s.addText(clip(clean(o.t), 110), { x: tx0, y: cy + h * 0.5 + 0.06, w: tw, h: h * 0.5 - 0.18, fontFace: 'Segoe UI', fontSize: 13, color: BR.slate, margin: 0, valign: 'top', fit: 'shrink' });
    } else {
      s.addText(clip(clean(o.b + (o.t ? ' — ' + o.t : '')), 170), { x: tx0, y: cy + 0.08, w: tw, h: h - 0.16, fontFace: o.t ? 'Segoe UI' : 'Segoe UI Semibold', fontSize: fs, color: BR.navy, margin: 0, valign: 'middle', fit: 'shrink' });
    }
  });
}
/* plain cards in a column (initiatives under a timeline heading) */
function colCards(dk, s, items, x, y, w, yMax) {
  let cy = y; let shown = 0;
  for (const it of items) {
    const n = Math.min(3, estLines(it.t, w - 0.44, 15));
    const h = 0.4 + n * 0.27 + (it.s ? 0.34 : 0) + 0.2;
    if (cy + h > yMax) break;
    s.addShape(dk.shape('rect'), { x, y: cy, w, h, fill: { color: BR.paper }, line: { color: BR.line, width: 0.75 } });
    s.addText(clip(clean(it.t), 120), { x: x + 0.22, y: cy + 0.2, w: w - 0.44, h: n * 0.27 + 0.06, fontFace: 'Segoe UI Semibold', fontSize: 15, color: BR.navy, margin: 0, valign: 'top' });
    if (it.s) s.addText(clip(clean(it.s), 60), { x: x + 0.22, y: cy + 0.3 + n * 0.27, w: w - 0.44, h: 0.3, fontFace: 'Segoe UI', fontSize: 13, color: BR.slate, margin: 0, valign: 'middle' });
    cy += h + 0.16; shown++;
  }
  if (shown < items.length) s.addText('+ ' + (items.length - shown) + ' more in the plan', { x, y: Math.min(cy, yMax - 0.05), w, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, italic: true, color: BR.slate, margin: 0 });
}
function lifeItemsBetween(from, to) { return LIFECYCLE.filter(it => it.due > from && it.due <= to).map(it => ({ it, st: lifecycleStatus(it) })); }
/* plain-language reading of the scorecard results for a period */
function scoreInsights(per) {
  const out = []; const watch = {}, off = [];
  let n = 0;
  activeEngineers().forEach(e => scorecardRows(e, per).forEach(r => {
    if (r.x.baseline || !r.status) return; n++;
    if (r.status === 'Watch') watch[r.m.name] = (watch[r.m.name] || 0) + 1;
    if (r.status === 'Off track') off.push(r.m.name + ' — ' + firstName(e.name));
  }));
  if (!n) return ['No scorecard results recorded for ' + per + ' yet.'];
  const d = scoreDistribution(per);
  out.push(per + ': ' + d['On track'] + ' on track, ' + d.Watch + ' to watch, ' + d['Off track'] + ' off track across ' + n + ' results.');
  const w = Object.keys(watch).sort((a, b) => watch[b] - watch[a]).slice(0, 3);
  if (w.length) out.push('Most often to watch: ' + w.map(k => k + ' (' + watch[k] + ')').join(', ') + '.');
  if (off.length) out.push('Off track: ' + off.slice(0, 3).join('; ') + '.');
  const prev = allPeriods().filter(p => p < per).pop();
  if (prev) { const dp = scoreDistribution(prev); const t = dp['On track'] + dp.Watch + dp['Off track']; if (t) out.push(prev + ': ' + dp['On track'] + ' on track, ' + dp.Watch + ' to watch, ' + dp['Off track'] + ' off track.'); }
  return out;
}

async function pptxDay90(rec) {
  rec = rec || newExec('day90');
  const eng = activeEngineers();
  const rday = Math.max(1, (daysBetween(S.settings.day1, rec.date || todayISO()) || 0) + 1);
  const held = eng.reduce((n, e) => n + e.sessions.length, 0);
  const idpN = eng.filter(e => e.idp.finalized).length;
  const sp = spofSkills(); const spB = sp.filter(k => spofPlan(k.id).backup).length;
  const dk = new Deck('Day-90 Executive Review', (S.settings.teamName || '') + ' · Day-90 executive review · ' + CLS_MGR);
  dk.cover({
    kicker: 'Day-90 executive review', title: S.settings.teamName || 'Team', sub: 'Integrate, stabilize and baseline — the first 90 days',
    facts: [{ label: 'Review day', value: 'Day ' + rday }, { label: 'Engineers', value: String(eng.length) }, { label: '1:1s held', value: String(held) }, { label: 'IDPs finalized', value: idpN + ' of ' + eng.length }],
    meta: 'Prepared by ' + (S.settings.managerName || 'the manager') + (rec.audience || S.settings.myManager ? ' for ' + (rec.audience || S.settings.myManager) : '') + ' · ' + fmtDate(rec.date || todayISO()),
    meta2: [S.settings.orgName, S.settings.teamName, CLS_MGR].filter(Boolean).join(' · ')
  });

  /* 1 · summary */
  let s = dk.slide('Executive summary', 'Where the team stands at Day ' + rday);
  dk.cards(s, [
    { value: eng.length, label: 'Engineers', sub: 'discovery ' + eng.filter(e => lastSession(e, 'discovery')).length + ' of ' + eng.length },
    { value: held, label: '1:1s held', sub: 'all 1:1 types' },
    { value: Math.round(matrixFill() * 100) + '%', label: 'Skill matrix rated', sub: S.settings.skills.length + ' skills' },
    { value: sp.length, label: 'SPOF skills', sub: spB + ' with a backup', alert: sp.length > spB },
    { value: idpN + '/' + eng.length, label: 'IDPs finalized', sub: 'target: Day 90', alert: idpN < eng.length }
  ], 1.75);
  const sum = pts(rec.summary);
  dk.label(s, 'Summary', 0.6, 3.45, 7.4);
  if (sum.length) stackCards(dk, s, sum.slice(0, 4), 0.6, 3.82, 7.4, 3.0, 15); else dk.empty(s, { y: 3.85, w: 7.4, emptyText: 'Add a three-line executive summary in the review.' });
  const asks = (rec.asks || []).filter(a => a.ask).map(a => ({ b: a.status || 'Raised', t: a.ask + (a.from ? ' — ' + a.from : '') }));
  dk.panel(s, 'Decisions I need', asks.length ? asks : ['No open asks'], 8.25, 3.45, 4.48, 3.4, BR.orange, 13);

  /* 2 · the 90-day journey */
  s = dk.slide('Days 1–90', 'From diagnose to optimize');
  const cols = railCols(dk, s, 3, 1.72);
  const learned = pts(rec.learned || DRAFT.learned());
  const std = (rec.quickWin ? [{ b: 'Quick win', t: rec.quickWin }] : []).concat(pts(rec.standardized || DRAFT.standardized()));
  const opt = pts(rec.automated);
  [['Days 1–14 · Diagnose', learned.length ? learned : ['Add what you learned in the discovery 1:1s.']], ['Days 15–60 · Standardize', std.length ? std : ['Add the quick win and the standards you introduced.']], ['Days 61–90 · Optimize', opt.length ? opt : ['Add the bottlenecks you automated and the hours saved.']]]
    .forEach((c, i) => dk.panel(s, c[0], c[1], cols[i].x, 2.4, cols[i].w, 4.45, BR.blue, 13));

  /* 3 · skills and SPOF */
  s = dk.slide('Skill matrix', 'Skill coverage and single points of failure', (eng.length > 12 ? 'People at each level per skill' : 'Levels: 0 none · 1 learning · 2 independent · 3 expert') + ' · cover = engineers at level ' + S.settings.spofLevel + '+ · “!” marks a single point of failure');
  heatmapTable(dk, s, { y: 1.9, w: 8.5 });
  dk.cards(s, [{ value: sp.length, label: 'SPOF skills', sub: spB + ' with a named backup', alert: sp.length > spB }], 1.9, 1.45, { x: 9.38, w: 3.35 });
  const plans = sp.map(k => { const p = spofPlan(k.id); const b = engById(p.backup); return { b: k.name, t: (b ? 'backup ' + b.name : 'no backup yet') + ' · ' + (p.status || 'Not started') }; });
  const ph = Math.min(3.3, Math.max(1.5, panelH(plans.length ? plans : ['x'], 3.35, 12)));
  dk.panel(s, 'Backup plans', plans.length ? plans : ['Every skill has backup coverage.'], 9.38, 3.55, 3.35, ph, BR.orange, 12);

  /* 4 · team health */
  const since = addDays(todayISO(), -28); const ws = []; eng.forEach(e => sessionsOf(e, 'weekly').filter(x => x.date >= since).forEach(x => ws.push(x)));
  const cov = eng.filter(e => { const l = lastSession(e, 'weekly'); return l && daysSince(l.date) <= 10; }).length;
  const hiF = ws.filter(x => x.fatigue === 'High').length;
  s = dk.slide('Team health', 'Workload, energy and cadence', 'Weekly 1:1 pulses in the last four weeks · ' + plural(ws.length, 'pulse'));
  dk.label(s, 'Energy reported in weekly 1:1s', 0.6, 1.85, 6.2);
  dk.bar(s, ['Light', 'Balanced', 'Heavy'], [{ name: 'Weekly pulses', values: ['Light', 'Balanced', 'Heavy'].map(k => ws.filter(x => x.energy === k).length) }], { x: 0.6, y: 2.2, w: 6.2, h: 4.65, dir: 'col', colors: ['8FB3D1', BR.good, BR.bad], legend: false, lblFs: 12, catFs: 12, valFs: 12 });
  dk.cards(s, [
    { value: cov + ' of ' + eng.length, label: 'Weekly 1:1 cadence', sub: 'met in the last 10 days', alert: cov < eng.length },
    { value: hiF, label: 'High fatigue reports', sub: 'last four weeks', alert: hiF > 0 }
  ], 1.85, 1.45, { x: 7.1, w: 5.63 });
  const watchList = eng.map(e => { const w = sessionsOf(e, 'weekly').filter(x => x.date >= since); const hv = w.filter(x => x.energy === 'Heavy').length, hf = w.filter(x => x.fatigue === 'High').length; return (hv >= 2 || hf) ? { b: e.name, t: 'Heavy in ' + hv + ' of ' + w.length + ' pulses' + (hf ? ' · high fatigue ' + (hf === 1 ? 'once' : hf + ' times') : '') } : null; }).filter(Boolean);
  const hl = pts(rec.health).concat(watchList);
  dk.panel(s, 'Health & stability', hl.length ? hl : pts(DRAFT.health()), 7.1, 3.53, 5.63, 3.32, BR.blue, 13);

  /* 5 · risks and asks */
  s = dk.slide('Risks & asks', 'Risks, mitigations and decisions needed');
  const rRows = rowsOf(rec.risks, ['risk', 'type', 'impact', 'mitigation']).map(r => [{ text: r[0], bold: true }, r[1], { text: r[2], tone: true, align: 'center' }, r[3]]);
  const aRows = rowsOf(rec.asks, ['ask', 'from', 'status']).map(r => [r[0], r[1], { text: r[2], tone: true, align: 'center' }]);
  const roomy = rRows.length + aRows.length <= 6; const tfs = roomy ? 13 : 12, trh = roomy ? 0.52 : 0.42;
  const rCol = [4.3, 2.0, 1.1, 4.73];
  dk.label(s, 'Risks & escalations', 0.6, 1.85, 6);
  dk.table(s, ['Risk', 'Type', 'Impact', 'Proposed mitigation'], rRows, { y: 2.22, colW: rCol, fs: tfs, rowH: trh, max: 5, emptyText: 'No risks recorded.' });
  const ay = 2.22 + (rRows.length ? dk.tableH(rRows, rCol, tfs, trh, 5, true) : 0.5) + 0.45;
  dk.label(s, 'Decisions & air cover I need from you', 0.6, ay, 8);
  dk.table(s, ['Decision, approval or resource', 'From', 'Status'], aRows, { y: ay + 0.37, colW: [8.3, 2.2, 1.63], fs: tfs, rowH: trh, max: Math.max(1, Math.floor((6.8 - ay - 0.37) / (trh + 0.03)) - 1), emptyText: 'No asks recorded.' });

  /* 6 · next 90 days */
  s = dk.slide('Next 90 days', 'Priorities for the next quarter');
  const nx = pts(rec.next90);
  const q2 = lifeItemsBetween(90, 180).map(x => ({ b: fmtShort(x.st.dueDate), t: tx(x.it.t) + (x.st.done ? ' — done' : '') }));
  dk.label(s, 'My priorities', 0.6, 1.85, 7.4);
  if (nx.length) stackCards(dk, s, nx.slice(0, 5), 0.6, 2.22, 7.4, 4.6, 15); else dk.empty(s, { y: 2.25, w: 7.4, emptyText: 'Add the next-90-day priorities in the review.' });
  dk.panel(s, 'On the 1-year plan', q2.length ? q2 : ['No milestones in the next quarter.'], 8.25, 1.85, 4.48, 5.0, BR.orange, 12);
  return dk.blob();
}

async function pptxQBR(rec) {
  rec = rec || newExec('qbr');
  const eng = activeEngineers();
  const per = rec.period || curPeriod();
  const wm = wrapMetrics(); const a = wm.a, b = wm.b || {};
  const sp = spofSkills();
  const dk = new Deck('Quarterly Business & Talent Review', (S.settings.teamName || '') + ' · QBR ' + per + ' · ' + CLS_MGR);
  dk.cover({
    kicker: 'Quarterly business & talent review', title: S.settings.teamName || 'Team', sub: per + ' · wins, metrics, talent, risks and asks', conf: true,
    facts: [{ label: 'Quarter', value: per }, { label: 'Engineers', value: String(eng.length) }, { label: '7-day SLA', value: a && a.sla != null ? fmtMetric(a.sla, '%') : '—' }, { label: 'SPOF skills', value: String(sp.length) }],
    meta: 'Prepared by ' + (S.settings.managerName || 'the manager') + (S.settings.myManager ? ' for ' + S.settings.myManager : '') + ' · ' + fmtDate(rec.date || todayISO()),
    meta2: [S.settings.orgName, S.settings.teamName, CLS_MGR].filter(Boolean).join(' · ')
  });

  /* 1 · business */
  let s = dk.slide('Business', 'Top wins and metrics', a ? 'Metrics from the weekly wrap-up of ' + fmtDate(a.weekOf) : 'Add SLA, backlog and reopen figures in the weekly wrap-up');
  const wins = (rec.wins || []).filter(w => w.win).map(w => ({ b: w.win, t: w.metric }));
  dk.label(s, 'Top wins this quarter', 0.6, 1.85, 5.6);
  if (wins.length) stackCards(dk, s, wins, 0.6, 2.22, 5.6, 4.6, 15); else dk.empty(s, { y: 2.25, w: 5.6, emptyText: 'Add the top wins in the review.' });
  dk.cards(s, [
    { value: a && a.sla != null ? fmtMetric(a.sla, '%') : '—', label: '7-day SLA', sub: a ? prevTxt(a.sla, b.sla, '%') : 'no data yet' },
    { value: a && a.aging != null ? fmtMetric(a.aging, '#') : '—', label: 'Aging > 5 days', sub: a ? prevTxt(a.aging, b.aging, '#') : 'no data yet' },
    { value: a && a.reopen != null ? fmtMetric(a.reopen, '%') : '—', label: 'Reopen rate', sub: a ? prevTxt(a.reopen, b.reopen, '%') : 'no data yet' }
  ], 1.85, 1.45, { x: 6.55, w: 6.18 });
  const wr = S.manager.wrapups.filter(w => w.sla != null).sort(byDateAsc('weekOf')).slice(-12);
  if (wr.length >= 2) {
    dk.label(s, '7-day SLA attainment (%) · last ' + wr.length + ' weeks', 6.55, 3.55, 6.18);
    dk.bar(s, wr.map(w => fmtShort(w.weekOf)), [{ name: '7-day SLA %', values: wr.map(w => num(w.sla)) }], { type: 'line', x: 6.55, y: 3.9, w: 6.18, h: 2.95, dir: 'col', min: Math.max(0, Math.floor(Math.min.apply(null, wr.map(w => num(w.sla))) / 5) * 5 - 5), max: 100, unit: 5, legend: false, catFs: 12, valFs: 12 });
  } else dk.panel(s, 'SLA / KPI summary', pts(rec.kpis || DRAFT.kpis()), 6.55, 3.55, 6.18, 3.3, BR.blue, 13);

  /* 2 · scorecards */
  const d = scoreDistribution(per); const tot = d['On track'] + d.Watch + d['Off track'];
  const offEng = eng.filter(e => scorecardRows(e, per).some(r => !r.x.baseline && r.status === 'Off track')).length;
  s = dk.slide('Talent', 'Scorecard distribution — ' + per, 'Metric results across the team · baseline month excluded');
  dk.bar(s, ['On track', 'Watch', 'Off track'], [{ name: 'Results', values: [d['On track'], d.Watch, d['Off track']] }], { x: 0.6, y: 1.85, w: 6.2, h: 5.0, dir: 'col', colors: [BR.good, 'E2A13B', BR.bad], legend: false, lblFs: 12, catFs: 12, valFs: 12 });
  dk.cards(s, [
    { value: tot ? Math.round(d['On track'] / tot * 100) + '%' : '—', label: 'Results on track', sub: tot ? d['On track'] + ' of ' + tot + ' results' : 'no results yet' },
    { value: offEng, label: 'With an off-track metric', sub: 'of ' + plural(eng.length, 'engineer'), alert: offEng > 0 }
  ], 1.85, 1.45, { x: 7.1, w: 5.63 });
  const cm = pts(rec.scorecard);
  dk.panel(s, 'Commentary', cm.length ? cm : scoreInsights(per), 7.1, 3.53, 5.63, 3.32, BR.blue, 13);

  /* 3 · SPOF */
  const planned = S.settings.skills.filter(k => coverage(k.id).spof || spofPlan(k.id).backup);
  const spRows = planned.map(k => { const p = spofPlan(k.id); const cv = coverage(k.id); return [{ text: k.name, bold: true }, { text: String(cv.count), align: 'center', fill: cv.spof ? BR.badBg : BR.goodBg }, (engById(p.backup) || {}).name || '—', { text: p.status || 'Not started', tone: true, align: 'center' }, p.drill ? fmtShort(p.drill) : '—']; });
  const drills = planned.filter(k => spofPlan(k.id).status === 'Drill passed').length;
  s = dk.slide('Talent', 'SPOF reduction progress', 'A single point of failure is a skill held by fewer than ' + S.settings.spofMin + ' engineers at level ' + S.settings.spofLevel + '+');
  dk.cards(s, [
    { value: sp.length, label: 'SPOF skills today', sub: S.settings.skills.length + ' skills tracked', alert: sp.length > 0 },
    { value: sp.filter(k => spofPlan(k.id).backup).length + ' of ' + sp.length, label: 'Backups named', sub: 'for SPOF skills' },
    { value: drills, label: 'Live drills passed', sub: 'backup proved in a drill' }
  ], 1.85, 1.45);
  dk.label(s, 'Backup plans', 0.6, 3.55, 7.6);
  dk.table(s, ['Skill', 'Qualified', 'Backup owner', 'Shadowing', 'Last drill'], spRows, { y: 3.92, w: 7.6, colW: [2.75, 0.95, 1.6, 1.3, 1.0], fs: 12, rowH: 0.45, max: 6, emptyText: 'No SPOFs — every skill has backup coverage.' });
  dk.label(s, 'Backup pipeline', 8.55, 3.55, 4.18);
  const stages = OPT.shadow; const bh = 0.5, bg = 0.2;
  stages.forEach((st, i) => {
    const y = 3.92 + i * (bh + bg); const n = planned.filter(k => (spofPlan(k.id).status || 'Not started') === st).length;
    const last = i === stages.length - 1;
    s.addShape(dk.shape('rect'), { x: 8.55, y, w: 4.18, h: bh, fill: { color: last && n ? BR.goodBg : BR.paper }, line: { color: BR.line, width: 0.75 } });
    s.addText(st, { x: 8.75, y, w: 2.9, h: bh, fontFace: 'Segoe UI', fontSize: 13, color: BR.ink, margin: 0, valign: 'middle' });
    s.addText(String(n), { x: 11.75, y, w: 0.8, h: bh, fontFace: 'Segoe UI Semibold', fontSize: 18, color: BR.navy, align: 'right', margin: 0, valign: 'middle' });
    if (!last) s.addShape(dk.shape('downArrow'), { x: 10.49, y: y + bh + 0.03, w: 0.3, h: bg - 0.06, fill: { color: BR.orange }, line: { color: BR.orange, width: 0 } });
  });

  /* 4 · succession (manager-only) */
  s = dk.slide('Talent · manager-only', 'Succession readiness and growth');
  const tshort = id => String(tierName(id) || '').split(' · ')[0];
  const suRank = e => { const p = privOf(e.id); const a = ['Ready now', 'Ready in 1–2 years'].indexOf(p.succReady); const b = OPT.readiness.slice().reverse().indexOf(readinessOf(e)); return (a < 0 ? 9 : a) * 10 + (b < 0 ? 9 : b); };
  const suRows = eng.slice().sort((x, y) => suRank(x) - suRank(y) || x.name.localeCompare(y.name)).map(e => { const p = privOf(e.id); const ip = idpProgress(e); return [{ text: e.name, bold: true }, e.targetTier ? (tshort(e.tier) || '—') + ' → ' + tierName(e.targetTier) : (tierName(e.tier) || '—'), { text: readinessOf(e) || '—', tone: true }, { text: ip == null ? '—' : Math.round(ip) + '%', align: 'center' }, { text: p.succReady || '—', tone: true }, p.succRole || '—']; });
  const suCol = [2.0, 3.35, 1.75, 0.8, 1.95, 2.28];
  dk.table(s, ['Engineer', 'Level → target', 'Promotion', 'IDP', 'Succession', 'Could step into'], suRows, { y: 1.85, colW: suCol, fs: 12, rowH: 0.42, max: 9 });
  const ty = 1.85 + dk.tableH(suRows, suCol, 12, 0.42, 9, true) + 0.3;
  const tl = pts(rec.talent).concat(pts(rec.succession));
  if (tl.length && 6.85 - ty >= 1.2) dk.panel(s, 'Talent highlights', tl, 0.6, ty, 12.13, 6.85 - ty, BR.blue, 12);
  else if (6.85 - ty >= 1.3) {
    const ips = eng.map(e => idpProgress(e)).filter(v => v != null);
    dk.cards(s, [
      { value: eng.filter(e => privOf(e.id).succReady === 'Ready now').length, label: 'Successors ready now' },
      { value: eng.filter(e => /1.2 years/.test(privOf(e.id).succReady || '')).length, label: 'Ready in 1–2 years' },
      { value: eng.filter(e => e.targetTier).length, label: 'Promotion candidates', sub: 'with a target level' },
      { value: ips.length ? Math.round(avg(ips)) + '%' : '—', label: 'Average IDP progress', sub: 'across the team' }
    ], Math.max(ty, 6.85 - 1.45), Math.min(1.45, 6.85 - ty));
  }

  /* 5 · what I need */
  s = dk.slide('Risks & asks', 'Risks, decisions and support I need');
  const rRows = rowsOf(rec.risks, ['risk', 'impact', 'mitigation']).map(r => [{ text: r[0], bold: true }, { text: r[1], tone: true, align: 'center' }, r[2]]);
  const rCol = [5.2, 1.2, 5.73];
  dk.label(s, 'Risks & escalations', 0.6, 1.85, 6);
  dk.table(s, ['Risk', 'Impact', 'Mitigation'], rRows, { y: 2.22, colW: rCol, fs: 13, rowH: 0.5, max: 4, emptyText: 'No risks recorded.' });
  const py = Math.min(4.6, 2.22 + (rRows.length ? dk.tableH(rRows, rCol, 13, 0.5, 4, true) : 0.5) + 0.4);
  const asks = (rec.asks || []).filter(x => x.ask).map(x => ({ b: x.status || 'Raised', t: x.ask + (x.from ? ' — ' + x.from : '') }));
  const sup = pts(rec.support);
  const aL = asks.length ? asks : ['No asks this quarter.'], sL = sup.length ? sup : ['Add how your manager can best support you.'];
  const qh = Math.min(6.85 - py, Math.max(1.9, panelH(aL, 5.9, 14), panelH(sL, 5.9, 14)));
  dk.panel(s, 'Decisions & air cover needed', aL, 0.6, py, 5.9, qh, BR.orange, 14);
  dk.panel(s, 'How you can best support me', sL, 6.83, py, 5.9, qh, BR.blue, 14);
  return dk.blob();
}

async function pptxNextYear(rec) {
  rec = rec || newExec('nextyear');
  const eng = activeEngineers();
  const kp = (rec.kpiRows || []).filter(r => r.kpi);
  const ini = (rec.initiatives || []).filter(r => r.item);
  const sp = spofSkills();
  const dk = new Deck('Next-Year Operating Plan', (S.settings.teamName || '') + ' · Operating plan ' + (rec.year || '') + ' · ' + CLS_MGR);
  dk.cover({
    kicker: 'Next-year operating plan', title: S.settings.teamName || 'Team', sub: (rec.year ? rec.year + ' · ' : '') + 'capacity, skills, KPIs and initiatives',
    facts: [{ label: 'Plan year', value: rec.year || '—' }, { label: 'Engineers today', value: String(eng.length) }, { label: 'Strategic KPIs', value: String(kp.length) }, { label: 'Key initiatives', value: String(ini.length) }],
    meta: 'Prepared by ' + (S.settings.managerName || 'the manager') + (S.settings.myManager ? ' with ' + S.settings.myManager : '') + ' · ' + fmtDate(rec.date || todayISO()),
    meta2: [S.settings.orgName, S.settings.teamName, CLS_MGR].filter(Boolean).join(' · ')
  });

  /* 1 · capacity */
  let s = dk.slide('Capacity', 'Capacity model', 'Engineers by level today');
  const byTier = S.settings.tiers.map(t => eng.filter(e => e.tier === t.id).length);
  dk.bar(s, S.settings.tiers.map(t => t.name), [{ name: 'Engineers', values: byTier }], { x: 0.6, y: 1.85, w: 5.6, h: 5.0, dir: 'col', legend: false, lblFs: 12, catFs: 12, valFs: 12, unit: 1, colors: [BR.blue] });
  const covered = S.settings.skills.filter(k => coverage(k.id).rated && !coverage(k.id).spof).length;
  dk.cards(s, [
    { value: eng.length, label: 'Engineers', sub: 'active today' },
    { value: covered + '/' + S.settings.skills.length, label: 'Skills covered', sub: 'by ' + S.settings.spofMin + '+ engineers' },
    { value: sp.length, label: 'SPOF skills', sub: 'to close', alert: sp.length > 0 }
  ], 1.85, 1.45, { x: 6.55, w: 6.18 });
  dk.panel(s, 'Capacity plan', pts(rec.capacity || DRAFT.capacity()), 6.55, 3.53, 6.18, 3.32, BR.blue, 13);

  /* 2 · skills */
  s = dk.slide('Skills', 'Skill roadmap', 'Engineers at level ' + S.settings.spofLevel + '+ per skill today · orange marks a single point of failure');
  dk.bar(s, S.settings.skills.map(k => k.name), [{ name: 'Engineers at level ' + S.settings.spofLevel + '+', values: S.settings.skills.map(k => coverage(k.id).count) }], { x: 0.6, y: 1.85, w: 7.3, h: 5.0, legend: false, catFs: 12, lblFs: 12, valFs: 12, unit: 1, colors: S.settings.skills.map(k => coverage(k.id).spof ? BR.orange : BR.blue) });
  const road = pts(rec.skills || DRAFT.skillroad());
  dk.panel(s, 'Roadmap', road.length ? road : ['Add the skills to grow next year.'], 8.2, 1.85, 4.53, 5.0, BR.orange, 13);

  /* 3 · KPIs: baseline → target rows */
  s = dk.slide('KPIs', 'Strategic KPIs', kp.length ? plural(kp.length, 'KPI') + ' agreed for ' + (rec.year || 'next year') : '');
  if (kp.length) {
    const hd = { fontFace: 'Segoe UI Semibold', fontSize: 12, color: BR.slate, margin: 0, valign: 'middle' };
    s.addText('Strategic KPI', Object.assign({ x: 0.6, y: 1.8, w: 5.0, h: 0.32 }, hd));
    s.addText('Baseline', Object.assign({ x: 5.85, y: 1.8, w: 1.95, h: 0.32, align: 'center' }, hd));
    s.addText('Target', Object.assign({ x: 8.65, y: 1.8, w: 1.95, h: 0.32, align: 'center' }, hd));
    s.addText('Owner', Object.assign({ x: 10.85, y: 1.8, w: 1.88, h: 0.32 }, hd));
    const rh = Math.min(0.8, 4.6 / Math.min(6, kp.length));
    kp.slice(0, 6).forEach((r, i) => {
      const y = 2.22 + i * rh, bh = Math.min(0.56, rh - 0.14), by = y + (rh - bh) / 2;
      s.addShape(dk.shape('rect'), { x: 0.6, y: y + rh - 0.02, w: 12.13, h: 0.012, fill: { color: BR.line }, line: { color: BR.line, width: 0 } });
      s.addText(clip(clean(r.kpi), 70), { x: 0.6, y: by, w: 5.05, h: bh, fontFace: 'Segoe UI', fontSize: fitFs(r.kpi, 5.05 * 2, 15, 13), color: BR.ink, margin: 0, valign: 'middle', fit: 'shrink' });
      s.addText(clean(r.baseline || '—'), { x: 5.85, y: by, w: 1.95, h: bh, fontFace: 'Segoe UI', fontSize: 15, color: BR.ink, align: 'center', valign: 'middle', fill: { color: BR.paper }, line: { color: BR.line, width: 0.75 }, margin: 0 });
      s.addShape(dk.shape('rightArrow'), { x: 8.0, y: by + bh / 2 - 0.13, w: 0.45, h: 0.26, fill: { color: BR.orange }, line: { color: BR.orange, width: 0 } });
      s.addText(clean(r.target || '—'), { x: 8.65, y: by, w: 1.95, h: bh, fontFace: 'Segoe UI Semibold', fontSize: 15, color: 'FFFFFF', align: 'center', valign: 'middle', fill: { color: BR.blue }, line: { color: BR.blue, width: 0 }, margin: 0 });
      s.addText(clip(clean(r.owner || '—'), 28), { x: 10.85, y: by, w: 1.88, h: bh, fontFace: 'Segoe UI', fontSize: 13, color: BR.slate, margin: 0, valign: 'middle', fit: 'shrink' });
    });
    if (kp.length > 6) s.addText('+ ' + (kp.length - 6) + ' more in the plan', { x: 0.6, y: 6.6, w: 6, h: 0.3, fontFace: 'Segoe UI', fontSize: 12, italic: true, color: BR.slate, margin: 0 });
  } else dk.empty(s, { emptyText: 'Add strategic KPIs in the plan.' });

  /* 4 · initiatives on a timeline */
  s = dk.slide('Initiatives', 'Key initiatives', ini.length ? plural(ini.length, 'initiative') + ' across the year' : '');
  const groups = []; ini.forEach(r => { const k = String(r.when || '').trim(); let g = groups.find(x => x.k === k); if (!g) { g = { k, items: [] }; groups.push(g); } g.items.push(r); });
  if (ini.length && groups.length <= 4 && groups.every(g => g.k)) {
    const cols = railCols(dk, s, groups.length, 1.85);
    groups.forEach((g, i) => {
      s.addText(clean(g.k), { x: cols[i].x, y: 2.45, w: cols[i].w, h: 0.4, fontFace: 'Segoe UI Semibold', fontSize: 18, color: BR.navy, margin: 0, valign: 'middle' });
      colCards(dk, s, g.items.map(r => ({ t: r.item, s: r.owner })), cols[i].x, 3.0, cols[i].w, 6.85);
    });
  } else dk.table(s, ['Initiative', 'When', 'Owner'], rowsOf(ini, ['item', 'when', 'owner']).map(r => [{ text: r[0], bold: true }, r[1], r[2]]), { colW: [8.1, 1.8, 2.23], fs: 13, rowH: 0.48, emptyText: 'Add key initiatives in the plan.' });

  /* 5 · people and risks */
  s = dk.slide('People & risks', 'Hiring, backfill and risks');
  const hire = pts(rec.hiring);
  const hh = Math.min(2.6, Math.max(1.5, panelH(hire.length ? hire : ['x'], 12.13, 14)));
  dk.panel(s, 'Hiring & backfill', hire.length ? hire : ['No hiring or backfill needs recorded.'], 0.6, 1.85, 12.13, hh, BR.blue, 14);
  const rr = rowsOf(rec.risks, ['risk', 'type', 'impact', 'mitigation']).map(r => [{ text: r[0], bold: true }, r[1], { text: r[2], tone: true, align: 'center' }, r[3]]);
  const ry = 1.85 + hh + 0.35;
  dk.label(s, 'Risks & mitigations', 0.6, ry, 6);
  dk.table(s, ['Risk', 'Type', 'Impact', 'Mitigation'], rr, { y: ry + 0.37, colW: [4.3, 2.0, 1.1, 4.73], fs: 13, rowH: 0.5, max: Math.max(1, Math.floor((6.85 - ry - 0.37) / 0.55) - 1), emptyText: 'No risks recorded.' });
  return dk.blob();
}

/* =============================== orchestration =============================== */
const DOC_BUILDERS = { notes: [docNotes, '1-1 Notes'], idp: [docIDP, 'Development Plan (IDP)'], evidence: [docEvidence, 'Promotion Evidence'], f360: [doc360, '360 Feedback Summary'], review: [docReview, 'Review Packet'] };
/* File order everywhere: Excel, then PowerPoint, then Word */
async function engFiles(e, which) {
  const out = []; const dir = engDir(e); const n = safeName(e.name);
  if (!which || which === 'xlsx') out.push({ path: dir + n + ' - 360 Record.xlsx', blob: await xlsxEngineer(e) });
  if (!which || which === 'pptx') out.push({ path: dir + n + ' - Talent Review.pptx', blob: await pptxEngineer(e) });
  if (!which || which === 'docx') for (const k of Object.keys(DOC_BUILDERS)) out.push({ path: dir + n + ' - ' + DOC_BUILDERS[k][1] + '.docx', blob: await DOC_BUILDERS[k][0](e) });
  return out;
}
async function teamFiles() {
  const t = safeName(S.settings.teamName || 'Team');
  const out = [{ path: DIR_TEAM + t + ' - Team Workbook.xlsx', blob: await xlsxTeam() }];
  out.push({ path: DIR_TEAM + 'Quarterly Business & Talent Review.pptx', blob: await pptxQBR(latestExec('qbr')) });
  out.push({ path: DIR_TEAM + 'Day-90 Executive Review.pptx', blob: await pptxDay90(latestExec('day90')) });
  if (latestExec('nextyear')) out.push({ path: DIR_TEAM + 'Next-Year Operating Plan.pptx', blob: await pptxNextYear(latestExec('nextyear')) });
  out.push({ path: DIR_TEAM + 'Team Insights Report.pptx', blob: await pptxInsights() });
  out.push({ path: DIR_TEAM + 'Team Insights Report.docx', blob: await docInsights() });
  out.push({ path: DIR_TEAM + 'Manager README.docx', blob: await docReadme() });
  out.push({ path: DIR_TEAM + 'Upward 1-1 Log.docx', blob: await docUpward() });
  out.push({ path: DIR_TEAM + 'Weekly Wrap-up Log.docx', blob: await docWrapups() });
  out.push({ path: DIR_TEAM + 'Executive Reviews.docx', blob: await docExec(S.manager.exec) });
  out.push({ path: DIR_TEAM + 'My 360 Summary.docx', blob: await docMy360() });
  return out;
}
async function confFiles() {
  return [{ path: DIR_CONF + 'Private Manager Tracker.xlsx', blob: await xlsxConfidential() }, { path: DIR_CONF + 'Private Manager Notes.docx', blob: await docConfidential() }];
}
async function buildFile(what, d) {
  d = d || {};
  const e = d.eid ? engById(d.eid) : null;
  switch (what) {
    case 'eng-xlsx': return engFiles(e, 'xlsx');
    case 'eng-pptx': return engFiles(e, 'pptx');
    case 'eng-docx': { const b = DOC_BUILDERS[d.doc] || DOC_BUILDERS.notes; return [{ path: engDir(e) + safeName(e.name) + ' - ' + b[1] + '.docx', blob: await b[0](e) }]; }
    case 'eng-all': return engFiles(e);
    case 'team-xlsx': return [{ path: DIR_TEAM + safeName(S.settings.teamName || 'Team') + ' - Team Workbook.xlsx', blob: await xlsxTeam() }];
    case 'team-qbr': return [{ path: DIR_TEAM + 'Quarterly Business & Talent Review.pptx', blob: await pptxQBR(latestExec('qbr')) }];
    case 'team-day90': return [{ path: DIR_TEAM + 'Day-90 Executive Review.pptx', blob: await pptxDay90(latestExec('day90')) }];
    case 'team-nextyear': { const r = latestExec('nextyear'); if (!r) { toast('Add a next-year operating plan in Executive reviews first.', 'info'); return null; } return [{ path: DIR_TEAM + 'Next-Year Operating Plan.pptx', blob: await pptxNextYear(r) }]; }
    case 'team-insights': return [{ path: DIR_TEAM + 'Team Insights Report.pptx', blob: await pptxInsights() }];
    case 'team-insights-doc': return [{ path: DIR_TEAM + 'Team Insights Report.docx', blob: await docInsights() }];
    case 'team-readme': return [{ path: DIR_TEAM + 'Manager README.docx', blob: await docReadme() }];
    case 'team-upward': return [{ path: DIR_TEAM + 'Upward 1-1 Log.docx', blob: await docUpward() }];
    case 'team-wrapups': return [{ path: DIR_TEAM + 'Weekly Wrap-up Log.docx', blob: await docWrapups() }];
    case 'team-execdocs': return [{ path: DIR_TEAM + 'Executive Reviews.docx', blob: await docExec(S.manager.exec) }];
    case 'team-my360': return [{ path: DIR_TEAM + 'My 360 Summary.docx', blob: await docMy360() }];
    case 'exec-pptx': { const r = S.manager.exec.find(x => x.id === d.id); if (!r) return []; const T = EXEC_TYPES[r.type]; const fn = r.type === 'qbr' ? pptxQBR : r.type === 'nextyear' ? pptxNextYear : pptxDay90; return [{ path: DIR_TEAM + safeName(T.label + ' ' + (r.period || r.year || fmtDate(r.date))) + '.pptx', blob: await fn(r) }]; }
    case 'exec-docx': { const r = S.manager.exec.find(x => x.id === d.id); if (!r) return []; return [{ path: DIR_TEAM + safeName(EXEC_TYPES[r.type].label + ' ' + (r.period || r.year || fmtDate(r.date))) + '.docx', blob: await docExec([r]) }]; }
    case 'conf-xlsx': return [{ path: DIR_CONF + 'Private Manager Tracker.xlsx', blob: await xlsxConfidential() }];
    case 'conf-docx': return [{ path: DIR_CONF + 'Private Manager Notes.docx', blob: await docConfidential() }];
    case 'shared': case 'all': {
      let out = [];
      for (const x of S.engineers) { setProgress('Building files for ' + x.name + '…'); out = out.concat(await engFiles(x)); }
      setProgress('Building team files…'); out = out.concat(await teamFiles());
      if (what === 'all') { setProgress('Building confidential files…'); out = out.concat(await confFiles()); }
      return out;
    }
    default: return [];
  }
}
function setProgress(msg) { const el = $('#progress'); if (el) { el.querySelector('span').textContent = tx(msg); el.hidden = false; } }
function hideProgress() { const el = $('#progress'); if (el) el.hidden = true; }
function baseName(p) { return String(p).split('/').pop(); }
function dirOf(p) { const a = String(p).split('/'); a.pop(); return a.join('/'); }
function zipNameFor(what, d) {
  const day = todayISO();
  if (what === 'eng-all') { const e = engById((d || {}).eid); return safeName((e ? e.name : 'Engineer') + ' - all files ' + day) + '.zip'; }
  if (what === 'all') return 'Manager360 - all files ' + day + '.zip';
  if (what === 'shared') return 'Manager360 - shareable files ' + day + '.zip';
  return 'Manager360 export ' + day + '.zip';
}
/* Build the files, then save them into the connected folder or hand them to the browser as a download.
   Every result is listed in "Your files", where it can be downloaded again or saved with "Save as". */
async function runExport(what, d) {
  if (UI.exporting) { toast('An export is already running — one moment.', 'info'); return; }
  UI.exporting = true;
  const useFolder = Store.dir ? await ensureFolderPermission() : false;
  setProgress('Generating files…');
  try {
    const files = await buildFile(what, d || {});
    if (!files || !files.length) { if (files) toast('Nothing to export yet.', 'bad'); return; }
    if (useFolder) {
      let i = 0;
      for (const f of files) { i++; setProgress('Saving ' + i + ' of ' + files.length + '…'); await fsWrite(Store.dir, f.path, f.blob); }
      if (files.length === 1) {
        registerFile({ name: baseName(files[0].path), blob: files[0].blob, where: 'folder', path: [Store.dirName, dirOf(files[0].path)].filter(Boolean).join('/') });
        toast('Saved “' + baseName(files[0].path) + '” in ' + [Store.dirName, dirOf(files[0].path)].filter(Boolean).join('/') + '.', 'ok', { action: { label: 'Your files', act: 'files-open' } });
      } else {
        registerFile({ name: files.length + ' files', where: 'folder', path: Store.dirName, count: files.length, kind: 'folder' });
        toast('Saved ' + files.length + ' files in ' + Store.dirName + '.', 'ok', { action: { label: 'Your files', act: 'files-open' } });
      }
    } else {
      let name, blob;
      if (files.length === 1) { name = baseName(files[0].path); blob = files[0].blob; }
      else {
        setProgress('Packing ' + files.length + ' files…');
        const z = new JSZip();
        files.forEach(f => z.file(f.path, f.blob));
        blob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
        name = zipNameFor(what, d);
      }
      deliverDownload(blob, name, 'Downloading “' + name + '”' + (files.length > 1 ? ' (' + files.length + ' files in one .zip)' : '') + '.', files.length > 1 ? files.length : 0);
    }
  } catch (err) {
    console.error(err);
    toast('Export failed: ' + (err && err.message ? err.message : err), 'bad');
  } finally {
    UI.exporting = false;
    hideProgress();
  }
}
