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
import '@/lib/push' // πιάνει νωρίς το «Εγκατάσταση εφαρμογής» του browser
import { loadMedia, subscribeMediaRefresh } from '@/lib/media'
import { loadCustomModes } from '@/lib/customModes'
import { isSmartTV } from '@/lib/three3d'
import { installAutoFocal } from '@/lib/photoFit'

// 13.1.0 · Smart TV (Samsung Tizen, LG webOS…) ή ?lite=1: ελαφρύ οπτικό στρώμα (χωρίς backdrop blur, που κολλάει τις TV).
try {
  const q = new URLSearchParams(window.location.search).get('lite')
  if (q === '1' || (q !== '0' && isSmartTV())) document.documentElement.classList.add('dt-lite')
} catch { /* τίποτα */ }

// PWA + push: service worker (μόνο στο deploy, όχι στο npm run dev)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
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
const appPromise = import('@/App.jsx');

// Όταν τα media φτάσουν αργότερα (αργό δίκτυο) ή αλλάξουν από το Admin σε στατική σελίδα,
// η εφαρμογή ξανα-σχεδιάζεται ώστε να δείξει τα σωστά αρχεία χωρίς χειροκίνητο refresh.
function Root({ App }) {
  const [rev, setRev] = React.useState(0);
  React.useEffect(() => subscribeMediaRefresh((kind) => { if (kind === 'remount') setRev((n) => n + 1); }), []);
  return <App key={rev} />;
}

Promise.allSettled([loadMedia(), Promise.race([loadCustomModes(), new Promise((resolve) => setTimeout(resolve, 4000))])]).finally(async () => {
  let App
  try { ({ default: App } = await appPromise) } catch { reloadForNewBuild(); return }
  ReactDOM.createRoot(document.getElementById('root')).render(<Root App={App} />)
  try { installAutoFocal(document.body) } catch { /* 15.15.0 · σωστό κάδρο φωτογραφιών */ }
})
