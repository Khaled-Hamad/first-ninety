import { useSyncExternalStore } from "react";
// Pages are plain #names, such as #plan or #person-ab12.
const read = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } };
export const useRoute = () => useSyncExternalStore(f => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, read);
export const go = (r: string) => { location.hash = encodeURIComponent(r); };
