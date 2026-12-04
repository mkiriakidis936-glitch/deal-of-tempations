import React, { useEffect, useRef, useState } from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as E from '@/lib/campaignEngine';
import * as K from '@/lib/kickoff';
import { request } from '@/api/apiClient';
import { STAGES, CAPTURE_CARDS, DUEL_CARDS } from '@/data/modes/kickoffContent';
import { contGameOf } from '@/data/modes/continentGames';
import { stage3Issues, skipsShoes } from '@/lib/v21Limits';
import { SafetyBox } from '@/components/modes/ContGamesControl';

// 21.0.0 · «ΤΟ ΞΕΚΙΝΗΜΑ» στο Tablet: Στάδιο 1 (παπούτσια), Στάδιο 2 (κάλτσες), Στάδιο 3 (σύλληψη & 1v1).
// + ο «σκηνοθέτης»: εφαρμόζει τις απαντήσεις των κινητών και, στην πρόβα, απαντά για τις εικονικές.

export function useKickDirector({ cg, up, players, state, sessionCode, mirror, stopped }) {
  const latest = useRef({});
  latest.current = { cg, players, state, stopped };
  const sent = useRef(new Set());
  useEffect(() => {
    if (mirror) return undefined;
    const t = setInterval(() => {
      const { cg: c, players: ps, state: st, stopped: stop } = latest.current;
      if (!c || stop) return;
      const polls = st?.polls || {};
      const now = Date.now();
      if (K.kickActive(c) && K.stepKick(c, polls, ps, { now }) !== c) up((x) => K.stepKick(x, polls, ps, { now: Date.now() }));
      // Πρόβα: οι εικονικές απαντούν/διαλέγουν από την ίδια διαδρομή (/poll) με τα αληθινά κινητά.
      const bots = (ps || []).filter((p) => p.bot);
      if (!bots.length) return;
      const isBot = (id) => bots.some((b) => b.id === id);
      const send = (key, delay, at, playerId, kind, choice) => {
        if (sent.current.has(key) || now - at < delay) return;
        sent.current.add(key);
        request('POST', '/api/entities/poll', { sessionCode, playerId, kind, at, choice }).catch(() => {});
      };
      const seed = (s) => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7) / 997;
      // 21.0.0 · εικονικές: παρεμβολές (2.3/Π3), μυστική σύμμαχος & Διπλό Ρίσκο (κάρτες), Ρουλέτα / Ληστεία / Radar (ψηφιακά)
      const g = c.cgame;
      const gd = g && !g.outcome ? contGameOf(g.id) : null;
      if (gd?.interfere) bots.filter((b) => !Object.values(g.roles || {}).includes(b.id)).forEach((b, i) => send(`ti:${g.at}:${b.id}`, 3000 + i * 1500, g.at, b.id, 'tgint', gd.interfere[i % gd.interfere.length][0]));
      const v = c.vcard;
      if (v && !v.outcome && v.id === 't3') bots.forEach((b, i) => { const o = (ps || []).filter((p) => p.id !== b.id); if (o.length) send(`al:${v.at}:${b.id}`, 1500 + i * 600, v.at, b.id, 'ally', o[Math.floor(seed(v.at + i) * o.length)].id); });
      if (v && !v.outcome && v.id === 't4') bots.forEach((b, i) => send(`r2:${v.at}:${b.id}`, 1500 + i * 600, v.at, b.id, 'risk2', seed(v.at + i) < 0.5 ? 'yes' : 'no'));
      const d = c.dgame;
      if (d && !d.done) {
        if (d.kind === 'roulette' && isBot(d.target)) send(`dr:${d.at}`, 6000 + 2500, d.at, d.target, 'dg', seed(d.at) < 0.4 && E.statsOf(c, d.target).tokens > 0 ? 'immune' : 'go');
        if (d.kind === 'hpanel' && isBot(d.def)) send(`dh:${d.at}`, 3000, d.at, d.def, 'dg', seed(d.at) < 0.5 ? 'duel' : 'give');
        if (d.kind === 'radar') bots.forEach((b, i) => {
          const o = (ps || []).filter((p) => p.id !== b.id);
          if (!o.length) return;
          send(`rw:${d.at}:${b.id}`, 2000 + i * 700, d.at, b.id, 'dg', `w:${o[Math.floor(seed(d.at + i) * o.length)].id}`);
          send(`rb:${d.at}:${b.id}`, 2400 + i * 700, d.at, b.id, 'dg', `b:${o[Math.floor(seed(d.at + i + 7) * o.length)].id}`);
        });
      }
      if (!K.kickActive(c)) return;
      const q = c.kick.q;
      if (q && !q.done && isBot(q.pid)) send(`kick:${q.at}`, 1500 + seed(q.at) * 2000, q.at, q.pid, 'kick', seed(q.at + 1) < 0.3 ? q.ans : (q.ans === 'T' ? 'F' : 'T')); // πρόβα: συχνά λάθος → γρήγορη ροή
      const s3 = c.kick.s3;
      if (s3?.pick && !s3.pick.target && isBot(s3.pick.pid)) send(`kt:${s3.pick.at}`, 3000, s3.pick.at, s3.pick.pid, 'kicktgt', seed(s3.pick.at) < 0.5 ? 'chair' : 'hog');
      if (s3?.free && !s3.freed && isBot(s3.finalWinner)) send(`kf:${s3.free.at}`, 3000, s3.free.at, s3.finalWinner, 'kickfree', seed(s3.free.at) < 0.5 ? 'chair' : 'hog');
    }, 1000);
    return () => clearInterval(t);
  }, [mirror, sessionCode]);
}

