// The front page. The agenda, questions and 90-day plan are the app's own data, not copies made for show.
import { MEETINGS, TRACKS, milestones } from "./plan.js?v=12";
const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- a 1:1, drawn to scale ---------- */
const talk = MEETINGS["person-1"], blocks = [], starts = []; let at = 0;
for (const [i, g] of talk.segs.entries()) {
  starts.push(at); at += g.m;
  const li = el("li"), b = el("button"); b.type = "button"; li.style.setProperty("--m", g.m);
  b.append(el("b", "", g.t), el("span", "", `${g.m} min`)); b.addEventListener("click", () => { stop(); choose(i); place((starts[i] + g.m / 2) / talk.total); }); li.append(b); $("agenda").append(li); blocks.push(b);
}
const best = [0, 0, 2, 2, 0, 0]; // the question that shows each part at its best
let on = -1;
function choose(i) { if (i === on) return; on = i; blocks.forEach((b, k) => b.setAttribute("aria-current", k === i ? "step" : "false")); $("ask").textContent = talk.segs[i].p[best[i]] || talk.segs[i].p[0]; }
const place = f => { const box = $("agenda"); $("now").style.transform = `translateY(${f * box.offsetHeight}px)`; };
let raf = 0; const stop = () => cancelAnimationFrame(raf);
if (calm) { choose(2); place(.5); } else {
  // The clock runs through the meeting once, then rests on its best question.
  const from = performance.now() + 700, rest = 20 / 45, ease = x => 1 - (1 - x) ** 3;
  choose(0); place(0);
  const step = t => { const x = Math.min(1, Math.max(0, (t - from) / 5200)), f = ease(x) * rest; place(f); choose(starts.findLastIndex(s => f * talk.total >= s)); if (x < 1) raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}

/* ---------- 90 days ---------- */
const lanes = $("lanes"), aim = $("aim"); let first = null;
for (const track of ["manager", "person", "team"]) {
  const lane = el("div", "lane t-" + track), rail = el("div", "rail"); lane.append(el("h3", "", track === "person" ? "Each direct report" : TRACKS[track].name), rail);
  milestones(track).forEach((m, i, l) => {
    const b = el("button", (l[i + 1] && l[i + 1].day - m.day < 12) || m.day > 78 ? "tight" : ""); b.type = "button"; b.style.setProperty("--x", (m.day - 1) / 89); b.append(el("i"), el("span", "", m.name)); if (m.day > 78) b.classList.add("end");
    b.setAttribute("aria-label", `Day ${m.day}: ${m.name}, ${m.total} minutes`);
    const tell = () => { lanes.querySelectorAll("[aria-pressed=true]").forEach(x => x.setAttribute("aria-pressed", "false")); b.setAttribute("aria-pressed", "true"); aim.replaceChildren(el("b", "", `Day ${m.day}, ${m.name}. `), `${m.goal} ${m.total} minutes.`); };
    ["click", "focus", "pointerenter"].forEach(e => b.addEventListener(e, tell)); rail.append(b); if (track === "person" && !i) first = tell;
  });
  lanes.append(lane);
}
const scale = el("div", "days"); for (const d of [1, 30, 60, 90]) { const s = el("span", d === 90 ? "last" : "", `Day ${d}`); s.style.setProperty("--x", (d - 1) / 89); scale.append(s); } lanes.append(scale); first();

/* ---------- sealing a note ---------- */
const note = $("note"), box = $("box"), enc = new TextEncoder(); let key = null, turn = 0;
async function seal() {
  const mine = ++turn; if (!globalThis.crypto?.subtle) return void (box.textContent = "This demo needs a secure (https) page.");
  key ||= await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: crypto.getRandomValues(new Uint8Array(12)) }, key, enc.encode(note.value.padEnd(150))));
  if (mine === turn) box.textContent = btoa(String.fromCharCode(...data));
}
note.addEventListener("input", seal); seal();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
