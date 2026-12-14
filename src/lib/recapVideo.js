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

const loadImage = (file) => createImageBitmap(file).catch(() => null);

export async function makeRecapVideo(slides, { seconds = 3, photos = [], music = null } = {}) {
  if (!window.MediaRecorder) throw new Error('Αυτός ο browser δεν γράφει βίντεο.');
  const canvas = document.createElement('canvas');
  canvas.width = 1280; canvas.height = 720;
  const g = canvas.getContext('2d');
  const type = ['video/mp4', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  const images = (await Promise.all([...photos].slice(0, 20).map(loadImage))).filter(Boolean);
  const all = [...slides.slice(0, -1), ...images.map((img) => ({ img, title: '', lines: [] })), slides.at(-1)];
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
  rec.start();
  for (const s of all) {
    const start = performance.now();
    while (performance.now() - start < seconds * 1000) {
      const t = (performance.now() - start) / (seconds * 1000);
      g.fillStyle = '#12081f'; g.fillRect(0, 0, 1280, 720);
      g.globalAlpha = Math.min(1, t * 4, (1 - t) * 4);
      if (s.img) { // ολόκληρη η φωτογραφία, χωρίς παραμόρφωση
        const k = Math.min(1280 / s.img.width, 720 / s.img.height);
        g.drawImage(s.img, (1280 - s.img.width * k) / 2, (720 - s.img.height * k) / 2, s.img.width * k, s.img.height * k);
      }
      g.textAlign = 'center';
      g.fillStyle = '#e8c26b'; g.font = 'bold 72px sans-serif'; g.fillText(s.title, 640, 190, 1180);
      g.fillStyle = '#fff'; g.font = '42px sans-serif';
      s.lines.forEach((l, i) => g.fillText(l, 640, 300 + i * 64, 1180));
      g.globalAlpha = 1;
      await new Promise((res) => setTimeout(res, 33));
    }
  }
  rec.stop();
  await done;
  await audio?.close();
  const mime = rec.mimeType || type || 'video/webm';
  return { blob: new Blob(chunks, { type: mime }), ext: mime.includes('mp4') ? 'mp4' : 'webm' };
}
