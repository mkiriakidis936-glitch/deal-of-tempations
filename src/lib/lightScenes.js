// 11.1.0 · Φώτα του σπιτιού (Samsung SmartThings: λάμπες & LED ταινίες Tapo κ.ά.) που «παίζουν» με το παιχνίδι.
// Καθαρή συνάρτηση, κοινή για server και τεστ: από την κατάσταση → τι χρώμα/ένταση θέλουμε τώρα.
// Δεν αλλάζει τίποτα στο παιχνίδι. Οι λάμπες Tapo περνούν από cloud (καθυστέρηση 1–2″, όριο εντολών),
// γι' αυτό οι αλλαγές είναι ήπιες: καμία γρήγορη αναλαμπή/strobe — η πιο γρήγορη εναλλαγή είναι κάθε 6″.
// ΑΣΦΑΛΕΙΑ: σε ΣΤΟΠ ανάβουν όλα σε δυνατό, ζεστό λευκό φως.

// Χρώματα σε κλίμακα SmartThings: hue 0–100 (= 0–360°), saturation 0–100. «warm» = ζεστό λευκό (Kelvin).
import { currentAct, isNight as engineNight } from './campaignEngine.js';
import { mboxActive } from './mysteryBox.js'; // 33.3.0

export const C = {
  gold: { hue: 11, saturation: 85 },
  red: { hue: 0, saturation: 95 },
  blue: { hue: 64, saturation: 95 },
  violet: { hue: 76, saturation: 90 },
  pink: { hue: 89, saturation: 85 },
  magenta: { hue: 83, saturation: 100 },
  teal: { hue: 49, saturation: 85 },
  cyan: { hue: 53, saturation: 90 },
  orange: { hue: 7, saturation: 100 },
  warm: { kelvin: 2700 },
  white: { kelvin: 4000 },
};

// Χρώμα βάσης ανά ήπειρο (λάμπες = ατμόσφαιρα, ταινίες = έντονο χρώμα).
export const CONTINENT_LIGHT = {
  classic: { lamp: C.gold, strip: C.gold, alt: C.orange },
  arrest_heist: { lamp: C.red, strip: C.blue, alt: C.red }, // σειρήνα: κόκκινο/μπλε
  lockdown: { lamp: C.violet, strip: C.violet, alt: C.magenta },
  marathon_4h: { lamp: C.pink, strip: C.magenta, alt: C.blue },
  villa_takeover: { lamp: C.teal, strip: C.cyan, alt: C.gold },
  max_prison: { lamp: C.white, strip: C.red, alt: C.blue }, // 4.0.0 · Ήπειρος 6 · Φυλακή: ψυχρό λευκό & κόκκινος συναγερμός
};

export const MIN_CYCLE_MS = 6000;

// 12.0.0 · Χρώμα παίκτριας στις LED ταινίες όταν έχει σειρά (ίδια σειρά με PLAYER_COLORS του MovieGameUI).
export const PLAYER_HEX = ['#E8C26B', '#FF5A6E', '#F7E3A8', '#8FE3C6', '#64D2FF', '#FF9F6B', '#E0577F', '#7BE495', '#B9A0FF', '#FFD66B'];
export function hexToLight(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return C.gold;
  const n = parseInt(m[1], 16); const r = ((n >> 16) & 255) / 255; const g = ((n >> 8) & 255) / 255; const b = (n & 255) / 255;
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = Math.round(((h * 60 + 360) % 360) / 3.6);
  return { hue: h, saturation: 90 }; // τα παστέλ γίνονται έντονα, αλλιώς οι ταινίες βγαίνουν σχεδόν λευκές
}
const playerLight = (state, pid) => {
  const i = (state.players || []).findIndex((p) => p.id === pid);
  return i < 0 ? null : hexToLight(PLAYER_HEX[i % PLAYER_HEX.length]);
};

const light = (color, level, extra = {}) => ({ on: true, level, ...color, ...extra });
const OFF = { on: false };

