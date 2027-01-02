import { useSyncExternalStore } from "react";
import { turn } from "../ui/motion";
// Pages are plain #names, such as #plan or #person-ab12.
const read = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } };
let was = typeof location === "undefined" ? "" : read();
export const useRoute = () => useSyncExternalStore(f => { const g = () => { const a = was; was = read(); turn(a, was, f); }; addEventListener("hashchange", g); return () => removeEventListener("hashchange", g); }, read);
// The owner's private page on claude.ai for improving a text. It runs on their own Claude plan and opens for nobody else.
export const CLAUDE = "https://claude.ai/artifact/6szY3zgBxTVYrgAYMKWCMe";
export const go = (r: string) => { location.hash = encodeURIComponent(r); };
