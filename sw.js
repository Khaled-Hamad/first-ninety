// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v22";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=22", "js/home.js?v=22", "js/enter.js?v=22", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=22", "js/app.js?v=22", "js/plan.js?v=22", "js/vault.js?v=22", "js/quick.js?v=22", "js/backups.js?v=22", "js/office.js?v=22", "js/ms.js?v=22", "js/work.js?v=22", "js/ui.js?v=22", "js/motion.js?v=22", "js/cloud.js?v=22", "js/config.js?v=22", "js/prep.js?v=22", "js/merge.js?v=22", "js/merge3.js?v=22", "js/history.js?v=22", "js/prep-data.js?v=22", "js/signin.js?v=22", "vendor/firebase-auth.js?v=22", "vendor/firebase-popup.js?v=22", "signin.html", "workbench/index.html", "workbench/app.css?v=22", "workbench/look.css?v=22", "workbench/app.js?v=22", "workbench/jszip.js?v=22", "workbench/pptxgen.js?v=22", "workbench/docx.js?v=22", "img/logo.svg", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
