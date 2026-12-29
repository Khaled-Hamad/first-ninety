// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v5";
const FILES = ["./", "index.html", "css/app.css?v=5", "js/app.js?v=5", "js/plan.js?v=5", "js/vault.js?v=5", "js/ui.js?v=5", "js/motion.js?v=5", "js/cloud.js?v=5", "js/config.js?v=5", "js/prep.js?v=5", "js/merge.js?v=5", "js/prep-data.js?v=5", "js/signin.js?v=5", "vendor/firebase-auth.js?v=5", "vendor/firebase-popup.js?v=5", "signin.html", "workbench/index.html", "workbench/app.css?v=5", "workbench/app.js?v=5", "workbench/jszip.js?v=5", "workbench/pptxgen.js?v=5", "workbench/docx.js?v=5", "fonts/latin.woff2", "fonts/latin-ext.woff2", "icon.svg", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
