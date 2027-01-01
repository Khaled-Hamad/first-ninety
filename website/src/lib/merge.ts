// Combines two devices' changes. Each is compared with the last copy they agreed on. Lists are matched by id.
// clash is called when both changed the same detail; this device's wording is kept and the other copy is saved as a version.
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isList = (x: unknown): x is { id: string }[] => Array.isArray(x) && x.every(i => isObj(i) && typeof i.id === "string");

export function merge3<T>(base: T, mine: T, theirs: T, clash: () => void): T { return join(base, mine, theirs, clash) as T; }
function join(base: unknown, mine: unknown, theirs: unknown, clash: () => void): unknown {
  if (same(mine, theirs) || same(theirs, base)) return mine;
  if (same(mine, base)) return theirs;
  if (isList(mine) && isList(theirs) && (base === undefined || isList(base))) {
    const b = new Map((base as { id: string }[] ?? []).map(x => [x.id, x])), m = new Map(mine.map(x => [x.id, x])), t = new Map(theirs.map(x => [x.id, x])), out: unknown[] = [];
    for (const id of new Set([...mine.map(x => x.id), ...theirs.map(x => x.id)])) {
      const x = pick(b.get(id), m.get(id), t.get(id), clash); if (x !== undefined) out.push(x);
    }
    return out;
  }
  if (isObj(mine) && isObj(theirs) && (base === undefined || isObj(base))) {
    const b = (base ?? {}) as Record<string, unknown>, out: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) { const x = pick(b[k], mine[k], theirs[k], clash); if (x !== undefined) out[k] = x; }
    return out;
  }
  clash(); return mine;
}
// A deletion wins only over an item the other device left alone.
function pick(b: unknown, m: unknown, t: unknown, clash: () => void): unknown {
  if (m === undefined) return b === undefined ? t : same(t, b) ? undefined : t;
  if (t === undefined) return b === undefined ? m : same(m, b) ? undefined : m;
  return join(b, m, t, clash);
}
