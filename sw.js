/* Monkey Scout service worker; preserves Web Push notifications. */
const CACHE_NAME = "monkey-scout-static-v3";
const STATIC_ASSETS = ["/", "/manifest.json", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/favicon-32x32.png", "/monkeyscoutlogo.png"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(STATIC_ASSETS);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("monkey-scout-static-") && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.mode === "navigate" ||
      url.pathname.startsWith("/api/") || url.pathname.startsWith("/recovery/")) return;
  if (/\.(?:png|jpg|jpeg|webp|svg|ico|css|js|woff2?)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const network = fetch(request).then(response => {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      }).catch(() => cached);
      return cached || network;
    })());
  }
});
self.addEventListener("push", event => {
  let data = {title:"Monkey Scout",body:"You have a new update.",url:"/dashboard.html",tag:"monkey-scout",icon:"/icon-192.png"};
  try { if (event.data) data = {...data,...event.data.json()}; }
  catch (_) { try { data.body = event.data ? event.data.text() : data.body; } catch (_) {} }
  event.waitUntil(self.registration.showNotification(data.title || "Monkey Scout", {
    body:data.body || "", icon:data.icon || "/icon-192.png", badge:"/icon-192.png",
    tag:data.tag || "monkey-scout", data:{url:data.url || "/dashboard.html"}, renotify:true
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/dashboard.html";
  event.waitUntil((async () => {
    const wins = await clients.matchAll({type:"window",includeUncontrolled:true});
    for (const client of wins) {
      if ("focus" in client) {
        await client.focus();
        if (client.navigate) { try { await client.navigate(target); } catch (_) {} }
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});