// state: η κατάσταση της συνεδρίας. opts: { calm } = χωρίς εναλλαγές χρωμάτων.
// Επιστρέφει null όταν τα φώτα δεν πρέπει να αγγιχτούν (π.χ. απενεργοποιημένα ή χωρίς Ταινία).
// 33.3.0 · Σκηνή φώτων για κάθε παιχνίδι/φάση που δεν είχε (Lockdown, Κάρτες, Slot Arena, Μυστικό Κουτί, Ταινία).
// Το χρώμα κάθε σκηνής αλλάζει από το Admin → 🎧 DJ & Φώτα (opts.colors = { [id σκηνής]: όνομα χρώματος από το C }).
export const EDITABLE_SCENES = [
  ['wheel-spin', '🎡 Τροχός γυρίζει'], ['wheel-result', '🎡 Αποτέλεσμα Τροχού'], ['trial', '⛓️ Δοκιμασία'], ['card', '🎴 Κάρτα'],
  ['dond-tension', '💼 Deal or No Deal · ένταση'], ['dond-win', '💼 Deal or No Deal · νίκη'], ['dice', '🎲 Ζάρι'], ['draw', '🎯 Κλήρωση παίκτριας'],
  ['lock-lobby', '🔒 Lockdown · Είσοδος'], ['lock-offer', '🔒 Lockdown · Προσφορά'], ['lock-sabotage', '🔒 Lockdown · Σαμποτάζ'], ['lock-reaction', '🔒 Lockdown · Αντίδραση'],
  ['lock-vote', '🔒 Lockdown · Ψηφοφορία'], ['lock-result', '🔒 Lockdown · Αποτελέσματα'], ['lock-end', '🔒 Lockdown · Τέλος'],
  ['arena', '🎰 Slot Arena'], ['mystery', '📦 Μυστικό Κουτί'], ['film', '🎞️ Ταινία της βραδιάς'],
  ['revenge', '😈 Εκδίκηση'], ['audience', '🗳️ Κοινό ψηφίζει'], ['mandatory', '⚠️ Υποχρεωτική ποινή'], ['night', '🌙 Νύχτα'],
  ['transition', '🗺️ Χάρτης / μετάβαση'], ['act-title', '🎬 Κάρτα πράξης'], ['act', '🎬 Πράξη (βάση)'], ['finale', '👑 Φινάλε'], ['standby', '⏸ Διάλειμμα'],
];
export const COLOR_NAMES = { gold: 'Χρυσό', red: 'Κόκκινο', blue: 'Μπλε', violet: 'Μωβ', pink: 'Ροζ', magenta: 'Ματζέντα', teal: 'Τιρκουάζ', cyan: 'Κυανό', orange: 'Πορτοκαλί', warm: 'Ζεστό λευκό', white: 'Ψυχρό λευκό' };
export function validSceneColors(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const ids = new Set(EDITABLE_SCENES.map(([id]) => id));
  return Object.fromEntries(Object.entries(v).filter(([k, c]) => ids.has(k) && Object.prototype.hasOwnProperty.call(COLOR_NAMES, c)));
}
const recolor = (want, color) => (want && want.on ? { on: true, level: want.level, ...color } : want);
function withColors(scene, colors) {
  const name = scene && colors ? colors[scene.id] : null;
  if (!name || !C[name] || scene.id === 'safety') return scene;
  return { ...scene, lamp: recolor(scene.lamp, C[name]), strip: recolor(scene.strip, C[name]) };
}
// 10.0.0 · 🤖 Αυτόματος σκηνοθέτης: ποια γεγονότα αλλάζουν μόνα τους τα φώτα (state.autoDir — όλα ON αν δεν οριστεί).
// Το ΣΤΟΠ (ασφαλές φως) δεν απενεργοποιείται ποτέ.
export const AUTO_LIGHT_ROW = {
  entry: 'entry', 'act-intro': 'act', draw: 'draw', 'wheel-spin': 'draw', 'wheel-result': 'draw', dice: 'draw',
  trial: 'trial', card: 'trial', 'dond-tension': 'trial',
  'dond-win': 'win', win: 'win',
  crown: 'finale', finale: 'finale',
};
export function lightScene(state = {}, now = Date.now(), opts = {}) {
  const scene = baseScene(state, now, opts);
  const row = scene && AUTO_LIGHT_ROW[scene.id];
  if (row && state?.autoDir?.[row] === false) return null; // κλειστό: τα φώτα δεν αλλάζουν για αυτό το γεγονός
  return withColors(scene, opts.colors);
}
function baseScene(state = {}, now = Date.now(), opts = {}) {
  if (!state || state.lightsOn === false) return null;
  const mg = state.mg || {};
  // 1) Ασφάλεια πάνω απ' όλα.
  if (state.stopActive || mg.stop) return { id: 'safety', lamp: light(C.white, 100), strip: light(C.warm, 70) };
  // 2) Χειροκίνητο από το Tablet.
  if (state.lightsManual === 'normal') return { id: 'normal', lamp: light(C.warm, 90), strip: light(C.warm, 60) };
  if (state.lightsManual === 'dim') return { id: 'dim', lamp: light(C.warm, 25), strip: light(C.warm, 15) };
  // 10.0.0 · ✨ Είσοδος παίκτριας (check-in ή κουμπί στο Control Room): χρυσό φως για 8″.
  if (state.entry?.at && now - state.entry.at < 8000) return { id: 'entry', lamp: light(C.gold, 100), strip: light(C.gold, 100) };
  const cg = mg.cg;
  if (!cg) return modeScene(state, now, opts);
  const pal = CONTINENT_LIGHT[currentContinent(cg)] || CONTINENT_LIGHT.classic;
  // 10.0.0 · 🏆 Νίκη δοκιμασίας: χρυσό για 6″.
  if (cg.winFx?.at && now - cg.winFx.at < 6000) return { id: 'win', lamp: light(C.gold, 90), strip: light(C.gold, 100) };
  const cycle = (colors, level, period = MIN_CYCLE_MS) => {
    if (opts.calm) return light(colors[0], level);
    const i = Math.floor(now / Math.max(MIN_CYCLE_MS, period)) % colors.length;
    return light(colors[i], level, { cycle: true });
  };
  // 34.0.0 · Προσωποποίηση Βίλας: ο φωτισμός που διάλεξε η διοργανώτρια στο Tablet πάει και στα φώτα του σπιτιού (/api/lights).
  const vl = state.villa?.light;
  if (vl === 'warm') return { id: 'villa-warm', lamp: light(C.warm, 80), strip: light(C.warm, 60) };
  if (vl === 'party') return { id: 'villa-party', lamp: light(C.pink, 50), strip: cycle([C.pink, C.magenta, C.cyan], 100) };
  if (vl === 'blue') return { id: 'villa-night', lamp: light(C.blue, 30), strip: light(C.blue, 70) };
  if (vl === 'red') return { id: 'villa-red', lamp: light(C.red, 35), strip: cycle([C.red, C.magenta], 95) };
  if (vl === 'dim') return { id: 'villa-dim', lamp: light(C.warm, 15), strip: light(C.warm, 10) };
  const status = cg.status || 'transition';

  // 13.2.0 · Το Μεγάλο Δώρο ανοίγει / στέμμα (3D): όλα χρυσά στο φουλ για ~8″, μετά η γιορτή.
  if (status === 'finale' && cg.finaleAt && now - cg.finaleAt < 8000) return { id: 'crown', lamp: light(C.gold, 100), strip: light(C.gold, 100) };
  if (status === 'finale') return { id: 'finale', lamp: light(C.gold, 100), strip: cycle([C.gold, C.pink, C.cyan], 100) };
  if (status === 'standby') return { id: 'standby', lamp: light(C.warm, 45), strip: light(C.warm, 30) };
  if (cg.mandatory?.pending) return { id: 'mandatory', lamp: light(C.violet, 35), strip: cycle([C.violet, C.red], 90) };
  if (status === 'transition') return { id: 'transition', lamp: light(pal.lamp, 55), strip: light(pal.strip, 80) };

  // Ενεργή πράξη: πρώτα ό,τι συμβαίνει τώρα στην TV.
  // 13.2.0 · Κάρτα πράξης: η πόρτα του θησαυροφυλακίου ανοίγει με ματζέντα δαχτυλίδι → ματζέντα ταινίες, χαμηλές λάμπες.
  // 11.0.0 · 🤖 Αλλαγή πράξης: 10″ στα χρώματα της ηπείρου (ανακοίνωση & αντίστροφη μέτρηση στην TV).
  if (status === 'active' && cg.actStartedAt && now - cg.actStartedAt < 10000 && state.autoDir?.act !== false) return { id: 'act-intro', lamp: light(pal.lamp, 70), strip: cycle([pal.strip, pal.alt], 100) };
  if (status === 'active' && cg.actStartedAt && now - cg.actStartedAt < 7000) return { id: 'act-title', lamp: light(C.magenta, 20), strip: light(C.magenta, 100) };
  // 4.0.0 · 😈 Εκδίκηση (κόκκινο) · 🗳️ Κοινό ψηφίζει (κυανό) · 👑 Κουμάντο νύφης (ροζ)
  if (cg.revenge && cg.revenge.phase !== 'done') return { id: 'revenge', lamp: light(C.red, 30), strip: cycle([C.red, C.magenta], 100) };
  if (cg.audPoll?.open) return { id: 'audience', lamp: light(pal.lamp, 40), strip: light(C.cyan, 100) };
  if (cg.bach?.cmd && !cg.bach.cmd.done) return { id: 'bride-cmd', lamp: light(C.pink, 50), strip: light(C.pink, 100) };
  const w = cg.wheel;
  if (w && !w.done && now - w.at < 4500) return { id: 'wheel-spin', lamp: light(pal.lamp, 20), strip: cycle([C.pink, C.blue, C.gold], 100) };
  if (w && !w.done && now - w.at < 15000) return { id: 'wheel-result', lamp: light(C.red, 35), strip: light(C.red, 100) };
  if (cg.board?.roll && now - cg.board.roll.at < 3000) return { id: 'dice', lamp: light(pal.lamp, 40), strip: light(C.gold, 100) }; // 13.2.0 · χρυσό, όπως το 3D ζάρι
  const d = cg.dond;
  if (cg.game === 'dond' && d && ['final', 'offer'].includes(d.status)) return { id: 'dond-tension', lamp: light(C.gold, 25), strip: cycle([C.gold, C.orange], 90) };
  if (cg.game === 'dond' && d?.status === 'won' && d.awardedAt && now - d.awardedAt < 20000) return { id: 'dond-win', lamp: light(C.gold, 90), strip: light(C.gold, 100) };
  // 33.3.0 · 🎞️ Ταινία · 🔒 Lockdown & Heels ανά φάση · 🎰 Slot Arena · 📦 Μυστικό Κουτί · 🎴 Κάρτα
  if (cg.film && !cg.film.paused) return { id: 'film', lamp: light(C.warm, 15), strip: cycle([C.gold, C.pink], 60, 8000) };
  const lk = cg.lock?.on ? cg.lock : null;
  if (lk) {
    const ph = lk.phase || 'lobby';
    if (ph === 'lobby') return { id: 'lock-lobby', lamp: light(C.violet, 50), strip: light(C.pink, 80) };
    if (ph === 'offer') return { id: 'lock-offer', lamp: light(C.gold, 40), strip: light(C.gold, 90) };
    if (ph === 'sabotage') return { id: 'lock-sabotage', lamp: light(C.violet, 20), strip: cycle([C.violet, C.magenta], 90) };
    if (ph === 'reaction') return { id: 'lock-reaction', lamp: light(C.cyan, 40), strip: light(C.cyan, 100) };
    if (ph === 'vote') return { id: 'lock-vote', lamp: light(C.red, 30), strip: cycle([C.red, C.blue], 100) };
    if (ph === 'end') return { id: 'lock-end', lamp: light(C.gold, 90), strip: cycle([C.gold, C.pink, C.cyan], 100) };
    return { id: 'lock-result', lamp: light(C.pink, 40), strip: light(C.pink, 90) };
  }
  if (cg.arena && cg.arena.stage !== 'end') return { id: 'arena', lamp: light(C.gold, 30), strip: cycle([C.gold, C.red], 100) };
  if (cg.mbox && mboxActive(cg, now)) return { id: 'mystery', lamp: light(C.violet, 30), strip: light(C.gold, 100) };
  if (cg.trial && !cg.trial.done) return { id: 'trial', lamp: light(C.red, 30), strip: light(C.red, 85) };
  if (cg.card && !cg.card.done && cg.card.at && now - cg.card.at < 60000) return { id: 'card', lamp: light(pal.lamp, 40), strip: light(C.magenta, 90) };
  if (cg.drawn && now - cg.drawn.at < 8000) return { id: 'draw', lamp: light(pal.lamp, 40), strip: light(C.gold, 100) };

  // Νύχτα: πιο σκοτεινά.
  if (isNight(cg)) return { id: 'night', lamp: light(C.violet, 15), strip: light(pal.strip, 35) };
  // Ταμπλό: οι ταινίες στο χρώμα της παίκτριας που έχει σειρά.
  const b = cg.board;
  if (b?.on && !b.pending && !b.allDone && Array.isArray(b.order) && b.order.length) {
    const pid = b.order[((b.turn % b.order.length) + b.order.length) % b.order.length];
    const pc = playerLight(state, pid);
    if (pc) return { id: 'turn', lamp: light(pal.lamp, 50), strip: light(pc, 85), pid };
  }
  return { id: 'act', lamp: light(pal.lamp, 50), strip: light(pal.strip, 75) };
}

