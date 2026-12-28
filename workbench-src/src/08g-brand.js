/* =====================================================================
   v4.1 Company brand. Reads the colours, fonts, logo and footer from an
   uploaded PowerPoint, Word or Excel template (or a logo picture), puts
   them on every Excel, PowerPoint and Word file the workbench builds, and
   can build decks on the template's own slide design and Word files on the
   template's own styles, header and footer.
   Templates stay in this browser (IndexedDB); the colours, fonts and logo
   travel with the records.
   ===================================================================== */
const TPL = { mem: {} };
const TPL_KINDS = { pptx: 'PowerPoint', docx: 'Word', xlsx: 'Excel' };
async function tplGet(kind) {
  if (TPL.mem[kind]) return TPL.mem[kind];
  if (Store.backend === 'idb') { try { const v = await IDB.get('tpl.' + kind); if (v) TPL.mem[kind] = v; return v || null; } catch (e) { return null; } }
  return null;
}
async function tplSet(kind, rec) { TPL.mem[kind] = rec; if (Store.backend === 'idb') { try { await IDB.set('tpl.' + kind, rec); return true; } catch (e) { return false; } } return false; }
async function tplDel(kind) { delete TPL.mem[kind]; if (Store.backend === 'idb') { try { await IDB.del('tpl.' + kind); } catch (e) { /* ignore */ } } }

