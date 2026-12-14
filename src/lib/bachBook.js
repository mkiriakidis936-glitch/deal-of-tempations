import { appApi } from '@/api/apiClient';
import { selfieByName } from '@/lib/selfies';
import { movieArt, tvArtOf } from '@/lib/movieArt';

// 24.0.0 · «Το Βιβλίο της Νύφης»: μόνιμη σελίδα ανάμνησης (AppSetting bach_book_<κωδικός> — μόνο για το Admin).
export const BOOK_PREFIX = 'bach_book_';
export const bookKey = (code) => `${BOOK_PREFIX}${String(code || 'x').toUpperCase().replace(/[^A-Z0-9_-]/g, '')}`;

// 25.0.0 · Φωτογραφίες για το Βιβλίο: η σέλφι κάθε παίκτριας και μία εικόνα ανά κεφάλαιο (από τις Φωτογραφίες του Admin).
const CHAPTER_PHOTO = { flip: 'bach_p1_flip_relay', hogtie: 'bach_p3_hogtie_escape', chair: 'bach_int_chair', wanted: 'bach_deck_warrant', other: 'bach_penalty_wheel' };
const artOf = (id) => { try { return tvArtOf(id) || movieArt(`${id}_16x9`) || movieArt(id) || ''; } catch { return ''; } };
export function withPhotos(b) {
  if (!b) return b;
  const names = [...new Set([b.brideName, ...(b.ranking || []).map((p) => p.name)].filter(Boolean))];
  const photos = { ...(b.photos || {}) };
  names.forEach((n) => { if (!photos[n]) { const u = selfieByName(n); if (u) photos[n] = u; } });
  const chapterPhotos = { ...(b.chapterPhotos || {}) };
  Object.entries(CHAPTER_PHOTO).forEach(([ch, id]) => { if (!chapterPhotos[ch]) { const u = artOf(id); if (u) chapterPhotos[ch] = u; } });
  return { ...b, photos, chapterPhotos };
}

export async function saveBrideBook(code, book) {
  const key = bookKey(code);
  const { items } = await appApi.entities.AppSetting.filter({ key }, { limit: 1 });
  if (items?.[0]) return appApi.entities.AppSetting.update(items[0].id, { value: book });
  return appApi.entities.AppSetting.create({ key, value: book });
}

export async function listBrideBooks() {
  const { items } = await appApi.entities.AppSetting.filter({}, { sort: '-updated_date', limit: 500 });
  return (items || []).filter((s) => String(s.key || '').startsWith(BOOK_PREFIX) && s.value).map((s) => ({ id: s.id, key: s.key, ...s.value }));
}

