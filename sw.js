// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v24";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=24", "js/home.js?v=24", "js/enter.js?v=24", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=24", "js/app.js?v=24", "js/plan.js?v=24", "js/vault.js?v=24", "js/quick.js?v=24", "js/backups.js?v=24", "js/office.js?v=24", "js/ms.js?v=24", "js/work.js?v=24", "js/ui.js?v=24", "js/motion.js?v=24", "js/cloud.js?v=24", "js/config.js?v=24", "js/prep.js?v=24", "js/merge.js?v=24", "js/merge3.js?v=24", "js/history.js?v=24", "js/prep-data.js?v=24", "js/signin.js?v=24", "vendor/firebase-auth.js?v=24", "vendor/firebase-popup.js?v=24", "signin.html", "workbench/index.html", "workbench/app.css?v=24", "workbench/look.css?v=24", "workbench/app.js?v=24", "workbench/jszip.js?v=24", "workbench/pptxgen.js?v=24", "workbench/docx.js?v=24", "img/logo.svg", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
