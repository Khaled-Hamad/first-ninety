import { Icon } from "../ui/kit";
import { soonIn, today } from "../lib/dates";
import { GUIDES } from "../lib/guides";
import { steps, type State, type Task } from "../lib/model";

// The page a task was opened from, so Back goes there.
export const came = { r: "today", name: "Today" };

// A row opens the task. Completing it happens on the task's own page.
export function TaskRow({ S, x }: { S: State; x: Task }) {
  const t = today(), p = steps(S, x.id), begun = p.done > 0 || Object.values(S.work[x.id]?.f ?? {}).some(v => v.trim());
  return <li className={"go" + (x.done ? " done" : "")}><a href={"#task-" + x.id}><i className={"state" + (x.done ? " on" : "")} style={{ "--p": p.all ? p.done / p.all : 0 } as React.CSSProperties}>{x.done && <Icon n="check" />}</i><span className="what"><b dir="auto">{x.text}</b><small>{x.done ? "Done" : <><span className={x.due < t ? "late" : ""}>{x.due < t ? "Was due " + soonIn(x.due) : x.due === t ? "Due today" : "By " + soonIn(x.due)}</span>{p.done > 0 ? `, ${p.done} of ${p.all} steps done` : begun ? ", started" : GUIDES[x.id] ? `, about ${GUIDES[x.id].min} min` : ""}</>}</small>{x.note && <small dir="auto">{x.note}</small>}</span><Icon n="right" /></a></li>;
}
