// 20.5 · MEMORY STUDIO · αναμνηστικά από το πραγματικό ιστορικό της παρτίδας (τίποτα δεν αποστέλλεται αυτόματα).
import { picture, canvas, blob, download } from '../lib/photoExport.js';
import { mp4Type } from './render.js';
import * as E from '../lib/campaignEngine.js';

const GOLD = '#edc46f', INK = '#fff3d4', BG1 = '#2a1730', BG2 = '#07060b';
function bg(ctx, w, h) { const g = ctx.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.38, Math.max(w, h) * 0.75); g.addColorStop(0, BG1); g.addColorStop(1, BG2); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
function cover(ctx, img, x, y, w, h) { const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); ctx.restore(); }
function wrap(ctx, text, x, y, maxW, lh, maxLines = 6) {
  const words = String(text || '').split(/\s+/); let line = '', n = 0;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (line && ctx.measureText(t).width > maxW) { ctx.fillText(line, x, y + n * lh); line = w; n += 1; if (n >= maxLines) return; } else line = t; }
  if (line) ctx.fillText(line, x, y + n * lh);
}
const load = async (url) => { if (!url) return null; try { return await picture(url); } catch { return null; } };
const brand = (ctx, w, y, size = 22) => { ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = `600 ${size}px system-ui`; ctx.fillText('D E A L   O F   T E M P A T I O N S', w / 2, y); };

// Στοιχεία βραδιάς από μια παρτίδα (GameSession).
export function nightOf(session) {
  const st = session?.state || {};
  const players = (st.players || []).filter((p) => p && !p.bot);
  const cg = st.mg?.cg || null;
  const rank = cg ? E.ranking(cg, players, { final: true }) : players.map((p) => ({ ...p, score: st.tower?.chips?.[p.id] ?? 0 })).sort((a, b) => b.score - a.score);
  let fmt = ''; try { fmt = cg ? E.formatOf(cg).label : st.tower ? 'Black Tower' : ''; } catch { /* */ }
  let acts = []; try { acts = cg ? E.actsOf(cg).slice(0, (cg.act || 0) + 1).map((a) => a.title || a.continent) : []; } catch { /* */ }
  const log = cg?.log || st.tower?.log || [];
  return {
    code: session?.sessionCode || '', date: session?.created_date || session?.updated_date || Date.now(), title: fmt || 'Η βραδιά μας',
    players, rank, acts, selfies: st.selfies || {},
    moments: [...(st.keptMoments || []), ...(st.snaps || [])].map((m) => m?.url).filter(Boolean).filter((u, i, a) => a.indexOf(u) === i),
    highlights: log.filter((l) => /👑|🏅|🤝|💼|⚔️|🗳️|🚨|🏆/u.test(l.text || '')).slice(0, 10).reverse().map((l) => l.text),
    cards: log.map((l) => l.text).filter((t) => /🎴|⛓|🎡/u.test(t || '')).slice(0, 12).reverse(),
  };
}
const day = (t) => new Date(t).toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' });