// Ελληνικά κεφαλαία χωρίς τόνους (το CSS uppercase κρατά τους τόνους).
const upGr = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleUpperCase('el');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Αυτόνομο HTML για αποθήκευση / εκτύπωση (PDF από τον browser) — δώρο για τη νύφη.
export function bookHtml(b = {}) {
  const color = /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#E8C26B';
  const when = b.savedAt ? new Date(b.savedAt).toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return `<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Το Βιβλίο της Νύφης — ${esc(b.brideName)}</title>
<style>
body{margin:0;font-family:Georgia,'Times New Roman',serif;background:#120D0A;color:#FBF6EE}
.wrap{max-width:760px;margin:0 auto;padding:48px 24px}
h1{font-size:42px;margin:0;color:${color};letter-spacing:-.01em}
h2{font-size:20px;margin:36px 0 10px;color:${color};letter-spacing:.12em}
.sub{opacity:.8;font-style:italic}
.box{border:1px solid ${color}66;border-radius:18px;padding:16px 18px;margin:10px 0;background:#2A201855}
.row{display:flex;justify-content:space-between;border-bottom:1px solid #ffffff1a;padding:6px 0}
.m{padding:6px 0;border-bottom:1px dashed #ffffff22}
.cover{width:180px;height:180px;border-radius:50%;object-fit:cover;border:4px solid ${color};display:block;margin:18px 0}
.av{width:34px;height:34px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:10px;border:2px solid ${color}88}
.ch{width:100%;max-height:300px;object-fit:cover;border-radius:16px;margin:6px 0 4px;page-break-inside:avoid}
.box,.m,.row{page-break-inside:avoid}
@media print{body{background:#fff;color:#222}.box{background:#fff}}
</style></head><body><div class="wrap">
<div class="sub">DEAL OF TEMPATIONS · Bachelorette Edition${when ? ` · ${esc(when)}` : ''}</div>
<h1>📖 Το Βιβλίο της Νύφης</h1>
${b.photos?.[b.brideName] ? `<img class="cover" src="${esc(b.photos[b.brideName])}" alt="">` : ''}
<p class="sub">Η τελευταία νύχτα της ${esc(b.brideName)} πριν το «ναι»${b.groomName ? ` στον ${esc(b.groomName)}` : ''}${b.weddingDate ? ` · γάμος ${esc(b.weddingDate)}` : ''} · ${esc(b.format || '')}</p>
<div class="box">
<div class="row"><span>👑 Βασίλισσα της Νύχτας</span><b>${esc(b.queen)}</b></div>
<div class="row"><span>🏆 Νικήτρια της Βραδιάς</span><b>${b.winner ? `${esc(b.winner.name)} · ${esc(b.winner.score)} πόντοι` : '—'}</b></div>
<div class="row"><span>💐 Κουμπάρα της βραδιάς</span><b>${esc(b.kumpara || '—')}</b></div>
<div class="row"><span>👑 Αποστολές Νύφης</span><b>${esc(b.missions?.done ?? 0)}/${esc(b.missions?.target ?? 10)}</b></div>
</div>
<h2>${esc(upGr('Η κατάταξη'))}</h2><div class="box">${(b.ranking || []).map((p, i) => `<div class="row"><span>${b.photos?.[p.name] ? `<img class="av" src="${esc(b.photos[p.name])}" alt="">` : ''}${i + 1}. ${esc(p.name)}</span><b>${esc(p.score)}</b></div>`).join('')}</div>
${(b.snaps || []).length ? `<h2>${esc(upGr('Paparazzi'))}</h2>${b.snaps.map((p) => `<img class="ch" src="${esc(p.url)}" alt=""><div class="sub" style="margin-bottom:12px">📸 ${esc(p.caption || '')}</div>`).join('')}` : ''}
${(b.secrets || []).length ? `<h2>${esc(upGr('Τα μυστικά που αποκαλύφθηκαν'))}</h2>${b.secrets.map((s) => `<div class="box">«${esc(s.text)}»${s.by ? `<div class="sub">— ${esc(s.by)}</div>` : ''}</div>`).join('')}` : ''}
${(b.chapters || []).length
    ? b.chapters.map((c) => `<h2>${esc(upGr(c.title))}</h2>${b.chapterPhotos?.[c.id] ? `<img class="ch" src="${esc(b.chapterPhotos[c.id])}" alt="">` : ''}<div class="box">${c.moments.map((m) => `<div class="m">${esc(m.icon)} ${esc(m.text)}</div>`).join('')}</div>`).join('')
    : `<h2>${esc(upGr('Οι στιγμές της βραδιάς'))}</h2><div class="box">${(b.moments || []).map((m) => `<div class="m">${esc(m.icon)} ${esc(m.text)}</div>`).join('')}</div>`}
<p class="sub" style="margin-top:40px">Ό,τι ειπώθηκε στο τραπέζι, μένει εδώ. Με αγάπη, η παρέα σου. 🥂</p>
</div></body></html>`;
}

export function downloadBook(book) {
  const b = withPhotos(book);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bookHtml(b)], { type: 'text/html' }));
  a.download = `To Vivlio tis Nyfis - ${String(b.brideName || 'Bachelorette').replace(/[^\p{L}\p{N} _-]/gu, '')}.html`;
  document.body.appendChild(a); a.click(); a.remove();
}

// 25.0.0 · Πραγματικό PDF (A4) με τις φωτογραφίες: η σελίδα του Βιβλίου ζωγραφίζεται σε εικόνα και μπαίνει σε σελίδες A4.
export async function downloadBookPdf(book) {
  const b = withPhotos(book);
  return htmlToPdf(bookHtml(b).replace('@media print{body{background:#fff;color:#222}.box{background:#fff}}', ''),
    `To Vivlio tis Nyfis - ${String(b.brideName || 'Bachelorette').replace(/[^\p{L}\p{N} _-]/gu, '')}.pdf`, { bg: '#120D0A', rgb: [18, 13, 10] });
}

