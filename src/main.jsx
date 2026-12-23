import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

/**
 * The service worker, in a build and never in dev.
 *
 * This used to be an inline script in index.html, which cannot see the build
 * mode — so the dev server registered it too. public/sw.js is served verbatim
 * there, meaning its cache name stays the literal `splurge-__BUILD_VERSION__`:
 * one bucket that never changes and therefore never invalidates. It cached the
 * dev server's JS and went on serving it after every edit, so the page showed
 * code that had already been changed. That cost real debugging time more than
 * once — a fix that worked looked like a fix that did nothing.
 *
 * `import.meta.env.PROD` is true for `vite build` and so for `vite preview`
 * too, which is the point: offline behaviour stays testable locally against
 * the built app, where the cache name is properly stamped.
 *
 * The dev branch is not a no-op. Anyone whose browser registered the old one
 * still has it, and it would keep serving stale assets until manually cleared,
 * so dev actively tears it down.
 */
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
    })
  } else {
    navigator.serviceWorker.getRegistrations()
      .then((rs) => Promise.all(rs.map((r) => r.unregister())))
      .then(() => (window.caches ? caches.keys() : []))
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('splurge-')).map((k) => caches.delete(k)),
      ))
      .catch(() => {})
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
