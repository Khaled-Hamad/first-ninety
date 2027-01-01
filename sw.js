// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v26";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=26", "js/home.js?v=26", "js/enter.js?v=26", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=26", "js/app.js?v=26", "js/plan.js?v=26", "js/vault.js?v=26", "js/quick.js?v=26", "js/backups.js?v=26", "js/office.js?v=26", "js/ms.js?v=26", "js/work.js?v=26", "js/ui.js?v=26", "js/motion.js?v=26", "js/cloud.js?v=26", "js/config.js?v=26", "js/prep.js?v=26", "js/merge.js?v=26", "js/merge3.js?v=26", "js/history.js?v=26", "js/prep-data.js?v=26", "js/signin.js?v=26", "vendor/firebase-auth.js?v=26", "vendor/firebase-popup.js?v=26", "signin.html", "workbench/index.html", "workbench/app.css?v=26", "workbench/look.css?v=26", "workbench/app.js?v=26", "workbench/jszip.js?v=26", "workbench/pptxgen.js?v=26", "workbench/docx.js?v=26", "img/logo.svg", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
