// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v9";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=9", "js/home.js?v=9", "js/enter.js?v=9", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=9", "js/app.js?v=9", "js/plan.js?v=9", "js/vault.js?v=9", "js/ui.js?v=9", "js/motion.js?v=9", "js/cloud.js?v=9", "js/config.js?v=9", "js/prep.js?v=9", "js/merge.js?v=9", "js/merge3.js?v=9", "js/history.js?v=9", "js/prep-data.js?v=9", "js/signin.js?v=9", "vendor/firebase-auth.js?v=9", "vendor/firebase-popup.js?v=9", "signin.html", "workbench/index.html", "workbench/app.css?v=9", "workbench/app.js?v=9", "workbench/jszip.js?v=9", "workbench/pptxgen.js?v=9", "workbench/docx.js?v=9", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
