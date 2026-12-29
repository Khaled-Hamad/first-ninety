// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v7";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=7", "js/home.js?v=7", "js/enter.js?v=7", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=7", "js/app.js?v=7", "js/plan.js?v=7", "js/vault.js?v=7", "js/ui.js?v=7", "js/motion.js?v=7", "js/cloud.js?v=7", "js/config.js?v=7", "js/prep.js?v=7", "js/merge.js?v=7", "js/merge3.js?v=7", "js/history.js?v=7", "js/prep-data.js?v=7", "js/signin.js?v=7", "vendor/firebase-auth.js?v=7", "vendor/firebase-popup.js?v=7", "signin.html", "workbench/index.html", "workbench/app.css?v=7", "workbench/app.js?v=7", "workbench/jszip.js?v=7", "workbench/pptxgen.js?v=7", "workbench/docx.js?v=7", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
