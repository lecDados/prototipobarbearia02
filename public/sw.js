
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (e) =>
  e.waitUntil(self.clients.claim())
);

self.addEventListener("push", (event) => {
  let d = {};

  try {
    d = event.data.json();
  } catch (e) {}

  event.waitUntil(
    self.registration.showNotification(d.title || "Fila online", {
      body: d.body || "",
      tag: "fila",
      renotify: true,
      vibrate: [300, 150, 300, 150, 600],
      data: { url: d.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url =
    (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    }).then(async (list) => {
      const destino = new URL(url, self.location.origin);
      if (destino.origin !== self.location.origin) return;
      for (const c of list) {
        if ("focus" in c) {
          await c.navigate(destino.href);
          return c.focus();
        }
      }

      return self.clients.openWindow(destino.href);
    })
  );
});
