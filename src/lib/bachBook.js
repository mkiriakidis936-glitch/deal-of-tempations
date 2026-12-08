import { appApi } from '@/api/apiClient';

// 24.0.0 · «Το Βιβλίο της Νύφης»: μόνιμη σελίδα ανάμνησης (AppSetting bach_book_<κωδικός> — μόνο για το Admin).
export const BOOK_PREFIX = 'bach_book_';
export const bookKey = (code) => `${BOOK_PREFIX}${String(code || 'x').toUpperCase().replace(/[^A-Z0-9_-]/g, '')}`;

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

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Αυτόνομο HTML για αποθήκευση / εκτύπωση (PDF από τον browser) — δώρο για τη νύφη.
export function bookHtml(b = {}) {
  const color = /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#F4A7B9';
  const when = b.savedAt ? new Date(b.savedAt).toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return `<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Το Βιβλίο της Νύφης — ${esc(b.brideName)}</title>
<style>
body{margin:0;font-family:Georgia,'Times New Roman',serif;background:#24101F;color:#FBF6EE}
.wrap{max-width:760px;margin:0 auto;padding:48px 24px}
h1{font-size:42px;margin:0;color:${color};letter-spacing:-.01em}
h2{font-size:20px;margin:36px 0 10px;color:${color};text-transform:uppercase;letter-spacing:.12em}
.sub{opacity:.8;font-style:italic}
.box{border:1px solid ${color}66;border-radius:18px;padding:16px 18px;margin:10px 0;background:#3A153055}
.row{display:flex;justify-content:space-between;border-bottom:1px solid #ffffff1a;padding:6px 0}
.m{padding:6px 0;border-bottom:1px dashed #ffffff22}
@media print{body{background:#fff;color:#222}.box{background:#fff}}
</style></head><body><div class="wrap">
<div class="sub">DEAL OF TEMPATIONS · Bachelorette Edition${when ? ` · ${esc(when)}` : ''}</div>
<h1>📖 Το Βιβλίο της Νύφης</h1>
<p class="sub">Η τελευταία νύχτα της ${esc(b.brideName)} πριν το «ναι»${b.groomName ? ` στον ${esc(b.groomName)}` : ''}${b.weddingDate ? ` · γάμος ${esc(b.weddingDate)}` : ''} · ${esc(b.format || '')}</p>
<div class="box">
<div class="row"><span>👑 Βασίλισσα της Νύχτας</span><b>${esc(b.queen)}</b></div>
<div class="row"><span>🏆 Νικήτρια της Βραδιάς</span><b>${b.winner ? `${esc(b.winner.name)} · ${esc(b.winner.score)} πόντοι` : '—'}</b></div>
<div class="row"><span>💐 Κουμπάρα της βραδιάς</span><b>${esc(b.kumpara || '—')}</b></div>
<div class="row"><span>👑 Αποστολές Νύφης</span><b>${esc(b.missions?.done ?? 0)}/${esc(b.missions?.target ?? 10)}</b></div>
</div>
<h2>Η κατάταξη</h2><div class="box">${(b.ranking || []).map((p, i) => `<div class="row"><span>${i + 1}. ${esc(p.name)}</span><b>${esc(p.score)}</b></div>`).join('')}</div>
${(b.secrets || []).length ? `<h2>Τα μυστικά που αποκαλύφθηκαν</h2>${b.secrets.map((s) => `<div class="box">«${esc(s.text)}»${s.by ? `<div class="sub">— ${esc(s.by)}</div>` : ''}</div>`).join('')}` : ''}
<h2>Οι στιγμές της βραδιάς</h2><div class="box">${(b.moments || []).map((m) => `<div class="m">${esc(m.icon)} ${esc(m.text)}</div>`).join('')}</div>
<p class="sub" style="margin-top:40px">Ό,τι ειπώθηκε στο τραπέζι, μένει εδώ. Με αγάπη, η παρέα σου. 🥂</p>
</div></body></html>`;
}

export function downloadBook(b) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bookHtml(b)], { type: 'text/html' }));
  a.download = `To Vivlio tis Nyfis - ${String(b.brideName || 'Bachelorette').replace(/[^\p{L}\p{N} _-]/gu, '')}.html`;
  document.body.appendChild(a); a.click(); a.remove();
}