/* ------------------------------ colour helpers ------------------------------ */
function hx(v) { const h = String(v || '').replace('#', '').trim().toUpperCase(); return /^[0-9A-F]{6}$/.test(h) ? h : ''; }
function rgbOf(h) { h = hx(h) || '000000'; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function hexOf(rgb) { return rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
function lumOf(h) { return rgbOf(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0); }
function contrastOf(a, b) { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function mixHex(a, b, t) { const A = rgbOf(a), B = rgbOf(b); return hexOf(A.map((v, i) => v + (B[i] - v) * t)); }
function darkTo(h, min) { h = hx(h); if (!h) return ''; let c = h, i = 0; while (contrastOf(c, 'FFFFFF') < min && i++ < 40) c = mixHex(c, '000000', 0.06); return c; }
function satOf(h) { const [r, g, b] = rgbOf(h).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; }
function nearHex(a, b) { const A = rgbOf(a), B = rgbOf(b); return Math.sqrt(A.reduce((t, v, i) => t + Math.pow(v - B[i], 2), 0)) < 60; }

/* ------------------------------ package helpers ------------------------------ */
function xmlUnesc(s) { return String(s).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }
function relsPath(part) { const i = part.lastIndexOf('/'); return part.slice(0, i + 1) + '_rels/' + part.slice(i + 1) + '.rels'; }
function partJoin(base, target) {
  if (/^\//.test(target)) return target.slice(1);
  const out = base.split('/'); out.pop();
  target.split('/').forEach(seg => { if (seg === '..') out.pop(); else if (seg && seg !== '.') out.push(seg); });
  return out.join('/');
}
function partRel(from, to) {
  const a = from.split('/'); a.pop(); const b = to.split('/');
  let i = 0; while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++;
  return '../'.repeat(a.length - i) + b.slice(i).join('/');
}
function attrOf(s, k) { const r = new RegExp('\\b' + k + '="([^"]*)"').exec(s); return r ? xmlUnesc(r[1]) : ''; }
async function zText(z, p) { const f = z.file(p); return f ? f.async('string') : null; }
async function readRels(z, part) {
  const x = await zText(z, relsPath(part)); if (!x) return [];
  const out = [];
  x.replace(/<Relationship\b([^>]*?)\/?>/g, (m, a) => { const ext = attrOf(a, 'TargetMode') === 'External'; const t = attrOf(a, 'Target'); out.push({ id: attrOf(a, 'Id'), type: attrOf(a, 'Type'), target: ext ? t : partJoin(part, t), ext }); return m; });
  return out;
}
function relsXML(list, part) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    list.map(r => '<Relationship Id="' + r.id + '" Type="' + r.type + '" Target="' + xmlEsc(r.ext ? r.target : partRel(part, r.target)) + '"' + (r.ext ? ' TargetMode="External"' : '') + '/>').join('') + '</Relationships>';
}
const relType = (r, end) => String(r.type).slice(-end.length - 1) === '/' + end;
function ctAddOverride(ct, part, type) { return ct.indexOf('PartName="/' + part + '"') >= 0 ? ct : ct.replace('</Types>', '<Override PartName="/' + part + '" ContentType="' + type + '"/></Types>'); }
function ctAddDefault(ct, ext, type) { return new RegExp('<Default\\b[^>]*Extension="' + ext + '"', 'i').test(ct) ? ct : ct.replace('</Types>', '<Default Extension="' + ext + '" ContentType="' + type + '"/></Types>'); }
function ctTypeOf(ct, part) {
  const o = new RegExp('<Override\\b[^>]*PartName="/' + part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*>', 'i').exec(ct);
  if (o) return attrOf(o[0], 'ContentType');
  const ext = part.split('.').pop(); const d = new RegExp('<Default\\b[^>]*Extension="' + ext + '"[^>]*>', 'i').exec(ct);
  return d ? attrOf(d[0], 'ContentType') : '';
}
function ctDefaultsOf(ct) { const out = {}; ct.replace(/<Default\b[^>]*>/g, m => { out[attrOf(m, 'Extension').toLowerCase()] = attrOf(m, 'ContentType'); return m; }); return out; }
/* drop every part no relationship reaches any more (the template's own slides and what only they used) */
async function pkgGC(z) {
  const keep = new Set(['[Content_Types].xml', '_rels/.rels']); const seen = new Set(); const queue = [''];
  while (queue.length) {
    const p = queue.shift(); if (seen.has(p)) continue; seen.add(p);
    if (p) keep.add(p);
    const rp = relsPath(p); if (z.file(rp)) keep.add(rp);
    for (const r of await readRels(z, p)) if (!r.ext && z.file(r.target) && !seen.has(r.target)) queue.push(r.target);
  }
  let ct = await zText(z, '[Content_Types].xml');
  Object.keys(z.files).forEach(n => {
    if (z.files[n].dir || keep.has(n)) return;
    z.remove(n);
    ct = ct.replace(new RegExp('<Override\\b[^>]*PartName="/' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*/>', 'i'), '');
  });
  z.file('[Content_Types].xml', ct);
}

/* ------------------------------ reading a template ------------------------------ */
function themeRead(x) {
  const out = { colors: {}, head: '', body: '' };
  if (!x) return out;
  const cs = /<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/.exec(x);
  if (cs) ['dk1', 'lt1', 'dk2', 'lt2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'].forEach(k => {
    const m = new RegExp('<a:' + k + '>([\\s\\S]*?)</a:' + k + '>').exec(cs[0]); if (!m) return;
    const s = /<a:srgbClr\b[^>]*val="([0-9A-Fa-f]{6})"/.exec(m[1]); const y = /<a:sysClr\b([^>]*)>|<a:sysClr\b([^>]*)\/>/.exec(m[1]);
    out.colors[k] = s ? s[1].toUpperCase() : y ? (attrOf(y[0], 'lastClr') || (attrOf(y[0], 'val') === 'window' ? 'FFFFFF' : '000000')).toUpperCase() : '';
  });
  const maj = /<a:majorFont>[\s\S]*?<a:latin\b[^>]*typeface="([^"]*)"/.exec(x), min = /<a:minorFont>[\s\S]*?<a:latin\b[^>]*typeface="([^"]*)"/.exec(x);
  out.head = maj ? xmlUnesc(maj[1]) : ''; out.body = min ? xmlUnesc(min[1]) : '';
  return out;
}
const IMG_MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', webp: 'image/webp' };
function phList(x) {
  const out = [];
  String(x || '').replace(/<p:sp\b[^>]*>[\s\S]*?<\/p:sp>/g, sp => {
    const ph = /<p:ph\b([^>]*?)\/?>/.exec(sp); if (!ph) return sp;
    const off = /<a:off\b[^>]*x="(-?\d+)"[^>]*y="(-?\d+)"/.exec(sp), ext = /<a:ext\b[^>]*cx="(\d+)"[^>]*cy="(\d+)"/.exec(sp);
    const txt = (sp.match(/<a:t>([^<]*)<\/a:t>/g) || []).map(t => xmlUnesc(t.replace(/<\/?a:t>/g, ''))).join(' ').trim();
    const fs = /<a:lvl1pPr\b[^>]*>[\s\S]*?<a:defRPr\b[^>]*\bsz="(\d+)"/.exec(sp);
    out.push({ type: attrOf(ph[1], 'type') || 'body', idx: attrOf(ph[1], 'idx'), sz: attrOf(ph[1], 'sz'), x: off ? +off[1] : null, y: off ? +off[2] : null, w: ext ? +ext[1] : null, h: ext ? +ext[2] : null, txt, fs: fs ? +fs[1] : null });
    return sp;
  });
  return out;
}
/* the picture most likely to be the logo: on the master (or the title layout), small, not a full-slide background */
async function pptxLogoOf(z, parts, slideW) {
  for (const part of parts) {
    const x = await zText(z, part); if (!x) continue;
    const rels = await readRels(z, part); const found = [];
    x.replace(/<p:pic\b[\s\S]*?<\/p:pic>/g, pic => {
      const rid = /r:embed="([^"]+)"/.exec(pic); const ext = /<a:ext\b[^>]*cx="(\d+)"[^>]*cy="(\d+)"/.exec(pic);
      if (!rid || !ext) return pic;
      const rel = rels.find(r => r.id === rid[1]); if (!rel || rel.ext) return pic;
      const w = +ext[1] / slideW; const e2 = rel.target.split('.').pop().toLowerCase();
      if (w > 0.02 && w < 0.42 && IMG_MIME[e2] && e2 !== 'svg') found.push({ path: rel.target, mime: IMG_MIME[e2], w: +ext[1], h: +ext[2] });
      return pic;
    });
    if (found.length) { found.sort((a, b) => b.w * b.h - a.w * a.h); return found[0]; }
  }
  return null;
}
async function brandRead(buf) {
  const z = await JSZip.loadAsync(buf);
  const kind = z.file('ppt/presentation.xml') ? 'pptx' : z.file('word/document.xml') ? 'docx' : z.file('xl/workbook.xml') ? 'xlsx' : '';
  if (!kind) throw new Error('This file is not a PowerPoint, Word or Excel file.');
  const info = { kind, theme: null, logo: null, footer: '', company: '', detail: '' };
  const app = await zText(z, 'docProps/app.xml'); const co = app && /<Company>([^<]*)<\/Company>/.exec(app); if (co) info.company = xmlUnesc(co[1]).trim();
  if (kind === 'pptx') {
    const pres = await zText(z, 'ppt/presentation.xml');
    const sz = /<p:sldSz\b[^>]*>/.exec(pres); const cx = sz ? +attrOf(sz[0], 'cx') : 12192000, cy = sz ? +attrOf(sz[0], 'cy') : 6858000;
    const pr = await readRels(z, 'ppt/presentation.xml'); const mr = pr.find(r => relType(r, 'slideMaster'));
    const master = mr ? mr.target : 'ppt/slideMasters/slideMaster1.xml';
    const mrels = await readRels(z, master); const th = mrels.find(r => relType(r, 'theme'));
    info.theme = themeRead(await zText(z, th ? th.target : 'ppt/theme/theme1.xml'));
    const lays = mrels.filter(r => relType(r, 'slideLayout')).map(r => r.target);
    let titleL = null; for (const l of lays) { const lx = await zText(z, l); if (lx && /<p:sldLayout\b[^>]*\btype="title"/.test(lx)) { titleL = l; break; } }
    info.logo = await pptxLogoOf(z, [master].concat(titleL ? [titleL] : []), cx);
    const fp = phList(await zText(z, master)).find(p => p.type === 'ftr'); if (fp && fp.txt && fp.txt.length < 90) info.footer = fp.txt;
    const r = cx / cy; info.wide = Math.abs(r - 16 / 9) < 0.03;
    info.detail = (info.wide ? '16:9' : Math.abs(r - 4 / 3) < 0.03 ? '4:3' : (cx / 914400).toFixed(1) + ' × ' + (cy / 914400).toFixed(1) + ' in') + ' · ' + plural(lays.length, 'layout');
  } else if (kind === 'docx') {
    info.theme = themeRead(await zText(z, 'word/theme/theme1.xml'));
    const dr = await readRels(z, 'word/document.xml');
    for (const h of dr.filter(r => relType(r, 'header'))) {
      const hr = (await readRels(z, h.target)).filter(r => relType(r, 'image') && !r.ext);
      const img = hr.find(r => IMG_MIME[r.target.split('.').pop().toLowerCase()] && !/svg$/i.test(r.target));
      if (img) { info.logo = { path: img.target, mime: IMG_MIME[img.target.split('.').pop().toLowerCase()] }; break; }
    }
    for (const f of dr.filter(r => relType(r, 'footer'))) {
      const fx = await zText(z, f.target); if (!fx) continue;
      const t = fx.replace(/<w:instrText[\s\S]*?<\/w:instrText>/g, '').replace(/<w:fldSimple[\s\S]*?<\/w:fldSimple>/g, '').match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g);
      const s = (t || []).map(v => xmlUnesc(v.replace(/<[^>]+>/g, ''))).join('').replace(/\s+/g, ' ').trim();
      if (s && s.length < 90 && !/^page\b/i.test(s)) { info.footer = s; break; }
    }
    const doc = await zText(z, 'word/document.xml'); const pg = doc && /<w:pgSz\b[^>]*>/.exec(doc);
    info.detail = pg ? (Math.abs(+attrOf(pg[0], 'w:w') - 11906) < 40 ? 'A4' : Math.abs(+attrOf(pg[0], 'w:w') - 12240) < 40 ? 'Letter' : 'custom page') + (/w:orient="landscape"/.test(pg[0]) ? ' landscape' : '') : '';
    info.detail += (info.logo ? ' · logo in the header' : '');
  } else {
    info.theme = themeRead(await zText(z, 'xl/theme/theme1.xml'));
    info.detail = 'colours and fonts';
  }
  if (info.logo && info.logo.path) { const f = z.file(info.logo.path); info.logo.data = f ? await f.async('uint8array') : null; if (!info.logo.data) info.logo = null; }
  return info;
}
/* theme colours → the three brand roles: a dark primary (titles, cover), an accent for headers and a highlight */
function brandFromTheme(th) {
  const c = (th && th.colors) || {};
  const acc = ['accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'].map(k => hx(c[k])).filter(Boolean);
  let primary = hx(c.dk2);
  if (!primary || contrastOf(primary, 'FFFFFF') < 4.5 || (satOf(primary) < 0.12 && acc.some(a => satOf(a) > 0.35 && contrastOf(a, 'FFFFFF') >= 3))) {
    const dark = acc.filter(a => satOf(a) > 0.2).sort((a, b) => lumOf(a) - lumOf(b))[0];
    primary = dark || hx(c.dk2) || hx(c.dk1) || '0F2A44';
  }
  primary = darkTo(primary, 7.5);
  const pool = acc.filter(a => !nearHex(a, primary));
  const a1 = darkTo(pool[0] || acc[0] || primary, 4.6);
  const a2 = pool.find(a => !nearHex(a, a1)) || acc[1] || a1;
  return { primary, accent1: a1, accent2: hx(a2), accents: acc.slice(0, 6) };
}
function brandFontOk(f) { f = String(f || '').trim(); return f && !/^\+/.test(f) ? f : ''; }
/* normalise any logo picture to a PNG data URL (max 800 px wide) so it fits Word, PowerPoint and the preview */
async function logoToPng(bytes, mime) {
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('The logo picture could not be read.')); img.src = url; });
    let w = img.naturalWidth || img.width || 400, h = img.naturalHeight || img.height || 120;
    if (!w || !h) { w = 400; h = 120; }
    const k = Math.min(1, 800 / w, 400 / h); const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    c.getContext('2d').drawImage(img, 0, 0, W, H);
    return { url: c.toDataURL('image/png'), w: W, h: H };
  } finally { URL.revokeObjectURL(url); }
}
/* one uploaded file: a template (kept on this PC) or a logo picture */
async function brandImport(file) {
  const b = S.brand; const name = file.name || 'template'; const ext = (name.split('.').pop() || '').toLowerCase();
  if (IMG_MIME[ext]) {
    const p = await logoToPng(new Uint8Array(await file.arrayBuffer()), IMG_MIME[ext]);
    Object.assign(b, { logo: p.url, logoW: p.w, logoH: p.h, logoSrc: 'upload', on: true });
    b.src.logo = { name, size: file.size, date: todayISO() };
    return 'Logo added: ' + name + '.';
  }
  if (['pptx', 'potx', 'docx', 'dotx', 'xlsx', 'xltx'].indexOf(ext) < 0) throw new Error('Choose a PowerPoint (.pptx, .potx), Word (.docx, .dotx) or Excel (.xlsx, .xltx) template, or a logo picture.');
  const buf = await file.arrayBuffer();
  const info = await brandRead(buf);
  const kind = info.kind;
  const stored = await tplSet(kind, { name, size: file.size, date: todayISO(), data: buf });
  b.src[kind] = { name, size: file.size, date: todayISO(), detail: info.detail || '', local: stored, wide: info.wide };
  const col = brandFromTheme(info.theme);
  if (info.theme && Object.keys(info.theme.colors || {}).length) Object.assign(b, { primary: col.primary, accent1: col.accent1, accent2: col.accent2, accents: col.accents });
  if (brandFontOk(info.theme && info.theme.head)) b.head = info.theme.head;
  if (brandFontOk(info.theme && info.theme.body)) b.body = info.theme.body;
  if (info.logo && info.logo.data && (!b.logo || b.logoSrc !== 'upload')) { try { const p = await logoToPng(info.logo.data, info.logo.mime); Object.assign(b, { logo: p.url, logoW: p.w, logoH: p.h, logoSrc: kind }); } catch (e) { /* no logo */ } }
  if (info.footer && !b.footer) b.footer = info.footer;
  if (info.company && !b.name) b.name = info.company;
  b.on = true;
  return TPL_KINDS[kind] + ' template read: ' + [b.head ? 'fonts ' + b.head + (b.body && b.body !== b.head ? ' / ' + b.body : '') : '', 'colours', info.logo ? 'logo' : ''].filter(Boolean).join(', ') + '.' + (stored ? '' : ' (This browser could not keep the template file itself, so only its colours, fonts and logo are used.)');
}