// ---------- 20.5.1 · Δημιουργίες (canvas) ----------
export async function poster(n, { title } = {}) {
  const w = 1080, h = 1620, c = canvas(w, h), ctx = c.getContext('2d'); bg(ctx, w, h);
  const imgs = (await Promise.all(n.rank.slice(0, 6).map((p) => load(n.selfies[p.id])))).filter(Boolean);
  imgs.forEach((img, i) => cover(ctx, img, (i % 3) * 360, 230 + Math.floor(i / 3) * 520, 360, 520));
  const g = ctx.createLinearGradient(0, h * 0.45, 0, h); g.addColorStop(0, '#07060b00'); g.addColorStop(1, '#07060bf5'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  brand(ctx, w, 110, 26);
  ctx.fillStyle = INK; ctx.font = 'bold 110px Georgia'; ctx.textAlign = 'center'; wrap(ctx, title || n.title, w / 2, 1300, 980, 110, 2);
  ctx.fillStyle = GOLD; ctx.font = '600 34px system-ui'; ctx.fillText(n.players.map((p) => p.name).join(' · '), w / 2, 1500, 1000);
  ctx.font = '26px system-ui'; ctx.fillStyle = INK; ctx.fillText(day(n.date), w / 2, 1560);
  return c;
}
export async function magazine(n) {
  const w = 1200, h = 1600, c = canvas(w, h), ctx = c.getContext('2d'); bg(ctx, w, h);
  const top = n.rank[0]; const img = await load(top && n.selfies[top.id]) || await load(n.moments[0]);
  if (img) cover(ctx, img, 0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000a'); g.addColorStop(0.35, '#0000'); g.addColorStop(1, '#000d'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'left'; ctx.fillStyle = GOLD; ctx.font = 'bold 150px Georgia'; ctx.fillText('TEMPATIONS', 50, 170);
  ctx.fillStyle = INK; ctx.font = '600 28px system-ui'; ctx.fillText('ΤΕΥΧΟΣ ' + new Date(n.date).getFullYear() + ' · ' + day(n.date), 56, 220);
  ctx.font = 'bold 80px Georgia'; ctx.fillText(top ? top.name : n.title, 56, h - 300);
  ctx.font = '600 36px system-ui'; ctx.fillStyle = GOLD; ctx.fillText(top ? 'Η νικήτρια της βραδιάς · ' + top.score + ' πόντοι' : '', 56, h - 240);
  ctx.fillStyle = INK; ctx.font = '30px system-ui'; n.highlights.slice(0, 3).forEach((t, i) => ctx.fillText('• ' + t.slice(0, 60), 56, h - 170 + i * 42, w - 112));
  return c;
}
export async function playerCard(n, p) {
  const w = 900, h = 1260, c = canvas(w, h), ctx = c.getContext('2d'); bg(ctx, w, h);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.strokeRect(30, 30, w - 60, h - 60);
  const img = await load(n.selfies[p.id]); if (img) cover(ctx, img, 70, 140, w - 140, 760);
  brand(ctx, w, 100); const i = n.rank.findIndex((r) => r.id === p.id);
  ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = 'bold 84px Georgia'; ctx.fillText(p.name, w / 2, 1010, w - 120);
  ctx.fillStyle = GOLD; ctx.font = '600 36px system-ui'; ctx.fillText(i >= 0 ? `${i + 1}η θέση · ${n.rank[i].score} πόντοι` : 'Συμμετοχή', w / 2, 1075);
  ctx.fillStyle = INK; ctx.font = '28px system-ui'; ctx.fillText(n.title + ' · ' + day(n.date), w / 2, 1140, w - 120);
  return c;
}
export async function ticket(n, p) {
  const w = 1600, h = 640, c = canvas(w, h), ctx = c.getContext('2d'); bg(ctx, w, h);
  ctx.fillStyle = GOLD; ctx.fillRect(1180, 0, 4, h); ctx.setLineDash([16, 12]); ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.strokeRect(24, 24, w - 48, h - 48); ctx.setLineDash([]);
  const img = await load(p ? n.selfies[p.id] : n.moments[0]); if (img) cover(ctx, img, 60, 60, 420, h - 120);
  ctx.textAlign = 'left'; ctx.fillStyle = GOLD; ctx.font = '600 26px system-ui'; ctx.fillText('ΑΝΑΜΝΗΣΤΙΚΟ ΕΙΣΙΤΗΡΙΟ', 520, 120);
  ctx.fillStyle = INK; ctx.font = 'bold 76px Georgia'; ctx.fillText(p ? p.name : n.title, 520, 230, 640);
  ctx.font = '34px system-ui'; ctx.fillText(n.title, 520, 300, 640); ctx.fillText(day(n.date), 520, 350);
  ctx.fillStyle = GOLD; ctx.font = 'bold 30px system-ui'; ctx.fillText('ΚΩΔΙΚΟΣ ' + (n.code || '—'), 520, 440);
  ctx.save(); ctx.translate(1390, h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = 'bold 54px Georgia'; ctx.fillText('ADMIT ONE', 0, 20); ctx.restore();
  return c;
}
export async function winnerPoster(n) {
  const w = 1080, h = 1350, c = canvas(w, h), ctx = c.getContext('2d'); bg(ctx, w, h); const top = n.rank[0];
  const img = await load(top && n.selfies[top.id]);
  if (img) { ctx.save(); ctx.beginPath(); ctx.arc(w / 2, 560, 330, 0, Math.PI * 2); ctx.clip(); cover(ctx, img, w / 2 - 330, 230, 660, 660); ctx.restore(); }
  ctx.strokeStyle = GOLD; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(w / 2, 560, 336, 0, Math.PI * 2); ctx.stroke();
  brand(ctx, w, 110); ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = '600 40px system-ui'; ctx.fillText('Η ΝΙΚΗΤΡΙΑ ΤΗΣ ΒΡΑΔΙΑΣ', w / 2, 170);
  ctx.fillStyle = INK; ctx.font = 'bold 110px Georgia'; ctx.fillText(top ? top.name : '—', w / 2, 1040, w - 80);
  ctx.fillStyle = GOLD; ctx.font = '600 44px system-ui'; ctx.fillText(top ? top.score + ' πόντοι' : '', w / 2, 1110);
  ctx.fillStyle = INK; ctx.font = '30px system-ui'; ctx.fillText(n.title + ' · ' + day(n.date), w / 2, 1200, w - 80);
  return c;
}
async function rankingCard(n, w = 1280, h = 720) {
  const c = canvas(w, h), ctx = c.getContext('2d'); bg(ctx, w, h); brand(ctx, w, 70, 20);
  ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = 'bold 56px Georgia'; ctx.fillText('ΤΕΛΙΚΗ ΚΑΤΑΤΑΞΗ', w / 2, 150);
  n.rank.slice(0, 8).forEach((p, i) => { ctx.fillStyle = i ? INK : GOLD; ctx.font = `${i ? '' : 'bold '}38px system-ui`; ctx.fillText(`${i + 1}. ${p.name} · ${p.score}`, w / 2, 230 + i * Math.min(60, (h - 280) / 8)); });
  return c;
}
export async function savePng(c, name) { download(await blob(c), name); }
export async function savePdf(canvases, name) {
  const { jsPDF } = await import('jspdf');
  let pdf;
  for (const c of canvases) {
    const o = c.width > c.height ? 'l' : 'p';
    if (!pdf) pdf = new jsPDF({ orientation: o, unit: 'px', format: [c.width, c.height] });
    else pdf.addPage([c.width, c.height], o);
    pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, c.width, c.height);
  }
  pdf.save(name);
}
export async function saveZip(files, name) {
  const { zipSync } = await import('fflate');
  const entries = {};
  for (const [file, data] of files) entries[file] = [new Uint8Array(await data.arrayBuffer()), { level: 0 }];
  download(new Blob([zipSync(entries)], { type: 'application/zip' }), name);
}
// Άλμπουμ βραδιάς: PDF (εξώφυλλο, κατάταξη, στιγμές) ή ZIP (αρχεία + δημιουργίες).
export async function album(n, kind = 'pdf', only = null, progress = () => {}) {
  const pages = [await magazine(n), await rankingCard(n, 1600, 900)];
  const moments = (only?.moments || n.moments).slice(0, 80);
  for (let i = 0; i < moments.length; i++) {
    progress(`Φωτογραφία ${i + 1}/${moments.length}`);
    const img = await load(moments[i]); if (!img) continue;
    const c = canvas(1600, 1066); const ctx = c.getContext('2d'); ctx.fillStyle = '#07060b'; ctx.fillRect(0, 0, c.width, c.height);
    const s = Math.min(c.width / img.naturalWidth, c.height / img.naturalHeight); ctx.drawImage(img, (c.width - img.naturalWidth * s) / 2, (c.height - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    pages.push(c);
  }
  const base = 'Album-' + (only?.name || n.code || 'night');
  if (kind === 'pdf') return savePdf(pages, base + '.pdf');
  const files = [];
  for (let i = 0; i < pages.length; i++) files.push([`${String(i + 1).padStart(3, '0')}.png`, await blob(pages[i])]);
  for (const u of moments) { try { const r = await fetch(u); if (r.ok) files.push(['photos/' + u.split('/').pop(), await r.blob()]); } catch { /* */ } }
  return saveZip(files, base + '.zip');
}

// ---------- 20.5.2 · Αυτόματο μοντάζ ----------
export async function montage(n, { player = null, short = false } = {}) {
  const items = [];
  const t = (text, secs = 3, sub = '') => items.push({ id: Math.random().toString(36).slice(2), text, sub, secs, transition: 'dissolve' });
  const u = (url, secs = 3, caption = '') => items.push({ id: Math.random().toString(36).slice(2), url, caption, secs, transition: 'dissolve' });
  t(player ? player.name : n.title, 3, day(n.date));
  if (!player) { t('ΟΙ ΣΥΜΜΕΤΕΧΟΥΣΕΣ', 2); for (const p of n.players) if (n.selfies[p.id]) u(n.selfies[p.id], 2, p.name); else t(p.name, 2); }
  else if (n.selfies[player.id]) u(n.selfies[player.id], 3, player.name);
  if (n.acts.length && !short) t('ΟΙ ΗΠΕΙΡΟΙ ΤΗΣ ΒΡΑΔΙΑΣ', 3, n.acts.join(' · '));
  if (n.cards.length && !short) t('ΚΑΡΤΕΣ ΠΟΥ ΕΜΦΑΝΙΣΤΗΚΑΝ', 3, n.cards.slice(0, 4).join(' · '));
  for (const h of n.highlights.slice(0, short ? 2 : 6)) t(h, 3);
  const pics = player ? n.moments.filter((m) => m.includes(player.id)).concat(n.moments).slice(0, short ? 4 : 30) : n.moments.slice(0, short ? 6 : 40);
  for (const m of [...new Set(pics)]) u(m, short ? 2 : 3);
  const r = await rankingCard(n); u(r.toDataURL('image/jpeg', 0.9), 4, 'Βαθμολογία');
  if (n.rank[0]) t('ΝΙΚΗΤΡΙΑ · ' + n.rank[0].name, 4, n.rank[0].score + ' πόντοι');
  t('DEAL OF TEMPATIONS', 3, 'Τίτλοι τέλους · ' + n.players.map((p) => p.name).join(' · '));
  return items;
}

// ---------- 20.5.3 · Απόδοση / εξαγωγή ταινίας ----------
export const TRANSITIONS_FILM = { dissolve: 'Διάλυση', dark: 'Σβήσιμο στο μαύρο', cut: 'Άμεση αλλαγή', slide: 'Σύρσιμο', zoom: 'Ζουμ' };
export function filmLength(items) { return items.reduce((a, x) => a + (Number(x.secs) || 3) * 1000, 0); }
export function filmRenderer(c, items) {
  const ctx = c.getContext('2d'), w = c.width, h = c.height, cache = new Map();
  const starts = []; let acc = 0; for (const x of items) { starts.push(acc); acc += (Number(x.secs) || 3) * 1000; }
  const get = (i) => { const it = items[i]; if (!it?.url) return null; if (!cache.has(i)) { const e = {}; e.ready = picture(it.url).then((img) => { e.img = img; }, () => { e.err = true; }); cache.set(i, e); } return cache.get(i); };
  function paint(it, img, t, alpha = 1, dx = 0, z = 1) {
    ctx.globalAlpha = alpha; ctx.save(); ctx.translate(dx, 0);
    bg(ctx, w, h);
    if (img) { const s = Math.min(w / img.naturalWidth, h / img.naturalHeight) * (z * (0.96 + 0.04 * t)); ctx.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s); }
    ctx.textAlign = 'center';
    if (it.text) { ctx.fillStyle = GOLD; ctx.font = `600 ${Math.round(h * 0.03)}px system-ui`; ctx.fillText('D E A L   O F   T E M P A T I O N S', w / 2, h * 0.3); ctx.fillStyle = INK; ctx.font = `bold ${Math.round(Math.min(w, h) * 0.085)}px Georgia`; wrap(ctx, it.text, w / 2, h * 0.47, w * 0.86, Math.min(w, h) * 0.1, 3); if (it.sub) { ctx.fillStyle = GOLD; ctx.font = `${Math.round(Math.min(w, h) * 0.035)}px system-ui`; wrap(ctx, it.sub, w / 2, h * 0.72, w * 0.86, Math.min(w, h) * 0.05, 3); } }
    if (it.caption) { const g = ctx.createLinearGradient(0, h * 0.7, 0, h); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000d'); ctx.fillStyle = g; ctx.fillRect(0, h * 0.7, w, h * 0.3); ctx.fillStyle = INK; ctx.font = `bold ${Math.round(Math.min(w, h) * 0.06)}px Georgia`; ctx.fillText(it.caption, w / 2, h * 0.9, w * 0.9); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function draw(ms) {
    let i = starts.length - 1; while (i > 0 && starts[i] > ms) i -= 1;
    const it = items[i]; if (!it) return true;
    const len = (Number(it.secs) || 3) * 1000, t = Math.min(1, (ms - starts[i]) / len);
    for (const k of cache.keys()) if (k < i - 1 || k > i + 2) cache.delete(k);
    const cur = get(i); get(i + 1);
    const a = Math.min(1, (ms - starts[i]) / 600);
    const prev = i ? items[i - 1] : null, pe = i ? get(i - 1) : null;
    const tr = it.transition || 'dissolve';
    if (prev && a < 1 && tr === 'dissolve') { paint(prev, pe?.img, 1); paint(it, cur?.img, t, a); }
    else if (prev && a < 1 && tr === 'slide') { paint(prev, pe?.img, 1, 1, -w * a); paint(it, cur?.img, t, 1, w * (1 - a)); }
    else if (prev && a < 1 && tr === 'zoom') { paint(it, cur?.img, t, a, 0, 1.2 - 0.2 * a); }
    else paint(it, cur?.img, t);
    if (tr === 'dark') { ctx.fillStyle = '#000'; ctx.globalAlpha = Math.max(0, 1 - Math.min(a, (1 - t) * len / 600)); ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }
    return !it.url || !!cur?.img || !!cur?.err;
  }
  return { draw, ready: async (i) => get(i)?.ready };
}
export async function exportMovie(items, { vertical = false, track = '', name = 'Deal-of-Tempations', signal, progress = () => {} } = {}) {
  const type = mp4Type() || ['video/webm;codecs=vp9,opus', 'video/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!type) throw Error('Για εξαγωγή χρειάζεται ενημερωμένο Chrome ή Safari.');
  const c = canvas(vertical ? 720 : 1280, vertical ? 1280 : 720), r = filmRenderer(c, items), stream = c.captureStream(24), pieces = [];
  let audio, rec, failed = false;
  try {
    if (track) {
      audio = new AudioContext(); await audio.resume();
      const dest = audio.createMediaStreamDestination(), res = await fetch(track, { signal });
      if (!res.ok) throw Error('Δεν φορτώθηκε η μουσική.');
      const src = audio.createBufferSource(); src.buffer = await audio.decodeAudioData(await res.arrayBuffer()); src.loop = true; src.connect(dest);
      stream.addTrack(dest.stream.getAudioTracks()[0]); src.start();
    }
    await r.ready(0); r.draw(0);
    rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 3500000 });
    rec.ondataavailable = (e) => { if (e.data.size) pieces.push(e.data); };
    rec.onerror = () => { failed = true; };
    const done = new Promise((ok) => { rec.onstop = ok; });
    rec.start(1000);
    const total = filmLength(items); let el = 0, prev = performance.now(), pc = -1;
    while (el < total) {
      if (signal?.aborted) throw Error('Η εξαγωγή ακυρώθηκε.');
      if (failed) throw Error('Απέτυχε η εγγραφή.');
      const now = performance.now(); if (r.draw(el)) el += Math.min(100, now - prev); prev = now;
      const p = Math.floor((100 * el) / total); if (p !== pc) progress('Εξαγωγή · ' + (pc = p) + '%');
      await new Promise((ok) => setTimeout(ok, 40));
    }
    rec.stop(); await done;
    const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
    download(new Blob(pieces, { type: type.split(';')[0] }), `${name}${vertical ? '-9x16' : ''}.${ext}`);
    return ext.toUpperCase();
  } finally { if (rec?.state === 'recording') rec.stop(); stream.getTracks().forEach((t) => t.stop()); await audio?.close(); }
}
