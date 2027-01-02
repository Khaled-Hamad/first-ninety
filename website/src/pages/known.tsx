// What you know about one person, on their page.
import P from "../prep.json";
import { Fields, Live } from "../ui/forms";
import { into, put } from "../lib/more";
import type { State } from "../lib/model";
import { store } from "../lib/store";
export function Known({ S, pid }: { S: State; pid: string }) { const n = P.NOTES.filter(x => S.more?.people?.[pid]?.about?.[x.id]).length; return <details className="fold"><summary><b>What you know about them</b> <small>{n} of {P.NOTES.length} filled in</small></summary><Fields>{P.NOTES.map(x => <Live key={x.id} S={S} f={{ k: "about/" + x.id, l: x.label, t: "textarea", rows: 2 }} rec={S.more?.people?.[pid] ?? {}} save={(k, v) => store.edit(s => put(into(s, "people", pid), k, v))} />)}</Fields></details>; }
