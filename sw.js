// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v16";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=16", "js/home.js?v=16", "js/enter.js?v=16", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=16", "js/app.js?v=16", "js/plan.js?v=16", "js/vault.js?v=16", "js/quick.js?v=16", "js/backups.js?v=16", "js/office.js?v=16", "js/ms.js?v=16", "js/ui.js?v=16", "js/motion.js?v=16", "js/cloud.js?v=16", "js/config.js?v=16", "js/prep.js?v=16", "js/merge.js?v=16", "js/merge3.js?v=16", "js/history.js?v=16", "js/prep-data.js?v=16", "js/signin.js?v=16", "vendor/firebase-auth.js?v=16", "vendor/firebase-popup.js?v=16", "signin.html", "workbench/index.html", "workbench/app.css?v=16", "workbench/look.css?v=16", "workbench/app.js?v=16", "workbench/jszip.js?v=16", "workbench/pptxgen.js?v=16", "workbench/docx.js?v=16", "img/logo.svg", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
