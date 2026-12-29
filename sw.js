// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v11";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=11", "js/home.js?v=11", "js/enter.js?v=11", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=11", "js/app.js?v=11", "js/plan.js?v=11", "js/vault.js?v=11", "js/ui.js?v=11", "js/motion.js?v=11", "js/cloud.js?v=11", "js/config.js?v=11", "js/prep.js?v=11", "js/merge.js?v=11", "js/merge3.js?v=11", "js/history.js?v=11", "js/prep-data.js?v=11", "js/signin.js?v=11", "vendor/firebase-auth.js?v=11", "vendor/firebase-popup.js?v=11", "signin.html", "workbench/index.html", "workbench/app.css?v=11", "workbench/look.css?v=11", "workbench/app.js?v=11", "workbench/jszip.js?v=11", "workbench/pptxgen.js?v=11", "workbench/docx.js?v=11", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
