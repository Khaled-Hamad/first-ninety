// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v6";
const FILES = ["./", "index.html", "css/app.css?v=6", "js/app.js?v=6", "js/plan.js?v=6", "js/vault.js?v=6", "js/ui.js?v=6", "js/motion.js?v=6", "js/cloud.js?v=6", "js/config.js?v=6", "js/prep.js?v=6", "js/merge.js?v=6", "js/prep-data.js?v=6", "js/signin.js?v=6", "vendor/firebase-auth.js?v=6", "vendor/firebase-popup.js?v=6", "signin.html", "workbench/index.html", "workbench/app.css?v=6", "workbench/app.js?v=6", "workbench/jszip.js?v=6", "workbench/pptxgen.js?v=6", "workbench/docx.js?v=6", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
