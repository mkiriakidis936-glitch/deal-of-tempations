import React, { useEffect, useRef, useState } from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as E from '@/lib/campaignEngine';
import { startGold, resolveGold, startDuel, advanceDuel, boardOn } from '@/lib/showExtras';
import { studioSfx } from '@/lib/modeKit';
import { request } from '@/api/apiClient';

// 19.0.0 · ΣΤΟΥΝΤΙΟ στο Tablet: Χρυσή Βαλίτσα, Τελικός 2 φιναλίστ, Ταμπλό ποινών, Παρουσιάστρια, δημόσιο LIVE λινκ.
// + ο «σκηνοθέτης» που τρέχει στο παρασκήνιο: εφαρμόζει τα αποτελέσματα των κινητών και εκτελεί τις εντολές της Παρουσιάστριας.

const MIN = 60_000;
const rnd = (a, b) => a + Math.random() * (b - a);
const busy = (cg) => !!((cg.wheel && !cg.wheel.done) || (cg.trial && !cg.trial.done) || (cg.game === 'dond' && cg.dond && !['won', 'lost'].includes(cg.dond.status)) || (cg.duel && cg.duel.phase !== 'reveal') || (cg.gold && !cg.gold.result) || cg.mandatory?.pending);

export function useStudioDirector({ cg, up, players, state, updateState, setMg, log, sessionCode, mirror, stopped, runNext }) {
  const latest = useRef({});
  latest.current = { cg, players, state, runNext, stopped };
  // Εφαρμογή αποτελεσμάτων κινητών + αυτόματη Χρυσή Βαλίτσα (1 φορά/δευτερόλεπτο)
  useEffect(() => {
    if (mirror) return undefined;
    const t = setInterval(() => {
      const { cg: c, players: ps, state: st, stopped: stop } = latest.current;
      if (!c || stop) return;
      const polls = st?.polls || {};
      const now = Date.now();
      if (c.gold && !c.gold.result) {
        const winner = polls.gold && Number(polls.gold.at) === Number(c.gold.at) ? polls.gold.winner : null;
        if (winner || now > c.gold.until + 3000) up((x) => resolveGold(x, polls, ps, Date.now()));
      }
      if (c.duel && c.duel.phase !== 'reveal') {
        const next = advanceDuel(c, polls, ps, { now });
        if (next !== c) up((x) => advanceDuel(x, polls, ps, { now: Date.now() }));
      }
      if (st?.showPrefs?.goldAuto !== false && c.status === 'active' && !busy(c)) {
        if (!c.goldNextAt) up((x) => ({ ...x, goldNextAt: Date.now() + rnd(6 * MIN, 12 * MIN) }));
        else if (now >= c.goldNextAt) { up((x) => ({ ...startGold(x), goldNextAt: Date.now() + rnd(12 * MIN, 20 * MIN) })); log?.('💼 Χρυσή Βαλίτσα (αυτόματα)'); }
      }
    }, 1000);
    return () => clearInterval(t);
  }, [mirror]);

  // Πρόβα: οι ΕΙΚΟΝΙΚΕΣ παίκτριες παίζουν κι αυτά σαν αληθινά κινητά (ίδια διαδρομή /poll με τον server):
  // αρπάζουν τη Χρυσή Βαλίτσα, πατούν ΣΤΟΠ στο ταμπλό, ψηφίζουν τον Τραπεζίτη, ποντάρουν και διαλέγουν βαλίτσα στον Τελικό.
  const botSent = useRef(new Set());
  useEffect(() => {
    if (mirror) return undefined;
    const t = setInterval(() => {
      const { cg: c, players: ps, state: st, stopped: stop } = latest.current;
      if (!c || stop) return;
      const bots = (ps || []).filter((p) => p.bot);
      if (!bots.length) return;
      const now = Date.now();
      const polls = st?.polls || {};
      const send = (key, delay, at, playerId, kind, choice) => {
        if (botSent.current.has(key) || now - at < delay) return;
        botSent.current.add(key);
        request('POST', '/api/entities/poll', { sessionCode, playerId, kind, at, choice }).catch(() => {});
      };
      const seed = (s) => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7) / 997;
      if (c.gold && !c.gold.result && !(polls.gold && Number(polls.gold.at) === Number(c.gold.at))) {
        const b = bots[Math.floor(seed(c.gold.at) * bots.length)];
        send(`gold:${c.gold.at}`, 1500 + seed(c.gold.at + 1) * 4000, c.gold.at, b.id, 'gold');
      }
      const w = c.wheel;
      if (w && !w.done && boardOn(st?.showPrefs) && bots.some((b) => b.id === w.pid)) send(`stop:${w.at}`, 2000 + seed(w.at) * 3000, w.at, w.pid, 'stop');
      const d = c.dond;
      if (c.game === 'dond' && d?.status === 'offer') bots.filter((b) => b.id !== d.pid).forEach((b, i) => send(`bk:${d.offerAt}:${b.id}`, 800 + i * 700, d.offerAt, b.id, 'banker', seed(d.offerAt + i) < 0.55 ? 'deal' : 'nodeal'));
      const du = c.duel;
      if (du?.phase === 'bet') bots.filter((b) => !du.pids.includes(b.id)).forEach((b, i) => send(`db:${du.at}:${b.id}`, 1500 + i * 900, du.at, b.id, 'duel', du.pids[seed(du.at + i) < 0.5 ? 0 : 1]));
      if (du?.phase === 'pick' && bots.some((b) => b.id === du.pids[0])) send(`dp:${du.at}`, 0, du.at, du.pids[0], 'duelpick', seed(du.at) < 0.5 ? 'A' : 'B');
    }, 700);
    return () => clearInterval(t);
  }, [mirror, sessionCode]);

  // Εντολές της Παρουσιάστριας (από το κινητό της, μέσω server → εδώ)
  useEffect(() => {
    if (mirror) return undefined;
    const onCmd = (ev) => {
      const m = ev.detail || {};
      const { cg: c, state: st, runNext: go } = latest.current;
      if (!c || String(m.sessionCode || '').toUpperCase() !== String(sessionCode || '').toUpperCase() || st?.presenter?.pid !== m.pid) return;
      const name = (st.players || []).find((p) => p.id === m.pid)?.name || 'Παρουσιάστρια';
      if (m.action === 'next') { const ok = go?.(); log?.(ok ? `🎤 ${name}: επόμενο βήμα` : `🎤 ${name}: δεν υπάρχει αυτόματο βήμα τώρα`); }
      else if (m.action === 'standby') { if (c.status !== 'finale') up((x) => E.setStandby(x, x.status !== 'standby')); log?.(`🎤 ${name}: διάλειμμα`); }
      else if (m.action === 'spotlight') setMg({ spotlight: { pid: m.pid, at: Date.now() } });
      else if (m.action === 'cheer') setMg({ cheer: { at: Date.now() } });
      else if (m.action === 'gold') { if (c.status === 'active' && !busy(c)) { up((x) => startGold(x)); log?.(`🎤 ${name}: Χρυσή Βαλίτσα`); } else log?.(`🎤 ${name}: η Χρυσή Βαλίτσα περιμένει να τελειώσει η σκηνή`); }
      else if (m.action === 'camon' && m.camId) { updateState?.({ camera: { live: true, camId: m.camId, layout: 'pip', at: Date.now(), presenter: true } }); log?.(`📷 Κάμερα Παρουσιάστριας: ON`); }
      else if (m.action === 'camoff' && st?.camera?.presenter) { updateState?.({ camera: null }); log?.('📷 Κάμερα Παρουσιάστριας: OFF'); }
    };
    window.addEventListener('dot-presenter', onCmd);
    return () => window.removeEventListener('dot-presenter', onCmd);
  }, [mirror, sessionCode]);
}

