import { useSyncExternalStore } from "react";
// Pages are plain #names, such as #plan or #person-ab12.
const read = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } };
export const useRoute = () => useSyncExternalStore(f => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, read);
// The owner's private page on claude.ai for improving a text. It runs on their own Claude plan and opens for nobody else.
export const CLAUDE = "https://claude.ai/artifact/6szY3zgBxTVYrgAYMKWCMe";
export const go = (r: string) => { location.hash = encodeURIComponent(r); };
