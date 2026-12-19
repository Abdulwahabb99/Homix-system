/// <reference lib="webworker" />
/* eslint-disable no-restricted-globals */

// Built by react-scripts (Workbox InjectManifest) into build/service-worker.js.
// Only runs in production builds; see src/pwa.ts for registration.
//
// Caching policy:
// - App shell (JS/CSS/HTML/media from the build) is precached, so the app opens
//   instantly and works on flaky mobile connections.
// - API calls and socket traffic are NEVER cached: they go to another origin and
//   this worker does not intercept them, so business data is always live.

import { clientsClaim } from "workbox-core";
import { ExpirationPlugin } from "workbox-expiration";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { precacheAndRoute, createHandlerBoundToURL } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, StaleWhileRevalidate } from "workbox-strategies";

declare const self: ServiceWorkerGlobalScope;

clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);

// SPA navigation: serve index.html for app routes (e.g. /orders/12) so deep links
// and reloads work inside the installed app, including offline.
const fileExtensionRegexp = /\/[^/?]+\.[^/]+$/;
registerRoute(({ request, url }) => {
  if (request.mode !== "navigate") return false;
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/_")) return false;
  if (fileExtensionRegexp.test(url.pathname)) return false;
  return true;
}, createHandlerBoundToURL(`${process.env.PUBLIC_URL}/index.html`));

// Same-origin images in /public (icons, logos) that are not part of the build.
registerRoute(
  ({ url, request }) => url.origin === self.location.origin && request.destination === "image",
  new StaleWhileRevalidate({
    cacheName: "images",
    plugins: [new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 30 * 24 * 60 * 60 })],
  })
);

// Google Fonts stylesheets (Cairo, Noto Sans Arabic, Inter, Material Icons).
registerRoute(
  ({ url }) => url.origin === "https://fonts.googleapis.com",
  new StaleWhileRevalidate({ cacheName: "google-fonts-stylesheets" })
);

// Google Fonts files: immutable, cache for a year.
registerRoute(
  ({ url }) => url.origin === "https://fonts.gstatic.com",
  new CacheFirst({
    cacheName: "google-fonts-webfonts",
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 365 * 24 * 60 * 60 }),
    ],
  })
);

// The page asks a waiting worker to take over when the user taps "update".
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