// 13.2.0 · Τα άλλα modes (όχι μόνο η Ταινία): χρώμα βάσης ανά mode + ζάρι (χρυσό) + στέμμα (χρυσό).
// Mode που δεν είναι εδώ → null (τα φώτα δεν αγγίζονται).
export const MODE_LIGHT = {
  classic: CONTINENT_LIGHT.classic,
  arrest_heist: CONTINENT_LIGHT.arrest_heist,
  lockdown: CONTINENT_LIGHT.lockdown,
  marathon_4h: CONTINENT_LIGHT.marathon_4h,
  villa_takeover: CONTINENT_LIGHT.villa_takeover,
};
function modeScene(state, now, opts) {
  const pal = MODE_LIGHT[state.mode];
  if (!pal || state.stage == null) return null;
  const mg = state.mg || {};
  const lg = mg.lounge || {};
  const crown = state.stage === 3 || lg.queen || mg.loungeQueen;
  if (crown) {
    const i = opts.calm ? 0 : Math.floor(now / MIN_CYCLE_MS) % 3;
    return { id: 'crown', lamp: light(C.gold, 100), strip: light([C.gold, C.pink, C.cyan][i], 100, opts.calm ? {} : { cycle: true }) };
  }
  const rolled = [state.diceRoll?.at, lg.lastRoll?.at].filter(Boolean).some((at) => now - at < 3000);
  if (rolled) return { id: 'dice', lamp: light(pal.lamp, 40), strip: light(C.gold, 100) };
  return { id: 'mode', lamp: light(pal.lamp, 50), strip: light(pal.strip, 75) };
}

