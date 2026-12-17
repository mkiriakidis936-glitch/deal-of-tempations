// 27.0.0 · «Το Βιβλίο της Βραδιάς» για την κανονική βραδιά (όπως το Βιβλίο της Νύφης στο Bachelorette).
// Μόνο πραγματικά στοιχεία της βραδιάς: κατάταξη με σέλφι, βραβεία, κάθε πράξη (νικήτρια, MVP, φωτογραφία)
// και οι στιγμές από το ημερολόγιο. Βγαίνει PDF A4 με τη ίδια μηχανή με το Βιβλίο της Νύφης.
import * as E from './campaignEngine.js';
import { snapCaptions } from './paparazzi.js'; // 27.0.0

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const upGr = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleUpperCase('el');
const safe = (fn) => { try { return fn() || ''; } catch { return ''; } };

// Τα δεδομένα του Βιβλίου (καθαρή συνάρτηση — χωρίς DOM).
export function nightBookData(cg = {}, players = [], { winnerId = null, code = '', at = Date.now(), snaps = [] } = {}) {
  const R = E.movieRecap(cg, players);
  const rank = R.rank;
  const winner = (winnerId && rank.find((p) => p.id === winnerId)) || rank[0] || null;
  const acts = E.actsOf(cg).map((a, i) => ({
    n: i + 1,
    title: a.title,
    continent: a.continent,
    winner: R.acts[i]?.winner || '',
    mvp: R.acts[i]?.mvp || '',
  }));
  const moments = (cg.log || [])
    .filter((l) => l?.text && !/πρόβα|Αναίρεση|↶/u.test(l.text))
    .slice(0, 40).reverse().map((l) => l.text);
  return {
    code, at, format: E.formatOf(cg).label,
    winner: winner ? { id: winner.id, name: winner.name, score: winner.score } : null,
    ranking: rank.map((p) => ({ id: p.id, name: p.name, score: p.score, loot: p.stats.loot, tokens: p.stats.tokens, passes: p.stats.passes || 0 })),
    awards: R.awards, acts, highlights: R.highlights, moments,
    snaps: snapCaptions(snaps, cg, players), // 27.0.0 · 📸 Paparazzi
  };
}

// face(id) → σέλφι · actPhoto(act) → φωτογραφία πράξης (δίνονται από τον browser· στα tests μένουν κενά).
export function nightBookHtml(b, { face: faceFn = () => '', actPhoto: actFn = () => '' } = {}) {
  const gold = '#E8C26B';
  const when = b.at ? new Date(b.at).toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const face = (id) => safe(() => faceFn(id));
  const actPhoto = (a) => safe(() => actFn(a));
  return `<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Το Βιβλίο της Βραδιάς${b.code ? ` — ${esc(b.code)}` : ''}</title>
<style>
body{margin:0;font-family:Georgia,'Times New Roman',serif;background:var(--pg-120d0a,#120D0A);color:#F5EEDD}
.wrap{max-width:760px;margin:0 auto;padding:48px 24px}
h1{font-size:42px;margin:0;color:${gold};letter-spacing:-.01em}
h2{font-size:20px;margin:36px 0 10px;color:${gold};letter-spacing:.12em}
.sub{opacity:.8;font-style:italic}
.box{border:1px solid ${gold}55;border-radius:18px;padding:16px 18px;margin:10px 0;background:#2A201855}
.row{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ffffff1a;padding:6px 0}
.m{padding:6px 0;border-bottom:1px dashed #ffffff22}
.cover{width:180px;height:180px;border-radius:50%;object-fit:cover;border:4px solid ${gold};display:block;margin:18px 0}
.av{width:34px;height:34px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:10px;border:2px solid ${gold}88}
.ch{width:100%;max-height:300px;object-fit:cover;border-radius:16px;margin:6px 0 4px}
.box,.m,.row,.ch{page-break-inside:avoid}
</style></head><body><div class="wrap">
<div class="sub">DEAL OF TEMPATIONS${b.format ? ` · ${esc(b.format)}` : ''}${when ? ` · ${esc(when)}` : ''}</div>
<h1>📕 Το Βιβλίο της Βραδιάς</h1>
${b.winner && face(b.winner.id) ? `<img class="cover" src="${esc(face(b.winner.id))}" alt="">` : ''}
${b.winner ? `<p class="sub">Η μεγάλη νικήτρια: <b>${esc(b.winner.name)}</b> με ${esc(b.winner.score)} τελικούς πόντους.</p>` : ''}
${(b.awards || []).length ? `<h2>${esc(upGr('Τα βραβεία'))}</h2><div class="box">${b.awards.map((a) => `<div class="row"><span>${esc(a.icon)} ${esc(a.title)}</span><b>${esc(a.who)} · ${esc(a.note)}</b></div>`).join('')}</div>` : ''}
<h2>${esc(upGr('Η κατάταξη'))}</h2><div class="box">${(b.ranking || []).map((p, i) => `<div class="row"><span>${face(p.id) ? `<img class="av" src="${esc(face(p.id))}" alt="">` : ''}${i + 1}. ${esc(p.name)}</span><b>${esc(p.score)} · 💰${esc(p.loot)} · 🪙${esc(p.tokens)}${p.passes ? ` · ΠΑΣΟ ${esc(p.passes)}` : ''}</b></div>`).join('')}</div>
${(b.acts || []).map((a) => `<h2>${esc(upGr(`Πράξη ${a.n} · ${a.title}`))}</h2>${actPhoto(a) ? `<img class="ch" src="${esc(actPhoto(a))}" alt="">` : ''}<div class="box"><div class="row"><span>🏆 Νικήτρια πράξης</span><b>${esc(a.winner || '—')}</b></div><div class="row"><span>🏅 MVP</span><b>${esc(a.mvp || '—')}</b></div></div>`).join('')}
${(b.snaps || []).length ? `<h2>${esc(upGr('Paparazzi'))}</h2>${b.snaps.map((p) => `<img class="ch" src="${esc(p.url)}" alt=""><div class="sub" style="margin-bottom:12px">📸 ${esc(p.caption)}</div>`).join('')}` : ''}
${(b.highlights || []).length ? `<h2>${esc(upGr('Οι μεγάλες στιγμές'))}</h2><div class="box">${b.highlights.map((t) => `<div class="m">${esc(t)}</div>`).join('')}</div>` : ''}
${(b.moments || []).length ? `<h2>${esc(upGr('Το ημερολόγιο της βραδιάς'))}</h2><div class="box">${b.moments.map((t) => `<div class="m">${esc(t)}</div>`).join('')}</div>` : ''}
<p class="sub" style="margin-top:40px">Ό,τι έγινε στη βραδιά, μένει εδώ. 🥂</p>
</div></body></html>`;
}

export async function downloadNightBookPdf(cg, players, opts = {}) {
  const b = nightBookData(cg, players, opts);
  const name = `To Vivlio tis Vradias${b.code ? ` - ${b.code}` : ''}`.replace(/[^\p{L}\p{N} _-]/gu, '');
  const [{ htmlToPdf }, { selfieById }, { actTvArt, contArt }] = await Promise.all([import('./bachBook.js'), import('./selfies.js'), import('./movieArt.js')]);
  return htmlToPdf(nightBookHtml(b, { face: selfieById, actPhoto: (a) => actTvArt(a) || contArt('hero', a.continent) }), `${name}.pdf`, { bg: '#120D0A', rgb: [18, 13, 10] });
}
