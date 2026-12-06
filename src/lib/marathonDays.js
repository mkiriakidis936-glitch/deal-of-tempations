// 22.1.0 · ΜΑΡΑΘΩΝΙΟΣ 48h / 72h: μέρες, ώρα έναρξης κάθε πράξης, «Τέλος Ημέρας» και «Καλημέρα».
// Καθαρές συναρτήσεις (χωρίς browser): Tablet, TV, κινητά, server (υπενθύμιση 15′ πριν) και tests.
import { actsOf, liveScore, wantedOne } from './campaignEngine.js';
import { continentOf } from '../data/modes/campaignContent.js';

export const REMIND_BEFORE_MS = 15 * 60_000;

export const isMultiDay = (cg = {}) => actsOf(cg).some((a) => a.day);
export const dayOfAct = (cg = {}, i = 0) => actsOf(cg)[i]?.day || 1;
export const daysOf = (cg = {}) => [...new Set(actsOf(cg).map((a) => a.day).filter(Boolean))];
export const actsOfDay = (cg = {}, day = 1) => actsOf(cg).map((a, index) => ({ ...a, index })).filter((a) => a.day === day);
export const isLastOfDay = (cg = {}, i = 0) => {
  const acts = actsOf(cg);
  return !!acts[i]?.day && i < acts.length - 1 && acts[i + 1].day !== acts[i].day;
};
export const isFirstOfDay = (cg = {}, i = 0) => {
  const acts = actsOf(cg);
  return i > 0 && !!acts[i]?.day && acts[i - 1].day !== acts[i].day;
};
export const actClosed = (cg = {}, i = 0) => !!(cg.conquered || {})[i];
// Η πράξη που έρχεται: αν η τωρινή έκλεισε → η επόμενη, αλλιώς η τωρινή (πριν ξεκινήσει).
export const nextActIndex = (cg = {}) => {
  const i = cg.act || 0;
  return actClosed(cg, i) ? Math.min(i + 1, actsOf(cg).length - 1) : i;
};

