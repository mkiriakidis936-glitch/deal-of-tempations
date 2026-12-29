// 22.1.0 · ΣΥΝΔΕΣΗ ESCAPE ΜΕ ΤΟ ΥΠΑΡΧΟΝ DEAL (22.10). Κάθε σύνδεση ενεργοποιείται χωριστά από τον Escape Designer.
// Καθαρή συνάρτηση: ο Tablet την τρέχει σε κάθε αλλαγή της παρτίδας και ξεκινά/παύει/τροφοδοτεί το συνδεδεμένο Escape Room.
import { currentAct, logLine } from '../lib/campaignEngine.js';
import { startEscape, holdForTies, pauseEscape, resumeEscape, ctlHint, secretOf, stripRoom } from './engine.js';

export const LINKS = [
  ['classic', 'Κλασικό Deal', 'Κρυμμένος συνδυασμός σε βαλίτσες', 'Ξεκινά μαζί με το Deal· κάθε βαλίτσα που ανοίγει αποκαλύπτει τον επόμενο χαρακτήρα του κωδικού'],
  ['heist', 'Ληστεία', 'Ψηφιακό τραπεζικό θησαυροφυλάκιο', 'Ξεκινά στην αρχή της πράξης «Σύλληψη & Ληστεία»'],
  ['lockdown', 'Lockdown', 'Διαδραστικό σύστημα στοιχείων', 'Ξεκινά στην αρχή της πράξης «Κλείδωμα»'],
  ['prison', 'Φυλακή', 'Ψηφιακό σχέδιο απόδρασης', 'Ξεκινά στην αρχή της πράξης «Φυλακή Υψίστης Ασφαλείας»'],
  ['villa', 'Κατάληψη Βίλας', 'Κρυμμένα στοιχεία ανά χώρο', 'Ξεκινά στην αρχή της πράξης «Κατάληψη της Βίλας»· κάθε ζώνη που κατακτάται αποκαλύπτει ένα στοιχείο'],
  ['vip', 'VIP', 'Κλειδωμένος προσωπικός φάκελος', 'Ξεκινά στην αρχή μιας VIP βραδιάς'],
  ['marathon', '48ωρο / 72ωρο', 'Στοιχεία που συγκεντρώνονται σταδιακά', 'Ξεκινά στην 1η πράξη, παύει στο τέλος κάθε πράξης και συνεχίζει στην επόμενη'],
];
const CONT = { heist: 'arrest_heist', lockdown: 'lockdown', prison: 'max_prison', villa: 'villa_takeover' };

export function teamsFor(def, players) {
  const n = Math.max(1, Math.min(players.length || 1, Number(def.teams) || 1));
  return Array.from({ length: n }, (_, i) => ({ id: 't' + (i + 1), name: n > 1 ? `Ομάδα ${i + 1}` : 'Ομάδα', pids: players.filter((_, j) => j % n === i).map((p) => p.id), def: def.id })).filter((t) => t.pids.length);
}
// Ο κωδικός που κρύβεται στις βαλίτσες: η απάντηση του γρίφου που διάλεξες (ή του πρώτου γρίφου με κωδικό).
export const dealCode = (def, link) => { const ps = (def.puzzles || []).map(secretOf); const p = ps.find((x) => x.id === link?.puzzle) || ps.find((x) => ['code', 'word', 'combo'].includes(x.type) && x.answer); return p ? String(p.answer).split('|')[0].replace(/[\s,]/g, '') : ''; };

export function applyLinks(cg, players, links, rooms, now = Date.now()) {
  if (!cg || !players.length) return cg;
  const mark = cg.escLinks || {};
  const roomOf = (k) => links?.[k]?.enabled && rooms.find((r) => r.id === links[k].room);
  let out = cg;
  const start = (k, def, at, line) => { out = logLine({ ...holdForTies(startEscape(out, { [def.id]: stripRoom(def) }, teamsFor(def, players), now), players, now), escLinks: { ...(out.escLinks || {}), [k]: at, [k + 'Sent']: 0, ...(k === 'marathon' && def.bound?.on ? { marathonAct: idx } : {}) } }, line, now); };
  const act = currentAct(cg); const idx = cg.act || 0;
  // Κλασικό Deal
  const dc = roomOf('classic');
  if (dc && cg.game === 'dond' && cg.dond) {
    if (!cg.escRoom && mark.classic !== cg.dond.at) start('classic', dc, cg.dond.at, `🔐 Escape · ${dc.name} (μαζί με το Deal)`);
    const code = dealCode(dc, links.classic);
    const opened = cg.dond.boxes.filter((b) => b.open && b.no !== cg.dond.myBox).length;
    const sent = out.escLinks?.classicSent || 0;
    if (out.escRoom && out.escLinks?.classic === cg.dond.at && code && sent < Math.min(opened, code.length)) {
      for (const t of out.escRoom.teams) for (let i = sent; i < Math.min(opened, code.length); i++) out = ctlHint(out, t.id, `💼 Βαλίτσα · χαρακτήρας ${i + 1} του κωδικού: ${code[i]}`, now);
      out = { ...out, escLinks: { ...out.escLinks, classicSent: Math.min(opened, code.length) } };
    }
  }
  // Πράξεις ηπείρων
  for (const [k, cont] of Object.entries(CONT)) {
    const def = roomOf(k);
    if (def && cg.status === 'active' && act.continent === cont && mark[k] !== idx && !out.escRoom) start(k, def, idx, `🔐 Escape · ${def.name}`);
  }
  // Κατάληψη Βίλας: κάθε νέα ζώνη αποκαλύπτει το επόμενο στοιχείο (βοήθειες του Escape Room με τη σειρά).
  const dv = roomOf('villa');
  if (dv && out.escRoom && out.escLinks?.villa === idx) {
    const zones = Object.keys(cg.villaZones || {}).length; const sent = out.escLinks.villaSent || 0;
    const clues = (dv.puzzles || []).flatMap((p) => p.hints || []);
    if (zones > sent) { for (const t of out.escRoom.teams) for (let i = sent; i < Math.min(zones, clues.length); i++) out = ctlHint(out, t.id, `🏰 Στοιχείο ${i + 1}: ${clues[i]}`, now); out = { ...out, escLinks: { ...out.escLinks, villaSent: zones } }; }
  }
  // VIP
  const vp = roomOf('vip');
  if (vp && cg.vip && cg.status === 'active' && idx === 0 && mark.vip == null && !out.escRoom) start('vip', vp, 0, `🔐 VIP φάκελος · ${vp.name}`);
  // 48ωρο / 72ωρο
  const mr = roomOf('marathon');
  if (mr && ['h48', 'h72'].includes(cg.format)) {
    if (mark.marathon == null && cg.status === 'active' && !out.escRoom) start('marathon', mr, idx, `🔐 Escape μαραθωνίου · ${mr.name}`);
    else if (out.escRoom && out.escLinks?.marathon != null) {
      if (cg.status === 'transition' && out.escRoom.status === 'running') out = pauseEscape(out, now);
      if (cg.status === 'active' && out.escRoom.status === 'paused' && out.escLinks.marathonAct !== idx) out = { ...resumeEscape(out, now), escLinks: { ...out.escLinks, marathonAct: idx } };
    }
  }
  return out;
}
