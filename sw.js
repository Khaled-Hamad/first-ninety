// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v28";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=28", "js/home.js?v=28", "js/enter.js?v=28", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=28", "js/app.js?v=28", "js/plan.js?v=28", "js/vault.js?v=28", "js/quick.js?v=28", "js/backups.js?v=28", "js/office.js?v=28", "js/ms.js?v=28", "js/work.js?v=28", "js/role.js?v=28", "js/ui.js?v=28", "js/motion.js?v=28", "js/cloud.js?v=28", "js/config.js?v=28", "js/prep.js?v=28", "js/merge.js?v=28", "js/merge3.js?v=28", "js/history.js?v=28", "js/prep-data.js?v=28", "js/signin.js?v=28", "vendor/firebase-auth.js?v=28", "vendor/firebase-popup.js?v=28", "signin.html", "workbench/index.html", "workbench/app.css?v=28", "workbench/look.css?v=28", "workbench/app.js?v=28", "workbench/jszip.js?v=28", "workbench/pptxgen.js?v=28", "workbench/docx.js?v=28", "img/logo.svg", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
