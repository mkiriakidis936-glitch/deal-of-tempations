// 17.0.0 · Αφίσα ταινίας της βραδιάς ως εικόνα 1080×1350 (Instagram 4:5), φτιαγμένη στο κινητό (canvas).
// Η νικήτρια μεγάλη στη μέση με τη selfie της, οι υπόλοιπες σε σειρά, και τίτλοι σαν αφίσα σινεμά.
const load = (src) => new Promise((resolve) => { if (!src) return resolve(null); const i = new Image(); i.onload = () => resolve(i); i.onerror = () => resolve(null); i.src = src; });

function face(g, img, x, y, r, color, letter) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.closePath(); g.fillStyle = '#1b1620'; g.fill(); g.clip();
  if (img) { const m = Math.min(img.naturalWidth, img.naturalHeight); g.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, x - r, y - r, r * 2, r * 2); }
  else { g.fillStyle = '#F7E3A8'; g.font = `900 ${Math.round(r)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter, x, y + r * 0.05); }
  g.restore();
  g.lineWidth = Math.max(4, r * 0.06); g.strokeStyle = color || '#E8C26B'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
}

export async function makePosterBlob({ rank = [], photoOf = () => '', colorOf = () => '#E8C26B', subtitle = '', me = null }) {
  const W = 1080; const H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, H * 0.36, 60, W / 2, H * 0.4, H * 0.8);
  bg.addColorStop(0, '#3a2c14'); bg.addColorStop(0.45, '#15111a'); bg.addColorStop(1, '#050408');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '600 26px system-ui, sans-serif'; g.fillText('D E A L   O F   T E M P T A T I O N   P R E S E N T S', W / 2, 80);
  const imgs = await Promise.all(rank.slice(0, 10).map((p) => load(photoOf(p.id))));
  const top = rank[0];
  if (top) {
    g.font = '96px serif'; g.fillText('👑', W / 2, 205);
    face(g, imgs[0], W / 2, 420, 220, colorOf(top.id), String(top.name || '?').charAt(0).toUpperCase());
    g.fillStyle = '#E8C26B'; g.font = '700 30px system-ui, sans-serif'; g.fillText('Η  Β Α Σ Ι Λ Ι Σ Σ Α  Τ Η Σ  Ν Υ Χ Τ Α Σ', W / 2, 715);
    const gold = g.createLinearGradient(W / 2 - 300, 0, W / 2 + 300, 0);
    gold.addColorStop(0, '#B8892B'); gold.addColorStop(0.5, '#FFF1C4'); gold.addColorStop(1, '#B8892B');
    g.fillStyle = gold; g.font = '900 120px Georgia, serif'; g.fillText(String(top.name || '').toLocaleUpperCase('el'), W / 2, 845, W - 80);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '500 34px system-ui, sans-serif'; g.fillText(`${top.score} πόντοι`, W / 2, 900);
  }
  const rest = rank.slice(1, 10);
  const r = rest.length > 5 ? 52 : 66;
  const gap = Math.min(190, (W - 120) / Math.max(1, rest.length));
  const x0 = W / 2 - (gap * (rest.length - 1)) / 2;
  rest.forEach((p, i) => {
    const x = x0 + i * gap;
    face(g, imgs[i + 1], x, 1020, r, colorOf(p.id), String(p.name || '?').charAt(0).toUpperCase());
    g.fillStyle = me && p.id === me ? '#F7E3A8' : '#fff'; g.font = '700 26px system-ui, sans-serif'; g.fillText(`${i + 2}. ${p.name}`, x, 1020 + r + 40, gap - 10);
    g.fillStyle = '#E8C26B'; g.font = '600 24px system-ui, sans-serif'; g.fillText(String(p.score), x, 1020 + r + 72);
  });
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(120, 1225); g.lineTo(W - 120, 1225); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 22px system-ui, sans-serif';
  g.fillText(`ΠΡΩΤΑΓΩΝΙΣΤΟΥΝ  ${rank.map((p) => p.name).join(' · ')}`.toLocaleUpperCase('el'), W / 2, 1265, W - 120);
  g.fillText(`${subtitle}${subtitle ? ' · ' : ''}${new Date().toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' })}`.toLocaleUpperCase('el'), W / 2, 1300, W - 120);
  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/jpeg', 0.9));
}

/** Κοινοποίηση (Instagram/WhatsApp μέσω του μενού του κινητού) ή λήψη αρχείου. */
export async function sharePoster(blob, name = 'deal-of-temptation-afisa.jpg') {
  const file = new File([blob], name, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'DEAL OF TEMPATIONS' }); return 'shared'; } catch { /* ακυρώθηκε */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

// 34.2.0 · 📜 Πιστοποιητικό νικήτριας 1080×1350: όνομα, selfie, πόντοι, ημερομηνία.
export async function makeCertificateBlob({ name = '', score = 0, photo = '', subtitle = '' }) {
  const W = 1080; const H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1d1410'); bg.addColorStop(1, '#07050a');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const gold = g.createLinearGradient(0, 0, W, 0); gold.addColorStop(0, '#B8892B'); gold.addColorStop(0.5, '#FFF1C4'); gold.addColorStop(1, '#B8892B');
  g.strokeStyle = gold; g.lineWidth = 14; g.strokeRect(40, 40, W - 80, H - 80);
  g.lineWidth = 3; g.strokeRect(70, 70, W - 140, H - 140);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 30px system-ui, sans-serif'; g.fillText('D E A L   O F   T E M P A T I O N S', W / 2, 160);
  g.fillStyle = gold; g.font = '900 78px Georgia, serif'; g.fillText('ΠΙΣΤΟΠΟΙΗΤΙΚΟ', W / 2, 260);
  g.fillStyle = '#E8C26B'; g.font = '700 34px system-ui, sans-serif'; g.fillText('Ν Ι Κ Η Τ Ρ Ι Α Σ', W / 2, 315);
  g.font = '110px serif'; g.fillText('👑', W / 2, 440);
  face(g, await load(photo), W / 2, 650, 170, '#E8C26B', String(name || '?').charAt(0).toUpperCase());
  g.fillStyle = gold; g.font = '900 104px Georgia, serif'; g.fillText(String(name).toLocaleUpperCase('el'), W / 2, 935, W - 180);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '500 36px system-ui, sans-serif'; g.fillText('στέφθηκε νικήτρια της βραδιάς με', W / 2, 1010);
  g.fillStyle = '#F7E3A8'; g.font = '900 64px system-ui, sans-serif'; g.fillText(`${score} ΠΟΝΤΟΥΣ`, W / 2, 1090);
  g.fillStyle = 'rgba(255,255,255,.65)'; g.font = '600 28px system-ui, sans-serif';
  g.fillText(`${subtitle}${subtitle ? ' · ' : ''}${new Date().toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' })}`.toLocaleUpperCase('el'), W / 2, 1200, W - 180);
  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/jpeg', 0.92));
}
