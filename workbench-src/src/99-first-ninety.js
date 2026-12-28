/* =====================================================================
   First Ninety: Manager 360 runs inside the unlocked app and saves through
   it, so records are encrypted before they reach storage or the cloud.
   ===================================================================== */
async function initStorage() {
  let B = null;
  try { B = window.parent !== window && window.parent.firstNinetyBridge; } catch (e) { B = null; }
  if (!B) { location.replace('../#m360'); return new Promise(() => {}); }
  ENV.embedded = false;
  IDB.get = k => B.get(k);
  IDB.set = (k, v) => k === 'dirHandle' ? Promise.resolve(true) : B.set(k, v);
  IDB.del = k => B.del(k);
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => B.touch(), true));
  Store.backend = 'idb';
}
