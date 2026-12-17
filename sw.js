/* Monkey Scout service worker: app-shell caching, offline page fallback and Web Push. */
const CACHE_PREFIX = "monkey-scout-";
const CACHE_NAME = "monkey-scout-app-v4";
const APP_SHELL = [
  "/",
  "/index.html",
  "/dashboard.html",
  "/settings.html",
  "/notification.html",
  "/forget-password.html",
  "/verify.html",
  "/manifest.json",
  "/pwa.js",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
  "/favicon-32x32.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache each available app-shell resource independently so one missing
    // optional icon/page does not prevent the service worker from installing.
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, {cache: "reload"});
        if (response.ok) await cache.put(path, response);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

function offlinePageFor(requestUrl, cache) {
  const url = new URL(requestUrl);
  const pathname = url.pathname || "/";
  const candidates = [pathname];

  // GitHub Pages extensionless routes can map back to their .html files.
  if (!pathname.endsWith("/") && !/\.[a-z0-9]+$/i.test(pathname)) {
    candidates.push(pathname + ".html");
  }
  if (pathname.endsWith("/")) candidates.push(pathname + "index.html");
  if (pathname === "/") candidates.push("/index.html");

  return (async () => {
    for (const candidate of candidates) {
      const cached = await cache.match(candidate);
      if (cached) return cached;
    }
    return cache.match("/");
  })();
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API, authentication, recovery, or other server actions.
  if (url.pathname.startsWith("/api/") ||
      url.pathname.startsWith("/recovery/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const pathname = url.pathname || "/";
      let cached = await cache.match(request, { ignoreSearch: true });

      // Clean URLs (for example /dashboard) may have an .html cache entry.
      if (!cached && !pathname.endsWith("/") && !/\.[a-z0-9]+$/i.test(pathname)) {
        cached = await cache.match(pathname + ".html");
      }
      if (!cached && pathname === "/") cached = await cache.match("/index.html");

      // Refresh in the background. Do not make the user wait for cache.put().
      const refresh = fetch(request).then(async response => {
        if (response && response.ok) {
          const copy = response.clone();
          event.waitUntil(cache.put(request, copy));
          if (!/\.[a-z0-9]+$/i.test(pathname) && !pathname.endsWith("/")) {
            event.waitUntil(cache.put(pathname + ".html", response.clone()));
          }
        }
        return response;
      });
      event.waitUntil(refresh.then(() => undefined).catch(() => undefined));

      // Serve a cached page immediately when available.
      if (cached) return cached;

      try {
        return await refresh;
      } catch (_) {
        const fallback = await offlinePageFor(request.url, cache);
        return fallback || new Response(
          "You are offline. Reconnect to the internet and try again.",
          {status: 503, headers: {"Content-Type": "text/plain; charset=utf-8"}}
        );
      }
    })());
    return;
  }

  // Same-origin static resources: cache-first, then update the cache.
  if (/\.(?:html|png|jpg|jpeg|webp|svg|ico|css|js|json|woff2?)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) {
        fetch(request).then(response => {
          if (response && response.ok) cache.put(request, response.clone());
        }).catch(() => {});
        return cached;
      }
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return new Response("", {status: 504, statusText: "Offline"});
      }
    })());
  }
});

/* Keep Web Push notifications working with the existing backend. */
self.addEventListener("push", event => {
  let data = {
    title: "Monkey Scout",
    body: "You have a new update.",
    url: "/dashboard.html",
    tag: "monkey-scout",
    icon: "/icon-192.png"
  };
  try {
    if (event.data) data = {...data, ...event.data.json()};
  } catch (_) {
    try { data.body = event.data ? event.data.text() : data.body; } catch (_) {}
  }

  event.waitUntil(self.registration.showNotification(data.title || "Monkey Scout", {
    body: data.body || "",
    icon: data.icon || "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || "monkey-scout",
    data: {url: data.url || "/dashboard.html"},
    renotify: true
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/dashboard.html";
  event.waitUntil((async () => {
    const windows = await clients.matchAll({type: "window", includeUncontrolled: true});
    for (const client of windows) {
      if ("focus" in client) {
        await client.focus();
        if (client.navigate) {
          try { await client.navigate(target); } catch (_) {}
        }
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});