// ---------- Ώρα έναρξης ----------
export const actTime = (cg = {}, i = 0) => {
  const ts = Number((cg.schedule || {})[i]);
  return Number.isFinite(ts) && ts > 0 ? ts : null;
};
export function setActTime(cg = {}, i = 0, ts = null) {
  const schedule = { ...(cg.schedule || {}) };
  const n = Number(ts);
  if (Number.isFinite(n) && n > 0) schedule[i] = n; else delete schedule[i];
  return { ...cg, schedule };
}
export const hhmm = (ts) => {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const DAY_NAMES = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
export const dayAndTime = (ts, now = Date.now()) => {
  const d = new Date(ts);
  const today = new Date(now);
  const tomorrow = new Date(now + 86_400_000);
  const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const day = same(d, today) ? 'Σήμερα' : same(d, tomorrow) ? 'Αύριο' : DAY_NAMES[d.getDay()];
  return `${day} ${hhmm(ts)}`;
};
// «2ω 14′» / «14′ 05″» / «τώρα»
export const untilText = (ts, now = Date.now()) => {
  const s = Math.max(0, Math.round((ts - now) / 1000));
  if (s <= 0) return 'τώρα';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}ω ${String(m).padStart(2, '0')}′`;
  return `${m}′ ${String(s % 60).padStart(2, '0')}″`;
};
export const countdownText = (ts, now = Date.now()) => {
  const s = Math.max(0, Math.round((ts - now) / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h > 0 ? `${String(h).padStart(2, '0')}:` : ''}${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};

// ---------- Πρόγραμμα ----------
// Για κάθε μέρα: οι πράξεις της με ώρα και κατάσταση (done / now / next / later).
export function programOf(cg = {}) {
  const cur = cg.act || 0;
  const next = nextActIndex(cg);
  return daysOf(cg).map((day) => ({
    day,
    acts: actsOfDay(cg, day).map((a) => {
      const done = actClosed(cg, a.index);
      const live = !done && a.index === cur && cg.status === 'active';
      return {
        index: a.index,
        title: a.title,
        continent: continentOf(a.continent).name,
        when: a.when || '',
        at: actTime(cg, a.index),
        state: done ? 'done' : live ? 'now' : a.index === next ? 'next' : 'later',
        winner: done ? (cg.conquered || {})[a.index]?.winner || null : null,
      };
    }),
  }));
}

// ---------- Τέλος ημέρας (στιγμιότυπο) ----------
// Καλείται από το closeAct όταν κλείνει η τελευταία πράξη μιας μέρας: κρατά τις βαθμολογίες εκείνης της στιγμής.
export function snapDayEnd(cg = {}, players = [], i = 0, now = Date.now()) {
  if (!isLastOfDay(cg, i)) return cg;
  const day = dayOfAct(cg, i);
  const scores = Object.fromEntries(players.map((p) => [p.id, liveScore(cg, p.id)]));
  return { ...cg, days: { ...(cg.days || {}), [day]: { endedAt: now, scores, wanted: wantedOne(cg, players) } } };
}

// Απολογισμός μιας μέρας: πόντοι που κέρδισε η καθεμία μέσα στη μέρα, η καλύτερη της μέρας,
// οι πράξεις που έκλεισαν (με τη νικήτριά τους), πόσα παιχνίδια/κάρτες/ψηφιακά παίχτηκαν, η Καταζητούμενη.
export function daySummary(cg = {}, players = [], day = 1) {
  const idx = new Set(actsOfDay(cg, day).map((a) => a.index));
  const before = cg.days?.[day - 1]?.scores || {};
  const after = cg.days?.[day]?.scores || null;
  const scoreAt = (pid) => (after ? Number(after[pid]) || 0 : liveScore(cg, pid));
  const gains = players.map((p) => ({ id: p.id, name: p.name, gain: scoreAt(p.id) - (Number(before[p.id]) || 0), total: scoreAt(p.id) }))
    .sort((a, b) => b.gain - a.gain || b.total - a.total || String(a.name).localeCompare(String(b.name), 'el'));
  const queen = gains[0] && gains[0].gain > 0 ? gains[0].id : null;
  const acts = [...idx].filter((i) => actClosed(cg, i)).map((i) => ({ index: i, title: actsOf(cg)[i].title, continent: continentOf((cg.conquered || {})[i].continent || actsOf(cg)[i].continent).name, winner: (cg.conquered || {})[i].winner || null }));
  const inDay = (list) => (list || []).filter((x) => idx.has(Number(x.act))).length;
  return {
    day,
    gains,
    queen,
    acts,
    games: inDay(cg.cgamesPlayed),
    cards: inDay(cg.vcardsPlayed),
    digital: inDay(cg.dgamesPlayed),
    wanted: cg.days?.[day]?.wanted ?? null,
    endedAt: cg.days?.[day]?.endedAt || null,
  };
}

// ---------- Ποια οθόνη μέρας δείχνει η TV ----------
// «dayEnd»: Διάλειμμα αμέσως μετά την τελευταία πράξη μιας μέρας.
// «morning»: πριν ξεκινήσει η πρώτη πράξη μιας νέας μέρας (Ημέρα 2, 3).
export function dayScreen(cg = {}) {
  if (!isMultiDay(cg)) return null;
  const i = cg.act || 0;
  if (cg.status === 'standby' && actClosed(cg, i) && isLastOfDay(cg, i)) return { kind: 'dayEnd', day: dayOfAct(cg, i), nextIndex: i + 1 };
  if (cg.status === 'transition' && !actClosed(cg, i) && isFirstOfDay(cg, i)) return { kind: 'morning', day: dayOfAct(cg, i), nextIndex: i };
  return null;
}

// ---------- Υπενθύμιση 15′ πριν (server) ----------
// Η πράξη που ξεκινά σε ≤15′ και δεν έχει ξεκινήσει ακόμα → { index, at, title }.
export function reminderDue(cg = {}, now = Date.now()) {
  if (!cg || cg.status === 'active' || cg.status === 'finale') return null;
  const i = nextActIndex(cg);
  const at = actTime(cg, i);
  if (!at || actClosed(cg, i)) return null;
  const left = at - now;
  if (left > REMIND_BEFORE_MS || left < -60_000) return null;
  const a = actsOf(cg)[i];
  return { index: i, at, title: a?.title || '', day: a?.day || 1, continent: continentOf(a?.continent).name };
}
