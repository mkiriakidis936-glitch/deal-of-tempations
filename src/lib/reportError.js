// Σφάλματα από TV, κινητά και Tablet → server (Admin → Υγεία), ώστε να φαίνεται αμέσως αν χαλάει κάτι στο live.
// Το ίδιο μήνυμα στέλνεται μία φορά ανά λεπτό· το πολύ 15 ανά άνοιγμα σελίδας.
// 25.0.0 · Ποια συσκευή και πού στη βραδιά: το βάζουν Tablet, TV και κινητό με setErrorContext.
const ctx = { device: '', act: '', session: '' };
export function setErrorContext(o = {}) { for (const k of Object.keys(ctx)) if (o[k] != null) ctx[k] = String(o[k]).slice(0, 60); }
export function deviceOf(path = '') {
  if (ctx.device) return ctx.device;
  if (/^\/tv3/.test(path)) return 'TV3'; if (/^\/tv2/.test(path)) return 'TV2'; if (/^\/tv/.test(path)) return 'TV1';
  if (/^\/(host|control)/.test(path)) return 'Tablet'; if (/^\/play/.test(path)) return 'Κινητό'; if (/^\/admin/.test(path)) return 'Admin';
  return 'Site';
}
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
    const body = JSON.stringify({ kind, message, stack: String(error?.stack || extra || '').slice(0, 1200), path: location.pathname, ua: navigator.userAgent.slice(0, 160), device: deviceOf(location.pathname), act: ctx.act, session: ctx.session });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/client-errors', new Blob([body], { type: 'application/json' }));
    else fetch('/api/client-errors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch { /* ποτέ δεν σπάει τη σελίδα */ }
}
