// Keeps the app working offline. Only the app's own files are cached, never your notes.
const CACHE = "first-ninety-v17";
const FILES = ["./", "index.html", "app.html", "404.html", "css/home.css?v=17", "js/home.js?v=17", "js/enter.js?v=17", "fonts/commissioner.woff2", "img/today.webp", "css/app.css?v=17", "js/app.js?v=17", "js/plan.js?v=17", "js/vault.js?v=17", "js/quick.js?v=17", "js/backups.js?v=17", "js/office.js?v=17", "js/ms.js?v=17", "js/ui.js?v=17", "js/motion.js?v=17", "js/cloud.js?v=17", "js/config.js?v=17", "js/prep.js?v=17", "js/merge.js?v=17", "js/merge3.js?v=17", "js/history.js?v=17", "js/prep-data.js?v=17", "js/signin.js?v=17", "vendor/firebase-auth.js?v=17", "vendor/firebase-popup.js?v=17", "signin.html", "workbench/index.html", "workbench/app.css?v=17", "workbench/look.css?v=17", "workbench/app.js?v=17", "workbench/jszip.js?v=17", "workbench/pptxgen.js?v=17", "workbench/docx.js?v=17", "img/logo.svg", "img/icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("first-ninety-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
