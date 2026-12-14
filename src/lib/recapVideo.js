// 35.1.0 · Βίντεο ανασκόπησης: διαφάνειες σε canvas → αρχείο, χωρίς server.
import { ranking } from './campaignEngine.js';

export function recapSlides(cg, players = []) {
  const name = (id) => players.find((p) => p.id === id)?.name || '';
  const top = ranking(cg, players).map((p) => name(p.id));
  const scenes = (cg.story?.history || []).slice(-6).map((h) => ({ title: h.title, lines: [name(h.pid), h.role].filter(Boolean) }));
  return [
    { title: 'DEAL OF TEMPATIONS', lines: ['Η βραδιά μας', players.map((p) => p.name).join(' · ')] },
    ...scenes,
    { title: 'Η κατάταξη', lines: top.slice(0, 6).map((n, i) => `${i + 1}. ${n}`) },
    { title: `👑 ${top[0] || ''}`, lines: ['Ευχαριστούμε όλες!'] },
  ];
}

// 36.1.0 · δέχεται και διευθύνσεις (Paparazzi/σέλφι της βραδιάς), όχι μόνο αρχεία
const loadImage = (src) => (typeof src === 'string' ? fetch(src).then((r) => r.blob()) : Promise.resolve(src))
  .then((b) => createImageBitmap(b)).catch(() => null);

// 36.1.0 · Και «Ταινία-μοντάζ» από το Admin: sequence = έτοιμη σειρά από τίτλους κεφαλαίων ({ title, lines })
// και φωτογραφίες ({ url, caption }). Οι φωτογραφίες φορτώνουν μία-μία (με προφόρτωση της επόμενης) και
// αποδεσμεύονται μόλις παίξουν, ώστε εκατοντάδες φωτογραφίες να μη γεμίζουν τη μνήμη.
// photoSeconds: διάρκεια ανά φωτογραφία · kenBurns: αργό ζουμ «σαν ταινία» · onProgress(i, total).
export async function makeRecapVideo(slides, { seconds = 3, photos = [], music = null, sequence = null, photoSeconds = seconds, kenBurns = false, onProgress } = {}) {
  if (!window.MediaRecorder) throw new Error('Αυτός ο browser δεν γράφει βίντεο.');
  const canvas = document.createElement('canvas');
  canvas.width = 1280; canvas.height = 720;
  const g = canvas.getContext('2d');
  const type = ['video/mp4', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  // 36.1.0 · photos: αρχεία ή { url, caption } από τη βραδιά (η λεζάντα γράφεται κάτω)
  const asItem = (x) => ({ src: x?.url || x, caption: x?.caption || '', title: '', lines: [] });
  const all = sequence
    ? sequence.map((x) => (x?.url ? asItem(x) : { title: x.title || '', lines: x.lines || [] }))
    : [...slides.slice(0, -1), ...[...photos].slice(0, 30).map(asItem), slides.at(-1)];
  const stream = canvas.captureStream(30);
  let audio = null;
  if (music) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    const source = audio.createBufferSource();
    source.buffer = await audio.decodeAudioData(await music.arrayBuffer());
    source.loop = true;
    const out = audio.createMediaStreamDestination();
    source.connect(out); source.start();
    out.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  }
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  const done = new Promise((res) => { rec.onstop = res; });
  const load = (s) => (s?.src && !s.loading ? (s.loading = loadImage(s.src)) : s?.loading || Promise.resolve(null));
  load(all.find((s) => s.src));
  rec.start();
  for (let n = 0; n < all.length; n += 1) {
    const s = all[n];
    if (s.src) {
      s.img = await load(s);
      if (!s.img) continue; // χαλασμένη/σβησμένη φωτογραφία: απλώς προσπερνιέται
    }
    load(all.slice(n + 1).find((x) => x.src)); // προφόρτωση της επόμενης
    onProgress?.(n + 1, all.length);
    const dur = (s.img ? photoSeconds : seconds) * 1000;
    const start = performance.now();
    while (performance.now() - start < dur) {
      const t = (performance.now() - start) / dur;
      g.fillStyle = '#12081f'; g.fillRect(0, 0, 1280, 720);
      g.globalAlpha = Math.min(1, t * 4, (1 - t) * 4);
      if (s.img) { // ολόκληρη η φωτογραφία, χωρίς παραμόρφωση· όπου περισσεύει χώρος, θολό φόντο από την ίδια
        const { width: w, height: h } = s.img;
        const k = Math.min(1280 / w, 720 / h);
        if (Math.abs(w / h - 16 / 9) > 0.08) {
          const c = Math.max(1280 / w, 720 / h);
          g.save(); g.filter = 'blur(24px) brightness(.4)';
          g.drawImage(s.img, (1280 - w * c) / 2, (720 - h * c) / 2, w * c, h * c);
          g.restore();
        }
        const z = kenBurns ? 1 + 0.06 * t : 1;
        g.drawImage(s.img, (1280 - w * k * z) / 2, (720 - h * k * z) / 2, w * k * z, h * k * z);
      }
      g.textAlign = 'center';
      g.fillStyle = '#e8c26b'; g.font = 'bold 72px sans-serif'; g.fillText(s.title, 640, 190, 1180);
      g.fillStyle = '#fff'; g.font = '42px sans-serif';
      s.lines.forEach((l, i) => g.fillText(l, 640, 300 + i * 64, 1180));
      if (s.caption) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 640, 1280, 80); g.fillStyle = '#fff'; g.font = 'bold 36px sans-serif'; g.fillText(s.caption, 640, 692, 1220); }
      g.globalAlpha = 1;
      await new Promise((res) => setTimeout(res, 33));
    }
    s.img?.close?.(); s.img = null; s.loading = null; // αποδέσμευση μνήμης
  }
  rec.stop();
  await done;
  await audio?.close();
  const mime = rec.mimeType || type || 'video/webm';
  return { blob: new Blob(chunks, { type: mime }), ext: mime.includes('mp4') ? 'mp4' : 'webm' };
}