function currentContinent(cg) {
  try { return currentAct(cg).continent; } catch { return 'classic'; }
}
function isNight(cg) {
  try { return engineNight(cg) && cg.status === 'active'; } catch { return false; }
}

// Μετατροπή επιθυμητής κατάστασης → εντολές SmartThings για μία συσκευή.
// caps: οι δυνατότητες της συσκευής (switch, switchLevel, colorControl, colorTemperature).
export function commandsFor(want, caps = []) {
  if (!want) return [];
  const has = (c) => caps.includes(c);
  if (!want.on) return has('switch') ? [{ component: 'main', capability: 'switch', command: 'off' }] : [];
  const out = [];
  if (has('switch')) out.push({ component: 'main', capability: 'switch', command: 'on' });
  if (want.kelvin && has('colorTemperature')) out.push({ component: 'main', capability: 'colorTemperature', command: 'setColorTemperature', arguments: [want.kelvin] });
  else if (want.hue !== undefined && has('colorControl')) out.push({ component: 'main', capability: 'colorControl', command: 'setColor', arguments: [{ hue: want.hue, saturation: want.saturation }] });
  if (has('switchLevel') && want.level !== undefined) out.push({ component: 'main', capability: 'switchLevel', command: 'setLevel', arguments: [Math.max(1, Math.min(100, Math.round(want.level)))] });
  return out;
}

// Κλειδί σύγκρισης: στέλνουμε εντολή μόνο αν άλλαξε κάτι.
export const wantKey = (want) => (want ? JSON.stringify([want.on, want.level, want.hue, want.saturation, want.kelvin]) : 'none');

export const OFF_LIGHT = OFF;