const hex = (n) => { const a = new Uint8Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, '0')).join(''); };

export default function StudioControl({ cg, up, players, state, updateState, log }) {
  const [copied, setCopied] = useState(false);
  const prefs = state?.showPrefs || {};
  const setPref = (k, v) => updateState?.({ showPrefs: { ...prefs, [k]: v } });
  const live = state?.live || {};
  const link = live.token ? `${window.location.origin}/live/${live.token}` : '';
  const humans = players.filter((p) => !p.bot);
  const status = cg.status || 'transition';
  const top2 = E.ranking(cg, players).slice(0, 2);
  const toggleLive = () => updateState?.({ live: { on: !live.on, token: live.token || hex(16) } });
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.prompt('Αντέγραψε το λινκ:', link); } };
  const share = async () => { try { await navigator.share({ title: 'Deal of Temptation — ΖΩΝΤΑΝΑ', text: 'Δες ζωντανά τη βραδιά!', url: link }); } catch { copy(); } };
  return (
    <Panel title="✨ Στούντιο: εκπλήξεις, Παρουσιάστρια & ΖΩΝΤΑΝΑ">
      <div className="grid gap-2 sm:grid-cols-2">
        <Btn color="bg-amber-500" disabled={status !== 'active' || (cg.gold && !cg.gold.result)} onClick={() => { up((c) => startGold(c)); log('💼 Χρυσή Βαλίτσα στη σκηνή'); }}>💼 ΧΡΥΣΗ ΒΑΛΙΤΣΑ ΤΩΡΑ</Btn>
        <Btn color="bg-fuchsia-600" disabled={status === 'finale' || top2.length < 2 || (cg.duel && cg.duel.phase !== 'reveal')} onClick={() => { if (window.confirm(`Τελικός: ${top2[0]?.name} εναντίον ${top2[1]?.name}. Ξεκινά;`)) { up((c) => startDuel(c, players)); log('⚔️ Τελικός 2 φιναλίστ'); } }}>⚔️ ΤΕΛΙΚΟΣ 2 ΦΙΝΑΛΙΣΤ</Btn>
      </div>
      {cg.duel && <p className="mt-2 text-xs opacity-75">Τελικός: {cg.duel.phase === 'bet' ? 'στοιχήματα κοινού (25″)' : cg.duel.phase === 'pick' ? 'η 1η διαλέγει βαλίτσα (20″)' : `νικήτρια ${players.find((p) => p.id === cg.duel.winner)?.name || '—'} — στο ΦΙΝΑΛΕ στέφεται αυτή`}. Όλα προχωρούν μόνα τους.</p>}
      <div className="mt-3 grid gap-2 text-sm">
        <label className="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-3 py-2">
          <span>🎡 Κλήρωση ποινής σε <b>ταμπλό</b> (η παίκτρια πατά ΣΤΟΠ στο κινητό)</span>
          <input type="checkbox" className="h-6 w-6" checked={boardOn(prefs)} onChange={(e) => setPref('penaltyBoard', e.target.checked)} />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-3 py-2">
          <span>💼 Χρυσή Βαλίτσα και <b>μόνη της</b>, σε τυχαίες στιγμές</span>
          <input type="checkbox" className="h-6 w-6" checked={prefs.goldAuto !== false} onChange={(e) => setPref('goldAuto', e.target.checked)} />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-3 py-2">
          <span>🎤 Παρουσιάστρια</span>
          <select className="rounded-xl bg-black/40 px-2 py-1" value={state?.presenter?.pid || ''} onChange={(e) => { updateState?.({ presenter: e.target.value ? { pid: e.target.value, at: Date.now() } : null }); log(e.target.value ? `🎤 Παρουσιάστρια: ${players.find((p) => p.id === e.target.value)?.name}` : '🎤 Χωρίς Παρουσιάστρια'); }}>
            <option value="">— καμία —</option>
            {humans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <div className="rounded-2xl bg-white/5 px-3 py-2">
          <div className="flex items-center justify-between gap-3">
            <span>🔴 <b>ΖΩΝΤΑΝΑ λινκ</b> για όσες/όσους δεν παίζουν (βλέπουν TV + κάμερες, όχι τα κινητά)</span>
            <button type="button" onClick={toggleLive} className={`shrink-0 rounded-full px-4 py-2 font-black ${live.on ? 'bg-red-600 text-white' : 'bg-white/15'}`}>{live.on ? '● ΑΝΟΙΧΤΟ' : 'ΚΛΕΙΣΤΟ'}</button>
          </div>
          {live.on && link && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-black/40 px-2 py-1 text-xs">{link}</code>
              <button type="button" onClick={copy} className="rounded-full bg-[#E8C26B] px-3 py-1.5 text-xs font-black text-black">{copied ? '✓ Αντιγράφηκε' : '📋 Αντιγραφή'}</button>
              <button type="button" onClick={share} className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-black">📤 Αποστολή</button>
              <button type="button" onClick={() => { if (window.confirm('Νέο λινκ; Το παλιό σταματά να δουλεύει.')) updateState?.({ live: { on: true, token: hex(16) } }); }} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">↻ Νέο λινκ</button>
            </div>
          )}
          <p className="mt-1 text-xs opacity-60">Μόλις το κλείσεις, το λινκ σταματά αμέσως. Η κάμερα φαίνεται εκεί όταν είναι ανοιχτή (Tablet, κινητό-κάμερα ή Παρουσιάστρια).</p>
        </div>
        <button type="button" onClick={() => { try { studioSfx.applause(3); } catch { /* */ } }} className="self-start text-xs underline opacity-60">🔊 Δοκιμή ήχου στούντιο (σε αυτό το Tablet)</button>
      </div>
    </Panel>
  );
}
