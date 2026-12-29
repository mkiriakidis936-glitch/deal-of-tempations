import React from 'react'
import { reportError } from '@/lib/reportError'
import ReactDOM from 'react-dom/client'
import '@/app.css'
import '@/design/ui.css'
import '@/design/movie.css'
import '@/design/game-motion.css'
import '@/design/show.css'
import '@/design/modern.css' // 14.0.0
import '@/design/suite.css' // 19.0.0 · εμφάνιση σουίτας
import '@/design/one.css' // 26.0.0 · ενιαίο στυλ TV/Tablet/κινητού
import '@/design/gamescreen.css' // 29.4.0 · εφαρμογή, όχι σελίδα (TV/Tablet/κινητό)
import '@/design/videogame.css' // 30.0.0 · TV σαν video game
import '@/design/tokens.css' // 6.0.0 · ένα σύστημα σχεδίασης, δύο παλέτες
import '@/design/v702.css'; // 7.0.2 · μόνο διάταξη
import '@/design/v810.css'; // 8.1.0 · είσοδος κινητού και LIVE ψηφοφορία
import '@/design/stage164.css';
import '@/design/device-summer.css'; // 26.1.1 · ☀️ φωτεινό Tablet & TV (μετά από όλα τα css)
import '@/lib/push' // πιάνει νωρίς το «Εγκατάσταση εφαρμογής» του browser
import { loadMedia, subscribeMediaRefresh } from '@/lib/media'
import { installAutoFocal } from '@/lib/photoFit'
import { installWholePhotos } from '@/lib/wholePhoto' // 23.0.4
import { showsOpenPhoto } from '@/lib/publicPaths'
// 27.1.0 · φωτογραφία στο άνοιγμα: μόνο στις οθόνες της εφαρμογής, όχι σε σελίδες πελατισσών ή προεπισκοπήσεις
const OpenPhoto = React.lazy(() => import('@/components/shared/OpenPhoto'))

// 29.3.0 · χωρίς «ελαφριά λειτουργία Smart TV»: η TV έχει πάντα την πλήρη εμφάνιση.

// PWA + push: service worker (μόνο στο deploy, όχι στο npm run dev)
if (!window.__sim17 && import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

// Μετά από νέο deploy μια ανοιχτή σελίδα μπορεί να ζητήσει αρχεία που δεν υπάρχουν πια: μία αυτόματη επαναφόρτωση.
const RELOAD_KEY = 'dot_chunk_reload_at'
function reloadForNewBuild() {
  let last = 0
  try { last = Number(sessionStorage.getItem(RELOAD_KEY)) || 0 } catch { /* χωρίς storage */ }
  if (Date.now() - last < 30000) return
  try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())) } catch { /* χωρίς storage */ }
  window.location.reload()
}
window.addEventListener('error', (event) => { if (event.error || event.message) reportError('window', event.error || event.message) })
window.addEventListener('vite:preloadError', (event) => { event.preventDefault(); reloadForNewBuild() })
window.addEventListener('unhandledrejection', (event) => {
  if (/dynamically imported module|Importing a module script failed|error loading dynamically/i.test(String(event.reason?.message || event.reason))) reloadForNewBuild()
  else reportError('promise', event.reason)
})

// Ξεκινά παράλληλα η λήψη του App και των media overrides.
// Το React αποδίδεται αφού εφαρμοστούν τα overrides (ή η τελευταία γνωστή ρύθμιση από cache),
// ώστε να μη φανεί προσωρινά το αρχικό περιεχόμενο αντί για τις ρυθμίσεις του Admin.
const appPromise = window.__sim17 ? import('@/simulator/Device.jsx') : import('@/App.jsx');

// Όταν τα media φτάσουν αργότερα (αργό δίκτυο) ή αλλάξουν από το Admin σε στατική σελίδα,
// η εφαρμογή ξανα-σχεδιάζεται ώστε να δείξει τα σωστά αρχεία χωρίς χειροκίνητο refresh.
function Root({ App }) {
  const [rev, setRev] = React.useState(0);
  React.useEffect(() => subscribeMediaRefresh((kind) => { if (kind === 'remount') setRev((n) => n + 1); }), []);
  return <><App key={rev} />{!window.__sim17 && showsOpenPhoto() && <React.Suspense fallback={null}><OpenPhoto /></React.Suspense>}</>;
}

Promise.allSettled([loadMedia()]).finally(async () => {
  let App
  try { ({ default: App } = await appPromise) } catch { reloadForNewBuild(); return }
  ReactDOM.createRoot(document.getElementById('root')).render(<Root App={App} />)
  try { installAutoFocal(document.body) } catch { /* 15.15.0 · σωστό κάδρο φωτογραφιών */ }
  try { installWholePhotos(document.body) } catch { /* 23.0.4 · ολόκληρες φωτογραφίες παντού */ }
})
