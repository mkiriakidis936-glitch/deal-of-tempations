import React, { useEffect, useRef, useState } from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as E from '@/lib/campaignEngine';
import { startGold, resolveGold, startDuel, advanceDuel, boardOn } from '@/lib/showExtras';
import { studioSfx } from '@/lib/modeKit';
import { request } from '@/api/apiClient';
import { pickOptions, makeWhoQuestion, scoreWho } from '@/lib/gifts';
import { loadWardrobe, saveWardrobe } from '@/lib/giftWardrobe';
import { withDuelWinner } from '@/lib/showExtras';
import { movieArt } from '@/lib/movieArt';
import { SHOE_STYLES } from '@/data/modes/movieMedia';

// 19.0.0 · ΣΤΟΥΝΤΙΟ στο Tablet: Χρυσή Βαλίτσα, Τελικός 2 φιναλίστ, Ταμπλό ποινών, Παρουσιάστρια, δημόσιο LIVE λινκ.
// + ο «σκηνοθέτης» που τρέχει στο παρασκήνιο: εφαρμόζει τα αποτελέσματα των κινητών και εκτελεί τις εντολές της Παρουσιάστριας.

const MIN = 60_000;
const rnd = (a, b) => a + Math.random() * (b - a);
const busy = (cg) => !!((cg.whoq && !cg.whoq.revealed) || (cg.wheel && !cg.wheel.done) || (cg.trial && !cg.trial.done) || (cg.game === 'dond' && cg.dond && !['won', 'lost'].includes(cg.dond.status)) || (cg.duel && cg.duel.phase !== 'reveal') || (cg.gold && !cg.gold.result) || cg.mandatory?.pending);

// 20.0.0 · Δώρο: 3 κλειστά κουτιά από τη Ντουλάπα, μόνο στο νούμερό της. Επιστρέφει μήνυμα για το Tablet.
export async function offerGift({ pid, reason = '', key = '', players = [], state, updateState }) {
  const p = players.find((x) => x.id === pid);
  if (!p) return 'Διάλεξε παίκτρια.';
  const { list } = await loadWardrobe();
  const options = pickOptions(list, state?.giftPrefs?.[pid] || null, p.name);
  if (!options.length) return state?.giftPrefs?.[pid] ? `Δεν υπάρχει διαθέσιμο δώρο στο Νο ${state.giftPrefs[pid].size} — πρόσθεσε στη Ντουλάπα Δώρων.` : `Η ${p.name} δεν έχει απαντήσει ακόμα για το νούμερό της (κινητό → «🎁 Για το δώρο σου»).`;
  await updateState?.({ giftPick: { pid, at: Date.now(), options, chosen: null, reason, key } });
  return '';
}

