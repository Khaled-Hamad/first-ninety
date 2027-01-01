// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v23";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=23", "js/home.js?v=23", "js/enter.js?v=23", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=23", "js/app.js?v=23", "js/plan.js?v=23", "js/vault.js?v=23", "js/quick.js?v=23", "js/backups.js?v=23", "js/office.js?v=23", "js/ms.js?v=23", "js/work.js?v=23", "js/ui.js?v=23", "js/motion.js?v=23", "js/cloud.js?v=23", "js/config.js?v=23", "js/prep.js?v=23", "js/merge.js?v=23", "js/merge3.js?v=23", "js/history.js?v=23", "js/prep-data.js?v=23", "js/signin.js?v=23", "vendor/firebase-auth.js?v=23", "vendor/firebase-popup.js?v=23", "signin.html", "workbench/index.html", "workbench/app.css?v=23", "workbench/look.css?v=23", "workbench/app.js?v=23", "workbench/jszip.js?v=23", "workbench/pptxgen.js?v=23", "workbench/docx.js?v=23", "img/logo.svg", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