// 36.1.0 · Ταινία-μοντάζ από ΟΛΕΣ τις ανεβασμένες φωτογραφίες του παιχνιδιού (Admin → Χάρτης media),
// με τη σειρά της ιστορίας (κεφάλαια = ομάδες του χάρτη). Από κάθε ζευγάρι κινητό/TV κρατά την οριζόντια (TV).
// Εικονίδια, έμβλημα και κορνίζες μένουν έξω. groups: ποια κεφάλαια (κενό = όλα).
const NOT_IN_MOVIE = /^(icon_|brand_emblem|map_\d+_frame)/i;
const pairKey = (filename) => String(filename).toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/_(16x9|9x16|4x5|tv)$/, '');
const isWide = (filename) => /_(16x9|tv)\.[a-z0-9]+$/i.test(filename);

// skip: φωτογραφίες (url) που έβγαλε ο Admin · order: 'story' (κεφάλαια) ή 'shuffle' (τυχαία, χωρίς κεφάλαια).
export function montageSequence(entries = [], { groups = null, skip = [], order = 'story', rnd = Math.random } = {}) {
  const photos = entries.filter((e) => e.kind === 'image' && e.status === 'ok' && e.url && e.need !== 'inactive' && !NOT_IN_MOVIE.test(e.filename || '')
    && (!groups?.length || groups.includes(e.group)));
  const best = new Map();
  for (const e of photos) {
    const k = `${e.group}|${pairKey(e.filename)}`;
    const cur = best.get(k);
    if (!cur || (isWide(e.filename) && !isWide(cur.filename))) best.set(k, e);
  }
  const seenUrl = new Set(skip);
  const out = [{ title: 'DEAL OF TEMPATIONS', lines: ['Η ταινία'] }];
  if (order === 'shuffle') {
    const list = [];
    for (const e of best.values()) if (!seenUrl.has(e.url)) { seenUrl.add(e.url); list.push(e); }
    for (let i = list.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return [...out, ...list.map((e) => ({ url: e.url, caption: e.label || '' })), { title: 'DEAL OF TEMPATIONS', lines: ['18+ Reality Game Show'] }];
  }
  let chapter = '';
  for (const e of best.values()) {
    if (seenUrl.has(e.url)) continue; // ίδια φωτογραφία σε δύο θέσεις: μία φορά
    seenUrl.add(e.url);
    if (e.groupLabel !== chapter) { chapter = e.groupLabel; out.push({ title: chapter, lines: [] }); }
    out.push({ url: e.url, caption: e.label || '' });
  }
  out.push({ title: 'DEAL OF TEMPATIONS', lines: ['18+ Reality Game Show'] });
  return out;
}

// Οι φωτογραφίες που μπορεί να μπουν στην ταινία (για την επιλογή μία-μία στο Admin).
export const montagePhotos = (entries = [], opts = {}) => montageSequence(entries, { ...opts, skip: [], order: 'story' }).filter((x) => x.url);
