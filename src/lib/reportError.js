// Σφάλματα από TV, κινητά και Tablet → server (Admin → Υγεία), ώστε να φαίνεται αμέσως αν χαλάει κάτι στο live.
// Το ίδιο μήνυμα στέλνεται μία φορά ανά λεπτό· το πολύ 15 ανά άνοιγμα σελίδας.
const sentAt = new Map();
let total = 0;

export function reportError(kind, error, extra = '') {
  try {
    const message = String(error?.message || error || '').slice(0, 300);
    if (!message || total >= 15) return;
    const key = `${kind}|${message}`;
    if (Date.now() - (sentAt.get(key) || 0) < 60000) return;
    sentAt.set(key, Date.now());
    total += 1;
    const body = JSON.stringify({ kind, message, stack: String(error?.stack || extra || '').slice(0, 1200), path: location.pathname, ua: navigator.userAgent.slice(0, 160) });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/client-errors', new Blob([body], { type: 'application/json' }));
    else fetch('/api/client-errors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch { /* ποτέ δεν σπάει τη σελίδα */ }
}
