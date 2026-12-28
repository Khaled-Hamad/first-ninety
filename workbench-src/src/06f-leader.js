/* =====================================================================
   v4.1 Leadership view and brand — actions
   ===================================================================== */
Object.assign(ACTIONS, {
  'ld-tab': (b, d) => { UI.route = { view: 'leader', tab: d.tab }; render(); },
  'ld-go': (b, d) => go('leader', { tab: d.tab }),
  'ld-okr-add': () => {
    const r = ldRange();
    const o = { id: uid('o'), title: '', pillar: '', owner: S.settings.managerName || '', start: r.start, due: r.end, conf: 'Medium', status: '', krs: [{ id: uid('r'), kr: '', base: null, cur: null, target: null, unit: '', due: r.end, kpi: '' }] };
    LD().okrs.push(o); UI.focusPath = 'manager/leader/okrs/#' + o.id + '/title'; touch(); render();
  },
  'ld-okr-del': async (b, d) => {
    if (!await confirmDanger('Delete this objective?', 'Its key results go with it. This cannot be undone.')) return;
    if (removeById('manager/leader/okrs', d.id)) { touch(); render(); toast('Objective deleted.'); }
  },
  'ld-snap': () => { const n = ldSnapshot(); touch(); render(); toast(n ? 'Recorded ' + plural(n, 'KPI value') + ' for ' + ldPeriod() + '.' : 'No KPI has a value to record yet.', n ? 'ok' : 'info'); },
  'ld-sug': (b, d) => {
    const list = (UI.ldSug || {})[d.kind] || []; const pick = d.i === 'all' ? list : [list[Number(d.i)]].filter(Boolean);
    if (!pick.length) return;
    const L = LD();
    pick.forEach(x => {
      if (d.kind === 'wins') L.wins.push({ id: uid('r'), date: x.date || todayISO(), title: x.title, impact: x.impact || '', pillar: '', who: x.who || '', inc: 'Yes' });
      else if (d.kind === 'risks') L.risks.push({ id: uid('r'), risk: x.risk, area: x.area || 'Delivery', impact: x.impact || 'Medium', like: x.like || 'Medium', mitigation: x.mitigation || '', owner: S.settings.managerName || '', status: 'Open' });
      else if (d.kind === 'asks') L.asks.push({ id: uid('r'), ask: x.ask, from: x.from || '', why: '', by: '', status: 'Raised' });
    });
    touch(); render(); toast('Added ' + plural(pick.length, d.kind === 'wins' ? 'achievement' : d.kind === 'risks' ? 'risk' : 'ask') + '.');
  },
  'ld-deliv-presets': () => {
    const L = LD(); let n = 0;
    LD_DELIV_PRESETS.forEach(p => { if (L.deliverables.some(x => String(x.name || '').trim().toLowerCase() === p.name.toLowerCase())) return; L.deliverables.push({ id: uid('r'), name: p.name, aud: p.aud, cadence: p.cadence, due: p.due(), format: p.format, owner: S.settings.managerName || '', status: 'Not started', last: '', notes: '' }); n++; });
    touch(); render(); toast(n ? 'Added ' + plural(n, 'deliverable') + ' — check the dates and remove what does not apply.' : 'The standard set is already in your list.', n ? 'ok' : 'info');
  },
  'ld-deliv-done': (b, d) => {
    const dl = LD().deliverables.find(x => x.id === d.id); if (!dl) return;
    ldRoll(dl); touch(); render();
    toast(dl.cadence === 'One-off' ? '“' + dl.name + '” marked submitted.' : '“' + dl.name + '” marked submitted — next due ' + fmtDate(dl.due) + '.');
  },
  'ld-sec': (b, d) => {
    const P = LD().pack; let cur = ldPackSections();
    if (cur.indexOf(d.sec) >= 0) { if (cur.length === 1) { toast('Keep at least one section.', 'info'); return; } cur = cur.filter(x => x !== d.sec); } else cur.push(d.sec);
    P.sections = cur; touch(); render();
  },
  'ld-draft': async () => {
    const sm = LD().summary;
    if ((String(sm.messages || '').trim() || String(sm.bluf || '').trim()) && await choose('Replace your summary?', '<p>The bottom line and key messages will be redrafted from your records.</p>', [{ id: 'yes', label: 'Replace', primary: true }, { id: 'no', label: 'Cancel' }]) !== 'yes') return;
    sm.bluf = ldAutoBluf(); sm.messages = ldAutoMessages().join('\n'); touch(); render(); toast('Drafted from your records — edit freely.');
  },
  'ld-build': (b, d) => runExport(d.ft === 'all' ? 'lead-all' : 'lead-' + d.ft, d.dl ? { dl: d.dl } : {}),
  'brand-del': async (b, d) => {
    const B = S.brand; const k = d.kind;
    if (k === 'logo') { B.logo = ''; B.logoW = 0; B.logoH = 0; B.logoSrc = ''; delete B.src.logo; touch(); render(); toast('Logo removed.'); return; }
    if (!await confirmDanger('Remove this template?', 'Files will no longer use its slide design or styles. The colours and fonts it gave stay until you change them.', 'Remove')) return;
    await tplDel(k); delete B.src[k];
    if (B.logoSrc === k) { B.logo = ''; B.logoW = 0; B.logoH = 0; B.logoSrc = ''; }
    touch(); render(); toast(TPL_KINDS[k] + ' template removed.');
  },
  'brand-reread': async () => {
    const B = S.brand;
    for (const k of ['pptx', 'docx', 'xlsx']) {
      if (!B.src[k]) continue;
      const rec = await tplGet(k); if (!rec) continue;
      try {
        const info = await brandRead(rec.data); const col = brandFromTheme(info.theme);
        Object.assign(B, { primary: col.primary, accent1: col.accent1, accent2: col.accent2, accents: col.accents });
        if (brandFontOk(info.theme.head)) B.head = info.theme.head; if (brandFontOk(info.theme.body)) B.body = info.theme.body;
        touch(); render(); toast('Colours and fonts taken from your ' + TPL_KINDS[k] + ' template again.'); return;
      } catch (e) { /* try the next one */ }
    }
    toast('The template file is not on this PC any more — upload it again.', 'info');
  }
});
CHANGE_ACTS['ld-aud'] = el => { const P = LD().pack; P.aud = el.value; P.sections = (LD_AUD_SECTIONS[el.value] || LD_AUD_SECTIONS.csuite).slice(); touch(); render(); };
CHANGE_ACTS['ld-live-add'] = el => {
  const def = ldLiveDef(el.value); el.value = ''; if (!def) return;
  LD().kpis.push({ id: uid('k'), name: def.l, cat: def.cat, pillar: '', unit: def.unit, better: def.better, target: null, cur: null, prev: null, src: def.id, owner: S.settings.managerName || '', hist: [] });
  touch(); render(); toast('Added “' + def.l + '” — give it a target.');
};
CHANGE_ACTS['brand-upload'] = async el => {
  const files = Array.from(el.files || []); el.value = '';
  for (const f of files) {
    try { const msg = await brandImport(f); toast(msg, 'ok'); }
    catch (e) { toast('Could not read “' + f.name + '”: ' + (e && e.message ? e.message : e), 'bad'); }
  }
  touch(); render();
};