// 27.0.0 · Γενική μηχανή PDF (A4): HTML → εικόνα → σελίδες, με κόψιμο ανάμεσα σε στοιχεία. Τη χρησιμοποιούν και τα δύο Βιβλία.
export async function htmlToPdf(html, filename, { bg = '#120D0A', rgb = [18, 13, 10] } = {}) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')]);
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', left: '-10000px', top: '0', width: '800px', height: '1200px', border: '0' });
  document.body.appendChild(frame);
  try {
    frame.srcdoc = html;
    await new Promise((resolve) => { frame.onload = resolve; });
    const doc = frame.contentDocument;
    await Promise.all([...doc.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; }))));
    const canvas = await html2canvas(doc.body, { backgroundColor: bg, scale: 2, useCORS: true, windowWidth: 800 });
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    const pageCanvasH = Math.floor((canvas.width * ph) / pw);
    // Κόβει τις σελίδες ανάμεσα σε στοιχεία (στιγμή, κουτί, εικόνα), όχι στη μέση τους.
    const k = canvas.width / doc.body.scrollWidth;
    const cuts = [...doc.querySelectorAll('.m,.row,.box,.ch,h2,.cover,p')].map((el) => Math.round((el.getBoundingClientRect().bottom + frame.contentWindow.scrollY) * k)).sort((x, z) => x - z);
    for (let y = 0, page = 0; y < canvas.height; page += 1) {
      let end = Math.min(y + pageCanvasH, canvas.height);
      if (end < canvas.height) { const c = cuts.filter((v) => v > y + pageCanvasH * 0.5 && v <= end).pop(); if (c) end = c + 4; }
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = end - y;
      const ctx = slice.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, y, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
      if (page) pdf.addPage();
      pdf.setFillColor(...rgb);
      pdf.rect(0, 0, pw, ph, 'F');
      pdf.addImage(slice.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, pw, (slice.height * pw) / canvas.width);
      y = end;
    }
    pdf.save(filename);
  } finally {
    frame.remove();
  }
}

// 36.0.0 · PDF από στοιχεία της σελίδας όπως φαίνονται (π.χ. ο Οδηγός του Admin με όλο το περιεχόμενο).
// Κάθε στοιχείο ζωγραφίζεται χωριστά (όχι όλη η σελίδα μαζί, που ξεπερνά το όριο του browser) και μπαίνει σε σελίδες A4.
// Όσα είναι ψηλότερα από μια σελίδα σπάνε στα παιδιά τους, ώστε να μην κόβονται γραμμές στη μέση.
export async function elementsToPdf(elements, filename, { bg = '#14101A', rgb = [20, 16, 26], onProgress } = {}) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')]);
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const m = 26; const w = pw - m * 2; const maxH = ph - m * 2;
  let y = m;
  const paint = () => { pdf.setFillColor(...rgb); pdf.rect(0, 0, pw, ph, 'F'); };
  paint();
  const leaves = [];
  const split = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const tall = (r.height * w) / r.width > maxH;
    if (tall && el.children.length > 1) { [...el.children].forEach(split); return; }
    leaves.push(el);
  };
  elements.forEach(split);
  for (let i = 0; i < leaves.length; i += 1) {
    onProgress?.(i + 1, leaves.length);
    const canvas = await html2canvas(leaves[i], { backgroundColor: bg, scale: 1.6, useCORS: true, logging: false });
    const h = (canvas.height * w) / canvas.width;
    // πολύ ψηλό χωρίς παιδιά (σπάνιο): κόβεται σε κομμάτια σελίδας
    for (let sy = 0; sy < canvas.height;) {
      const room = ph - m - y;
      if (room < 40 && y > m) { pdf.addPage(); paint(); y = m; continue; }
      const fullPx = Math.floor((maxH * canvas.width) / w);
      const leftPx = canvas.height - sy;
      if ((leftPx * w) / canvas.width > room && y > m && h <= maxH) { pdf.addPage(); paint(); y = m; continue; }
      const take = Math.min(leftPx, Math.floor((Math.min(room, maxH) * canvas.width) / w), fullPx);
      const slice = document.createElement('canvas');
      slice.width = canvas.width; slice.height = take;
      const ctx = slice.getContext('2d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, sy, canvas.width, take, 0, 0, canvas.width, take);
      const sh = (take * w) / canvas.width;
      pdf.addImage(slice.toDataURL('image/jpeg', 0.88), 'JPEG', m, y, w, sh);
      y += sh + 6; sy += take;
      if (sy < canvas.height) { pdf.addPage(); paint(); y = m; }
    }
  }
  pdf.save(filename);
}