/* ------------------------------ applying the brand while files are built ------------------------------ */
let BRAND_ACT = null;
function b64Bytes(dataUrl) { const b = atob(String(dataUrl).split(',')[1] || ''); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function brandPalette(b) {
  const primary = darkTo(hx(b.primary) || '0F2A44', 7);
  const a1 = darkTo(hx(b.accent1) || '1B4F72', 4.6);
  const a2 = hx(b.accent2) || 'E8833A';
  const acc = (b.accents || []).map(hx).filter(Boolean);
  const series = [a1, a2].concat(acc.filter(a => !nearHex(a, a1) && !nearHex(a, a2))).concat(['2AA0A4', '8764B8', '498205', 'C239B3']).slice(0, 6);
  const body = brandFontOk(b.body) || 'Segoe UI'; let head = brandFontOk(b.head) || body;
  const light = /\b(light|thin)\b/i.test(head); if (light) head = body;
  const headBold = !/\b(semibold|bold|black|heavy|medium|demi)\b/i.test(head);
  return { primary, a1, a2, series, soft1: mixHex(primary, 'FFFFFF', 0.78), soft2: mixHex(primary, 'FFFFFF', 0.86), body, head, headBold, logo: b.logo || '', logoBytes: b.logo ? b64Bytes(b.logo) : null, logoR: b.logoW && b.logoH ? b.logoW / b.logoH : 3, footer: String(b.footer || '').trim(), name: String(b.name || '').trim() };
}
function brandBegin(opts) {
  const b = S && S.brand; if (!b || !b.on) return null;
  const P = brandPalette(b);
  P.tplPptx = !!(b.usePptx && b.src && b.src.pptx && TPL.mem.pptx);
  P.tplDocx = !!(b.useDocx && b.src && b.src.docx && TPL.mem.docx);
  const saved = { BR: Object.assign({}, BR), PALs: PAL_FILE.s.slice(), PALfont: PAL_FILE.font, XC: Object.assign({}, XC), XCS: XC_SERIES.slice(), PT: Object.assign({}, PT) };
  BR.navy = P.primary; BR.blue = P.a1; BR.orange = P.a2; BR.infoBg = mixHex(P.a1, 'FFFFFF', 0.9);
  PAL_FILE.s = P.series.map(c => '#' + c); PAL_FILE.font = "'" + P.body + "', 'Segoe UI', Arial, sans-serif";
  ['blue', 'orange', 'teal', 'purple', 'pink', 'green'].forEach((k, i) => { XC[k] = P.series[i]; });
  XC_SERIES.splice(0, 6, ...P.series);
  PT.blue = P.series[0]; PT.orange = P.series[1]; PT.teal = P.series[2]; PT.purple = P.series[3];
  BRAND_ACT = P;
  return saved;
}
function brandEnd(saved) {
  BRAND_ACT = null; if (!saved) return;
  Object.assign(BR, saved.BR); PAL_FILE.s = saved.PALs; PAL_FILE.font = saved.PALfont; Object.assign(XC, saved.XC);
  XC_SERIES.splice(0, XC_SERIES.length, ...saved.XCS); Object.assign(PT, saved.PT);
}
/* fonts and the fixed colours written straight into the packages */
function brandXml(s, P, kind) {
  const map = { '0F2A44': P.primary, '1B4F72': P.a1, 'E8833A': P.a2, 'C9D8E6': P.soft1, 'D6E2EC': P.soft2, '0F6CBD': P.series[0] };
  s = s.replace(/"(FF)?(0F2A44|1B4F72|E8833A|C9D8E6|D6E2EC|0F6CBD)"/gi, (m, ff, h) => '"' + (ff || '') + map[h.toUpperCase()] + '"');
  if (s.indexOf('Segoe UI') < 0) return s;
  if (P.headBold) {
    if (kind === 'pptx') s = s.replace(/<a:(rPr|defRPr|endParaRPr)\b[^>]*?(?:\/>|>[\s\S]*?<\/a:\1>)/g, m => (m.indexOf('"Segoe UI Semibold"') >= 0 && !/^<a:\w+\b[^>]*\sb="/.test(m)) ? m.replace(/^<a:(\w+)/, '<a:$1 b="1"') : m);
    else if (kind === 'docx') s = s.replace(/<w:rPr>([\s\S]*?)<\/w:rPr>/g, (m, inner) => inner.indexOf('"Segoe UI Semibold"') >= 0 && !/<w:b\/>|<w:b\s/.test(inner) ? '<w:rPr>' + inner.replace(/(<w:rFonts\b[^>]*\/>)/, '$1<w:b/>') + '</w:rPr>' : m);
  }
  const q = v => '"' + xmlEsc(v) + '"';
  return s.split('"Segoe UI Semibold"').join(q(P.head)).split('"Segoe UI"').join(q(P.body));
}
/* headings take their font from the heading style (the text inside them used to force the body font) */
function docxTidyHeadings(x) {
  return x.replace(/<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*?<w:pStyle w:val="(?:Title|Heading[1-6])"\/>[\s\S]*?<\/w:p>/g, p => p.replace(/<w:rFonts\b[^>]*\/>/g, ''));
}
async function brandPkg(blob, kind, P) {
  const z = await JSZip.loadAsync(blob);
  for (const n of Object.keys(z.files)) {
    if (z.files[n].dir || !/\.(xml|rels)$/i.test(n) || /\.rels$/i.test(n)) continue;
    let s = await z.file(n).async('string'); const o = s;
    if (P) s = brandXml(s, P, kind);
    if (kind === 'docx' && /^word\/document\.xml$/.test(n)) s = docxTidyHeadings(s);
    if (s !== o) z.file(n, s);
  }
  let out = z;
  if (P && kind === 'pptx' && P.tplPptx) { try { out = await pptxOnTemplate(z, TPL.mem.pptx); } catch (e) { console.warn('Template slide design skipped', e); P.tplFail = (P.tplFail || []).concat('PowerPoint'); out = z; } }
  if (P && kind === 'docx' && P.tplDocx) { try { out = await docxOnTemplate(z, TPL.mem.docx); } catch (e) { console.warn('Template styles skipped', e); P.tplFail = (P.tplFail || []).concat('Word'); out = z; } }
  const mime = kind === 'pptx' ? MIME_PPTX : kind === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  return out.generateAsync({ type: 'blob', mimeType: mime, compression: 'DEFLATE' });
}
{
  const _bfB = buildFile;
  buildFile = async function (what, d) {
    const b = S.brand || {};
    if (b.on && b.usePptx && b.src && b.src.pptx && !TPL.mem.pptx) await tplGet('pptx');
    if (b.on && b.useDocx && b.src && b.src.docx && !TPL.mem.docx) await tplGet('docx');
    const saved = brandBegin();
    const P = BRAND_ACT;
    try {
      const files = await _bfB(what, d);
      if (!files) return files;
      for (const f of files) {
        const kind = extOf(f.path);
        if (kind === 'docx' || (P && (kind === 'pptx' || kind === 'xlsx'))) f.blob = await brandPkg(f.blob, kind, P);
      }
      if (P && P.tplFail && P.tplFail.length) toast('Your ' + Array.from(new Set(P.tplFail)).join(' and ') + ' template could not be used for one file; it kept your brand colours, fonts and logo instead.', 'info');
      return files;
    } finally { brandEnd(saved); }
  };
}

/* ------------------------------ PowerPoint: build on the template's slide design ------------------------------ */
const EMU = 914400;
const NS_P = 'http://schemas.openxmlformats.org/presentationml/2006/main', NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
function kid(el, ns, local) { if (!el) return null; for (const c of Array.from(el.children)) if (c.localName === local && (!ns || c.namespaceURI === ns)) return c; return null; }
async function tplGeometry(tz) {
  const pres = await zText(tz, 'ppt/presentation.xml');
  const sz = /<p:sldSz\b[^>]*>/.exec(pres); const cx = sz ? +attrOf(sz[0], 'cx') : 12192000, cy = sz ? +attrOf(sz[0], 'cy') : 6858000;
  const pr = await readRels(tz, 'ppt/presentation.xml'); const mr = pr.find(r => relType(r, 'slideMaster'));
  if (!mr) throw new Error('The template has no slide master.');
  const mx = await zText(tz, mr.target); const mph = phList(mx);
  const lays = [];
  for (const r of (await readRels(tz, mr.target)).filter(r => relType(r, 'slideLayout'))) {
    const x = await zText(tz, r.target); if (!x) continue;
    const t = /<p:sldLayout\b[^>]*>/.exec(x); const nm = /<p:cSld\b[^>]*name="([^"]*)"/.exec(x);
    lays.push({ path: r.target, type: t ? attrOf(t[0], 'type') : '', name: nm ? xmlUnesc(nm[1]) : '', phs: phList(x) });
  }
  const byType = t => lays.find(l => l.type === t);
  const cover = byType('title') || lays.find(l => /title slide/i.test(l.name)) || null;
  const body = byType('titleOnly') || lays.find(l => /title only/i.test(l.name)) || byType('obj') || byType('tx') || lays.find(l => l.phs.some(p => p.type === 'title')) || lays[0];
  const rectOf = (phs, types) => { for (const t of types) { const p = (phs || []).find(x => x.type === t && x.w > 0 && x.h > 0); if (p) return p; } return null; };
  const styleSz = (tag, def) => { const m = new RegExp('<p:' + tag + '>[\\s\\S]*?<a:lvl1pPr\\b[^>]*>[\\s\\S]*?<a:defRPr\\b[^>]*\\bsz="(\\d+)"').exec(mx); return m ? +m[1] : def; };
  const titleSz = styleSz('titleStyle', 4400), bodySz = styleSz('bodyStyle', 3200);
  const title = rectOf(body.phs, ['title']) || rectOf(mph, ['title']) || { x: 0.6 * EMU * cx / 12192000, y: 0.35 * EMU, w: cx - 1.2 * EMU * cx / 12192000, h: 0.9 * EMU };
  const obj = byType('obj') || lays.find(l => /title and content/i.test(l.name));
  const cr = obj ? (obj.phs.find(p => (p.type === 'body' || p.type === 'obj') && p.idx === '1' && p.w > 0 && p.h > 0) || null) : null;
  const mbody = rectOf(mph, ['body']);
  const foot = (body.phs.concat(mph)).filter(p => ['ftr', 'sldNum', 'dt'].indexOf(p.type) >= 0 && p.y != null && p.y > cy * 0.7).map(p => p.y);
  let L, R, T0, T1;
  if (cr && cr.y > title.y) { L = cr.x; R = cr.x + cr.w; T0 = Math.max(cr.y, title.y + title.h + 0.04 * EMU); T1 = cr.y + cr.h; }
  else if (mbody && mbody.y > title.y) { L = mbody.x; R = mbody.x + mbody.w; T0 = Math.max(mbody.y, title.y + title.h + 0.04 * EMU); T1 = mbody.y + mbody.h; }
  else { L = title.x; R = cx - title.x; T0 = title.y + title.h + 0.1 * EMU; T1 = (foot.length ? Math.min.apply(null, foot) : cy - 0.45 * EMU) - 0.06 * EMU; }
  if (foot.length) T1 = Math.min(T1, Math.min.apply(null, foot) - 0.04 * EMU);
  if (R - L < cx * 0.5) { L = Math.min(L, 0.5 * EMU); R = Math.max(R, cx - 0.5 * EMU); }
  if (T1 - T0 < cy * 0.45) { T0 = Math.min(T0, cy * 0.22); T1 = Math.max(T1, cy * 0.9); }
  const phOf = (l, types) => { if (!l) return null; for (const t of types) { const p = l.phs.find(x => x.type === t); if (p) return p; } return null; };
  const coverTitle = phOf(cover, ['ctrTitle', 'title']), coverSub = phOf(cover, ['subTitle']) || (cover ? cover.phs.find(p => p.type === 'body' && p.idx === '1') : null);
  const ttlBody = (body.phs || []).find(p => p.type === 'title');
  const fit = (ph, rect, sz) => ({ rect: ph && ph.w > 0 && ph.h > 0 ? ph : rect, sz: (ph && ph.fs) || sz });
  return { cx, cy, L, R, T0, T1, pres, presRels: pr, master: mr.target, lays, cover, body, coverTitle, coverSub,
    fitTitle: fit(ttlBody, title, titleSz), fitCTitle: fit(coverTitle, rectOf(mph, ['title']) || title, titleSz), fitCSub: fit(coverSub, mbody || title, (coverSub && coverSub.fs) || Math.min(bodySz, 2800)),
    sldNum: phOf(body, ['sldNum']), ftr: phOf(body, ['ftr']) };
}
function stripToPh(doc, sp, ph) {
  const nvSpPr = kid(sp, NS_P, 'nvSpPr'); const nvPr = kid(nvSpPr, NS_P, 'nvPr'); const cNvSpPr = kid(nvSpPr, NS_P, 'cNvSpPr');
  while (nvPr.firstChild) nvPr.removeChild(nvPr.firstChild);
  const e = doc.createElementNS(NS_P, 'p:ph');
  if (ph.type && ph.type !== 'body') e.setAttribute('type', ph.type);
  if (ph.idx) e.setAttribute('idx', ph.idx);
  if (ph.sz) e.setAttribute('sz', ph.sz);
  nvPr.appendChild(e);
  if (cNvSpPr) { while (cNvSpPr.firstChild) cNvSpPr.removeChild(cNvSpPr.firstChild); Array.from(cNvSpPr.attributes).forEach(a => cNvSpPr.removeAttribute(a.name)); const lk = doc.createElementNS(NS_A, 'a:spLocks'); lk.setAttribute('noGrp', '1'); cNvSpPr.appendChild(lk); }
  const spPr = kid(sp, NS_P, 'spPr'); if (spPr) { while (spPr.firstChild) spPr.removeChild(spPr.firstChild); Array.from(spPr.attributes).forEach(a => spPr.removeAttribute(a.name)); }
  const tb = kid(sp, NS_P, 'txBody'); if (!tb) return;
  const bp = kid(tb, NS_A, 'bodyPr'); if (bp) { Array.from(bp.attributes).forEach(a => bp.removeAttribute(a.name)); while (bp.firstChild) bp.removeChild(bp.firstChild); }
  Array.from(tb.getElementsByTagNameNS(NS_A, 'pPr')).forEach(p => p.parentNode.removeChild(p));
  ['rPr', 'endParaRPr'].forEach(t => Array.from(tb.getElementsByTagNameNS(NS_A, t)).forEach(r => { Array.from(r.attributes).forEach(a => { if (a.name !== 'lang') r.removeAttribute(a.name); }); while (r.firstChild) r.removeChild(r.firstChild); }));
}
/* a long title in a template placeholder: step the size down until the words fit the box */
function fitPh(sp, F) {
  if (!F || !F.rect || !(F.rect.w > 0) || !(F.rect.h > 0)) return;
  const tb = kid(sp, NS_P, 'txBody'); if (!tb) return;
  const paras = Array.from(tb.getElementsByTagNameNS(NS_A, 'p')).map(p => Array.from(p.getElementsByTagNameNS(NS_A, 't')).map(t => t.textContent).join(''));
  const wIn = F.rect.w / EMU - 0.2, hIn = F.rect.h / EMU - 0.1; const base = F.sz || 3200;
  let sz = base;
  const need = s => paras.reduce((n, t) => n + Math.max(1, Math.ceil(t.length / Math.max(8, wIn * 72 / (s / 100 * 0.52)))), 0) * (s / 100) * 1.18 / 72;
  while (sz > 1200 && need(sz) > hIn) sz -= 200;
  if (sz >= base) return;
  ['rPr', 'endParaRPr'].forEach(t => Array.from(tb.getElementsByTagNameNS(NS_A, t)).forEach(r => r.setAttribute('sz', sz)));
}
function slideFit(xml, cover, G, footText) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) return xml;
  const tree = doc.getElementsByTagNameNS(NS_P, 'spTree')[0]; if (!tree) return xml;
  const kids = Array.from(tree.children).filter(e => ['sp', 'pic', 'graphicFrame', 'grpSp', 'cxnSp'].indexOf(e.localName) >= 0);
  const nameOf = e => { const c = e.getElementsByTagNameNS(NS_P, 'cNvPr')[0]; return c ? c.getAttribute('name') : ''; };
  const find = n => kids.find(e => nameOf(e) === n);
  const skip = new Set();
  if (cover) {
    const t = find('M360_CTITLE'), s = find('M360_CSUB');
    if (t && G.coverTitle) { stripToPh(doc, t, G.coverTitle); fitPh(t, G.fitCTitle); skip.add(t); }
    else if (t && !G.cover) { stripToPh(doc, t, { type: 'title' }); fitPh(t, G.fitTitle); skip.add(t); }
    if (s && G.coverSub) { stripToPh(doc, s, G.coverSub); fitPh(s, G.fitCSub); skip.add(s); }
  } else {
    const t = find('M360_TITLE'), k = find('M360_KICKER');
    if (k) { tree.removeChild(k); skip.add(k); }
    if (t) { stripToPh(doc, t, { type: 'title' }); fitPh(t, G.fitTitle); skip.add(t); }
  }
  const xf = e => e.localName === 'graphicFrame' ? kid(e, NS_P, 'xfrm') : e.localName === 'grpSp' ? kid(kid(e, NS_P, 'grpSpPr'), NS_A, 'xfrm') : kid(kid(e, NS_P, 'spPr'), NS_A, 'xfrm');
  const box = kids.filter(e => !skip.has(e)).map(e => { const x = xf(e); const off = kid(x, NS_A, 'off'), ext = kid(x, NS_A, 'ext'); return off && ext ? { e, off, ext, x: +off.getAttribute('x'), y: +off.getAttribute('y'), w: +ext.getAttribute('cx'), h: +ext.getAttribute('cy') } : null; }).filter(Boolean);
  if (box.length) {
    const X0 = Math.min(0.6 * EMU, Math.min.apply(null, box.map(b => b.x))), X1 = Math.max(12.733 * EMU, Math.max.apply(null, box.map(b => b.x + b.w)));
    const Y0 = Math.min.apply(null, box.map(b => b.y)), Y1 = Math.max(6.95 * EMU, Math.max.apply(null, box.map(b => b.y + b.h)));
    const sx = (G.R - G.L) / (X1 - X0), sy = (G.T1 - G.T0) / Math.max(1, Y1 - Y0);
    const f = Math.min(sx, sy) < 0.92 ? Math.min(sx, sy) : 1;
    box.forEach(b => {
      let nx = G.L + (b.x - X0) * sx, ny = G.T0 + (b.y - Y0) * sy, nw = b.w * sx, nh = b.h * sy;
      if (b.e.localName === 'pic') { const u = Math.min(sx, sy); const pw = b.w * u, ph = b.h * u; nx += (nw - pw) / 2; ny += (nh - ph) / 2; nw = pw; nh = ph; }
      b.off.setAttribute('x', Math.round(nx)); b.off.setAttribute('y', Math.round(ny)); b.ext.setAttribute('cx', Math.max(0, Math.round(nw))); b.ext.setAttribute('cy', Math.max(0, Math.round(nh)));
      if (b.e.localName === 'graphicFrame') {
        Array.from(b.e.getElementsByTagNameNS(NS_A, 'gridCol')).forEach(g => g.setAttribute('w', Math.round(+g.getAttribute('w') * sx)));
        Array.from(b.e.getElementsByTagNameNS(NS_A, 'tr')).forEach(r => r.setAttribute('h', Math.round(+r.getAttribute('h') * sy)));
      }
      if (f < 1) ['rPr', 'defRPr', 'endParaRPr'].forEach(t => Array.from(b.e.getElementsByTagNameNS(NS_A, t)).forEach(r => { const z0 = r.getAttribute('sz'); if (z0) r.setAttribute('sz', Math.max(900, Math.round(+z0 * f))); }));
    });
  }
  let out = new XMLSerializer().serializeToString(doc);
  if (!/^<\?xml/.test(out)) out = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + out;
  if (!cover) {
    let add = '';
    const phx = p => '<p:ph type="' + p.type + '"' + (p.sz ? ' sz="' + p.sz + '"' : '') + (p.idx ? ' idx="' + p.idx + '"' : '') + '/>';
    if (G.ftr && footText) add += '<p:sp><p:nvSpPr><p:cNvPr id="9001" name="Footer"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr>' + phx(G.ftr) + '</p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US"/><a:t>' + xmlEsc(footText) + '</a:t></a:r></a:p></p:txBody></p:sp>';
    if (G.sldNum) add += '<p:sp><p:nvSpPr><p:cNvPr id="9002" name="Slide Number"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr>' + phx(G.sldNum) + '</p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:fld id="{4FA8B3E2-0C1D-4E5F-9A7B-3C2D1E0F9A8B}" type="slidenum"><a:rPr lang="en-US"/><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>';
    if (add) out = out.replace(/<\/p:spTree>/, add + '</p:spTree>');
  }
  return out;
}
async function pptxOnTemplate(gz, rec) {
  const tz = await JSZip.loadAsync(rec.data);
  const G = await tplGeometry(tz);
  const T_SLIDE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide';
  let ct = await zText(tz, '[Content_Types].xml'); const gct = await zText(gz, '[Content_Types].xml');
  /* 1. the template's own slides go (their pictures, charts and notes follow in the clean-up) */
  const keepRels = G.presRels.filter(r => !relType(r, 'slide'));
  /* 2. the generated slides, in order */
  const gPres = await zText(gz, 'ppt/presentation.xml'); const gPr = await readRels(gz, 'ppt/presentation.xml');
  const order = []; gPres.replace(/<p:sldId\b[^>]*>/g, m => { const r = gPr.find(x => x.id === attrOf(m, 'r:id')); if (r) order.push(r.target); return m; });
  let nm = G.presRels.find(r => relType(r, 'notesMaster')); let nmPath = nm ? nm.target : null; let nmAdded = null;
  const gDefaults = ctDefaultsOf(gct);
  let k = 0; const newSlides = [];
  const footText = [BRAND_ACT && BRAND_ACT.footer, S.settings.orgName || (BRAND_ACT && BRAND_ACT.name)].filter(Boolean).join(' · ');
  const copyPart = async (from, to) => { const f = gz.file(from); if (!f) return false; tz.file(to, await f.async('uint8array')); const t = ctTypeOf(gct, from); const e = to.split('.').pop().toLowerCase(); if (t && !ctDefaultsOf(ct)[e]) ct = ctAddOverride(ct, to, t); return true; };
  for (let i = 0; i < order.length; i++) {
    const src = order[i]; const dst = 'ppt/slides/slide' + (i + 1) + '.xml';
    const sx = await zText(gz, src); const isCover = /name="M360_CTITLE"/.test(sx);
    const lay = isCover && G.cover ? G.cover : G.body;
    tz.file(dst, slideFit(sx, isCover, G, footText));
    ct = ctAddOverride(ct, dst, 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml');
    const rels = [];
    for (const r of await readRels(gz, src)) {
      if (relType(r, 'slideLayout')) { rels.push({ id: r.id, type: r.type, target: lay.path }); continue; }
      if (r.ext) { rels.push(r); continue; }
      if (relType(r, 'notesSlide')) {
        if (!nmPath && !nmAdded) {
          const gnm = (await readRels(gz, r.target)).find(x => relType(x, 'notesMaster'));
          if (gnm) {
            nmAdded = 'ppt/notesMasters/notesMaster1.xml'; let n2 = 1; while (tz.file(nmAdded)) nmAdded = 'ppt/notesMasters/notesMaster' + (++n2) + '.xml';
            await copyPart(gnm.target, nmAdded); ct = ctAddOverride(ct, nmAdded, 'application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml');
            const nr = [];
            for (const x of await readRels(gz, gnm.target)) {
              if (relType(x, 'theme')) { let tn = 1; while (tz.file('ppt/theme/theme' + tn + '.xml')) tn++; const tp = 'ppt/theme/theme' + tn + '.xml'; await copyPart(x.target, tp); ct = ctAddOverride(ct, tp, 'application/vnd.openxmlformats-officedocument.theme+xml'); nr.push({ id: x.id, type: x.type, target: tp }); }
            }
            tz.file(relsPath(nmAdded), relsXML(nr, nmAdded)); nmPath = nmAdded;
          }
        }
        const np = 'ppt/notesSlides/notesSlide' + (i + 1) + '.xml';
        if (nmPath && await copyPart(r.target, np)) {
          ct = ctAddOverride(ct, np, 'application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml');
          const nr = (await readRels(gz, r.target)).map(x => relType(x, 'notesMaster') ? { id: x.id, type: x.type, target: nmPath } : relType(x, 'slide') ? { id: x.id, type: x.type, target: dst } : x).filter(x => !x.ext ? !!tz.file(x.target) || x.target === dst : true);
          tz.file(relsPath(np), relsXML(nr, np)); rels.push({ id: r.id, type: r.type, target: np });
        }
        continue;
      }
      if (relType(r, 'chart')) {
        k++; const cp = 'ppt/charts/m360chart' + k + '.xml'; await copyPart(r.target, cp);
        ct = ctAddOverride(ct, cp, 'application/vnd.openxmlformats-officedocument.drawingml.chart+xml');
        const cr = [];
        for (const x of await readRels(gz, r.target)) {
          if (x.ext) { cr.push(x); continue; }
          const e = x.target.split('.').pop().toLowerCase(); const tp = 'ppt/embeddings/m360data' + k + '_' + cr.length + '.' + e;
          await copyPart(x.target, tp); if (gDefaults[e]) ct = ctAddDefault(ct, e, gDefaults[e]); cr.push({ id: x.id, type: x.type, target: tp });
        }
        tz.file(relsPath(cp), relsXML(cr, cp)); rels.push({ id: r.id, type: r.type, target: cp }); continue;
      }
      const e = r.target.split('.').pop().toLowerCase(); k++;
      const tp = (relType(r, 'image') ? 'ppt/media/m360img' : 'ppt/media/m360file') + k + '.' + e;
      await copyPart(r.target, tp); if (gDefaults[e]) ct = ctAddDefault(ct, e, gDefaults[e]);
      rels.push({ id: r.id, type: r.type, target: tp });
    }
    tz.file(relsPath(dst), relsXML(rels, dst));
    newSlides.push({ rid: 'm360s' + (i + 1), target: dst });
  }
  /* 3. presentation part: new slide list, no stale sections or custom shows */
  let px = G.pres.replace(/<p:sldIdLst>[\s\S]*?<\/p:sldIdLst>|<p:sldIdLst\/>/, '').replace(/<p:custShowLst>[\s\S]*?<\/p:custShowLst>/, '')
    .replace(/<p:ext uri="\{521415D9-36F7-43E2-AB2F-B90AF26B5E84\}">[\s\S]*?<\/p:ext>/, '');
  const presR = keepRels.slice();
  if (nmAdded) { presR.push({ id: 'm360nm', type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster', target: nmAdded }); px = px.replace('</p:sldMasterIdLst>', '</p:sldMasterIdLst><p:notesMasterIdLst><p:notesMasterId r:id="m360nm"/></p:notesMasterIdLst>'); }
  newSlides.forEach(s => presR.push({ id: s.rid, type: T_SLIDE, target: s.target }));
  px = px.replace(/(<p:sldSz\b)/, '<p:sldIdLst>' + newSlides.map((s, i) => '<p:sldId id="' + (256 + i) + '" r:id="' + s.rid + '"/>').join('') + '</p:sldIdLst>$1');
  tz.file('ppt/presentation.xml', px);
  tz.file(relsPath('ppt/presentation.xml'), relsXML(presR, 'ppt/presentation.xml'));
  const vp = await zText(tz, 'ppt/viewProps.xml'); if (vp) tz.file('ppt/viewProps.xml', vp.replace(/<p:outlineViewPr>[\s\S]*?<\/p:outlineViewPr>/, ''));
  /* 4. a deck, not a template; no macros */
  ct = ct.replace(/presentationml\.(template|slideshow)\.main\+xml|presentationml\.(presentation|template|slideshow)\.macroEnabled\.main\+xml/g, 'presentationml.presentation.main+xml');
  const vba = presR.find(r => /vbaProject$/.test(r.type)); if (vba) { tz.file(relsPath('ppt/presentation.xml'), relsXML(presR.filter(r => r !== vba), 'ppt/presentation.xml')); }
  const gcore = await zText(gz, 'docProps/core.xml'); if (gcore && tz.file('docProps/core.xml')) tz.file('docProps/core.xml', gcore);
  if (tz.file('docProps/app.xml')) tz.file('docProps/app.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Office PowerPoint</Application><Slides>' + newSlides.length + '</Slides></Properties>');
  tz.file('[Content_Types].xml', ct);
  await pkgGC(tz);
  return tz;
}

/* ------------------------------ Word: build on the template's styles, header and footer ------------------------------ */
/* copy the namespace declarations a merged fragment needs onto the receiving part's root element */
function nsMerge(target, source, rootTag) {
  const re = new RegExp('<' + rootTag + '\\b[^>]*>');
  const t = re.exec(target), s = re.exec(source); if (!t || !s) return target;
  let root = t[0];
  (s[0].match(/\sxmlns:[\w]+="[^"]*"/g) || []).forEach(ns => { const p = ns.split('=')[0].trim(); if (root.indexOf(p + '=') < 0) root = root.replace(/\/?>$/, m => ' ' + ns.trim() + m); });
  const ig = /\smc:Ignorable="([^"]*)"/.exec(s[0]);
  if (ig && /\sxmlns:mc=/.test(root)) {
    const have = (/\smc:Ignorable="([^"]*)"/.exec(root) || [0, ''])[1].split(/\s+/).filter(Boolean);
    const want = Array.from(new Set(have.concat(ig[1].split(/\s+/).filter(x => x && new RegExp('\\sxmlns:' + x + '=').test(root)))));
    root = /\smc:Ignorable=/.test(root) ? root.replace(/\smc:Ignorable="[^"]*"/, ' mc:Ignorable="' + want.join(' ') + '"') : root.replace(/\/?>$/, m => ' mc:Ignorable="' + want.join(' ') + '"' + m);
  }
  return target.replace(t[0], root);
}
async function docxOnTemplate(gz, rec) {
  const tz = await JSZip.loadAsync(rec.data);
  const root = await readRels(tz, ''); const mainR = root.find(r => relType(r, 'officeDocument'));
  const mainT = mainR ? mainR.target : 'word/document.xml';
  let tdoc = await zText(tz, mainT); const gdoc = await zText(gz, 'word/document.xml');
  const tbM = /<w:body>([\s\S]*)<\/w:body>/.exec(tdoc), gbM = /<w:body>([\s\S]*)<\/w:body>/.exec(gdoc);
  if (!tbM || !gbM) throw new Error('Unexpected Word file');
  const tLast = tbM[1].lastIndexOf('<w:sectPr'); let tSect = tLast >= 0 ? tbM[1].slice(tLast) : '<w:sectPr/>';
  const gLast = gbM[1].lastIndexOf('<w:sectPr'); let content = gLast >= 0 ? gbM[1].slice(0, gLast) : gbM[1]; const gSect = gLast >= 0 ? gbM[1].slice(gLast) : '';
  let ct = await zText(tz, '[Content_Types].xml'); const gct = await zText(gz, '[Content_Types].xml');
  const tRels = await readRels(tz, mainT); const gRels = await readRels(gz, 'word/document.xml');
  const gDef = ctDefaultsOf(gct); let n = 0;
  const relMap = {};
  const copyRel = async (r, owner, list) => {
    if (r.ext) { const id = 'm360r' + (++n); list.push({ id, type: r.type, target: r.target, ext: true }); return id; }
    const e = r.target.split('.').pop().toLowerCase(); const tp = 'word/media/m360_' + (++n) + '.' + e;
    const f = gz.file(r.target); if (!f) return null; tz.file(tp, await f.async('uint8array'));
    if (gDef[e]) ct = ctAddDefault(ct, e, gDef[e]);
    const id = 'm360r' + n; list.push({ id, type: r.type, target: tp }); return id;
  };
  const newRels = tRels.slice();
  for (const id of Array.from(new Set((content.match(/r:(?:embed|id|link)="([^"]+)"/g) || []).map(m => m.replace(/^.*="|"$/g, ''))))) {
    const r = gRels.find(x => x.id === id); if (!r) continue;
    relMap[id] = await copyRel(r, mainT, newRels);
  }
  content = content.replace(/r:(embed|id|link)="([^"]+)"/g, (m, a, id) => relMap[id] ? 'r:' + a + '="' + relMap[id] + '"' : m);
  /* styles: our headings use the template's own Title / Heading styles (matched by name, so localised templates work too) */
  const tsPath = (tRels.find(r => relType(r, 'styles')) || {}).target || 'word/styles.xml';
  let ts = await zText(tz, tsPath); const gs = await zText(gz, 'word/styles.xml');
  if (ts && gs) {
    const styleEl = (xml, id) => { const m = new RegExp('<w:style\\b[^>]*w:styleId="' + id + '"[^>]*>[\\s\\S]*?<\\/w:style>').exec(xml); return m ? m[0] : null; };
    const nameOfStyle = el => { const m = /<w:name w:val="([^"]*)"/.exec(el || ''); return m ? m[1].toLowerCase() : ''; };
    const tByName = {}; ts.replace(/<w:style\b[^>]*>[\s\S]*?<\/w:style>/g, el => { const id = attrOf(el.slice(0, el.indexOf('>')), 'w:styleId'); const nmS = nameOfStyle(el); if (nmS && !tByName[nmS]) tByName[nmS] = id; return el; });
    const used = Array.from(new Set((content.match(/<w:(?:pStyle|rStyle|tblStyle) w:val="([^"]+)"/g) || []).map(m => attrOf(m, 'w:val'))));
    const smap = {}; let add = '';
    const addStyle = id => { if (smap[id] != null) return; const el = styleEl(gs, id); if (!el) { smap[id] = id; return; } const nmS = nameOfStyle(el); if (tByName[nmS]) { smap[id] = tByName[nmS]; return; } if (styleEl(ts, id)) { smap[id] = id; return; } smap[id] = id; add += el; const based = /<w:basedOn w:val="([^"]+)"/.exec(el); if (based) addStyle(based[1]); };
    used.forEach(addStyle);
    if (add) ts = nsMerge(ts, gs, 'w:styles').replace('</w:styles>', add + '</w:styles>');
    tz.file(tsPath, ts);
    content = content.replace(/<w:(pStyle|rStyle|tblStyle) w:val="([^"]+)"/g, (m, t, id) => '<w:' + t + ' w:val="' + (smap[id] || id) + '"');
  }
  /* numbering (our bullets) merged with the template's lists */
  if (/<w:numId w:val=/.test(content)) {
    const gn = await zText(gz, 'word/numbering.xml');
    let nr = tRels.find(r => relType(r, 'numbering')); let npath = nr ? nr.target : 'word/numbering.xml';
    let tn = await zText(tz, npath);
    if (!tn) { tn = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"></w:numbering>'; newRels.push({ id: 'm360num', type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering', target: npath }); ct = ctAddOverride(ct, npath, 'application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml'); }
    if (gn) {
      const maxOf = (x, re) => { let mx = 0; (x.match(re) || []).forEach(m => { mx = Math.max(mx, +m.replace(/\D/g, '')); }); return mx; };
      const aOff = maxOf(tn, /w:abstractNumId="\d+"/g) + 1, nOff = maxOf(tn, /<w:num w:numId="\d+"/g) + 1;
      const abs = (gn.match(/<w:abstractNum\b[\s\S]*?<\/w:abstractNum>/g) || []).map(a => a.replace(/w:abstractNumId="(\d+)"/, (m, v) => 'w:abstractNumId="' + (+v + aOff) + '"').replace(/<w:nsid w:val="[^"]*"\/>/, ''));
      const nums = (gn.match(/<w:num\b[\s\S]*?<\/w:num>/g) || []).map(x => x.replace(/<w:num w:numId="(\d+)"/, (m, v) => '<w:num w:numId="' + (+v + nOff) + '"').replace(/<w:abstractNumId w:val="(\d+)"\/>/, (m, v) => '<w:abstractNumId w:val="' + (+v + aOff) + '"/>'));
      tn = nsMerge(tn, gn, 'w:numbering');
      const firstNum = tn.search(/<w:num\b/);
      tn = firstNum >= 0 ? tn.slice(0, firstNum) + abs.join('') + tn.slice(firstNum) : tn.replace('</w:numbering>', abs.join('') + '</w:numbering>');
      tn = tn.replace('</w:numbering>', nums.join('') + '</w:numbering>');
      content = content.replace(/<w:numId w:val="(\d+)"\/>/g, (m, v) => '<w:numId w:val="' + (+v + nOff) + '"/>');
    }
    tz.file(npath, tn);
  }
  /* tables follow the template's text width */
  const pg = /<w:pgSz\b[^>]*>/.exec(tSect), mar = /<w:pgMar\b[^>]*>/.exec(tSect);
  if (pg && mar) {
    const tw = +attrOf(pg[0], 'w:w') - +attrOf(mar[0], 'w:left') - +attrOf(mar[0], 'w:right');
    const k = tw > 2000 ? tw / DW : 1;
    if (Math.abs(k - 1) > 0.01) content = content.replace(/<w:(tblW|tcW|gridCol)\b([^>]*)\/>/g, (m, t, a) => /w:type="(pct|auto|nil)"/.test(a) ? m : m.replace(/w:w="(\d+)"/, (x, v) => 'w:w="' + Math.round(+v * k) + '"'));
  }
  /* no header or footer in the template: keep ours */
  if (!/<w:headerReference|<w:footerReference/.test(tSect) && gSect) {
    let refs = '';
    for (const m of gSect.match(/<w:(header|footer)Reference\b[^>]*\/>/g) || []) {
      const r = gRels.find(x => x.id === attrOf(m, 'r:id')); if (!r) continue;
      const kind = /header/.test(m) ? 'header' : 'footer'; const p = 'word/m360' + kind + (++n) + '.xml';
      let hx2 = await zText(gz, r.target); const hr = [];
      for (const x of await readRels(gz, r.target)) { const nid = await copyRel(x, p, hr); if (nid) hx2 = hx2.split('"' + x.id + '"').join('"' + nid + '"'); }
      tz.file(p, hx2); if (hr.length) tz.file(relsPath(p), relsXML(hr, p));
      ct = ctAddOverride(ct, p, 'application/vnd.openxmlformats-officedocument.wordprocessingml.' + kind + '+xml');
      const id = 'm360h' + n; newRels.push({ id, type: r.type, target: p });
      refs += m.replace(/r:id="[^"]+"/, 'r:id="' + id + '"');
    }
    tSect = tSect.replace(/^<w:sectPr\b[^>]*?(\/>|>)/, (m, end) => end === '/>' ? m.slice(0, -2) + '>' + refs + '</w:sectPr>' : m + refs);
  }
  /* namespaces our content needs (pictures, drawings) on the template's root */
  const gRoot = /<w:document\b[^>]*>/.exec(gdoc)[0]; let tRoot = /<w:document\b[^>]*>/.exec(tdoc)[0]; const tRoot0 = tRoot;
  (gRoot.match(/\sxmlns:[\w]+="[^"]*"/g) || []).forEach(ns => { const p = ns.split('=')[0].trim(); if (tRoot.indexOf(p + '=') < 0) tRoot = tRoot.replace(/>$/, ' ' + ns.trim() + '>'); });
  tdoc = tdoc.replace(tRoot0, tRoot);
  const bodyStart = tdoc.indexOf('<w:body>') + 8, bodyEnd = tdoc.lastIndexOf('</w:body>');
  tdoc = tdoc.slice(0, bodyStart) + content + tSect + tdoc.slice(bodyEnd);
  tz.file(mainT, tdoc);
  tz.file(relsPath(mainT), relsXML(newRels, mainT));
  ct = ct.replace(/wordprocessingml\.template\.main\+xml|wordprocessingml\.(document|template)\.macroEnabled\.main\+xml/g, 'wordprocessingml.document.main+xml');
  tz.file('[Content_Types].xml', ct);
  const gcore = await zText(gz, 'docProps/core.xml'); if (gcore && tz.file('docProps/core.xml')) tz.file('docProps/core.xml', gcore);
  const st = await zText(tz, 'word/settings.xml'); if (st) tz.file('word/settings.xml', st.replace(/<w:attachedTemplate\b[^>]*\/>/, ''));
  return tz;
}