const BIND_LABEL = { chair: '🪑 Καρέκλα', hogtie: '⛓️ Πλήρες hogtie' };

export default function KickoffControl({ cg, up, players, log }) {
  const k = cg.kick;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const [sel, setSel] = useState({ chair: '', hog: '', a: '', b: '' });
  const [target, setTarget] = useState('chair');
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const now = Date.now();
  // Προτεινόμενη τετράδα για το Στάδιο 3 (η διοργανώτρια την αλλάζει ελεύθερα).
  useEffect(() => {
    if (k?.stage !== 3 || k.s3?.chair || sel.chair) return;
    const ids = (k.order || []).slice(0, 4);
    if (ids.length === 4) setSel({ chair: ids[0], hog: ids[1], a: ids[2], b: ids[3] });
  }, [k?.stage]);

  if (!k || k.stage === 'done') {
    return (
      <Panel title="🚪 ΤΟ ΞΕΚΙΝΗΜΑ (Ήπειρος 1)">
        <p className="text-sm opacity-75">Κανονικά ρούχα & παπούτσια στην είσοδο. 3 στάδια: παπούτσια ένα-ένα → κάλτσες μία-μία → σύλληψη & ανάκριση.</p>
        {k?.stage === 'done' && <p className="mt-1 text-sm text-[#5CF08F]">{k.skipped ? '⏭ Το ξεκίνημα παραλείφθηκε.' : '✓ Το ξεκίνημα ολοκληρώθηκε.'}</p>}
        <Btn color="bg-emerald-600" disabled={players.length < 2 || (cg.status === 'active') || !!k} onClick={() => { up((c) => K.startKick(c, players)); log('🚪 Έναρξη: ΤΟ ΞΕΚΙΝΗΜΑ'); }}>▶ ΕΝΑΡΞΗ ΞΕΚΙΝΗΜΑΤΟΣ · ΣΤΑΔΙΟ 1</Btn>
        {!k && <Btn color="bg-zinc-600" disabled={cg.status === 'active'} onClick={() => { if (!window.confirm('Να παραλειφθεί το Ξεκίνημα;')) return; up((c) => (c.kick ? c : { ...c, kick: { stage: 'done', skipped: true, doneAt: Date.now() } })); log('⏭ Χωρίς Ξεκίνημα'); }}>⏭ Χωρίς Ξεκίνημα</Btn>}
        {cg.status === 'active' && !k && <p className="mt-1 text-xs opacity-60">Ξεκινά πριν από την 1η πράξη (όχι όσο τρέχει πράξη).</p>}
      </Panel>
    );
  }

  const counters = (
    <div className="grid grid-cols-2 gap-1 text-sm sm:grid-cols-3">
      {(k.order || []).map((pid) => (
        <div key={pid} className="rounded-xl bg-white/5 px-2 py-1">
          <b>{nameOf(pid)}</b> · 👟 {K.piecesLeft(cg, pid, 1)} · 🧦 {K.piecesLeft(cg, pid, 2)}
        </div>
      ))}
    </div>
  );

  if (k.stage === 1 || k.stage === 2) {
    const q = k.q;
    const left = q && !q.done ? Math.max(0, Math.ceil((q.until - now) / 1000)) : 0;
    return (
      <Panel title={`🚪 ${STAGES[k.stage].title}`}>
        <p className="text-sm opacity-75">{STAGES[k.stage].rule}</p>
        {players.some((p) => skipsShoes(players, p.id)) && <p className="mt-1 text-xs text-[#FFB340]">🛟 Δεν παίζουν σε αυτό το στάδιο (όριο στη φόρμα): {players.filter((p) => skipsShoes(players, p.id)).map((p) => p.name).join(', ')}</p>}
        {q ? (
          <div className="mt-2 rounded-2xl bg-black/30 p-3">
            <div className="text-xs opacity-60">Ρωτιέται: <b>{nameOf(q.pid)}</b>{q.opp ? <> · αν κάνει λάθος, της βγάζει {k.stage === 1 ? 'το παπούτσι' : 'την κάλτσα'} η <b>{nameOf(q.opp)}</b></> : null}</div>
            <div className="mt-1 text-lg font-bold">«{q.text}»</div>
            <div className="mt-1 text-sm">Σωστή απάντηση: <b className="text-[#F7E3A8]">{q.ans === 'T' ? 'ΣΩΣΤΟ' : 'ΛΑΘΟΣ'}</b></div>
            {!q.done ? (
              <>
                <div className="mt-1 text-sm">⏱ {left}″ · απαντά από το κινητό της — ή καταχώρησε εδώ αν απάντησε φωναχτά:</div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Btn color="bg-emerald-600" onClick={() => up((c) => K.answerKick(c, c.kick?.q?.ans, players))}>✓ ΑΠΑΝΤΗΣΕ ΣΩΣΤΑ</Btn>
                  <Btn color="bg-red-600" onClick={() => up((c) => K.answerKick(c, c.kick?.q?.ans === 'T' ? 'F' : 'T', players))}>✗ ΑΠΑΝΤΗΣΕ ΛΑΘΟΣ</Btn>
                </div>
              </>
            ) : <div className="mt-1 text-sm font-bold">{q.ok ? '✅ Σωστά — περνά στην επόμενη' : `❌ Λάθος — ${q.piece ? (k.stage === 1 ? 'βγαίνει ένα παπούτσι' : 'βγαίνει μία κάλτσα') : 'δεν έχει άλλο'}`}</div>}
          </div>
        ) : k.stage === 1 && k.ready2 ? (
          <div className="mt-2 rounded-2xl bg-emerald-900/40 p-3 text-sm">👟 Βγήκαν όλα τα παπούτσια. Ξεκλείδωσε το Στάδιο 2.</div>
        ) : <p className="mt-2 text-sm opacity-60">Ετοιμάζεται η επόμενη ερώτηση…</p>}
        <div className="mt-3">{counters}</div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {k.stage === 1 && <Btn color="bg-fuchsia-600" disabled={K.totalLeft(cg, 1) > 0} onClick={() => { up((c) => K.startStage2(c)); log('🧦 Στάδιο 2: Κάλτσες μία-μία'); }}>🧦 ΕΝΑΡΞΗ ΣΤΑΔΙΟΥ 2 {K.totalLeft(cg, 1) > 0 ? `(φοριούνται ${K.totalLeft(cg, 1)} παπούτσια)` : ''}</Btn>}
          <Btn onClick={() => { if (window.confirm('Ακύρωση του ξεκινήματος; Ό,τι βγήκε μένει βγαλμένο.')) up((c) => K.closeKick(c)); }}>✕ ΑΚΥΡΩΣΗ ΞΕΚΙΝΗΜΑΤΟΣ</Btn>
        </div>
      </Panel>
    );
  }

  // ---------- Στάδιο 3 ----------
  const s3 = k.s3 || {};
  const ids = k.order || [];
  if (!s3.chair) {
    const issues = stage3Issues(players, sel);
    const valid = Object.values(sel).every(Boolean) && new Set(Object.values(sel)).size === 4 && issues.length === 0;
    return (
      <Panel title={`🚪 ${STAGES[3].title}`}>
        <p className="text-sm opacity-75">{STAGES[3].rule}</p>
        {ids.length < 4 ? <p className="mt-2 text-sm text-[#FF6B7F]">Χρειάζονται 4 παίκτριες για το Στάδιο 3 (υπάρχουν {ids.length}).</p> : (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {[['chair', 'Δεμένη Α · 🪑 καρέκλα'], ['hog', 'Δεμένη Β · ⛓️ hogtie'], ['a', 'Μονομάχος Α (1v1)'], ['b', 'Μονομάχος Β (1v1)']].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm">
                <span>{label}</span>
                <select className="rounded-lg bg-black/40 px-2 py-1" value={sel[key]} onChange={(e) => setSel((s) => ({ ...s, [key]: e.target.value }))}>
                  <option value="">—</option>
                  {ids.map((pid) => <option key={pid} value={pid}>{nameOf(pid)} · 💅 {K.nailHidden(K.nailOf(cg, players, pid)) ? 'κρυφό' : K.nailOf(cg, players, pid)}</option>)}
                </select>
              </label>
            ))}
          </div>
        )}
        {issues.length > 0 && <div className="mt-2 rounded-xl bg-red-900/40 p-2 text-xs text-[#FF8A80]">⚠️ Όρια από τη φόρμα: {issues.map((x) => `${nameOf(x.pid)} — ΟΧΙ ${x.label}`).join(' · ')}. Άλλαξε παίκτρια.</div>}
        <SafetyBox />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Btn color="bg-emerald-600" disabled={!valid} onClick={() => { up((c) => K.setupStage3(c, sel, players)); log('⛓️ Στάδιο 3: σύλληψη'); }}>⛓️ ΣΥΛΛΗΨΗ · ΔΕΣΙΜΟ</Btn>
          <Btn onClick={() => { if (window.confirm('Κλείσιμο Φάσης Εκκίνησης χωρίς Στάδιο 3;')) up((c) => K.closeKick(c)); }}>■ ΚΛΕΙΣΙΜΟ ΦΑΣΗΣ ΕΚΚΙΝΗΣΗΣ</Btn>
        </div>
      </Panel>
    );
  }
  const card = K.currentCard(s3);
  const ready = K.stage3Ready(s3);
  const tl = K.tickleLeft(s3, now);
  return (
    <Panel title={`🚪 ${STAGES[3].title}`}>
      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-white/5 px-3 py-2">Δεμένη Α: <b>{nameOf(s3.chair)}</b> · {K.bindingOf(s3, 'chair') ? BIND_LABEL[K.bindingOf(s3, 'chair')] : '—'} · 💅 {K.nailHidden(K.nailOf(cg, players, s3.chair)) ? 'κρυφό' : K.nailOf(cg, players, s3.chair)}{s3.freed === 'chair' ? ' · 🔓 ΛΥΘΗΚΕ' : ''}</div>
        <div className="rounded-xl bg-white/5 px-3 py-2">Δεμένη Β: <b>{nameOf(s3.hog)}</b> · {K.bindingOf(s3, 'hog') ? BIND_LABEL[K.bindingOf(s3, 'hog')] : '—'} · 💅 {K.nailHidden(K.nailOf(cg, players, s3.hog)) ? 'κρυφό' : K.nailOf(cg, players, s3.hog)}{s3.freed === 'hog' ? ' · 🔓 ΛΥΘΗΚΕ' : ''}</div>
      </div>
      <SafetyBox />
      {s3.nails === 'check' && (
        <div className="mt-2 rounded-2xl bg-amber-900/40 p-3 text-sm">
          💅 Μία από τις δύο δεν δήλωσε χρώμα νυχιών. Έλεγξε τώρα: είναι ίδια;
          <div className="mt-2 grid grid-cols-2 gap-2"><Btn onClick={() => up((c) => K.setNails(c, 'same'))}>ΙΔΙΑ ΝΥΧΙΑ</Btn><Btn onClick={() => up((c) => K.setNails(c, 'diff'))}>ΔΙΑΦΟΡΕΤΙΚΑ</Btn></div>
        </div>
      )}
      {s3.nails === 'same' && (
        <div className="mt-2 rounded-2xl bg-white/5 p-3 text-sm">
          <b>{CAPTURE_CARDS.same.title}</b> — διάλεξε τρόπο και για τις δύο:
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Btn color={s3.mode === 'chair' ? 'bg-emerald-600' : undefined} onClick={() => up((c) => K.setSameMode(c, 'chair'))}>🪑 ΚΑΙ ΟΙ ΔΥΟ ΣΕ ΚΑΡΕΚΛΑ</Btn>
            <Btn color={s3.mode === 'hogtie' ? 'bg-emerald-600' : undefined} onClick={() => up((c) => K.setSameMode(c, 'hogtie'))}>⛓️ ΚΑΙ ΟΙ ΔΥΟ ΣΕ HOGTIE</Btn>
          </div>
        </div>
      )}
      <label className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-3 py-2 text-sm">
        <span>😴 {CAPTURE_CARDS.mask.title} (προαιρετική)</span>
        <input type="checkbox" className="h-6 w-6" checked={!!s3.mask} onChange={() => up((c) => K.toggleMask(c))} />
      </label>
      <div className="mt-2 rounded-2xl bg-black/30 p-3 text-sm">
        <div>1v1: <b>{nameOf(s3.a)}</b> {(s3.score || {})[s3.a] || 0} – {(s3.score || {})[s3.b] || 0} <b>{nameOf(s3.b)}</b></div>
        {tl > 0 && <div className="mt-1 font-bold text-[#FF5FD2]">🪶 Η {nameOf(s3.tickle.pid)} γαργαλάει την {nameOf(s3[s3.tickle.target])} · {tl}″</div>}
        {!s3.finalWinner && !s3.pick && ready && (
          <>
            <div className="mt-2 font-bold">{card.title}</div>
            <div className="text-xs opacity-75">{card.text}</div>
            {card.target !== 'pick' && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span>Γαργάλημα σε:</span>
                {['chair', 'hog'].map((w) => <button key={w} type="button" onClick={() => setTarget(w)} className={`rounded-full px-3 py-1 ${target === w ? 'bg-[#E8C26B] font-bold text-black' : 'bg-white/10'}`}>{w === 'chair' ? 'Δεμένη Α' : 'Δεμένη Β'} ({nameOf(s3[w])})</button>)}
              </div>
            )}
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[s3.a, s3.b].map((pid) => <Btn key={pid} color="bg-fuchsia-600" onClick={() => { up((c) => K.recordRound(c, pid, target, players)); log(`⚔️ ${card.name}: ${nameOf(pid)}`); }}>🏆 ΚΕΡΔΙΣΕ Η {nameOf(pid).toUpperCase()}</Btn>)}
            </div>
            <div className="mt-1 text-xs opacity-60">Γύρος {Math.min((s3.round || 0) + 1, DUEL_CARDS.length + 1)} από {DUEL_CARDS.length + 1} (ο τελευταίος είναι η τελική μάχη)</div>
          </>
        )}
        {!ready && <div className="mt-2 text-xs opacity-60">Ολοκλήρωσε πρώτα το δέσιμο (νύχια / τρόπος).</div>}
        {s3.pick && !s3.pick.target && (
          <div className="mt-2">🎯 Η {nameOf(s3.pick.pid)} διαλέγει στο κινητό της ποια δεμένη θα γαργαλήσει η {nameOf(s3.pick.loser)} ({Math.max(0, Math.ceil((s3.pick.at + K.PICK_MS - now) / 1000))}″) — ή διάλεξε εδώ:
            <div className="mt-2 grid grid-cols-2 gap-2">{['chair', 'hog'].map((w) => <Btn key={w} onClick={() => up((c) => K.pickTarget(c, w, players))}>{nameOf(s3[w])}</Btn>)}</div>
          </div>
        )}
        {s3.free && !s3.freed && (
          <div className="mt-2">🔓 Η {nameOf(s3.finalWinner)} διαλέγει στο κινητό της ποια θα λύσει — ή καταχώρησε εδώ:
            <div className="mt-2 grid grid-cols-2 gap-2">{['chair', 'hog'].map((w) => <Btn key={w} color="bg-emerald-600" onClick={() => up((c) => K.freeOne(c, w, players))}>ΛΥΝΕΙ ΤΗΝ {nameOf(s3[w]).toUpperCase()}</Btn>)}</div>
          </div>
        )}
        {s3.freed && !s3.deal && (
          <div className="mt-2">🤝 Λύσιμο με Συμφωνία (προαιρετικό): η {nameOf(s3[s3.freed])} δίνει στην {nameOf(s3.finalWinner)}…
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Btn disabled={E.statsOf(cg, s3[s3.freed]).tokens < 1} onClick={() => up((c) => K.lockDeal(c, 'token', players))}>1 TOKEN → ΣΥΜΜΑΧΟΙ</Btn>
              <Btn disabled={E.statsOf(cg, s3[s3.freed]).loot < 2} onClick={() => up((c) => K.lockDeal(c, 'loot', players))}>2 ΛΕΙΑ → ΣΥΜΜΑΧΟΙ</Btn>
            </div>
          </div>
        )}
        {s3.deal && <div className="mt-2 text-[#5CF08F]">🤝 Σύμμαχοι για την επόμενη πράξη: {nameOf(s3.ally?.a)} & {nameOf(s3.ally?.b)}</div>}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Btn color="bg-red-600" disabled={!s3.freed} onClick={() => { if (window.confirm('Κλείσιμο Φάσης Εκκίνησης: λύνονται όλα τα δεσίματα. Συνέχεια;')) { up((c) => K.closeKick(c)); log('■ Κλείσιμο Φάσης Εκκίνησης'); } }}>■ ΚΛΕΙΣΙΜΟ ΦΑΣΗΣ ΕΚΚΙΝΗΣΗΣ</Btn>
        <Btn onClick={() => { if (window.confirm('Διακοπή: λύνονται ΑΜΕΣΑ όλα τα δεσίματα και κλείνει το ξεκίνημα.')) up((c) => K.closeKick(c)); }}>🛑 ΔΙΑΚΟΠΗ · ΛΥΣΙΜΟ ΟΛΩΝ</Btn>
      </div>
    </Panel>
  );
}
