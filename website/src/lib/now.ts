// What is waiting and what comes next. Home shows the top of it, and Today shows and works through all of it, so both always agree.
import { add, soon, soonIn, today } from "./dates";
import { dayOf, roleParts, tasks, upcoming, withWhom, type Meeting, type State } from "./model";
import { needs } from "./more";
import { FIRST, duties, round } from "./rounds";

export type Row = { k: string; t: string; s: string; h: string; late?: boolean };
export function now(S: State) {
  const t = today(), ahead = dayOf(S) < 1, day = dayOf(S), shut = !!round(S, FIRST).closed, plan = shut ? [] : tasks(S), jobs = duties(S), steps = jobs.filter(x => x.due <= t), up = upcoming(S), n = up[0];
  const due = plan.filter(x => !x.done && (ahead ? x.stage === "pre" : x.stage !== "pre" && x.due <= t)), owed = S.promises.filter(p => !p.done && p.by === "me" && p.due && p.due <= t), theirs = S.promises.filter(p => !p.done && p.by === "them" && p.due && p.due <= t);
  const asks = day >= 1 && day <= 30 ? roleParts(S).filter(p => !p.done) : [], team = ahead ? [] : needs(S), count = steps.length + due.length + owed.length + team.length + theirs.length + asks.length;
  const week = [...jobs.filter(x => x.due > t && x.due <= add(t, 7)).map(x => ({ k: x.k, d: x.due, t: x.t, s: x.s, h: x.h })), ...plan.filter(x => !x.done && x.due > t && x.due <= add(t, 7)).map(x => ({ k: x.id, d: x.due, t: x.text, s: "Task", h: "#task-" + x.id })), ...up.filter(x => x.date > t && x.date <= add(t, 7) && x !== n).map(x => ({ k: x.key, d: x.date, t: withWhom(S, x.tpl as Meeting, x.pid), s: x.tpl.name, h: "#meet-" + x.key })), ...S.promises.filter(p => !p.done && p.due > t && p.due <= add(t, 7)).map(p => ({ k: p.id, d: p.due, t: p.text, s: p.by === "me" ? "You promised" : "Promised to you", h: "#promises" }))].sort((a, b) => a.d.localeCompare(b.d)).slice(0, 7);
  return { n, asks, owed, theirs, team, steps, due, week, count, jobs };
}
export const whoIs = (S: State, id: string) => S.people.find(x => x.id === id)?.name ?? (id === "team" ? "The team" : id === "boss" ? S.me.boss || "Your manager" : id);
// The same things as plain rows that lead to their page, the late ones first.
export function rows(S: State, N = now(S)): Row[] {
  const t = today(), when = (d: string, was = "Was due ", is = "Due ") => (d < t ? was : is) + soonIn(d);
  const l: Row[] = [...N.owed.map(p => ({ k: p.id, t: p.text, s: `You promised ${whoIs(S, p.who)}, ${when(p.due, "due ", "due ")}`, h: "#promises", late: p.due < t })), ...N.team.map(x => ({ k: x.k, t: x.t, s: x.s, h: x.h })), ...N.theirs.map(p => ({ k: p.id, t: p.text, s: `${whoIs(S, p.who)} promised you, ${when(p.due, "due ", "due ")}`, h: "#promises", late: p.due < t })), ...N.steps.map(x => ({ k: x.k, t: x.t, s: `${x.s}, ${when(x.due, "was due ", "due ")}`, h: x.h, late: x.due < t })), ...N.due.map(x => ({ k: x.id, t: x.text, s: when(x.due, "Was due ", dayOf(S) < 1 ? "By " : "Due "), h: "#task-" + x.id, late: x.due < t })), ...N.asks.map(p => ({ k: p.id, t: p.t, s: "Find out your role", h: "#role" }))];
  return [...l.filter(x => x.late), ...l.filter(x => !x.late)];
}
export const ahead = (N: ReturnType<typeof now>): Row[] => N.week.map(x => ({ k: x.k, t: x.t, s: `${soon(x.d)}. ${x.s}`, h: x.h }));
