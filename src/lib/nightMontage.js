// 28.0.0 · 🎞️ Μοντάζ της βραδιάς για τους τίτλους τέλους: σέλφι, Paparazzi και μεγάλες στιγμές, με λεζάντα.
// Καθαρή συνάρτηση (χωρίς React): η TV τη δείχνει ως slideshow.
const MOMENT = /👑|✅|⚡|🏆|👹|📱|🚨|🎴|🔄|💥/;

export function montageSlides(cg = {}, players = [], { snaps = [], selfieOf = () => '', rank = [], max = 30 } = {}) {
  const name = (id) => players.find((p) => p.id === id)?.name || '';
  const out = [];
  const seen = new Set();
  const add = (url, caption, kind) => { if (!url || seen.has(url)) return; seen.add(url); out.push({ url, caption, kind }); };
  // 1 · οι παίκτριες με τη σειρά της τελικής κατάταξης
  const order = rank.length ? rank : players;
  order.forEach((p, i) => add(selfieOf(p.id), `${i === 0 && rank.length ? '👑 ' : ''}${p.name || name(p.id)}${rank.length ? ` · ${i + 1}η θέση · ${p.score} πόντοι` : ''}`, 'selfie'));
  // 2 · Paparazzi με τη σειρά που τραβήχτηκαν
  [...(snaps || [])].filter((s) => s?.url).sort((a, b) => (a.at || 0) - (b.at || 0)).forEach((s) => {
    add(s.url, `📸 ${name(s.trial?.pid) ? `Η ${name(s.trial.pid)} σε δοκιμασία` : 'Paparazzi'}${name(s.by) ? ` · φωτό: ${name(s.by)}` : ''}`, 'snap');
  });
  // 3 · στιγμές της βραδιάς: η σέλφι της πρωταγωνίστριας με τη στιγμή ως λεζάντα
  const moments = (cg.log || []).filter((l) => MOMENT.test(l.text || '')).slice(-12);
  const selfies = out.filter((s) => s.kind === 'selfie');
  moments.forEach((m) => {
    const who = players.find((p) => p.name && (m.text || '').includes(p.name));
    const url = who ? selfieOf(who.id) : '';
    if (url) out.push({ url, caption: m.text, kind: 'moment' });
  });
  // Ανακάτεμα: σέλφι πρώτα (η «σκηνή»), μετά εναλλάξ Paparazzi και στιγμές
  const snapsL = out.filter((s) => s.kind === 'snap');
  const momentsL = out.filter((s) => s.kind === 'moment');
  const mixed = [];
  for (let i = 0; i < Math.max(snapsL.length, momentsL.length); i += 1) { if (snapsL[i]) mixed.push(snapsL[i]); if (momentsL[i]) mixed.push(momentsL[i]); }
  return [...selfies, ...mixed].slice(0, max);
}
export const MONTAGE_SLIDE_MS = 4200;

// 29.1.0 · Πρόβα: οι εικονικές παίκτριες δεν έχουν σέλφι → ένα χρυσό πορτρέτο με το αρχικό τους, ώστε το μοντάζ να φαίνεται κανονικά.
const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export function botPortrait(name = '') {
  const clean = String(name).replace(/^Ρομπο-/, '');
  const ch = esc(clean.charAt(0) || '?');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1d0c"/><stop offset="1" stop-color="#0b0906"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><circle cx="200" cy="210" r="120" fill="none" stroke="#E8C26B" stroke-width="6"/><text x="200" y="250" font-family="Georgia,serif" font-size="130" fill="#F7E3A8" text-anchor="middle">${ch}</text><text x="200" y="410" font-family="Arial,sans-serif" font-size="30" fill="#E8C26B" text-anchor="middle">🤖 ${esc(clean)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
