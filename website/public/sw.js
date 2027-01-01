// Shows the morning reminder while the site is closed. It keeps no pages and no records.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => { let d = {}; try { d = e.data.json(); } catch { /* an empty message still shows */ } e.waitUntil(self.registration.showNotification(d.title || "Manager360", { body: d.body || "Something is due today.", icon: "/icon-192.png", badge: "/icon-192.png", tag: "today" })); });
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : self.clients.openWindow("/#today"))); });
