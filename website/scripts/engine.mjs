// The current app's own file builders, spreadsheet templates and importers, taken straight from its source (../workbench-src) so both
// make the same files and read the same ones. Its screens come along unused: nothing of it is ever put on the page.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const DIR = fileURLToPath(new URL("../../workbench-src/src/", import.meta.url)), ID = "virtual:engine";
const END = `
render = touch = go = softRefresh = () => {}; saveNow = async () => {}; setProgress = m => BOX.say(tx(m)); hideProgress = () => {};
toast = (m, kind) => BOX.log.push({ text: String(tx(m)), kind: kind || "ok" }); deliverDownload = (blob, name) => BOX.out.push({ blob, name });
choose = async () => "no"; confirmDanger = async () => true; Store.backend = "idb"; IDB.get = k => BOX.disk.get(k); IDB.set = (k, v) => BOX.disk.set(k, v); IDB.del = k => BOX.disk.del(k); applyAppearance = () => {};
return { set(v) { S = migrate(v); setTerms(S.settings); TPL.mem = {}; }, get: () => S, blank: () => blankState(), engineer: (n, x) => newEngineer(n, x), session: (e, t) => newSession(e, t),
  files: (what, d) => buildFile(what, d), zipName: (what, d) => zipNameFor(what, d), templates: (kind, topic) => downloadTemplates(kind, topic), word: () => WORD_DOCS,
  topics: () => IMPORT_TOPICS.map(t => ({ id: t.id, title: tx(t.title), desc: tx(t.desc), group: t.group, existing: tx(t.existing), modes: (t.modes || []).map(m => [m[0], tx(m[1])]) })), groups: () => TOPIC_GROUPS,
  async read(file) { const s = await readUpload(file); prepareSheets(s, file.name, ""); return UI.imp; }, paste(text, topic) { const rows = parseDelimited(text); if (rows.filter(r => r.some(c => c)).length < 2) return null; prepareSheets([{ name: topic ? tx(topicById(topic).sheet) : "Pasted rows", rows }], "Pasted rows", topic || ""); return UI.imp; },
  as(i, topic) { const s = UI.imp.sheets[i]; s.an = topic ? analyseSheet(s, topic) : { topic: null, headerRow: -1 }; s.mode = s.an.topic && s.an.topic.modes ? s.an.topic.modes[0][0] : ""; s.include = !!(s.an.topic && s.an.headerRow >= 0); s.ignored = false; sortSheets(); dryRunAll(); },
  turn(i, k, v) { UI.imp.sheets[i][k] = v; sortSheets(); dryRunAll(); }, run() { ACTIONS["imp-run"](); return UI.impDone; }, drop() { UI.imp = null; }, sheets: () => UI.imp.sheets,
  /* read-only parts of its screens: charts, slides and drafts worked out from the records */
  tabs: () => RPT_TABS.map(t => [t[0], tx(t[1])]), sorts: () => RPT_SORTS.map(t => [t[0], tx(t[1])]), groups: () => groupsOf(),
  report(tab, o) { UI.rptGroup = o.group; UI.rptWeeks = o.weeks; UI.rptSort = o.sort; UI.cardsN = 9999; UI.route = { view: "reports", tab }; return termify(RPT_VIEWS[tab](rptPeople())); },
  personal(id) { UI.route = { view: "engineer", id, tab: "report" }; return termify(ENG_TAB_VIEWS.report(engById(id))); },
  slides: () => presentSlides42().map(s => ({ k: s.k, html: termify(s.html), say: termify(s.say || "") })), period: () => ldPeriod(),
  ideas: () => ({ wins: ldSuggestWins(), risks: ldSuggestRisks(), asks: ldSuggestAsks() }), draft: () => ({ bluf: ldAutoBluf(), messages: ldAutoMessages().join("\\n") }), deliverables: () => LD_DELIV_PRESETS.map(d => ({ ...d, due: d.due() })),
  live: () => LD_LIVE.map(d => ({ ...d, ...(ldLiveMap()[d.id] || {}) })), agenda(id, type) { const e = engById(id); return termify(agendaText(e, newSession(e, type))); },
  invite: k => { const r = inviteEvent(k); return r.err ? "" : buildIcs(r.name, [r.ev]); }, first: () => ({ topics: FIRST_TOPICS, leave: FIRST_LEAVE, prep: FIRST_MGR_PREP, after: FIRST_MGR_AFTER, team: FIRST_TEAM_PREP, mgrAgenda: FIRST_AGENDA_MGR, teamAgenda: FIRST_AGENDA_TEAM }), message: k => firstTemplate(k),
  brand: file => brandImport(file), unbrand: k => { S.brand = S.brand || {}; return ACTIONS["brand-del"](null, { kind: k }); }, reread: () => ACTIONS["brand-reread"](), sample: big => makeSample(big ? { big: 36 } : null) };
`;
export function source() {
  const names = fs.readdirSync(DIR).filter(f => f.endsWith(".js") && !/^(12-|99)/.test(f)).sort();
  const code = names.map(f => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n").replace(/^init\(\);$/m, "");
  return `import JSZip from "jszip"; import PptxGenJS from "pptxgenjs"; import * as docx from "docx";
export default function engine(BOX) {
const nil = () => {}, real = globalThis.document, body = { appendChild: nil, classList: { add: nil, remove: nil, toggle: nil }, removeAttribute: nil, setAttribute: nil };
const document = { addEventListener: nil, removeEventListener: nil, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: t => real.createElement(t), createElementNS: (n, t) => real.createElementNS(n, t), documentElement: { ...body, style: { setProperty: nil }, clientWidth: 1280 }, body, visibilityState: "visible", activeElement: null };
const window = { docx, JSZip, PptxGenJS, addEventListener: nil, innerWidth: 1280, scrollY: 0, scrollTo: nil, matchMedia: () => ({ matches: false, addEventListener: nil }), location: { hash: "" } }; window.self = window.top = window;
const addEventListener = nil, setInterval = () => 0, localStorage = { getItem: () => null, setItem: nil, removeItem: nil }, MutationObserver = class { observe() {} disconnect() {} }, location = window.location, matchMedia = window.matchMedia;
const isPhone = () => false, FN = null, fnApi = () => null, qlRead = nil, qlTouch = nil;
${code}
${END}}`;
}
export const engine = () => ({ name: "engine", resolveId: id => id === ID ? "\0" + ID : undefined, load: id => id === "\0" + ID ? source() : undefined });
