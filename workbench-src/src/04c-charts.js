/* =====================================================================
   Charts, tiles and heat maps (v3.2). SVG builders take a palette: the
   app palette uses theme tokens (light and dark); the file palette uses
   fixed colours so the same picture can be embedded in Word.
   ===================================================================== */
const PAL_APP = {
  ink: 'var(--fg)', muted: 'var(--muted)', grid: 'var(--line)', axis: 'var(--line-strong)', bg: 'var(--surface)',
  s: ['var(--ch1)', 'var(--ch2)', 'var(--ch3)', 'var(--ch4)', 'var(--ch5)', 'var(--ch6)'],
  good: 'var(--ch-good)', watch: 'var(--ch-watch)', bad: 'var(--ch-bad)', font: 'inherit', fs: 11,
  heat: b => 'var(--hm-' + b + ')', heatInk: b => 'var(--hm-' + b + '-i)', file: false
};
const PAL_FILE = {
  ink: '#242424', muted: '#616161', grid: '#E5E5E5', axis: '#C7C7C7', bg: '#FFFFFF',
  s: ['#0F6CBD', '#CA5010', '#2AA0A4', '#8764B8', '#C239B3', '#498205'],
  good: '#107C10', watch: '#BC4B09', bad: '#C50F1F', font: "'Segoe UI', Arial, sans-serif", fs: 12,
  heat: b => '#' + heatHex(b), heatInk: b => '#' + heatInk(b), file: true
};
function toneColor(t, P) { return t === 'good' ? P.good : t === 'watch' ? P.watch : t === 'bad' ? P.bad : P.s[0]; }
function fillS(c, op) { return 'style="fill:' + c + (op != null ? ';fill-opacity:' + op : '') + '"'; }
function strokeS(c, w, dash) { return 'style="fill:none;stroke:' + c + ';stroke-width:' + (w || 1) + (dash ? ';stroke-dasharray:' + dash : '') + '"'; }
/* app charts never scale up: they keep their drawn size and only shrink on narrow screens */
const CW = { wide: 1060, half: 520, third: 380 };
function svgOpen(w, h, P, label) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '"' + (P.file ? '' : ' class="ch" preserveAspectRatio="xMidYMid meet"') +
    ' role="img" aria-label="' + esc(label || 'Chart') + '" style="font-family:' + P.font + ';font-size:' + P.fs + 'px' + (P.file ? '' : ';max-width:' + w + 'px') + '">' + (P.file ? '<rect width="' + w + '" height="' + h + '" style="fill:#FFFFFF"/>' : '');
}
function svgText(x, y, t, P, o) {
  o = o || {};
  return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + (o.base ? ' dominant-baseline="' + o.base + '"' : '') +
    ' style="fill:' + (o.color || P.muted) + (o.size ? ';font-size:' + o.size + 'px' : '') + (o.bold ? ';font-weight:600' : '') + '">' + esc(t) + '</text>';
}
function niceTicks(lo, hi, n) {
  if (!(hi > lo)) hi = lo + 1;
  const step0 = (hi - lo) / Math.max(1, n || 4);
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const a = Math.floor(lo / step + 1e-9) * step, b = Math.ceil(hi / step - 1e-9) * step;
  const out = []; for (let v = a; v <= b + step / 2; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}
function fmtTick(v) { return Math.abs(v) >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(Math.round(v * 10) / 10); }
function legendSvg(series, x, y, P, maxW) {
  let out = '', cx = x;
  series.forEach((s, i) => {
    const w = 18 + String(s.name).length * (P.fs * 0.56) + 14;
    if (cx + w > x + maxW && cx > x) return;
    out += '<rect x="' + cx + '" y="' + (y - 5) + '" width="10" height="10" rx="2" ' + fillS(s.color || P.s[i % P.s.length]) + '/>' + svgText(cx + 14, y, s.name, P, { base: 'middle', color: P.ink });
    cx += w;
  });
  return out;
}
/* line chart: labels across, one or more series; nulls break the line */
function svgLine(o) {
  const P = o.pal || PAL_APP, W = o.w || 560, H = o.h || 220;
  const series = (o.series || []).map((s, i) => Object.assign({ color: P.s[i % P.s.length] }, s));
  const vals = []; series.forEach(s => s.values.forEach(v => { if (v != null) vals.push(v); }));
  const L = o.labels || [];
  if (!vals.length || !L.length) return emptyChart(o.empty || 'No figures recorded yet.', W, H, P);
  const leg = series.length > 1 || o.legend;
  const m = { l: 40, r: 16, t: leg ? 30 : 12, b: 26 };
  let lo = o.min != null ? o.min : Math.min.apply(null, vals), hi = o.max != null ? o.max : Math.max.apply(null, vals);
  if (o.min == null) lo = Math.max(o.floor != null ? o.floor : -Infinity, lo - (hi - lo) * 0.15 - (hi === lo ? 1 : 0));
  if (o.max == null) hi = Math.min(o.ceil != null ? o.ceil : Infinity, hi + (hi - lo) * 0.15 + (hi === lo ? 1 : 0));
  const ticks = niceTicks(lo, hi, 4); lo = Math.min(lo, ticks[0]); hi = Math.max(hi, ticks[ticks.length - 1]);
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const X = i => m.l + (L.length === 1 ? iw / 2 : i * iw / (L.length - 1)), Y = v => m.t + ih - (v - lo) / (hi - lo) * ih;
  let out = svgOpen(W, H, P, o.title);
  if (!P.file) out = out.replace('class="ch"', 'class="ch kp-ch"');
  ticks.forEach(t => { out += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '" ' + strokeS(P.grid) + '/>' + svgText(m.l - 6, Y(t), fmtTick(t), P, { anchor: 'end', base: 'middle' }); });
  if (o.target != null && o.target >= lo && o.target <= hi) out += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(o.target).toFixed(1) + '" y2="' + Y(o.target).toFixed(1) + '" ' + strokeS(P.muted, 1, '4 3') + '/>' + svgText(m.l + 6, Y(o.target) - 5, o.targetLabel || 'target', P, {});
  const every = Math.max(1, Math.ceil(L.length / Math.max(2, Math.floor(iw / 58))));
  L.forEach((l, i) => { if (i % every === 0 || i === L.length - 1) out += svgText(X(i), H - 8, l, P, { anchor: 'middle' }); });
  series.forEach((s, si) => {
    let seg = []; const segs = [];
    s.values.forEach((v, i) => { if (v == null) { if (seg.length) segs.push(seg); seg = []; } else seg.push([X(i), Y(v)]); });
    if (seg.length) segs.push(seg);
    if (o.area && si === 0) segs.forEach(g => { if (g.length > 1) out += '<path d="M' + g.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'L' + g[g.length - 1][0].toFixed(1) + ',' + (m.t + ih) + 'L' + g[0][0].toFixed(1) + ',' + (m.t + ih) + 'Z" ' + fillS(s.color, 0.12) + '/>'; });
    segs.forEach(g => { if (g.length > 1) out += '<polyline points="' + g.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" ' + strokeS(s.color, P.file ? 2.25 : 2, s.dash) + ' stroke-linejoin="round" stroke-linecap="round"/>'; });
    const end1 = s.values.map((v, i) => v == null ? -1 : i).reduce((a, b) => Math.max(a, b), -1);
    /* on screen only the newest point is drawn; the others answer to the pointer */
    if (!P.file) s.values.forEach((v, i) => { if (v != null) out += '<circle class="kp-pt" cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="' + (i === end1 || s.values[i - 1] == null && s.values[i + 1] == null ? 4.5 : 0) + '" data-t="' + esc(L[i]) + '" data-n="' + esc(s.name) + '" data-v="' + esc(o.fmt ? o.fmt(v) : fmtTick(v)) + '" style="fill:' + s.color + ';stroke:' + P.bg + ';stroke-width:2"/>'; });
    else s.values.forEach((v, i) => { if (v != null) out += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="3.2" ' + fillS(s.color) + '><title>' + esc(s.name + ' · ' + L[i] + ': ' + (o.fmt ? o.fmt(v) : fmtTick(v))) + '</title></circle>'; });
    const li = s.values.map((v, i) => v == null ? -1 : i).filter(i => i >= 0).pop();
    if (li != null && li >= 0 && o.lastLabel !== false) out += svgText(Math.min(X(li) + 6, W - m.r - 2), Y(s.values[li]) - 7, o.fmt ? o.fmt(s.values[li]) : fmtTick(s.values[li]), P, { anchor: P.file ? (X(li) + 30 > W ? 'end' : 'start') : 'end', color: P.file ? s.color : P.ink, bold: true });
  });
  if (leg) out += legendSvg(series, m.l, 12, P, iw);
  return out + '</svg>';
}
/* column chart: grouped or stacked */
function svgColumns(o) {
  const P = o.pal || PAL_APP, W = o.w || 560, H = o.h || 220;
  const series = (o.series || []).map((s, i) => Object.assign({ color: P.s[i % P.s.length] }, s));
  const L = o.labels || [];
  const tot = L.map((l, i) => o.stacked ? series.reduce((t, s) => t + (s.values[i] || 0), 0) : Math.max.apply(null, series.map(s => s.values[i] || 0)));
  if (!L.length || !series.length || !tot.some(v => v > 0)) return emptyChart(o.empty || 'Nothing recorded yet.', W, H, P);
  const leg = series.length > 1;
  const m = { l: 36, r: 10, t: leg ? (P.file ? 30 : 42) : 14, b: 26 };
  const hi0 = o.max != null ? o.max : Math.max.apply(null, tot);
  const ticks = niceTicks(0, hi0 || 1, 4); const hi = ticks[ticks.length - 1];
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const bw = iw / L.length, gw = P.file ? bw * 0.64 : Math.min(bw * 0.62, 24 * (o.stacked ? 1 : series.length));
  const Y = v => m.t + ih - v / hi * ih;
  let out = svgOpen(W, H, P, o.title);
  ticks.forEach(t => { out += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '" ' + strokeS(P.grid) + '/>' + svgText(m.l - 6, Y(t), fmtTick(t), P, { anchor: 'end', base: 'middle' }); });
  const every = Math.max(1, Math.ceil(L.length / Math.max(2, Math.floor(iw / 52))));
  L.forEach((l, i) => {
    const x0 = m.l + i * bw + (bw - gw) / 2;
    if (o.stacked) {
      let acc = 0;
      series.forEach(s => { const v = s.values[i] || 0; if (!v) return; const y1 = Y(acc + v), y0 = Y(acc); out += '<rect x="' + x0.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + gw.toFixed(1) + '" height="' + Math.max(0.5, y0 - y1 - (P.file || !acc ? 0 : 2)).toFixed(1) + '"' + (P.file ? '' : ' rx="2"') + ' ' + fillS(s.color) + '><title>' + esc(l + ' · ' + s.name + ': ' + v) + '</title></rect>'; acc += v; });
      if (o.totals !== false && acc && L.length <= 14) out += svgText(x0 + gw / 2, Y(acc) - 5, fmtTick(acc), P, { anchor: 'middle', color: P.ink });
    } else {
      const sw = gw / series.length;
      series.forEach((s, si) => { const v = s.values[i]; if (v == null) return; const y1 = Y(v); if (!P.file) { const a = x0 + si * sw, w = Math.max(1, sw - (series.length > 1 ? 2 : 0)), b = m.t + ih, q = Math.min(4, w / 2, Math.max(0, b - y1)); out += '<path d="M' + a.toFixed(1) + ',' + b + 'V' + (y1 + q).toFixed(1) + 'q0,' + -q + ' ' + q + ',' + -q + 'H' + (a + w - q).toFixed(1) + 'q' + q + ',0 ' + q + ',' + q + 'V' + b + 'Z" ' + fillS(s.colors ? s.colors[i] : s.color) + '><title>' + esc(l + ' · ' + s.name + ': ' + (o.fmt ? o.fmt(v) : v)) + '</title></path>'; } else out += '<rect x="' + (x0 + si * sw).toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + Math.max(1, sw - 1).toFixed(1) + '" height="' + Math.max(0.5, m.t + ih - y1).toFixed(1) + '" rx="1.5" ' + fillS(s.colors ? s.colors[i] : s.color) + '><title>' + esc(l + ' · ' + s.name + ': ' + (o.fmt ? o.fmt(v) : v)) + '</title></rect>'; if (o.values !== false && L.length * series.length <= 14 && v) out += svgText(x0 + si * sw + sw / 2, y1 - 5, o.fmt ? o.fmt(v) : fmtTick(v), P, { anchor: 'middle', color: P.ink }); });
    }
    if (i % every === 0) out += svgText(m.l + i * bw + bw / 2, H - 8, l, P, { anchor: 'middle' });
  });
  if (leg) out += legendSvg(series, m.l, 12, P, iw);
  return out + '</svg>';
}
/* horizontal bars with optional comparison markers (e.g. team average) */
function svgHBars(o) {
  const P = o.pal || PAL_APP, W = o.w || 560;
  const items = o.items || [];
  if (!items.length) return emptyChart(o.empty || 'Nothing recorded yet.', W, 120, P);
  const rowH = o.rowH || 24, lw = o.labelW || Math.min(230, W * 0.38), vw = 54;
  const H = items.length * rowH + 14 + (o.markLabel ? 18 : 0);
  const max = o.max || Math.max.apply(null, items.map(x => Math.max(x.value || 0, x.mark || 0))) || 1;
  const iw = W - lw - vw - 8;
  let out = svgOpen(W, H, P, o.title);
  const top = o.markLabel ? 18 : 4;
  if (o.markLabel) out += '<line x1="' + (W - 160) + '" x2="' + (W - 160) + '" y1="4" y2="14" ' + strokeS(P.ink, 2) + '/>' + svgText(W - 154, 10, o.markLabel, P, { base: 'middle' });
  items.forEach((it, i) => {
    const y = top + i * rowH, bh = P.file ? Math.min(14, rowH - 8) : 8;
    const lab = clip(it.label, Math.floor(lw / (P.fs * 0.55)));
    out += svgText(lw - 8, y + rowH / 2, lab, P, { anchor: 'end', base: 'middle', color: P.ink });
    out += '<rect x="' + lw + '" y="' + (y + (rowH - bh) / 2).toFixed(1) + '" width="' + iw + '" height="' + bh + '" rx="' + (P.file ? 2 : 4) + '" ' + fillS(P.grid, P.file ? 0.55 : 0.8) + '/>';
    const v = it.value;
    if (v != null) out += '<rect x="' + lw + '" y="' + (y + (rowH - bh) / 2).toFixed(1) + '" width="' + Math.max(1.5, Math.min(1, v / max) * iw).toFixed(1) + '" height="' + bh + '" rx="' + (P.file ? 2 : 4) + '" ' + fillS(it.color || P.s[0]) + '><title>' + esc(it.label + ': ' + (it.text || v)) + '</title></rect>';
    if (it.mark != null) { const mx = lw + Math.min(1, it.mark / max) * iw; out += '<line x1="' + mx.toFixed(1) + '" x2="' + mx.toFixed(1) + '" y1="' + (y + 3) + '" y2="' + (y + rowH - 3) + '" ' + strokeS(P.ink, 2) + '><title>' + esc((o.markLabel || 'Comparison') + ': ' + (typeof it.mark === 'number' ? round1(it.mark) : it.mark)) + '</title></line>'; }
    out += svgText(W - vw + 6, y + rowH / 2, it.text != null ? it.text : v == null ? '—' : fmtTick(v), P, { base: 'middle', color: P.ink, bold: true });
  });
  return out + '</svg>';
}
/* 100% stacked horizontal bars: rows of parts */
function svgStack(o) {
  const P = o.pal || PAL_APP, W = o.w || 560;
  const rows = (o.rows || []).filter(r => r.parts.some(p => p.v));
  if (!rows.length) return emptyChart(o.empty || 'Nothing recorded yet.', W, 120, P);
  const rowH = o.rowH || 24, lw = o.labelW || Math.min(220, W * 0.36), H = rows.length * rowH + 34;
  const iw = W - lw - (o.abs ? 40 : 12);
  const maxTot = Math.max(1, ...rows.map(r => r.parts.reduce((t, p) => t + (p.v || 0), 0)));
  let out = svgOpen(W, H, P, o.title);
  rows.forEach((r, i) => {
    const y = 4 + i * rowH, bh = Math.min(16, rowH - 6); const rt = r.parts.reduce((t, p) => t + (p.v || 0), 0); const tot = o.abs ? maxTot : rt;
    out += svgText(lw - 8, y + rowH / 2, clip(r.label, Math.floor(lw / (P.fs * 0.55))), P, { anchor: 'end', base: 'middle', color: P.ink });
    let x = lw;
    r.parts.forEach(p => { if (!p.v) return; const w = p.v / tot * iw; out += '<rect x="' + x.toFixed(1) + '" y="' + (y + (rowH - bh) / 2).toFixed(1) + '" width="' + Math.max(0.5, w - (P.file ? 1 : 2)).toFixed(1) + '" height="' + bh + '"' + (P.file ? '' : ' rx="3"') + ' ' + fillS(p.color) + '><title>' + esc(r.label + ' · ' + p.name + ': ' + p.v) + '</title></rect>'; if (w > 22) out += svgText(x + w / 2, y + rowH / 2, String(p.v), P, { anchor: 'middle', base: 'middle', color: p.ink || (P.file ? '#FFFFFF' : 'light-dark(#FFFFFF, #101418)'), bold: true }); x += w; });
    if (o.abs) out += svgText(x + 6, y + rowH / 2, String(rt), P, { base: 'middle', color: P.ink, bold: true });
  });
  out += legendSvg((o.legend || rows[0].parts).map(p => ({ name: p.name, color: p.color })), Math.max(8, lw - 120), H - 12, P, W - Math.max(8, lw - 120) - 8);
  return out + '</svg>';
}
/* doughnut with centre figure and legend */
function svgDonut(o) {
  const P = o.pal || PAL_APP, W = o.w || 340, H = o.h || 180;
  const parts = (o.parts || []).filter(p => p.value > 0);
  const tot = parts.reduce((t, p) => t + p.value, 0);
  if (!tot) return emptyChart(o.empty || 'Nothing recorded yet.', W, H, P);
  const R = Math.min(H / 2 - 8, 74), r = R * 0.62, cx = R + 10, cy = H / 2;
  let a = -Math.PI / 2, out = svgOpen(W, H, P, o.title);
  parts.forEach((p, i) => {
    const f = p.value / tot, a2 = a + f * Math.PI * 2, c = p.color || P.s[i % P.s.length];
    if (f >= 0.9999) out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((R + r) / 2) + '" ' + strokeS(c, R - r) + '><title>' + esc(p.label + ': ' + p.value) + '</title></circle>';
    else {
      const big = f > 0.5 ? 1 : 0, p1 = [cx + R * Math.cos(a), cy + R * Math.sin(a)], p2 = [cx + R * Math.cos(a2), cy + R * Math.sin(a2)], p3 = [cx + r * Math.cos(a2), cy + r * Math.sin(a2)], p4 = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      out += '<path d="M' + p1.map(n => n.toFixed(2)).join(',') + 'A' + R + ',' + R + ' 0 ' + big + ' 1 ' + p2.map(n => n.toFixed(2)).join(',') + 'L' + p3.map(n => n.toFixed(2)).join(',') + 'A' + r + ',' + r + ' 0 ' + big + ' 0 ' + p4.map(n => n.toFixed(2)).join(',') + 'Z" style="fill:' + c + ';stroke:' + P.bg + ';stroke-width:1.5"><title>' + esc(p.label + ': ' + p.value + ' (' + Math.round(f * 100) + '%)') + '</title></path>';
    }
    a = a2;
  });
  out += svgText(cx, cy - (o.centerSub ? 6 : 0), o.center != null ? o.center : String(tot), P, { anchor: 'middle', base: 'middle', color: P.ink, size: 22, bold: true });
  if (o.centerSub) out += svgText(cx, cy + 15, o.centerSub, P, { anchor: 'middle', base: 'middle' });
  const lx = cx + R + 22, lh = Math.min(22, (H - 16) / Math.max(1, parts.length));
  parts.forEach((p, i) => { const y = cy - (parts.length - 1) * lh / 2 + i * lh; out += '<rect x="' + lx + '" y="' + (y - 5) + '" width="10" height="10" rx="2" ' + fillS(p.color || P.s[i % P.s.length]) + '/>' + svgText(lx + 16, y, clip(p.label, Math.floor((W - lx - 60) / (P.fs * 0.56))), P, { base: 'middle', color: P.ink }) + svgText(W - 6, y, String(p.value), P, { anchor: 'end', base: 'middle', color: P.ink, bold: true }); });
  return out + '</svg>';
}
/* radar: axes with values 0..max, one or more series */
function svgRadar(o) {
  const P = o.pal || PAL_APP, W = o.w || 420, H = o.h || 300;
  const axes = o.axes || []; const series = (o.series || []).map((s, i) => Object.assign({ color: P.s[i % P.s.length] }, s));
  if (axes.length < 3 || !series.some(s => s.values.some(v => v != null))) return emptyChart(o.empty || 'Not enough ratings yet.', W, H, P);
  const cx = W / 2, cy = H / 2 + 8, R = Math.min(W / 2 - 92, H / 2 - 34), max = o.max || 5, n = axes.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * v / max, cy + Math.sin(a) * R * v / max]; };
  let out = svgOpen(W, H, P, o.title);
  for (let k = 1; k <= (o.rings || max); k++) { const v = k * max / (o.rings || max); out += '<polygon points="' + axes.map((a, i) => pt(i, v).map(x => x.toFixed(1)).join(',')).join(' ') + '" ' + strokeS(P.grid) + '/>'; }
  axes.forEach((a, i) => {
    const e = pt(i, max), l = pt(i, max * 1.13);
    out += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" ' + strokeS(P.grid) + '/>';
    const anc = Math.abs(l[0] - cx) < 8 ? 'middle' : l[0] > cx ? 'start' : 'end';
    out += svgText(l[0], l[1], clip(a, 22), P, { anchor: anc, base: 'middle', color: P.ink });
  });
  series.forEach(s => {
    const ptsA = s.values.map((v, i) => pt(i, v == null ? 0 : v));
    out += '<polygon points="' + ptsA.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ') + '" style="fill:' + s.color + ';fill-opacity:.14;stroke:' + s.color + ';stroke-width:2' + (s.dash ? ';stroke-dasharray:' + s.dash : '') + '"/>';
    ptsA.forEach((p, i) => { if (s.values[i] != null) out += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.8" ' + fillS(s.color) + '><title>' + esc(s.name + ' · ' + axes[i] + ': ' + round1(s.values[i])) + '</title></circle>'; });
  });
  out += legendSvg(series, 8, 12, P, W - 16);
  return out + '</svg>';
}
/* sparkline for tiles and people cards */
function svgSpark(values, o) {
  o = o || {}; const P = o.pal || PAL_APP, W = o.w || 108, H = o.h || 30;
  const xs = (values || []).map(v => v == null ? null : Number(v));
  const real = xs.filter(v => v != null);
  if (!real.length) return '';
  const c = toneColor(o.tone, P);
  let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="spark" aria-hidden="true"' + (P.file ? ' width="' + W + '" height="' + H + '"' : '') + '>';
  if (o.kind === 'col') {
    const hi = Math.max(1, Math.max.apply(null, real)); const bw = W / xs.length;
    xs.forEach((v, i) => { const h = v == null ? 0 : Math.max(1.5, v / hi * (H - 2)); out += '<rect x="' + (i * bw + 1).toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1" ' + fillS(v == null ? P.grid : c, v == null ? 1 : (i === xs.length - 1 ? 1 : 0.55)) + '/>'; });
    return out + '</svg>';
  }
  let lo = Math.min.apply(null, real), hi = Math.max.apply(null, real); if (hi === lo) { lo -= 1; hi += 1; }
  const X = i => xs.length === 1 ? W / 2 : 2 + i * (W - 4) / (xs.length - 1), Y = v => H - 3 - (v - lo) / (hi - lo) * (H - 6);
  let seg = [], d = '';
  xs.forEach((v, i) => { if (v == null) { if (seg.length > 1) d += 'M' + seg.join('L'); seg = []; } else seg.push(X(i).toFixed(1) + ',' + Y(v).toFixed(1)); });
  if (seg.length > 1) d += 'M' + seg.join('L');
  if (d) out += '<path d="' + d + '" ' + strokeS(c, 1.75) + ' stroke-linejoin="round" stroke-linecap="round"/>';
  const li = xs.map((v, i) => v == null ? -1 : i).filter(i => i >= 0).pop();
  out += '<circle cx="' + X(li).toFixed(1) + '" cy="' + Y(xs[li]).toFixed(1) + '" r="2.6" ' + fillS(c) + '/>';
  return out + '</svg>';
}
/* calendar heat map: weeks across, days down (week starts on the team's first workday) */
function svgCalendar(o) {
  const P = o.pal || PAL_APP; const weeks = o.weeks || calendarWeeks(26); const counts = o.counts || {};
  const cell = o.cell || 13, gap = 3, lw = 30, top = 18;
  const W = lw + weeks.length * (cell + gap) + 4, H = top + 7 * (cell + gap) + 26;
  const vals = []; weeks.forEach(ws => { for (let d = 0; d < 7; d++) vals.push(counts[addDays(ws, d)] || 0); });
  const max = Math.max(1, Math.max.apply(null, vals));
  const today = todayISO();
  let out = svgOpen(W, H, P, o.title || 'Activity calendar');
  const wd = Number(S.settings.weekStart) || 0;
  [0, 2, 4].forEach(r => { out += svgText(lw - 6, top + r * (cell + gap) + cell / 2, WEEKDAYS[(wd + r) % 7].slice(0, 3), P, { anchor: 'end', base: 'middle', size: 10 }); });
  let lastM = -1;
  weeks.forEach((ws, c) => {
    const d0 = parseISO(ws); if (d0.getMonth() !== lastM) { lastM = d0.getMonth(); if (c < weeks.length - 1) out += svgText(lw + c * (cell + gap), 11, MONTHS[lastM], P, { size: 10 }); }
    for (let r = 0; r < 7; r++) {
      const day = addDays(ws, r); if (day > today) continue;
      const v = counts[day] || 0; const b = binCount(v, max);
      out += '<rect x="' + (lw + c * (cell + gap)) + '" y="' + (top + r * (cell + gap)) + '" width="' + cell + '" height="' + cell + '" rx="2.5" ' + fillS(P.heat(b)) + '><title>' + esc(WEEKDAYS[parseISO(day).getDay()].slice(0, 3) + ' ' + fmtDate(day) + ' · ' + plural(v, o.unit || 'record')) + '</title></rect>';
    }
  });
  const ly = H - 10; let lx = W - 5 * (cell + 2) - 70;
  out += svgText(lx - 6, ly, 'Less', P, { anchor: 'end', base: 'middle', size: 10 });
  ['sq0', 'sq1', 'sq2', 'sq3', 'sq5'].forEach((b, i) => { out += '<rect x="' + (lx + i * (cell + 2)) + '" y="' + (ly - cell / 2) + '" width="' + cell + '" height="' + cell + '" rx="2.5" ' + fillS(P.heat(b)) + '/>'; });
  out += svgText(lx + 5 * (cell + 2) + 4, ly, 'More', P, { base: 'middle', size: 10 });
  out += svgText(lw, ly, plural(vals.reduce((t, v) => t + v, 0), o.unit || 'record') + ' in ' + weeks.length + ' weeks', P, { base: 'middle', size: 10 });
  return out + '</svg>';
}
function emptyChart(text, W, H, P) {
  if (!P.file) return '<div class="ch-empty">' + esc(text) + '</div>';
  return svgOpen(W, Math.min(H, 90), P, text) + svgText(W / 2, Math.min(H, 90) / 2, text, P, { anchor: 'middle', base: 'middle' }) + '</svg>';
}

/* ---------- HTML components for the app ---------- */
function tileHTML(t, act) {
  const dg = deltaGood(t), dt = deltaText(t);
  return '<' + (act ? 'button type="button"' : 'div') + ' class="tile' + (t.tone ? ' t-' + t.tone : '') + '"' + (act ? ' ' + act : '') + '>' +
    '<span class="tile-top"><span class="tile-l">' + (t.icon ? icon(t.icon) : '') + esc(tx(t.label)) + '</span></span>' +
    '<span class="tile-mid"><span class="tile-vv"><span class="tile-v">' + esc(t.value) + '</span>' + (dt ? '<span class="tile-d ' + (dg === true ? 'up' : dg === false ? 'down' : '') + '" title="Change since the previous reading">' + esc(dt) + '</span>' : '') + '</span>' + (t.spark ? '<span class="tile-sp">' + svgSpark(t.spark, { kind: t.kind, tone: t.tone }) + '</span>' : '') + '</span>' +
    '<span class="tile-s">' + esc(t.sub || '') + '</span></' + (act ? 'button' : 'div') + '>';
}
function tilesHTML(list, cls) { const n = list.length; const c = n % 4 === 0 ? 'c4' : n === 6 ? 'c6' : n === 5 ? 'c5' : n === 3 ? 'c3' : ''; return '<div class="tiles ' + c + (cls ? ' ' + cls : '') + '">' + list.map(t => tileHTML(t, t.act)).join('') + '</div>'; }
function chartCard(title, body, o) {
  o = o || {};
  return '<section class="card ch-card' + (o.wide ? ' wide' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '><header class="sec-head"><h3>' + (o.icon ? icon(o.icon) : '') + esc(tx(title)) + '</h3>' +
    (o.tools || (o.meta ? '<span class="muted small">' + o.meta + '</span>' : '')) + '</header>' + (o.note ? '<p class="ch-note">' + esc(tx(o.note)) + '</p>' : '') + '<div class="ch-body">' + body + '</div></section>';
}
function legendHTML(key) {
  const list = Array.isArray(key) ? key : HEAT_LEGENDS[key] || [];
  return '<div class="hm-legend" aria-hidden="true">' + list.map(x => '<span><i class="hm-' + x[0] + '"></i>' + esc(x[1]) + '</span>').join('') + '</div>';
}
function whoCell(e, tab) {
  return '<button type="button" class="hm-who" data-act="eng" data-id="' + e.id + '" data-tab="' + (tab || 'report') + '" title="Open ' + esc(e.name) + '"><span class="avatar xs" style="background:' + avatarColor(e.id) + '">' + esc(initials(e.name)) + '</span><span class="hm-nm">' + esc(e.name) + '</span></button>';
}
/* heat table: o.cols [{l, t}], o.rows [{head, cells:[{b, v, t}], tail:[html]}], o.tail [labels] */
function heatTableHTML(o) {
  if (!o.rows || !o.rows.length) return '<div class="ch-empty">' + esc(o.empty || 'Nothing to show yet.') + '</div>';
  const head = '<tr><th class="hm-corner" scope="col">' + esc(tx(o.corner || '')) + '</th>' + o.cols.map(c => '<th scope="col"' + (c.t ? ' title="' + esc(c.t) + '"' : '') + '><span>' + esc(c.l) + '</span></th>').join('') + (o.tail || []).map(t => '<th scope="col" class="hm-tailh">' + esc(t) + '</th>').join('') + '</tr>';
  const body = o.rows.map(r => '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '><th scope="row">' + r.head + '</th>' + r.cells.map(c => '<td class="hm-c hm-' + (c.b || 'na') + '"' + (c.t ? ' title="' + esc(c.t) + '"' : '') + '>' + esc(c.v == null ? '' : c.v) + '</td>').join('') + (r.tail || []).map(t => '<td class="hm-tail">' + t + '</td>').join('') + '</tr>').join('');
  return '<div class="hm-wrap' + (o.compact ? ' compact' : '') + (o.tall ? ' tall' : '') + (o.narrow ? ' narrow' : '') + '"><table class="hm' + (o.wideCells ? ' widec' : '') + '"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' + (o.legend ? legendHTML(o.legend) : '');
}
function stripHTML(cells) { return '<span class="hstrip" aria-hidden="true">' + cells.map(c => '<i class="hm-' + c.b + '" title="' + esc(c.t || '') + '"></i>').join('') + '</span>'; }
function segHTML(k, opts, cur, label) {
  return '<div class="seg-ctl" role="group" aria-label="' + esc(label || k) + '">' + opts.map(o => '<button type="button" class="' + (String(cur) === String(o[0]) ? 'on' : '') + '" data-act="rpt-set" data-k="' + k + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + '</button>').join('') + '</div>';
}
function barsHTML(items, o) {
  o = o || {};
  if (!items.length) return '<div class="ch-empty">' + esc(o.empty || 'Nothing recorded yet.') + '</div>';
  return '<ul class="hbars">' + items.map(it => '<li><span class="hb-l">' + (it.head || esc(it.label)) + '</span><span class="hb-track"><span class="hb-fill' + (it.tone ? ' t-' + it.tone : '') + '" style="width:' + Math.max(0, Math.min(100, it.pct)).toFixed(1) + '%"></span>' + (it.mark != null ? '<span class="hb-mark" style="left:' + Math.max(0, Math.min(100, it.mark)).toFixed(1) + '%" title="' + esc(o.markLabel || '') + '"></span>' : '') + '</span><span class="hb-v">' + esc(it.text) + '</span>' + (it.sub ? '<span class="hb-s">' + esc(it.sub) + '</span>' : '') + '</li>').join('') + '</ul>';
}
