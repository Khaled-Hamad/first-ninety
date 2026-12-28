/* =====================================================================
   Minimal, dependency-light XLSX writer (uses JSZip for packaging)
   Styles, shared strings, tables, merges, freeze panes, validations,
   conditional formatting, print setup.
   ===================================================================== */
const XS = { def: 0, title: 1, sub: 2, head: 3, text: 4, date: 5, num: 6, pct: 7, label: 8, value: 9, section: 10, good: 11, watch: 12, bad: 13, info: 14, conf: 15, l0: 16, l1: 17, l2: 18, l3: 19, lx: 20, muted: 21, int: 22, bold: 23 };
function xmlEsc(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* Excel list validations allow 255 characters: keep whole items only */
function dvList(list) { let out = ''; for (const x of list) { const v = String(x).replace(/[",]/g, ' ').trim(); if (!v) continue; const nx = out ? out + ',' + v : v; if (nx.length > 250) break; out = nx; } return out; }
function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function ref(r, c) { return colName(c) + (r + 1); }
function excelDate(iso) { const d = parseISO(iso); if (!d) return null; return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 864e5; }
function toneStyle(v) { const t = tone(v); return t === 'good' ? XS.good : t === 'watch' ? XS.watch : t === 'bad' ? XS.bad : t === 'info' ? XS.info : t === 'muted' ? XS.muted : XS.text; }

class XSheet {
  constructor(wb, name, opts) {
    this.wb = wb; this.name = name; this.opts = opts || {};
    this.data = new Map(); this.widths = []; this.merges = []; this.tables = []; this.dv = []; this.cf = []; this.charts = [];
    this.r = 0; this.freeze = null; this.printRow = null; this.maxC = 0;
  }
  set(r, c, v, s) {
    if (!this.data.has(r)) this.data.set(r, new Map());
    this.data.get(r).set(c, { v, s: s == null ? XS.def : s });
    if (c > this.maxC) this.maxC = c;
    return this;
  }
  width(c, w) { this.widths[c] = Math.max(this.widths[c] || 0, w); return this; }
  colsW(arr) { arr.forEach((w, i) => this.width(i, w)); return this; }
  title(text, sub, span) {
    span = span || Math.max(4, this.maxC + 1);
    this.set(this.r, 0, tx(text), XS.title); this.merges.push([this.r, 0, this.r, span - 1]); this.rowH = this.rowH || {}; this.rowH[this.r] = 26; this.r++;
    if (sub) { this.set(this.r, 0, tx(sub), XS.sub); this.merges.push([this.r, 0, this.r, span - 1]); this.r++; }
    this.r++;
    return this;
  }
  banner(text, style, span) { span = span || Math.max(4, this.maxC + 1); this.set(this.r, 0, tx(text), style || XS.conf); this.merges.push([this.r, 0, this.r, span - 1]); this.r += 2; return this; }
  section(text) { this.set(this.r, 0, tx(text), XS.section); this.r++; return this; }
  blank(n) { this.r += (n || 1); return this; }
  kv(pairs, w1, w2) {
    this.width(0, w1 || 28); this.width(1, w2 || 70);
    pairs.forEach(p => {
      if (!p) return;
      this.set(this.r, 0, tx(p[0]), XS.label);
      const v = p[1];
      if (p[2] === 'date') this.set(this.r, 1, excelDate(v), excelDate(v) == null ? XS.value : XS.date);
      else this.set(this.r, 1, v == null || v === '' ? '' : v, p[2] === 'tone' ? toneStyle(v) : XS.value);
      this.r++;
    });
    this.r++;
    return this;
  }
  /* columns: [{h, w, t:'text'|'date'|'num'|'int'|'pct'|'tone'|'bold'|'level', list:[...]}]; rows: array of arrays */
  table(columns, rows, opts) {
    opts = opts || {};
    const names = []; const seen = {};
    columns.forEach(c => { let n = String(tx(c.h) || 'Column').replace(/[\r\n]+/g, ' ').trim() || 'Column'; let k = n, i = 2; while (seen[k.toLowerCase()]) k = n + ' ' + (i++); seen[k.toLowerCase()] = 1; names.push(k); });
    const r0 = this.r;
    names.forEach((n, c) => { this.set(r0, c, n, XS.head); this.width(c, columns[c].w || Math.max(10, n.length + 2)); });
    const data = rows.length ? rows : [columns.map(() => '')];
    data.forEach((row, i) => {
      const r = r0 + 1 + i;
      columns.forEach((col, c) => {
        let v = row[c];
        const t = col.t || 'text';
        let s = XS.text;
        if (v && typeof v === 'object' && v.f) { this.set(r, c, v, t === 'pct' ? XS.pct : t === 'int' || t === 'num' ? XS.int : XS.text); return; }
        if (t === 'date') { const d = excelDate(v); if (d != null) { v = d; s = XS.date; } else { v = v || ''; } }
        else if (t === 'num' || t === 'int' || t === 'pct' || t === 'level') {
          const n = (v === '' || v == null) ? null : Number(v);
          if (n == null || !isFinite(n)) { v = (v == null ? '' : v); s = t === 'level' ? XS.lx : XS.int; }
          else { v = n; s = t === 'pct' ? XS.pct : t === 'level' ? [XS.l0, XS.l1, XS.l2, XS.l3][Math.max(0, Math.min(3, Math.round(n)))] : XS.int; }
        }
        else if (t === 'tone') s = toneStyle(v);
        else if (t === 'bold') s = XS.bold;
        if (typeof v === 'boolean') v = v ? 'Yes' : 'No';
        this.set(r, c, v == null ? '' : v, s);
      });
    });
    const r1 = r0 + data.length;
    const id = ++this.wb.tableCount;
    const nm = 'T' + id + '_' + String(opts.name || this.name).replace(/[^A-Za-z0-9_]/g, '').slice(0, 30);
    this.tables.push({ id, name: nm, ref: ref(r0, 0) + ':' + ref(r1, columns.length - 1), cols: names });
    columns.forEach((col, c) => { if (col.list && col.list.length) this.dv.push({ sqref: ref(r0 + 1, c) + ':' + ref(r0 + 200 + data.length, c), list: col.list }); });
    if (opts.freeze && this.freeze == null) { this.freeze = { row: r0 + 1, col: opts.freezeCol || 0 }; this.printRow = r0 + 1; }
    this.r = r1 + 2;
    return { r0, r1 };
  }
  levelRules(r0, c0, r1, c1) { this.cf.push({ sqref: ref(r0, c0) + ':' + ref(r1, c1), first: ref(r0, c0) }); }
  xml(si) {
    const out = [];
    out.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">');
    out.push('<sheetPr>' + (this.opts.tab ? '<tabColor rgb="FF' + this.opts.tab + '"/>' : '') + '<pageSetUpPr fitToPage="1"/></sheetPr>');
    const rowsIdx = Array.from(this.data.keys()).sort((a, b) => a - b);
    const lastR = rowsIdx.length ? rowsIdx[rowsIdx.length - 1] : 0;
    out.push('<dimension ref="A1:' + ref(lastR, Math.max(0, this.maxC)) + '"/>');
    out.push('<sheetViews><sheetView workbookViewId="0"' + (si === 0 ? ' tabSelected="1"' : '') + ' zoomScale="100">');
    if (this.freeze) {
      const fr = this.freeze.row, fc = this.freeze.col;
      const tl = ref(fr, fc);
      const pane = fc > 0 ? 'bottomRight' : 'bottomLeft';
      out.push('<pane' + (fc > 0 ? ' xSplit="' + fc + '"' : '') + ' ySplit="' + fr + '" topLeftCell="' + tl + '" activePane="' + pane + '" state="frozen"/><selection pane="' + pane + '" activeCell="' + tl + '" sqref="' + tl + '"/>');
    }
    out.push('</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>');
    if (this.widths.length) {
      out.push('<cols>');
      for (let c = 0; c < this.widths.length; c++) { const w = this.widths[c] || 12; out.push('<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + Math.min(90, w).toFixed(1) + '" customWidth="1"/>'); }
      out.push('</cols>');
    }
    out.push('<sheetData>');
    rowsIdx.forEach(r => {
      const cells = this.data.get(r);
      const ht = this.rowH && this.rowH[r] ? ' ht="' + this.rowH[r] + '" customHeight="1"' : '';
      out.push('<row r="' + (r + 1) + '"' + ht + '>');
      Array.from(cells.keys()).sort((a, b) => a - b).forEach(c => {
        const { v, s } = cells.get(c);
        const a = ref(r, c);
        if (v && typeof v === 'object' && v.f) {
          const cached = v.v;
          if (typeof cached === 'number') out.push('<c r="' + a + '" s="' + s + '"><f>' + xmlEsc(v.f) + '</f><v>' + cached + '</v></c>');
          else out.push('<c r="' + a + '" s="' + s + '" t="str"><f>' + xmlEsc(v.f) + '</f><v>' + xmlEsc(cached == null ? '' : cached) + '</v></c>');
        } else if (typeof v === 'number' && isFinite(v)) out.push('<c r="' + a + '" s="' + s + '"><v>' + v + '</v></c>');
        else if (v === '' || v == null) out.push('<c r="' + a + '" s="' + s + '"/>');
        else out.push('<c r="' + a + '" s="' + s + '" t="s"><v>' + this.wb.str(v) + '</v></c>');
      });
      out.push('</row>');
    });
    out.push('</sheetData>');
    if (this.merges.length) out.push('<mergeCells count="' + this.merges.length + '">' + this.merges.map(m => '<mergeCell ref="' + ref(m[0], m[1]) + ':' + ref(m[2], m[3]) + '"/>').join('') + '</mergeCells>');
    let prio = 1;
    this.cf.forEach(cf => {
      if (cf.kind === 'scale') { out.push('<conditionalFormatting sqref="' + cf.sqref + '"><cfRule type="colorScale" priority="' + (prio++) + '"><colorScale>' + cf.stops.map(s => '<cfvo type="' + s[0] + '"' + (s[1] != null ? ' val="' + s[1] + '"' : '') + '/>').join('') + cf.stops.map(s => '<color rgb="FF' + s[2] + '"/>').join('') + '</colorScale></cfRule></conditionalFormatting>'); return; }
      if (cf.kind === 'raw') { out.push('<conditionalFormatting sqref="' + cf.sqref + '">' + cf.rules.map(f => f(prio++)).join('') + '</conditionalFormatting>'); return; }
      if (cf.kind === 'bar') { out.push('<conditionalFormatting sqref="' + cf.sqref + '"><cfRule type="dataBar" priority="' + (prio++) + '"><dataBar><cfvo type="num" val="' + cf.min + '"/><cfvo type="num" val="' + cf.max + '"/><color rgb="FF' + cf.color + '"/></dataBar></cfRule></conditionalFormatting>'); return; }
      out.push('<conditionalFormatting sqref="' + cf.sqref + '">' + [0, 1, 2, 3].map(n => '<cfRule type="expression" dxfId="' + n + '" priority="' + (prio++) + '"><formula>AND(ISNUMBER(' + cf.first + '),' + cf.first + '=' + n + ')</formula></cfRule>').join('') + '</conditionalFormatting>');
    });
    if (this.dv.length) out.push('<dataValidations count="' + this.dv.length + '">' + this.dv.map(d => '<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="' + d.sqref + '"><formula1>"' + xmlEsc(dvList(d.list)) + '"</formula1></dataValidation>').join('') + '</dataValidations>');
    out.push('<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>');
    out.push('<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>');
    out.push('<headerFooter><oddFooter>&amp;L&amp;8' + xmlEsc(String(this.wb.footer || '').replace(/&/g, '&&')) + '&amp;R&amp;8Page &amp;P of &amp;N</oddFooter></headerFooter>');
    if (this.charts.length) out.push('<drawing r:id="rId' + (this.tables.length + 1) + '"/>');
    if (this.tables.length) out.push('<tableParts count="' + this.tables.length + '">' + this.tables.map((t, i) => '<tablePart r:id="rId' + (i + 1) + '"/>').join('') + '</tableParts>');
    out.push('</worksheet>');
    return out.join('');
  }
}
class XWorkbook {
  constructor(title, footer) { const B = typeof BRAND_ACT !== 'undefined' ? BRAND_ACT : null; this.title = title || 'Workbook'; this.footer = [B && B.footer, S.settings.orgName || (B && B.name), tx(footer || '')].filter(Boolean).join(' · '); this.sheets = []; this.strings = []; this.sidx = new Map(); this.tableCount = 0; this.xs = []; this.xsKey = new Map(); this.chartCount = 0; }
  /* extra cell styles on demand: { b, i, sz, color, fill, border: 'line'|'white'|'', fmt: numFmtId, h: 'center'|'left'|'right', v: 'center'|'top', wrap } */
  style(o) {
    const k = JSON.stringify(o);
    if (this.xsKey.has(k)) return this.xsKey.get(k);
    const i = 24 + this.xs.length; this.xs.push(o); this.xsKey.set(k, i); return i;
  }
  sheet(name, opts) {
    let n = String(tx(name) || 'Sheet').replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 31) || 'Sheet';
    let k = n, i = 2;
    while (this.sheets.some(s => s.name.toLowerCase() === k.toLowerCase())) { const suf = ' ' + (i++); k = n.slice(0, 31 - suf.length) + suf; }
    const s = new XSheet(this, k, opts);
    this.sheets.push(s);
    return s;
  }
  str(v) {
    let s = String(v);
    if (s.length > 32000) s = s.slice(0, 32000) + '…';
    if (this.sidx.has(s)) return this.sidx.get(s);
    const i = this.strings.length; this.strings.push(s); this.sidx.set(s, i); return i;
  }
  stylesXML() {
    const F = 'Segoe UI';
    const fonts = [
      '<font><sz val="10"/><color rgb="FF1B2A3A"/><name val="' + F + '"/><family val="2"/></font>',
      '<font><b/><sz val="16"/><color rgb="FF0F2A44"/><name val="' + F + '"/><family val="2"/></font>',
      '<font><i/><sz val="10"/><color rgb="FF46535F"/><name val="' + F + '"/><family val="2"/></font>',
      '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="' + F + '"/><family val="2"/></font>',
      '<font><b/><sz val="10"/><color rgb="FF1B2A3A"/><name val="' + F + '"/><family val="2"/></font>',
      '<font><b/><sz val="12"/><color rgb="FF1B4F72"/><name val="' + F + '"/><family val="2"/></font>'
    ];
    const fill = c => '<fill><patternFill patternType="solid"><fgColor rgb="FF' + c + '"/><bgColor indexed="64"/></patternFill></fill>';
    const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>',
      fill('1B4F72'), fill('F2F5F8'), fill('E6F4EA'), fill('FFF4E0'), fill('FDECEC'), fill('EAF2F8'), fill('C62828'), fill('F4CCCC'), fill('FCE8B2'), fill('D9EAD3'), fill('93C47D'), fill('EEEEEE')];
    const borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>',
      '<border><left style="thin"><color rgb="FFD9E1E8"/></left><right style="thin"><color rgb="FFD9E1E8"/></right><top style="thin"><color rgb="FFD9E1E8"/></top><bottom style="thin"><color rgb="FFD9E1E8"/></bottom><diagonal/></border>'];
    const xf = (font, fillI, border, numFmt, align) => '<xf numFmtId="' + (numFmt || 0) + '" fontId="' + font + '" fillId="' + fillI + '" borderId="' + border + '" xfId="0"' +
      (numFmt ? ' applyNumberFormat="1"' : '') + (font ? ' applyFont="1"' : '') + (fillI ? ' applyFill="1"' : '') + (border ? ' applyBorder="1"' : '') + (align ? ' applyAlignment="1"><alignment ' + align + '/></xf>' : '/>');
    const TOP = 'vertical="top" wrapText="1"', CEN = 'horizontal="center" vertical="top" wrapText="1"';
    const xfs = [
      xf(0, 0, 0, 0, ''), xf(1, 0, 0, 0, 'vertical="center"'), xf(2, 0, 0, 0, ''),
      xf(3, 2, 1, 0, 'vertical="center" wrapText="1"'), xf(0, 0, 1, 0, TOP), xf(0, 0, 1, 164, 'horizontal="left" vertical="top"'),
      xf(0, 0, 1, 0, CEN), xf(0, 0, 1, 166, CEN), xf(4, 3, 1, 0, TOP), xf(0, 0, 1, 0, TOP), xf(5, 0, 0, 0, ''),
      xf(0, 4, 1, 0, CEN), xf(0, 5, 1, 0, CEN), xf(0, 6, 1, 0, CEN), xf(0, 7, 1, 0, CEN), xf(3, 8, 0, 0, 'vertical="center" wrapText="1"'),
      xf(4, 9, 1, 0, CEN), xf(4, 10, 1, 0, CEN), xf(4, 11, 1, 0, CEN), xf(4, 12, 1, 0, CEN), xf(0, 0, 1, 0, CEN), xf(0, 13, 1, 0, CEN),
      xf(0, 0, 1, 0, CEN), xf(4, 0, 1, 0, TOP)
    ];
    const dxf = c => '<dxf><fill><patternFill patternType="solid"><fgColor rgb="FF' + c + '"/><bgColor rgb="FF' + c + '"/></patternFill></fill></dxf>';
    borders.push('<border><left style="medium"><color rgb="FFFFFFFF"/></left><right style="medium"><color rgb="FFFFFFFF"/></right><top style="medium"><color rgb="FFFFFFFF"/></top><bottom style="medium"><color rgb="FFFFFFFF"/></bottom><diagonal/></border>');
    this.xs.forEach(o => {
      const fi = fonts.length; fonts.push('<font>' + (o.b ? '<b/>' : '') + (o.i ? '<i/>' : '') + '<sz val="' + (o.sz || 10) + '"/><color rgb="FF' + (o.color || '1B2A3A') + '"/><name val="' + (o.b && (o.sz || 10) >= 14 ? F + ' Semibold' : F) + '"/><family val="2"/></font>');
      let fl = 0; if (o.fill) { fl = fills.length; fills.push(fill(o.fill)); }
      const bd = o.border === 'line' ? 1 : o.border === 'white' ? 2 : 0;
      const al = [o.h ? 'horizontal="' + o.h + '"' : '', 'vertical="' + (o.v || 'center') + '"', o.wrap ? 'wrapText="1"' : ''].filter(Boolean).join(' ');
      xfs.push(xf(fi, fl, bd, o.fmt || 0, al));
    });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="5"><numFmt numFmtId="164" formatCode="dd-mmm-yyyy"/><numFmt numFmtId="166" formatCode="0.0&quot;%&quot;"/><numFmt numFmtId="167" formatCode="0&quot;%&quot;"/><numFmt numFmtId="168" formatCode="0.0"/><numFmt numFmtId="169" formatCode="d mmm"/></numFmts>' +
      '<fonts count="' + fonts.length + '">' + fonts.join('') + '</fonts>' +
      '<fills count="' + fills.length + '">' + fills.join('') + '</fills>' +
      '<borders count="' + borders.length + '">' + borders.join('') + '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="' + xfs.length + '">' + xfs.join('') + '</cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '<dxfs count="4">' + [dxf('F4CCCC'), dxf('FCE8B2'), dxf('D9EAD3'), dxf('93C47D')].join('') + '</dxfs>' +
      '<tableStyles count="0" defaultTableStyle="TableStyleLight1" defaultPivotStyle="PivotStyleLight16"/></styleSheet>';
  }
  async blob() {
    const z = new JSZip();
    const ns = 'http://schemas.openxmlformats.org/';
    let ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="' + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>';
    let wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="' + ns + 'package/2006/relationships">';
    let sheetsXml = '';
    let defNames = '';
    this.sheets.forEach((s, i) => {
      const n = i + 1;
      z.file('xl/worksheets/sheet' + n + '.xml', s.xml(i));
      ct += '<Override PartName="/xl/worksheets/sheet' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
      wbRels += '<Relationship Id="rId' + n + '" Type="' + ns + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + n + '.xml"/>';
      sheetsXml += '<sheet name="' + xmlEsc(s.name) + '" sheetId="' + n + '" r:id="rId' + n + '"/>';
      if (s.printRow) defNames += '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">\'' + xmlEsc(s.name.replace(/'/g, "''")) + '\'!$' + s.printRow + ':$' + s.printRow + '</definedName>';
      if (s.tables.length || s.charts.length) {
        let rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="' + ns + 'package/2006/relationships">';
        if (s.charts.length) {
          const dn = n;
          rels += '<Relationship Id="rId' + (s.tables.length + 1) + '" Type="' + ns + 'officeDocument/2006/relationships/drawing" Target="../drawings/drawing' + dn + '.xml"/>';
          ct += '<Override PartName="/xl/drawings/drawing' + dn + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
          let drels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="' + ns + 'package/2006/relationships">';
          let dx = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">';
          s.charts.forEach((chs, j) => {
            const cn = ++this.chartCount;
            drels += '<Relationship Id="rId' + (j + 1) + '" Type="' + ns + 'officeDocument/2006/relationships/chart" Target="../charts/chart' + cn + '.xml"/>';
            ct += '<Override PartName="/xl/charts/chart' + cn + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>';
            z.file('xl/charts/chart' + cn + '.xml', xChartXML(chs, chs.dataSheet || s.name));
            dx += '<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>' + chs.from[0] + '</xdr:col><xdr:colOff>' + (chs.off || 0) + '</xdr:colOff><xdr:row>' + chs.from[1] + '</xdr:row><xdr:rowOff>' + (chs.off || 0) + '</xdr:rowOff></xdr:from><xdr:to><xdr:col>' + chs.to[0] + '</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' + chs.to[1] + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>' +
              '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' + (j + 2) + '" name="' + xmlEsc(chs.title || 'Chart ' + (j + 1)) + '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId' + (j + 1) + '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>';
          });
          z.file('xl/drawings/drawing' + dn + '.xml', dx + '</xdr:wsDr>');
          z.file('xl/drawings/_rels/drawing' + dn + '.xml.rels', drels + '</Relationships>');
        }
        s.tables.forEach((t, j) => {
          rels += '<Relationship Id="rId' + (j + 1) + '" Type="' + ns + 'officeDocument/2006/relationships/table" Target="../tables/table' + t.id + '.xml"/>';
          ct += '<Override PartName="/xl/tables/table' + t.id + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>';
          z.file('xl/tables/table' + t.id + '.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<table xmlns="' + ns + 'spreadsheetml/2006/main" id="' + t.id + '" name="' + t.name + '" displayName="' + t.name + '" ref="' + t.ref + '" totalsRowShown="0">' +
            '<autoFilter ref="' + t.ref + '"/><tableColumns count="' + t.cols.length + '">' + t.cols.map((c, k) => '<tableColumn id="' + (k + 1) + '" name="' + xmlEsc(c) + '"/>').join('') + '</tableColumns>' +
            '<tableStyleInfo name="TableStyleLight1" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>');
        });
        rels += '</Relationships>';
        z.file('xl/worksheets/_rels/sheet' + n + '.xml.rels', rels);
      }
    });
    const k = this.sheets.length;
    wbRels += '<Relationship Id="rId' + (k + 1) + '" Type="' + ns + 'officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId' + (k + 2) + '" Type="' + ns + 'officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>';
    ct += '</Types>';
    z.file('[Content_Types].xml', ct);
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + ns + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="' + ns + 'package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="' + ns + 'officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>');
    z.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="' + ns + 'spreadsheetml/2006/main" xmlns:r="' + ns + 'officeDocument/2006/relationships"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="28800" windowHeight="15000" activeTab="0"/></bookViews><sheets>' + sheetsXml + '</sheets>' + (defNames ? '<definedNames>' + defNames + '</definedNames>' : '') + '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
    z.file('xl/_rels/workbook.xml.rels', wbRels);
    z.file('xl/styles.xml', this.stylesXML());
    z.file('xl/sharedStrings.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="' + ns + 'spreadsheetml/2006/main" count="' + this.strings.length + '" uniqueCount="' + this.strings.length + '">' + this.strings.map(s => '<si><t xml:space="preserve">' + xmlEsc(s) + '</t></si>').join('') + '</sst>');
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    z.file('docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="' + ns + 'package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + xmlEsc(this.title) + '</dc:title><dc:creator>' + xmlEsc(S.settings.managerName || APP_NAME) + '</dc:creator><cp:lastModifiedBy>' + APP_NAME + '</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + now + '</dcterms:modified></cp:coreProperties>');
    z.file('docProps/app.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="' + ns + 'officeDocument/2006/extended-properties"><Application>Microsoft Excel</Application></Properties>');
    return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
  }
}
