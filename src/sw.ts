/// <reference lib="webworker" />
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare let self: ServiceWorkerGlobalScope

/**
 * LevelUp service worker (injectManifest strategy — the precache manifest is
 * injected by vite-plugin-pwa at build time).
 *
 * - App shell, fonts and icons are precached: the app fully works offline.
 * - SPA navigations fall back to the precached index.html.
 * - Updates are prompt-based: the app posts `SKIP_WAITING` only when the user
 *   accepts the "Muat ulang" toast (registerType: 'prompt').
 */

precacheAndRoute(self.__WB_MANIFEST)

cleanupOutdatedCaches()

registerRoute(
  new NavigationRoute(createHandlerBoundToURL('index.html'), {
    denylist: [/^\/sw\.js$/, /^\/manifest\.webmanifest$/],
  }),
)

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})
