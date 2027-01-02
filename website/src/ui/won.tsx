// The message after something is finished: how far the stage is now, with a little paper for the moment.
import { useEffect } from "react";
import { STAGES, tasks, type State } from "../lib/model";
import { Icon } from "./kit";
import { burst } from "./motion";
import { Hill } from "./scene";
import { world } from "../world/host";

const WINS = ["Task done", "Promise kept", "Meeting saved", "Marked as done", "Marked as met"];
export const isWin = (t: string) => WINS.includes(t) || / is closed$/.test(t);
export function Won({ S, text, r, undo }: { S: State; text: string; r: string; undo?: () => void }) {
  const all = tasks(S), x = text === "Task done" && r.startsWith("task-") ? all.find(t => t.id === r.slice(5)) : undefined, l = x ? all.filter(t => t.stage === x.stage) : [], n = l.filter(t => t.done).length, stage = STAGES.find(s => s.id === x?.stage)?.name ?? "", full = l.length > 0 && n === l.length, big = full || / is closed$/.test(text);
  const kept = S.promises.filter(p => p.done).length, held = S.sessions.filter(s => s.done).length, sub = x ? full ? `Everything in "${stage}" is done` : `${n} of ${l.length} in "${stage}"` : text === "Promise kept" && kept > 1 ? `${kept} kept so far` : text === "Meeting saved" && held > 1 ? `${held} meetings held so far` : "";
  useEffect(() => { world.w?.pulse(); burst(big ? 44 : 18); }, []);
  return <div className="toast win" role="status">{x ? <Hill p={n / l.length} from={(n - 1) / l.length} h={58} label={sub} /> : <span className="ok-t"><Icon n="check" /></span>}<span><b>{text}</b>{sub && <small>{sub}</small>}</span>{undo && <button onClick={undo}>Undo</button>}</div>;
}