export function useStudioDirector({ cg, up, players, state, updateState, setMg, log, sessionCode, mirror, stopped, runNext }) {
  const latest = useRef({});
  latest.current = { cg, players, state, runNext, stopped };
  const giftDone = useRef(new Set());
  const autoGift = useRef(new Set());
  const giveGift = (pid, reason, key) => offerGift({ pid, reason, key, players: latest.current.players, state: latest.current.state, updateState }).then((m) => { if (m) log?.(`🎁 ${m}`); }).catch(() => {});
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
      // 20.0.0 · «Γυάλινο γοβάκι» / «Ποια από εμάς;»: αποκάλυψη + πόντοι στο τέλος του χρόνου
      if (c.whoq && !c.whoq.revealed && now >= c.whoq.until + 800) {
        const votes = polls.whoq && Number(polls.whoq.at) === Number(c.whoq.at) ? polls.whoq.votes || {} : {};
        const winners = scoreWho(c.whoq, votes);
        up((x) => {
          if (!x.whoq || x.whoq.revealed) return x;
          let out = winners.reduce((acc, w) => E.applyDelta(acc, w.pid, { points: w.pts }, { undoable: false }), x);
          out = E.logLine(out, `${x.whoq.kind === 'shoe' ? '👠 Γυάλινο γοβάκι' : '❓ Ποια από εμάς'}: ${(ps || []).find((p) => p.id === x.whoq.answer)?.name || '—'}`);
          return { ...out, whoq: { ...x.whoq, revealed: true, revealedAt: Date.now(), winners } };
        });
      }
      // 20.0.0 · 🎁 Δώρο: η νικήτρια διάλεξε κουτί (ή πέρασαν 90″) → αποκάλυψη + σημείωση «δόθηκε» στη Ντουλάπα
      const gp = st?.giftPick;
      if (gp && gp.chosen == null && (gp.options || []).length) {
        const ch = polls.giftpick && Number(polls.giftpick.at) === Number(gp.at) ? polls.giftpick.choice : (now - gp.at > 90_000 ? Math.floor(Math.random() * gp.options.length) : null);
        if (ch != null && !giftDone.current.has(gp.at)) {
          giftDone.current.add(gp.at);
          const opt = gp.options[Math.min(ch, gp.options.length - 1)];
          updateState?.({ giftPick: { ...gp, chosen: Math.min(ch, gp.options.length - 1), chosenAt: Date.now() }, giftAwards: [...(st.giftAwards || []), { pid: gp.pid, at: Date.now(), title: opt.title, photo: opt.photo, reason: gp.reason || '', key: gp.key || '' }].slice(-30) });
          log?.(`🎁 ${(ps || []).find((p) => p.id === gp.pid)?.name || '—'}: ${opt.title || 'δώρο'}`);
          loadWardrobe().then(({ id, list }) => saveWardrobe(id, list.map((g) => (g.id === opt.giftId ? { ...g, used: true } : g)))).catch(() => {});
        }
      }
      // 20.0.0 · 👗 «Το look της βραδιάς»: κλείσιμο ψηφοφορίας
      const lv = st?.lookVote;
      if (lv?.open && now >= lv.until) {
        const v = polls.look && Number(polls.look.at) === Number(lv.at) ? polls.look.votes || {} : {};
        const counts = {}; for (const c2 of Object.values(v)) counts[c2] = (counts[c2] || 0) + 1;
        const ids = Object.keys(st.looks || {});
        const winner = ids.sort((a, b) => (counts[b] || 0) - (counts[a] || 0))[0] || null;
        updateState?.({ lookVote: { ...lv, open: false, closedAt: Date.now(), counts, winner } });
        log?.(`👗 Το look της βραδιάς: ${(ps || []).find((p) => p.id === winner)?.name || '—'}`);
      }
      // 20.0.0 · αυτόματο δώρο: νικήτρια του Deal or No Deal και η Βασίλισσα του φινάλε
      if (st?.showPrefs?.giftsAuto !== false) {
        const auto = c.dond?.status === 'won' && c.dond.awardedAt ? { key: `dond:${c.dond.awardedAt}`, pid: c.dond.prizePid || c.dond.pid, reason: 'Deal or No Deal' }
          : c.status === 'finale' && c.finaleAt ? { key: `finale:${c.finaleAt}`, pid: withDuelWinner(E.ranking(c, ps || [], { final: true }), c)[0]?.id, reason: 'Μεγάλο Δώρο' } : null;
        if (auto?.pid && !autoGift.current.has(auto.key) && (!gp || gp.chosen != null) && !(st.giftAwards || []).some((a) => a.key === auto.key)) {
          autoGift.current.add(auto.key);
          giveGift(auto.pid, auto.reason, auto.key);
        }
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
      // 20.0.0 · πρόβα: οι εικονικές «απαντούν» στο ερωτηματολόγιο δώρου (για Γυάλινο γοβάκι / Ποια από εμάς)
      const missing = bots.filter((b) => !st?.giftPrefs?.[b.id]);
      if (missing.length && !botSent.current.has('prefs')) {
        botSent.current.add('prefs');
        const STY = ['fluffy', 'platform', 'thong', 'chain', 'patent', 'braided']; const COL = ['μαύρο', 'nude', 'γκρι', 'γαλάζιο', 'χρυσό', 'ροζ'];
        const extra = Object.fromEntries(missing.map((b, i) => [b.id, { size: 36 + i, styles: [STY[i % 6], STY[(i + 3) % 6]], colors: [COL[i % 6]], heel: ['flat', 'low', 'high'][i % 3], never: ['πολύ ψηλά τακούνια', 'πλατφόρμες', 'γούνινα', '', 'λουστρίνι', ''][i % 6], at: now }]));
        updateState?.({ giftPrefs: { ...(st?.giftPrefs || {}), ...extra } });
      }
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
      // 20.0.2 · Πρόβα: «Στιγμή Σταχτοπούτας» και «Το look της βραδιάς» με φωτογραφίες (οι εικονικές δεν έχουν κάμερα:
      // παίρνουν τη φωτογραφία του δώρου τους ή του στυλ τους) · η Χρυσή Βαλίτσα-δώρο δίνει και αληθινό δώρο.
      if (st?.rehearsal) {
        for (const a of st.giftAwards || []) {
          if (bots.some((b) => b.id === a.pid) && !st.looks?.[a.pid] && !botSent.current.has(`look:${a.pid}`)) {
            botSent.current.add(`look:${a.pid}`);
            const style = (st.giftPrefs?.[a.pid]?.styles || [])[0];
            const photo = a.photo || movieArt(SHOE_STYLES.find((x) => x.id === style)?.slot) || '/og-image.jpg';
            updateState?.({ looks: { ...(st.looks || {}), [a.pid]: photo } });
          }
        }
        // στο φινάλε της πρόβας: και οι 2 φιναλίστ «βγάζουν φωτογραφία», ώστε να φανεί σίγουρα η ψηφοφορία look
        if (c.status === 'finale' && Object.keys(st.looks || {}).length < 2 && !botSent.current.has('finlooks')) {
          botSent.current.add('finlooks');
          const extra = {};
          for (const pid of (c.duel?.pids || bots.slice(0, 2).map((b) => b.id))) {
            if (st.looks?.[pid]) continue;
            const style = (st.giftPrefs?.[pid]?.styles || [])[0];
            extra[pid] = movieArt(SHOE_STYLES.find((x) => x.id === style)?.slot) || '/og-image.jpg';
          }
          if (Object.keys(extra).length) updateState?.({ looks: { ...(st.looks || {}), ...extra } });
        }
        if (Object.keys(st.looks || {}).length >= 2 && !st.lookVote && !botSent.current.has('lookvote')) {
          botSent.current.add('lookvote');
          const at = Date.now();
          updateState?.({ lookVote: { at, open: true, until: at + 25_000 } });
          log?.('👗 Πρόβα: ψηφοφορία «Το look της βραδιάς»');
        }
        if (c.gold?.result?.pid && c.gold.prize === 'gift' && bots.some((b) => b.id === c.gold.result.pid) && !botSent.current.has(`goldgift:${c.gold.at}`) && (!st.giftPick || st.giftPick.chosen != null)) {
          botSent.current.add(`goldgift:${c.gold.at}`);
          offerGift({ pid: c.gold.result.pid, reason: 'Χρυσή Βαλίτσα', players: ps, state: st, updateState }).catch(() => {});
        }
      }
      const gpk = st?.giftPick;
      if (gpk && gpk.chosen == null && bots.some((b) => b.id === gpk.pid)) send(`gp:${gpk.at}`, 3000, gpk.at, gpk.pid, 'giftpick', String(Math.floor(seed(gpk.at) * (gpk.options || []).length)));
      const lvk = st?.lookVote;
      const lookIds = Object.keys(st?.looks || {});
      if (lvk?.open && lookIds.length) bots.forEach((b, i) => { const c2 = lookIds.filter((x) => x !== b.id); if (c2.length) send(`lk:${lvk.at}:${b.id}`, 1500 + i * 800, lvk.at, b.id, 'look', c2[Math.floor(seed(lvk.at + i) * c2.length)]); });
      const wq = c.whoq;
      if (wq && !wq.revealed) bots.forEach((b, i) => { const c2 = (ps || []).filter((x) => x.id !== b.id); if (c2.length) send(`wq:${wq.at}:${b.id}`, 2500 + i * 1500, wq.at, b.id, 'whoq', c2[Math.floor(seed(wq.at + i) * c2.length)].id); });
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
  const [giftFor, setGiftFor] = useState('');
  const [note, setNote] = useState('');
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
        <div className="space-y-2 rounded-2xl bg-white/5 px-3 py-2">
          <div className="font-semibold">🎁 Δώρα & παιχνίδια με τις απαντήσεις τους <span className="text-xs opacity-60">({Object.keys(state?.giftPrefs || {}).length}/{humans.length} απάντησαν)</span></div>
          <div className="flex flex-wrap items-center gap-2">
            <select className="rounded-xl bg-black/40 px-2 py-2" value={giftFor} onChange={(e) => setGiftFor(e.target.value)}>
              <option value="">— σε ποια; —</option>
              {humans.map((p) => <option key={p.id} value={p.id}>{p.name}{state?.giftPrefs?.[p.id]?.size ? ` · Νο ${state.giftPrefs[p.id].size}` : ''}</option>)}
            </select>
            <Btn color="bg-pink-600" disabled={!giftFor || (state?.giftPick && state.giftPick.chosen == null)} onClick={async () => { const m = await offerGift({ pid: giftFor, reason: 'Δώρο', players, state, updateState }); setNote(m || '🎁 Τα 3 κουτιά είναι στο κινητό της και στην TV.'); }}>🎁 ΔΩΡΟ · 3 ΚΟΥΤΙΑ</Btn>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <Btn disabled={status !== 'active' || busy(cg)} onClick={() => { const q = makeWhoQuestion('shoe', players, state?.giftPrefs || {}); if (!q) { setNote('Χρειάζονται απαντήσεις από τουλάχιστον 2 (στυλ παπουτσιών).'); return; } up((c) => ({ ...c, whoq: q })); log('👠 Γυάλινο γοβάκι'); }}>👠 ΓΥΑΛΙΝΟ ΓΟΒΑΚΙ</Btn>
            <Btn disabled={status !== 'active' || busy(cg)} onClick={() => { const q = makeWhoQuestion('q', players, state?.giftPrefs || {}); if (!q) { setNote('Χρειάζονται απαντήσεις από τουλάχιστον 2 καλεσμένες.'); return; } up((c) => ({ ...c, whoq: q })); log('❓ Ποια από εμάς;'); }}>❓ ΠΟΙΑ ΑΠΟ ΕΜΑΣ;</Btn>
            <Btn disabled={Object.keys(state?.looks || {}).length < 2 || state?.lookVote?.open} onClick={() => { const at = Date.now(); updateState?.({ lookVote: { at, open: true, until: at + 40_000 } }); log('👗 Ψηφοφορία: Το look της βραδιάς'); }}>👗 LOOK ΤΗΣ ΒΡΑΔΙΑΣ ({Object.keys(state?.looks || {}).length})</Btn>
          </div>
          <label className="flex items-center justify-between gap-3 text-sm"><span>Αυτόματο δώρο στη νικήτρια του Deal or No Deal και στη Βασίλισσα του φινάλε</span><input type="checkbox" className="h-5 w-5" checked={prefs.giftsAuto !== false} onChange={(e) => setPref('giftsAuto', e.target.checked)} /></label>
          {note && <p className="text-xs text-[#F7E3A8]">{note}</p>}
        </div>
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
