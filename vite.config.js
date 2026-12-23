import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

// GitHub Pages has no SPA fallback: hard-refreshing a client-side route like
// /splurge/people returns a 404 before the service worker takes over. Emitting
// a 404.html that is a copy of the app shell lets Pages serve the SPA for any
// unmatched path; the router then renders the correct route.
function spaFallback() {
  return {
    name: 'spa-404-fallback',
    closeBundle() {
      // Resolved against the project root (cwd during `vite build`).
      const index = resolve('dist/index.html')
      const notFound = resolve('dist/404.html')
      if (existsSync(index)) copyFileSync(index, notFound)
    },
  }
}

// public/sw.js is copied verbatim into dist/. After the bundle is written, stamp
// it with a version derived from the content-hashed asset names (so it changes
// exactly when the app changes) and the list of JS/CSS files to precache.
function stampServiceWorker() {
  return {
    name: 'stamp-service-worker',
    apply: 'build',
    writeBundle(_options, bundle) {
      const swPath = resolve('dist/sw.js')
      if (!existsSync(swPath)) return
      // The fonts are copied from public/ rather than emitted into the
      // bundle, so they are not in `bundle` and have to be named. They are
      // precached deliberately: they are now same-origin, which is the whole
      // point of self-hosting them — a cross-origin font response is opaque
      // and a service worker cannot cache it, so every cold start re-fetched
      // them and offline fell back to system faces.
      const STATIC = [
        'fonts/instrument-serif.woff2',
        'fonts/instrument-serif-ext.woff2',
        'fonts/instrument-serif-italic.woff2',
        'fonts/instrument-serif-italic-ext.woff2',
        'fonts/instrument-sans-var.woff2',
        'fonts/instrument-sans-var-ext.woff2',
        'fonts/plex-mono-400.woff2',
        'fonts/plex-mono-400-ext.woff2',
        'fonts/plex-mono-500.woff2',
        'fonts/plex-mono-500-ext.woff2',
        'grain.png',
      ]
      const assets = Object.keys(bundle)
        .filter((f) => /\.(js|css)$/.test(f))
        .concat(STATIC)
        .sort()
      const version = createHash('sha1').update(assets.join('|')).digest('hex').slice(0, 10)
      const sw = readFileSync(swPath, 'utf8')
        .replace('__BUILD_VERSION__', version)
        .replace('"__PRECACHE_ASSETS__"', JSON.stringify(assets.map((f) => './' + f)))
      writeFileSync(swPath, sw)
    },
  }
}

// https://vite.dev/config/
// Use the repo sub-path only for production builds (GitHub Pages serves the
// app from /splurge/). In dev we serve from root so the dev server and
// tooling don't have to deal with a redirect.
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), spaFallback(), stampServiceWorker()],
  // `vite preview` serves the BUILT app, so it needs the built base. Keying
  // only on `command === 'build'` left preview mounted at / while the HTML it
  // served referenced /splurge/, so every asset 404'd and the page came up
  // blank — which looks exactly like the app being broken.
  base: command === 'build' || isPreview ? '/splurge/' : '/',
}))
