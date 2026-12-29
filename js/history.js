// Earlier versions of everything, sealed like the records themselves. Each one is kept on this device and in the cloud.
import { vault } from "./vault.js?v=21";
import { cloud } from "./cloud.js?v=21";
const WAIT = "first-ninety.versions", PART = 700000, HERE = 12, DAY = 864e5;
const waiting = () => { try { return JSON.parse(localStorage.getItem(WAIT)) || []; } catch { return []; } };
const wait = l => localStorage.setItem(WAIT, JSON.stringify(l));
const cloudy = () => cloud.place() !== "device";
let last = null, busy = Promise.resolve();

async function send(id) {
  const [text, meta] = [await vault.get("ver:" + id), await vault.get("vmeta:" + id)]; if (!text || !meta) return;
  const parts = text.match(new RegExp(`[^]{1,${PART}}`, "g")), at = cloud.store.path("history/" + id);
  await cloud.store.commit([...parts.map((d, i) => ({ update: { name: `${at}/parts/${i}`, fields: { d: { stringValue: d } } } })),
    { update: { name: at, fields: { at: { timestampValue: id.slice(0, 24) }, n: { integerValue: String(parts.length) }, meta: { stringValue: meta } } } }]);
}
async function flush() { for (const id of waiting()) { await send(id); wait(waiting().filter(x => x !== id)); } }
async function inCloud() {
  const r = await cloud.store.list("history");
  return (r?.documents || []).map(d => ({ id: d.name.split("/").at(-1), n: +d.fields.n.integerValue, meta: d.fields.meta.stringValue }));
}
const drop = v => cloud.store.commit([{ delete: cloud.store.path("history/" + v.id) }, ...Array.from({ length: v.n }, (_, i) => ({ delete: `${cloud.store.path("history/" + v.id)}/parts/${i}` }))]);
const month = at => { const d = new Date(at); return d.getFullYear() * 12 + d.getMonth(); }, week = at => Math.floor((Date.parse(at) - 3 * DAY) / (7 * DAY)), day = at => new Date(at).toDateString();
// Keeps every version from the last day, then one a day for a month, one a week for half a year and one a month for a year. Named ones stay.
export function thin(list, now = Date.now()) {
  const seen = new Set(), out = [];
  for (const v of list) {
    const age = now - Date.parse(v.at), slot = age < DAY ? v.id : age < 30 * DAY ? "d" + day(v.at) : age < 183 * DAY ? "w" + week(v.at) : age < 366 * DAY ? "m" + month(v.at) : null;
    if (v.label || (slot && !seen.has(slot))) { if (!v.label) seen.add(slot); } else out.push(v);
  }
  return out;
}
// How many different days, weeks and months the kept versions cover.
export function cover(list, now = Date.now()) {
  const n = (span, f) => new Set(list.filter(v => now - Date.parse(v.at) < span * DAY).map(v => f(v.at))).size;
  return { daily: n(30, day), weekly: n(183, week), monthly: n(366, month) };
}
const open = async meta => { try { return JSON.parse(await vault.read(meta)); } catch { return null; } };
const stamp = l => l.sort((a, b) => a.id < b.id ? 1 : -1);
const run = f => { const r = busy.then(f); busy = r.catch(() => {}); return r; };

export const history = {
  // state: { notebook, workbench } in readable form. why: auto, manual, combined, replaced, restore, import, sample
  add: (state, why, label = "") => run(async () => {
    const body = JSON.stringify(state), plain = JSON.stringify([state.notebook?.people, state.notebook?.sessions, state.notebook?.promises, state.notebook?.prep, state.workbench?.engineers, state.workbench?.private, state.workbench?.manager]);
    if (why === "auto" && plain === last) return null;
    const at = new Date().toISOString(), id = `${at}~${crypto.randomUUID().slice(0, 8)}`, n = state.notebook;
    const meta = { at, why, label, device: cloud.device(), people: n?.people?.filter(p => !p.gone).length ?? 0, meetings: n?.sessions?.filter(x => x.done).length ?? 0, promises: n?.promises?.filter(p => !p.done).length ?? 0 };
    await vault.put("ver:" + id, await vault.seal(body)); await vault.put("vmeta:" + id, await vault.seal(JSON.stringify(meta)));
    last = plain; localStorage.setItem(WAIT + ".at", at); wait([...waiting(), id]);
    // Without the cloud, this device keeps the daily, weekly and monthly ones itself.
    if (!cloudy()) { for (const v of thin(stamp((await Promise.all((await vault.keys("vmeta:")).map(async k => ({ id: k.slice(6), ...(await open(await vault.get(k))) })))).filter(v => v.at)))) { await vault.drop("vmeta:" + v.id); await vault.drop("ver:" + v.id); } return id; }
    const mine = (await vault.keys("vmeta:")).sort().reverse().slice(HERE);
    for (const k of mine) { const old = k.slice(6), m = await open(await vault.get(k)); if (!m?.label && !waiting().includes(old)) { await vault.drop(k); await vault.drop("ver:" + old); } }
    if (cloudy()) try {
      await flush();
      const all = []; for (const v of await inCloud()) { const m = await open(v.meta); if (m) all.push({ ...v, ...m }); }
      for (const v of thin(stamp(all))) await drop(v);
    } catch { /* offline: it goes up with the next one */ }
    return id;
  }),
  // The first time the app is open on a new day.
  today: () => day(localStorage.getItem(WAIT + ".at") || 0) === day(Date.now()),
  due: () => Date.now() - Date.parse(localStorage.getItem(WAIT + ".at") || 0) > 36e5,
  async list() {
    const map = new Map(); let reached = !cloudy();
    for (const k of await vault.keys("vmeta:")) { const id = k.slice(6); map.set(id, { id, here: true, ...(await open(await vault.get(k))) }); }
    if (cloudy()) try { await run(flush); for (const v of await inCloud()) { const m = map.get(v.id) || { id: v.id, ...(await open(v.meta) || { at: v.id.slice(0, 24), sealed: true }) }; map.set(v.id, { ...m, cloud: true, n: v.n }); } reached = true; } catch { /* shows what's here */ }
    return { reached, list: stamp([...map.values()]) };
  },
  async read(v) {
    let text = v.here && await vault.get("ver:" + v.id);
    if (!text) { const parts = await Promise.all(Array.from({ length: v.n }, (_, i) => cloud.store.get(`history/${v.id}/parts/${i}`))); if (parts.some(p => !p)) throw new Error("gone"); text = parts.map(p => p.fields.d.stringValue).join(""); }
    return JSON.parse(await vault.read(text));
  },
  remove: v => run(async () => { if (v.cloud) await drop(v); await vault.drop("ver:" + v.id); await vault.drop("vmeta:" + v.id); wait(waiting().filter(x => x !== v.id)); }),
  // A new passphrase re-seals the versions on this device. The cloud's are read with the old one first, then replaced.
  async carry() {
    if (!cloudy()) return async () => {};
    const got = []; for (const v of await inCloud()) { const m = await open(v.meta); if (m) got.push([v, m, JSON.stringify(await history.read(v))]); }
    return () => run(async () => { for (const [v, m, body] of got) { if (!await vault.get("ver:" + v.id)) { await vault.put("ver:" + v.id, await vault.seal(body)); await vault.put("vmeta:" + v.id, await vault.seal(JSON.stringify(m))); await send(v.id); await vault.drop("ver:" + v.id); await vault.drop("vmeta:" + v.id); } else await send(v.id); } });
  },
  async wipe() { for (const v of await inCloud()) await drop(v); localStorage.removeItem(WAIT); localStorage.removeItem(WAIT + ".at"); last = null; }
};
