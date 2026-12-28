/* =====================================================================
   v4.1 Brand & templates tab (inside the Leadership view): upload the
   company's PowerPoint / Word / Excel template or logo, check the colours,
   fonts and logo it gave, and choose whether files are built on the
   template's own slide design and Word styles
   ===================================================================== */
const BRAND_FONTS = ['Segoe UI', 'Segoe UI Semibold', 'Aptos', 'Aptos Display', 'Calibri', 'Calibri Light', 'Arial', 'Helvetica Neue', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Open Sans', 'Roboto', 'Lato', 'Montserrat', 'Source Sans Pro', 'Poppins', 'Inter', 'Georgia', 'Cambria'];
function brandColorIn(path, v, label, def) {
  const id = 'f' + (++FID);
  return '<div class="bk-col"><label for="' + id + '">' + esc(label) + '</label><input id="' + id + '" type="color" data-path="' + esc(path) + '" data-rerender="1" value="' + esc(brandHex(v, def).toLowerCase()) + '"><code>' + esc(brandHex(v, def)) + '</code></div>';
}
function brandPreviewHTML() {
  const b = S.brand; const P = brandPalette(b); const tplP = b.usePptx && b.src && b.src.pptx, tplD = b.useDocx && b.src && b.src.docx;
  const fH = "font-family:'" + esc(P.head) + "','Segoe UI',sans-serif", fB = "font-family:'" + esc(P.body) + "','Segoe UI',sans-serif";
  const logo = P.logo ? '<img src="' + esc(P.logo) + '" alt="">' : '';
  const cover = '<figure class="bp-fig"><div class="bp-slide bp-cover" style="background:#' + P.primary + ';' + fB + '">' + (logo ? '<span class="bp-chip">' + logo + '</span>' : '') +
    '<span class="bp-bar" style="background:#' + P.a2 + '"></span><span class="bp-k" style="color:#' + P.soft1 + '">LEADERSHIP UPDATE · C-SUITE</span><span class="bp-h" style="' + fH + '">' + esc(ldDefaultTitle()) + '</span><span class="bp-s" style="color:#' + P.soft2 + '">' + esc(ldPeriod()) + '</span></div><figcaption>PowerPoint · cover</figcaption></figure>';
  const body = '<figure class="bp-fig"><div class="bp-slide" style="' + fB + '"><span class="bp-top" style="background:#' + P.primary + '"></span>' + (logo ? '<span class="bp-lg">' + logo + '</span>' : '') +
    '<span class="bp-k2" style="color:#' + P.a1 + '">KPIS · ' + esc(ldPeriod()) + '</span><span class="bp-h2" style="color:#' + P.primary + ';' + fH + '">4 of 5 KPIs at or better than target</span>' +
    '<span class="bp-tiles">' + ['good', 'good', 'watch', 'good'].map((t, i) => '<i style="border-top-color:' + (t === 'good' ? '#107C10' : '#D47C10') + '"><b style="color:#' + P.primary + '">' + ['92%', '4.3', '7.1%', '18'][i] + '</b></i>').join('') + '</span>' +
    '<span class="bp-th" style="background:#' + P.a1 + '"></span><span class="bp-tr"></span><span class="bp-tr"></span>' +
    '<span class="bp-ft">' + esc([P.footer, S.settings.orgName || P.name].filter(Boolean).join(' · ') || 'Footer') + '</span></div><figcaption>PowerPoint · content slide</figcaption></figure>';
  const page = '<figure class="bp-fig"><div class="bp-page" style="' + fB + '"><span class="bp-ph">' + (logo ? '<span class="bp-lg2">' + logo + '</span>' : '<span></span>') + '<span>' + esc(S.settings.teamName || 'Team') + '</span></span>' +
    '<span class="bp-ptitle" style="color:#' + P.primary + ';' + fH + '">Executive brief</span><span class="bp-line" style="background:#' + P.a2 + '"></span>' +
    '<span class="bp-call" style="border-left-color:#' + P.primary + ';background:#' + mixHex(P.a1, 'FFFFFF', 0.9) + '">Bottom line: …</span><span class="bp-h1" style="color:#' + P.primary + ';' + fH + '">Key messages</span><span class="bp-txt"></span><span class="bp-txt short"></span>' +
    '<span class="bp-th" style="background:#' + P.a1 + '"></span><span class="bp-tr"></span></div><figcaption>Word · executive brief</figcaption></figure>';
  return '<div class="bp-wrap">' + cover + body + page + '</div>' +
    ((tplP || tplD) ? '<p class="muted small">' + icon('info') + (tplP ? 'Decks are built on your PowerPoint template’s own master, layouts and footer. ' : '') + (tplD ? 'Word files use your Word template’s styles, header and footer. ' : '') + 'The previews show the colours and fonts.</p>' : '');
}
LD_VIEW.brand = function () {
  const b = S.brand; const src = b.src || {};
  const row = (k, label) => src[k] ? '<li class="tp-row">' + (k === 'logo' ? '<span class="ft ft-logo" aria-hidden="true">' + icon('star') + '</span>' : ftIcon(k)) +
    '<div class="tp-t"><b>' + esc(src[k].name) + '</b><span>' + esc([label, fmtSize(src[k].size), src[k].detail, 'added ' + fmtDate(src[k].date), src[k].local === false ? 'only its colours, fonts and logo are kept' : (k !== 'logo' ? 'kept on this PC' : '')].filter(Boolean).join(' · ')) + '</span></div>' +
    '<button type="button" class="icon-btn del" data-act="brand-del" data-kind="' + k + '" aria-label="Remove ' + esc(src[k].name) + '" title="Remove">' + icon('trash') + '</button></li>' : '';
  const list = row('pptx', 'PowerPoint template') + row('docx', 'Word template') + row('xlsx', 'Excel template') + row('logo', 'Logo');
  const fontIn = (k, l) => { const id = 'f' + (++FID); return '<div class="field"><label class="lbl" for="' + id + '">' + esc(l) + '</label><input id="' + id + '" type="text" list="m360-fonts" data-path="brand/' + k + '" data-rerender="1" value="' + esc(b[k] || '') + '" placeholder="Segoe UI"></div>'; };
  const chk = (k, l, dis, help) => '<label class="check' + (dis ? ' dis' : '') + '"><input type="checkbox" data-type="bool" data-path="brand/' + k + '" data-rerender="1"' + (b[k] && !dis ? ' checked' : '') + (dis ? ' disabled' : '') + '><span>' + esc(l) + (help ? '<small class="muted"> — ' + esc(help) + '</small>' : '') + '</span></label>';
  const acc = (b.accents || []).concat(['', '', '', '', '', '']).slice(0, 6);
  return '<section class="card"><header class="sec-head"><h3>' + icon('spark') + 'Company brand & templates</h3><span class="muted small">' + (b.on ? 'Brand on — used in every file you export' : 'Brand off — files use the standard Manager 360 look') + '</span></header>' +
    '<p class="sec-help">Upload your company’s <b>PowerPoint</b> (.pptx, .potx), <b>Word</b> (.docx, .dotx) or <b>Excel</b> (.xlsx, .xltx) template, or just a <b>logo</b> picture. The workbench reads its colours, fonts, logo and footer and puts them on every Excel, PowerPoint and Word file it builds — the leadership pack and every other export. Template files stay in this browser on this PC; the colours, fonts and logo travel with your records and backups.</p>' +
    '<div class="drop"><label class="btn primary file-btn">' + icon('upload') + 'Upload a template or logo<input type="file" multiple accept=".pptx,.potx,.docx,.dotx,.xlsx,.xltx,.png,.jpg,.jpeg,.gif,.webp,.svg" data-act-change="brand-upload" hidden></label>' +
    '<span class="muted small">You can add one of each. A new PowerPoint replaces the old one.</span></div>' +
    (list ? '<ul class="tp-list">' + list + '</ul>' : '<p class="muted small">No template uploaded yet.</p>') + '</section>' +
    '<section class="card form-sec"><header class="sec-head"><h3>Your brand kit</h3>' + ((src.pptx || src.docx || src.xlsx) ? '<button type="button" class="btn small" data-act="brand-reread">' + icon('reset') + 'Take colours and fonts from the template again</button>' : '') + '</header>' +
    '<div class="bk-opts">' + chk('on', 'Use my brand in every file I export') +
    chk('usePptx', 'Build PowerPoint files on my template’s slide design', !src.pptx, src.pptx ? 'its master, layouts, background, logo and footer; content is fitted into the template’s content area' : 'upload a PowerPoint template first') +
    chk('useDocx', 'Build Word files on my template’s styles, header and footer', !src.docx, src.docx ? 'headings use the template’s styles; tables fit its margins' : 'upload a Word template first') + '</div>' +
    '<div class="fgrid three">' + renderField({ k: 'name', l: 'Company or brand name', t: 'text', ph: 'e.g. Contoso' }, 'brand', b) + renderField({ k: 'footer', l: 'Footer or classification line', t: 'text', ph: 'e.g. Contoso — Internal' }, 'brand', b) + '<div class="field"></div></div>' +
    '<div class="field full ld-sp"><span class="lbl">Colours</span><div class="bk-colors">' + brandColorIn('brand/primary', b.primary, 'Primary (titles, cover)', '#0F2A44') + brandColorIn('brand/accent1', b.accent1, 'Accent (headers)', '#1B4F72') + brandColorIn('brand/accent2', b.accent2, 'Highlight', '#E8833A') +
    '<span class="bk-sep" aria-hidden="true"></span>' + acc.map((c, i) => brandColorIn('brand/accents/' + i, c, 'Chart ' + (i + 1), ['#0F6CBD', '#CA5010', '#2AA0A4', '#8764B8', '#C239B3', '#498205'][i])).join('') + '</div>' +
    '<p class="muted small">Dark colours are deepened automatically where white text sits on them, so every file stays readable. Green, amber and red keep their meaning (on track, watch, off track).</p></div>' +
    '<div class="fgrid ld-sp">' + fontIn('head', 'Heading font') + fontIn('body', 'Body font') + '</div>' +
    '<datalist id="m360-fonts">' + BRAND_FONTS.map(f => '<option value="' + esc(f) + '">').join('') + '</datalist>' +
    '<div class="field full ld-sp"><span class="lbl">Logo</span><div class="bk-logo">' + (b.logo ? '<img src="' + esc(b.logo) + '" alt="Your logo"><button type="button" class="btn small ghost" data-act="brand-del" data-kind="logo">' + icon('trash') + 'Remove logo</button>' : '<span class="muted small">No logo yet — upload a PNG or JPG, or a template that has one on its master or header.</span>') + '</div></div></section>' +
    '<section class="card"><header class="sec-head"><h3>Preview</h3><span class="muted small">how your files will look</span></header>' + brandPreviewHTML() +
    '<div class="btn-row"><button type="button" class="btn" data-act="ld-build" data-ft="xlsx">' + ftIcon('xlsx') + 'Try the Excel scorecard</button><button type="button" class="btn" data-act="ld-build" data-ft="pptx">' + ftIcon('pptx') + 'Try the deck</button><button type="button" class="btn" data-act="ld-build" data-ft="docx">' + ftIcon('docx') + 'Try the Word brief</button></div></section>';
};
/* the brand line on Save & export, so it is clear which look the files get */
{
  const _ve = VIEWS.exports;
  VIEWS.exports = function () { const out = _ve(); try { out.html = out.html.replace('<section class="card gen-all">', '<section class="card ld-brandcard">' + icon('spark') + '<b>Look of your files</b> ' + ldBrandLine() + '</section><section class="card gen-all">'); } catch (e) { /* page still draws */ } return out; };
}
