// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v15";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=15", "js/home.js?v=15", "js/enter.js?v=15", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=15", "js/app.js?v=15", "js/plan.js?v=15", "js/vault.js?v=15", "js/quick.js?v=15", "js/backups.js?v=15", "js/office.js?v=15", "js/ms.js?v=15", "js/ui.js?v=15", "js/motion.js?v=15", "js/cloud.js?v=15", "js/config.js?v=15", "js/prep.js?v=15", "js/merge.js?v=15", "js/merge3.js?v=15", "js/history.js?v=15", "js/prep-data.js?v=15", "js/signin.js?v=15", "vendor/firebase-auth.js?v=15", "vendor/firebase-popup.js?v=15", "signin.html", "workbench/index.html", "workbench/app.css?v=15", "workbench/look.css?v=15", "workbench/app.js?v=15", "workbench/jszip.js?v=15", "workbench/pptxgen.js?v=15", "workbench/docx.js?v=15", "img/logo.svg", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
