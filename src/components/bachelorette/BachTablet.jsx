import React, { useEffect, useMemo, useRef, useState } from 'react';
import { request } from '@/api/apiClient';
import * as E from '@/lib/campaignEngine';
import * as B from '@/lib/bacheloretteEngine';
import { snapCaptions } from '@/lib/paparazzi'; // 27.0.0
import { useTick } from '@/lib/modeKit';
import * as V from '@/lib/v21Cards';
import V21CardsControl from '@/components/modes/V21CardsControl';
import {
  STAGE1, STAGE2, STAGE3, GAMES, BRIDE_CARDS, DILEMMAS, NIGHT_SCENES, TRIAL_GROUPS, KARAOKE, PARTY_VOTES, OATHS, GROOM_OR_EX, HUNT, COPS,
  FINALE_STEPS, LIMITS, TICKLE_LEVELS, KUMPARA_TITLE, PASS_POINTS, actPlanFor, limitOf,
  INTERROGATION_GROUPS, PENALTY_WHEEL, WANTED_LEVELS, BACH_DECK, BOOK_CHAPTERS, actCueFor,
} from '@/data/bachelorette';
import { BACH_CSS, BachArt, MissionsMeter, WeddingCountdown, BachName, SafetyLegend, fmtSecs, deltaText, accentStyle } from '@/components/bachelorette/BachUi';
import { saveBrideBook, downloadBook, downloadBookPdf, withPhotos } from '@/lib/bachBook';
import * as G from '@/lib/bachGlam'; // 29.0.0 · Glam Party 18+
import { GLAM_BOARD, GLAM_BOARD_INFO, PANTIES_INFO, PONG_INFO, PONG_TARGETS, GLAM_SAFETY } from '@/data/bachGlam';

// 24.0.0 · Bachelorette Edition — Tablet (κονσόλα διοργανώτριας). Ζει σε δική του καρτέλα «👰 Bachelorette».
const TABS = [
  { id: 'now', icon: '👑', label: 'Νύφη & Στιγμή' },
  { id: 'kick', icon: '🚪', label: 'Ξεκίνημα' },
  { id: 'games', icon: '🎲', label: '5 Παιχνίδια' },
  { id: 'cards', icon: '🃏', label: 'Κάρτες Νύφης' },
  { id: 'hot', icon: '🔥', label: '18+ Διλήμματα & Σκηνές' },
  { id: 'trials', icon: '⛓️', label: 'Δοκιμασίες & Karaoke' },
  { id: 'wheel', icon: '🎡', label: 'Τροχός Ποινών & Καταζητούμενη' },
  { id: 'deck', icon: '🎴', label: 'Τράπουλα 18+ · Twist · Defense · Warrant · Heist' },
  { id: 'hunt', icon: '🗝️', label: 'Κρυμμένος Θησαυρός' },
  { id: 'cops', icon: '🚓', label: 'Κλέφτες & Αστυνόμοι' },
  { id: 'glam', icon: '🥂', label: 'Glam Party 18+ · Ταμπλό · Panties · Bra Pong' }, // 29.0.0
  { id: 'finale', icon: '🎇', label: 'Φινάλε & Βιβλίο' },
  { id: 'limits', icon: '🛡️', label: 'Όρια' },
];

// Επιλογή παίκτριας (έξω από το component, ώστε το ανοιχτό μενού να μη «κλείνει» σε κάθε ανανέωση του χρονομέτρου).
function PlayerPick({ cg, players, value, onChange, label = 'Στόχος', needs = [], allowEmpty = false }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="font-semibold">{label}</span>
      <select className="rounded-xl bg-black/40 px-3 py-2" value={value} onChange={(e) => onChange(e.target.value)}>
        {allowEmpty && <option value="">—</option>}
        {players.map((p) => <option key={p.id} value={p.id}>{B.isBride(cg, p.id) ? '👑 ' : B.isKumparaNight(cg, p.id) ? '💐 ' : ''}{p.name}{needs.length && !B.allowedFor(cg, p.id, needs) ? ' ⛔' : ''}</option>)}
      </select>
    </label>
  );
}

export default function BachTablet({ cg, up, players = [], log, polls = {}, snaps = [], sessionCode = '', stopped = false, rehearsal = false, setScreen }) {
  useTick(true, 500);
  const [tab, setTab] = useState(() => { try { return localStorage.getItem('dot_bach_tab') || 'now'; } catch { return 'now'; } });
  const pickTab = (id) => { setTab(id); try { localStorage.setItem('dot_bach_tab', id); } catch { /* χωρίς storage */ } };
  const [target, setTarget] = useState('');
  const [exec, setExec] = useState('');
  const [oathPick, setOathPick] = useState('');
  const b = cg?.bach;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  if (!b) return null;
  const tgt = target || b.brideId || players[0]?.id || '';
  const run = (fn, line) => { if (stopped) return; up((c) => fn(c)); if (line) log?.(line); };
  const ok = (needs = [], pid = tgt) => B.allowedFor(cg, pid, needs);
  const lockNote = (needs, pid = tgt) => { const bl = B.blockedBy(cg, pid, needs); return bl.length ? `⛔ ${bl.map((x) => limitOf(x)?.label || x).join(', ')}` : ''; };
  const act = E.currentAct(cg);
  const plan = actPlanFor(act.index);


  return (
    <div className="bach-skin space-y-3" style={accentStyle(cg)}>
      <style>{BACH_CSS}</style>
      {/* Κεντρικά όργανα: νύφη, κουμπάρα, μετρητής, Βέτο, αντίστροφη μέτρηση, Στιγμή της Νύφης */}
      <div className="bach-card grid gap-3 md:grid-cols-[1.2fr_1fr_auto]">
        <div className="min-w-0 space-y-1">
          <div className="bach-kicker">👰 Bachelorette · Πράξη {act.index + 1} — {plan.title}</div>
          <div className="text-xl font-black"><span className="bach-bride">👑 {nameOf(b.brideId)}</span>{b.groomName ? <span className="text-base font-semibold opacity-70"> & 🤵 {b.groomName}</span> : null}</div>
          <div className="flex flex-wrap gap-1.5">
            <WeddingCountdown cg={cg} />
            <span className="bach-chip">💐 {KUMPARA_TITLE}: {b.kumparaNight ? nameOf(b.kumparaNight) : '— (Στάδιο 3)'}</span>
            <span className="bach-chip" style={{ background: b.vetoUsed ? 'rgba(255,255,255,.06)' : 'rgba(191,90,242,.25)' }}>🔄 Βέτο: {b.vetoUsed ? 'χρησιμοποιήθηκε' : 'διαθέσιμο (1)'}</span>
            {B.immunityActive(cg) && <span className="bach-chip">🛡️ Ασυλία νύφης σε ισχύ</span>}
          </div>
        </div>
        <div className="space-y-2">
          <MissionsMeter cg={cg} />
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <button type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 36 }} onClick={() => run((c) => B.addMission(c, -1))}>−1</button>
            <button type="button" className="bach-btn" style={{ minHeight: 36 }} onClick={() => run((c) => B.addMission(c, 1))}>+1 αποστολή</button>
            <label className="flex items-center gap-1">στόχος <input type="number" min={1} max={30} value={b.missions.target} onChange={(e) => run((c) => B.setMissionTarget(c, e.target.value))} className="w-14 rounded-lg bg-black/40 px-2 py-1" /></label>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" className="bach-btn h-14 text-lg" disabled={stopped || !b.brideId} onClick={() => {
            const pick = B.brideMomentPick(cg);
            if (!pick) { log?.('👑 Στιγμή της Νύφης: τίποτα δεν ταιριάζει στα όριά της'); return; }
            run((c) => B.startBrideMoment(c, { players }), '👑 Στιγμή της Νύφης');
          }}>👑 Στιγμή της Νύφης</button>
          <button type="button" className="bach-btn bach-btn--veto" disabled={b.vetoUsed || stopped || !b.live || !!b.live.outcome} title="Μόνο όσο τρέχει σκηνή" onClick={() => up((c) => B.applyVeto(c, { players }).cg)}>🔄 Βέτο Νύφης</button>
        </div>
      </div>

      <LivePanel cg={cg} up={up} players={players} polls={polls} log={log} stopped={stopped} exec={exec} setExec={setExec} />
      {b.bouquet && Date.now() - b.bouquet.at < 20000 && (
        <div className="bach-card bach-card--live flex flex-wrap items-center gap-3">
          <span className="text-3xl">💐</span>
          <div className="min-w-0 flex-1"><div className="bach-kicker">Η Ανθοδέσμη</div><div className="font-bold">{nameOf(b.bouquet.pid)} · {b.bouquet.icon} {b.bouquet.label}</div></div>
          {!b.bouquet.applied ? <button type="button" className="bach-btn" onClick={() => run((c) => B.applyBouquet(c, { players }))}>✅ Απονομή</button> : <span className="bach-chip">✅ δόθηκε</span>}
        </div>
      )}

      <div className="mvg-tabs" role="tablist">
        {TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="mvg-tab" onClick={() => pickTab(t.id)}>{t.icon} {t.label}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-black/25 p-2">
        <PlayerPick cg={cg} players={players} value={tgt} onChange={setTarget} />
        <PlayerPick cg={cg} players={players} value={exec} onChange={setExec} label="Εκτελεί / γαργαλάει" allowEmpty />
        <button type="button" className="bach-btn bach-btn--pass" style={{ minHeight: 40 }} disabled={!tgt} onClick={() => run((c) => B.passPlayer(c, tgt, { players }), `⏭ ΠΑΣΟ · ${nameOf(tgt)} (−${PASS_POINTS})`)}>⏭ ΠΑΣΟ −{PASS_POINTS} ({nameOf(tgt)})</button>
        <SafetyLegend compact />
      </div>

      {tab === 'now' && <ActCue index={act.index} />}
      {tab === 'now' && <QuickScore cg={cg} run={run} players={players} tgt={tgt} nameOf={nameOf} stopped={stopped} />}
      {tab === 'now' && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="bach-card space-y-2">
            <div className="bach-kicker">Τι προστίθεται σε αυτή την πράξη</div>
            <div className="font-bold">Πράξη {act.index + 1} — {plan.title}</div>
            <div className="flex flex-wrap gap-1.5">{plan.items.map((x) => <span key={x} className="bach-chip">{x}</span>)}</div>
            <p className="text-xs opacity-70">Οι πράξεις, οι τροχοί, οι κάρτες και το σκορ του παιχνιδιού μένουν ίδια (στις άλλες καρτέλες). Εδώ είναι μόνο ό,τι προσθέτει το Bachelorette.</p>
            <button type="button" className="bach-btn w-full" disabled={stopped} onClick={() => run((c) => B.spinBouquet(c, players), '💐 Η Ανθοδέσμη γυρίζει στην TV')}>💐 Γύρνα «Η Ανθοδέσμη» (κλείσιμο πράξης)</button>
          </div>
          <div className="bach-card space-y-2">
            <div className="bach-kicker">Όρια του στόχου · {nameOf(tgt)}</div>
            <LimitsLine cg={cg} pid={tgt} />
            <div className="bach-kicker pt-2">Γρήγορα για τη νύφη</div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => B.startGroomEx(c), '🤵 Ο Γαμπρός ή ο Πρώην;')} disabled={stopped || !ok(['ex'], b.brideId)}>🤵 Γαμπρός ή Πρώην</button>
              <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => B.startOath(c, c.bach.brideId), '🤞 Ο Όρκος')} disabled={stopped}>🤞 Όρκος νύφης</button>
              <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => B.startWhoSaid(c), '🗣️ Ποια το είπε;')} disabled={stopped || !(b.secrets || []).some((s) => !s.used)}>🗣️ Ποια το είπε ({(b.secrets || []).filter((s) => !s.used).length})</button>
            </div>
          </div>
        </div>
      )}

      {tab === 'kick' && <KickPanel cg={cg} run={run} players={players} nameOf={nameOf} tgt={tgt} stopped={stopped} />}

      {tab === 'games' && (
        <div className="grid gap-3 md:grid-cols-2">
          {GAMES.map((g) => (
            <div key={g.id} className="bach-card space-y-2">
              <div className="flex gap-3">
                <BachArt slot={g.photo} icon={g.icon} className="h-20 w-20 shrink-0 rounded-xl" />
                <div className="min-w-0"><div className="font-black">{g.icon} {g.title}</div><p className="text-xs opacity-75">{g.text}</p></div>
              </div>
              <p className="text-xs opacity-80">🏅 {g.score}</p>
              {g.id === 'who_said' && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="bach-btn" disabled={stopped || !(b.secrets || []).some((s) => !s.used)} onClick={() => run((c) => B.startWhoSaid(c), '🗣️ Ποια το είπε;')}>▶ Επόμενο μυστικό</button>
                  <span className="bach-chip">{(b.secrets || []).filter((s) => !s.used).length}/{(b.secrets || []).length} αχρησιμοποίητα</span>
                  <AddSecret run={run} players={players} />
                </div>
              )}
              {g.id === 'groom_or_ex' && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="bach-btn" disabled={stopped || !ok(g.needs, b.brideId)} onClick={() => run((c) => B.startGroomEx(c), '🤵 Ο Γαμπρός ή ο Πρώην;')}>▶ Επόμενο δίλημμα</button>
                  <span className="bach-chip">{(b.used?.groom || []).length}/{GROOM_OR_EX.length}</span>
                  {lockNote(g.needs, b.brideId) && <span className="bach-chip">{lockNote(g.needs, b.brideId)}</span>}
                </div>
              )}
              {g.id === 'veil' && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="bach-btn" disabled={stopped || !ok(g.needs, b.brideId)} onClick={() => run((c) => B.startVeil(c, 4), '👰 Το Πέπλο (4 × 30″)')}>▶ Ξεκίνα (4 γύροι)</button>
                  {lockNote(g.needs, b.brideId) && <span className="bach-chip">{lockNote(g.needs, b.brideId)}</span>}
                </div>
              )}
              {g.id === 'oath' && (
                <div className="flex flex-wrap items-center gap-2">
                  <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={oathPick} onChange={(e) => setOathPick(e.target.value)}>
                    <option value="">Τυχαίος όρκος</option>
                    {OATHS.map((o) => <option key={o.id} value={o.id}>{'🔥'.repeat(o.heat)} {o.text.slice(0, 50)}…</option>)}
                  </select>
                  <button type="button" className="bach-btn" disabled={stopped} onClick={() => run((c) => B.startOath(c, tgt, oathPick || null), `🤞 Ο Όρκος · ${nameOf(tgt)}`)}>▶ Όρκος για {nameOf(tgt)}</button>
                </div>
              )}
              {g.id === 'bouquet' && <button type="button" className="bach-btn" disabled={stopped} onClick={() => run((c) => B.spinBouquet(c, players), '💐 Η Ανθοδέσμη')}>💐 Γύρνα τον τροχό</button>}
            </div>
          ))}
        </div>
      )}

      {tab === 'cards' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BRIDE_CARDS.map((c) => {
            const pid = c.target === 'bride' ? b.brideId : tgt;
            const blocked = c.needs && !ok(c.needs, pid);
            return (
              <div key={c.id} className="bach-card flex flex-col gap-2">
                <BachArt slot="bach_bride_cards" icon={c.icon} className="h-20 w-full rounded-xl" />
                <div className="font-black">{c.icon} {c.title}</div>
                <p className="flex-1 text-xs opacity-80">{c.text}</p>
                <div className="text-[11px] opacity-70">{c.target === 'bride' ? 'Για τη νύφη' : `Στόχος: ${nameOf(tgt)}`}{c.ok ? ` · ${deltaText(c.ok)}` : ''}</div>
                <button type="button" className="bach-btn" disabled={stopped || blocked || (c.target === 'other' && B.isBride(cg, tgt))} onClick={() => run((x) => B.playBrideCard(x, c.id, { target: tgt, players }), `🃏 Κάρτα Νύφης: ${c.title}`)}>{blocked ? lockNote(c.needs, pid) : '▶ Παίξε'}</button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'hot' && (
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="bach-card space-y-2">
            <div className="bach-kicker">🔥 Πικάντικα Διλήμματα 18+ · για {nameOf(tgt)}</div>
            <p className="text-xs opacity-70">Απάντηση χωρίς υπεκφυγή = +2 · άρνηση/ΠΑΣΟ = −{PASS_POINTS} (ή εναλλακτική δοκιμασία εντός ορίων). Ιδανικά από την Πράξη 3.</p>
            {DILEMMAS.filter((d) => !d.group).map((d) => (
              <button key={d.id} type="button" disabled={stopped || !ok(d.needs)} onClick={() => run((c) => B.startDilemma(c, d.id, tgt), `🔥 ${d.title} · ${nameOf(tgt)}`)}
                className={`block w-full rounded-xl px-3 py-2 text-left text-sm ${(b.used?.dilemma || []).includes(d.id) ? 'bg-white/5 opacity-60' : 'bg-white/10'} disabled:opacity-35`}>
                <b>{d.title}</b> {!ok(d.needs) && <span className="text-xs">{lockNote(d.needs)}</span>}<div className="text-xs opacity-75">{d.text}</div>
              </button>
            ))}
          </div>
          {INTERROGATION_GROUPS.map((g) => (
            <div key={g.id} className="bach-card space-y-2">
              <div className="flex items-center gap-3"><BachArt slot={DILEMMAS.find((d) => d.group === g.id)?.photo} icon={g.icon} className="h-14 w-14 shrink-0 rounded-xl" /><div className="bach-kicker">{g.icon} {g.title} · για {nameOf(tgt)}</div></div>
              <p className="text-xs opacity-70">Η ερώτηση μένει πρώτα μόνο στο Tablet — πατάς «📺 Αποκάλυψη στην TV» όταν είναι έτοιμη η παίκτρια· τότε ξεκινά και το χρονόμετρο.</p>
              {DILEMMAS.filter((d) => d.group === g.id).map((d) => {
                const pid = d.brideOnly ? b.brideId : tgt;
                return (
                  <button key={d.id} type="button" disabled={stopped || !pid || !ok(d.needs, pid)} onClick={() => run((c) => B.startDilemma(c, d.id, pid), `🎙️ ${d.title} · ${nameOf(pid)}`)}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-sm ${(b.used?.dilemma || []).includes(d.id) ? 'bg-white/5 opacity-60' : 'bg-white/10'} disabled:opacity-35`}>
                    <b>{d.title}</b> <span className="text-xs opacity-70">· {fmtSecs(d.secs)} · {deltaText(d.ok)}{d.no && Object.keys(d.no).length ? ` / ${deltaText(d.no)}` : ''}{d.brideOnly ? ' · 👑 η νύφη ρωτά' : ''}</span>
                    {!ok(d.needs, pid) && <span className="block text-xs">{lockNote(d.needs, pid)}</span>}<div className="text-xs opacity-75">{d.text}</div>
                  </button>
                );
              })}
            </div>
          ))}
          <div className="bach-card space-y-2">
            <div className="bach-kicker">🌙 Βραδινές Σκηνές 18+ · για {nameOf(tgt)}</div>
            <p className="text-xs opacity-70">Φιλτράρονται αυστηρά από το «Τι δεν θέλεις να γίνει» και το Χωρίς αλκοόλ. Επιτυχία = +3 · ΠΑΣΟ = −{PASS_POINTS}.</p>
            {NIGHT_SCENES.map((s) => (
              <button key={s.id} type="button" disabled={stopped || (!s.queen && !ok(s.needs))} onClick={() => run((c) => B.startScene(c, s.id, s.queen ? c.bach.brideId : tgt), `${s.icon} ${s.title}`)}
                className={`block w-full rounded-xl px-3 py-2 text-left text-sm ${(b.used?.scene || []).includes(s.id) ? 'bg-white/5 opacity-60' : 'bg-white/10'} disabled:opacity-35`}>
                <b>{s.icon} {s.title}</b>{s.secs ? ` · ${fmtSecs(s.secs)}` : ''} {!s.queen && !ok(s.needs) && <span className="text-xs">{lockNote(s.needs)}</span>}<div className="text-xs opacity-75">{s.text}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'trials' && (
        <div className="grid gap-3 lg:grid-cols-2">
          {TRIAL_GROUPS.map((g) => (
            <div key={g.id} className="bach-card space-y-2">
              <div className="bach-kicker">{g.icon} {g.title}</div>
              {g.items.map((t) => {
                const duel = t.vs || t.pair;
                const needOpp = duel && (!exec || exec === tgt);
                const oppBlocked = duel && exec && !ok(t.needs, exec);
                return (
                  <button key={t.id} type="button" disabled={stopped || !ok(t.needs) || needOpp || oppBlocked} onClick={() => run((c) => B.startTrialB(c, t.id, tgt, { exec: exec || null }), `${g.icon} ${t.title} · ${nameOf(tgt)}${duel ? ` vs ${nameOf(exec)}` : ''}`)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2 text-left text-sm disabled:opacity-35">
                    <span>{t.photo && <BachArt slot={t.photo} icon={g.icon} className="mr-2 inline-block h-8 w-8 rounded-lg align-middle" />}{t.title}
                      {t.ok && <span className="block text-xs opacity-70">✅ {deltaText(t.ok)}{t.okExec ? ` · αντίπαλη ${deltaText(t.okExec)}` : ''}{t.noExec ? ` · ❌ → αντίπαλη ${deltaText(t.noExec)}` : ''}{t.no && Object.keys(t.no).length ? ` · ❌ ${deltaText(t.no)}` : ''}</span>}
                      {needOpp && <span className="block text-xs">👥 Διάλεξε αντίπαλη στο «Εκτελεί»</span>}
                      {!ok(t.needs) && <span className="block text-xs">{lockNote(t.needs)}</span>}{oppBlocked && <span className="block text-xs">{lockNote(t.needs, exec)} ({nameOf(exec)})</span>}</span>
                    <span className="shrink-0 tabular-nums opacity-70">{t.secs ? fmtSecs(t.secs) : '—'}</span>
                  </button>
                );
              })}
            </div>
          ))}
          <div className="bach-card space-y-2">
            <div className="bach-kicker">🗳️ Ψηφοφορίες παρέας (κινητά) · +2</div>
            {PARTY_VOTES.map((v) => (
              <button key={v.id} type="button" disabled={stopped} onClick={() => run((c) => B.startPartyVote(c, v.id), `🗳️ ${v.title}`)}
                className={`block w-full rounded-xl bg-white/10 px-3 py-2 text-left text-sm disabled:opacity-35 ${(b.used?.party || []).includes(v.id) ? 'opacity-60' : ''}`}><b>{v.title}</b><div className="text-xs opacity-75">{v.text}</div></button>
            ))}
          </div>
          <div className="bach-card space-y-2">
            <div className="bach-kicker">🎤 Karaoke (Πράξη 1, Πράξη 3 & μεταμεσονύχτιες σκηνές)</div>
            {KARAOKE.map((k) => (
              <button key={k.id} type="button" disabled={stopped || !ok(k.needs)} onClick={() => run((c) => B.startKaraoke(c, k.id, tgt, Date.now(), exec || null), `🎤 ${k.title} · ${nameOf(tgt)}`)}
                className="block w-full rounded-xl bg-white/10 px-3 py-2 text-left text-sm disabled:opacity-35"><b>{k.icon} {k.title}</b> · {fmtSecs(k.secs)}<div className="text-xs opacity-75">{k.text}</div></button>
            ))}
          </div>
          <div className="bach-card text-xs opacity-85">🎀 Δέσιμο: χαλαρά και ποτέ σε σφιχτό κόμπο, ποτέ στον λαιμό, ψαλίδι/εύκολη λύση δίπλα, ποτέ μόνη και ποτέ πάνω από τον χρόνο της κάρτας. Όποια πει «ΣΤΟΠ» λύνεται αμέσως.</div>
        </div>
      )}

      {tab === 'wheel' && <WheelPanel cg={cg} run={run} players={players} tgt={tgt} exec={exec} nameOf={nameOf} stopped={stopped} />}
      {tab === 'deck' && <DeckPanel cg={cg} up={up} players={players} log={log} polls={polls} stopped={stopped} rehearsal={rehearsal} />}
      {tab === 'hunt' && <HuntPanel cg={cg} run={run} players={players} nameOf={nameOf} stopped={stopped} />}
      {tab === 'cops' && <CopsPanel cg={cg} run={run} players={players} nameOf={nameOf} stopped={stopped} />}
      {tab === 'glam' && <GlamPanel cg={cg} run={run} players={players} nameOf={nameOf} polls={polls} stopped={stopped} />}
      {tab === 'finale' && <FinalePanel cg={cg} run={run} players={players} snaps={snaps} sessionCode={sessionCode} rehearsal={rehearsal} log={log} setScreen={setScreen} />}
      {tab === 'limits' && <LimitsMatrix cg={cg} players={players} />}
    </div>
  );
}

// ---------- Η ζωντανή σκηνή ----------
function LivePanel({ cg, up, players, polls, log, stopped, exec, setExec }) {
  const b = cg.bach;
  const l = b.live;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  if (!l) return null;
  const left = B.liveSecondsLeft(cg);
  const done = !!l.outcome;
  const votes = B.liveVotes(cg, polls);
  const voted = Object.keys(votes).length;
  const t = B.tally(votes);
  const res = (outcome) => up((c) => B.resolveLive(c, outcome, { players }));
  const isVeil = l.ref === 'veil';
  const isWho = l.ref === 'who_said';
  const isGroom = l.ref === 'groom_or_ex';
  return (
    <div className={`bach-card ${done ? '' : 'bach-card--live'} space-y-2`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="bach-kicker">{done ? `Ολοκληρώθηκε · ${({ ok: '✅', no: '❌', pass: '⏭ ΠΑΣΟ', stop: '🛑 ΣΤΟΠ', veto: '🔄 Βέτο', cancel: '✖' })[l.outcome] || l.outcome}` : '🔴 Στον αέρα (TV & κινητά)'}</div>
          <div className="text-lg font-black">{l.icon} {l.title}{l.pid ? <> · <BachName cg={cg} pid={l.pid} name={nameOf(l.pid)} /></> : null}{l.exec ? <span className="text-sm opacity-70"> · εκτελεί {nameOf(l.exec)}</span> : null}</div>
          <p className="text-sm opacity-85">{l.text}</p>
          {isWho && (l.data?.revealed || done) && <p className="text-sm font-bold">✍️ Το έγραψε: {l.data?.by ? nameOf(l.data.by) : l.data?.byName || '—'}</p>}
          {isWho && !done && <p className="text-xs opacity-70">🔒 Μόνο εσύ βλέπεις ποια το έγραψε: <b>{l.data?.by ? nameOf(l.data.by) : l.data?.byName || 'άγνωστη'}</b></p>}
          {isGroom && l.data?.bindStep && <p className="text-sm font-bold">⛓️ Επόμενο δέσιμο: {l.data.bindStep}</p>}
          {l.selfDone && !done && <p className="text-sm font-bold text-emerald-300">📱 Η παίκτρια πάτησε «Ολοκληρώθηκε» — επιβεβαίωσε.</p>}
          {l.ok && !done && <p className="text-xs opacity-70">Επιτυχία: {deltaText(l.ok)}{l.okExec && l.exec ? ` · ${nameOf(l.exec)} ${deltaText(l.okExec)}` : ''}{l.noExec && l.exec ? ` · Αποτυχία → ${nameOf(l.exec)} ${deltaText(l.noExec)}` : ''}{l.mission && B.isBride(cg, l.pid) ? ' · +1 Αποστολές Νύφης' : ''}</p>}
          {l.hidden && !done && <button type="button" className="bach-btn mt-1" onClick={() => up((c) => B.revealLive(c))}>📺 Αποκάλυψη στην TV & έναρξη χρόνου</button>}
        </div>
        {l.secs > 0 && !done && (
          <div className="text-center">
            <div className="show-led text-4xl tabular-nums">{fmtSecs(left)}</div>
            <button type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 34 }} disabled={l.hidden} onClick={() => up((c) => B.freezeLive(c, l.frozenLeft == null))}>{l.frozenLeft == null ? '⏸ Πάγωμα' : '▶ Συνέχεια'}</button>
            <div className="mt-1 flex gap-1">
              <button type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 30 }} disabled={l.hidden} onClick={() => up((c) => B.adjustLiveTime(c, 'half'))}>½</button>
              <button type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 30 }} disabled={l.hidden} onClick={() => up((c) => B.adjustLiveTime(c, 'plus'))}>+15″</button>
              <button type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 30 }} disabled={l.hidden} onClick={() => up((c) => B.adjustLiveTime(c, 'end'))}>Λήξη</button>
            </div>
          </div>
        )}
      </div>

      {!done && isWho && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="bach-chip">🗳️ ψήφισαν {voted}/{Math.max(0, players.length - (l.data?.by ? 1 : 0))}</span>
          {Object.entries(t).map(([pid, n]) => <span key={pid} className="bach-chip">{nameOf(pid)}: {n}</span>)}
          <button type="button" className="bach-btn" onClick={() => up((c) => B.resolveWhoSaid(c, votes, { players }))}>🔓 Αποκάλυψη & βαθμολογία</button>
        </div>
      )}
      {!done && l.ref === 'glam_panties' && !l.data?.revealed && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="bach-chip">🗳️ ψήφισαν {voted}/{Math.max(0, players.length - 1)}</span>
          <span className="bach-chip">🔒 Μόνο εσύ βλέπεις την κάτοχο: <b>{nameOf(l.data?.owner)}</b></span>
          <button type="button" className="bach-btn" onClick={() => up((c) => G.pantiesReveal(c, votes, players))}>🔓 Αποκάλυψη & εντολή δεσίματος</button>
        </div>
      )}
      {!done && l.ref === 'party_vote' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="bach-chip">🗳️ ψήφισαν {voted}/{players.length}</span>
          {Object.entries(t).map(([pid, n]) => <span key={pid} className="bach-chip">{nameOf(pid)}: {n}</span>)}
          <button type="button" className="bach-btn" onClick={() => up((c) => B.resolvePartyVote(c, votes, { players }))}>🏁 Αποτέλεσμα στην TV</button>
        </div>
      )}
      {!done && isGroom && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="bach-chip">🗳️ Ειλικρινής: {t.yes || 0} · Μπλόφα: {t.no || 0}</span>
          <button type="button" className="bach-btn bach-btn--ok" onClick={() => up((c) => B.resolveGroomEx(c, 'ok', { players }))}>✅ Χωρίς υπεκφυγή (+3)</button>
          <button type="button" className="bach-btn bach-btn--no" onClick={() => up((c) => B.resolveGroomEx(c, 'wrong', { players }))}>❌ Λάθος → δέσιμο</button>
          <button type="button" className="bach-btn bach-btn--pass" onClick={() => up((c) => B.resolveGroomEx(c, 'pass', { players }))}>⏭ ΠΑΣΟ (−{PASS_POINTS})</button>
        </div>
      )}
      {!done && isVeil && (
        <div className="space-y-2">
          <div className="text-sm">Γύρος {l.data.round}/{l.data.rounds}{l.data.toucher ? ` · 🔒 αγγίζει: ${nameOf(l.data.toucher)}` : ''}{l.data.guess ? ` · μάντεψε: ${nameOf(l.data.guess)}` : ''}</div>
          <div className="flex flex-wrap gap-2">
            {(!l.data.toucher || l.data.guess) && l.data.round < l.data.rounds && players.filter((p) => !B.isBride(cg, p.id)).map((p) => (
              <button key={p.id} type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 38 }} onClick={() => up((c) => B.veilRound(c, p.id))}>🙈 Γύρος {l.data.round + 1}: {p.name}</button>
            ))}
            {l.data.toucher && !l.data.guess && players.filter((p) => !B.isBride(cg, p.id)).map((p) => (
              <button key={p.id} type="button" className="bach-btn" style={{ minHeight: 38 }} onClick={() => up((c) => B.veilGuess(c, p.id, { players }))}>Η νύφη λέει: {p.name}</button>
            ))}
            <button type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 38 }} onClick={() => up((c) => B.veilEnd(c, { players }))}>🏁 Τέλος Πέπλου</button>
          </div>
        </div>
      )}
      {!done && l.ref === 'n8' && <div className="flex flex-wrap items-center gap-2"><span className="bach-chip">🗳️ 👑 {t.yes || 0} · 😈 {t.no || 0}</span><button type="button" className="bach-btn" onClick={() => res('ok')}>👑 Στέψη στην TV</button></div>}
      {!done && !isWho && !isGroom && !isVeil && l.ref !== 'n8' && l.ref !== 'party_vote' && l.ref !== 'glam_panties' && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="bach-btn bach-btn--ok" onClick={() => res('ok')}>✅ {l.okLabel || 'Επιτυχία'}{l.ok && Object.keys(l.ok).length ? ` (${deltaText(l.ok)})` : ''}</button>
          <button type="button" className="bach-btn bach-btn--no" onClick={() => res('no')}>❌ {l.noLabel || 'Δεν τα κατάφερε'}{l.no && Object.keys(l.no).length ? ` (${deltaText(l.no)})` : ''}{l.noExec && l.exec ? ` · ${nameOf(l.exec)} ${deltaText(l.noExec)}` : ''}</button>
          <button type="button" className="bach-btn bach-btn--pass" onClick={() => res('pass')}>⏭ ΠΑΣΟ (−{PASS_POINTS})</button>
          {l.data?.loseLootToExecutor > 0 && (
            <span className="flex items-center gap-2">
              <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={exec || l.exec || ''} onChange={(e) => setExec(e.target.value)}>
                <option value="">ποια γαργαλάει;</option>
                {players.filter((p) => p.id !== l.pid).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button type="button" className="bach-btn bach-btn--ghost" disabled={!(exec || l.exec)} onClick={() => { const e2 = exec || l.exec; up((c) => B.resolveLive(B.liveLootToExec(c, e2, { players }), 'no', { players })); }}>🤭 Λύγισε → +{l.data.loseLootToExecutor} Λεία</button>
            </span>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {!done && <button type="button" className="bach-btn bach-btn--stop" onClick={() => { up((c) => B.stopLive(c, { players })); log?.('🛑 ΣΤΟΠ στη σκηνή Bachelorette — λύσιμο/διακοπή αμέσως'); }}>🛑 ΣΤΟΠ (λύσιμο τώρα)</button>}
        {!done && B.isBride(cg, l.pid) && !b.vetoUsed && <button type="button" className="bach-btn bach-btn--veto" onClick={() => up((c) => B.applyVeto(c, { players }).cg)}>🔄 Βέτο νύφης</button>}
        {done && <button type="button" className="bach-btn bach-btn--ghost" onClick={() => up((c) => B.clearLive(c))}>✖ Κλείσιμο από την TV</button>}
        {stopped && <span className="bach-chip" style={{ background: 'rgba(255,59,48,.3)' }}>🛑 Το ΣΤΟΠ είναι ενεργό — σταμάτα κάθε επαφή/δέσιμο</span>}
      </div>
    </div>
  );
}

// ---------- PDF · Cue Card της πράξης ----------
function ActCue({ index }) {
  const c = actCueFor(index);
  return (
    <div className="bach-card space-y-1 text-sm">
      <div className="bach-kicker">🎬 Cue Card διοργανώτριας · χρόνος {c.timer}</div>
      <div className="font-black">{c.title}</div>
      <div><b>🗣️ Τι λες:</b> {c.say}</div>
      <div><b>📱 Τι ανοίγει στα κινητά:</b> {c.phones}</div>
      <div><b>🧮 Τι καταγράφεις:</b> {c.log}</div>
    </div>
  );
}

// ---------- PDF · Ενιαίος υπολογιστής σκορ & «Στο Βιβλίο της Νύφης» ----------
const QUICK = [
  ['+2', { points: 2 }], ['+3', { points: 3 }], ['−2', { points: -2 }], ['−3', { points: -3 }],
  ['+1 Token', { tokens: 1 }], ['−1 Token', { tokens: -1 }], ['+1 🚨', { wanted: 1 }], ['−1 🚨', { wanted: -1 }],
];
function QuickScore({ cg, run, players, tgt, nameOf, stopped }) {
  const [note, setNote] = useState('');
  const [ch, setCh] = useState('other');
  const s = E.statsOf(cg, tgt);
  const w = WANTED_LEVELS[Math.min(3, s.wanted || 0)];
  return (
    <div className="bach-card grid gap-3 md:grid-cols-2">
      <div className="space-y-2">
        <div className="bach-kicker">🧮 Σκορ · {nameOf(tgt)} — {s.points}π · 🪙 {s.tokens} · 🚨 {s.wanted || 0}/3 {w.title}</div>
        {s.wanted >= 3 && <div className="text-xs font-bold text-rose-300">⚠️ Απόλυτος Στόχος: κάθε ποινή σε πόντους μετράει διπλή.</div>}
        <div className="flex flex-wrap gap-1.5">
          {QUICK.map(([label, d]) => <button key={label} type="button" className={`bach-btn ${(d.points || 0) < 0 || (d.tokens || 0) < 0 || (d.wanted || 0) > 0 ? 'bach-btn--ghost' : ''}`} style={{ minHeight: 36 }} disabled={stopped || !tgt} onClick={() => run((c) => B.quickScore(c, tgt, d, { players, label }))}>{label}</button>)}
        </div>
        <p className="text-[11px] opacity-60">Τα Tokens μένουν πάντα 1–5 · η Καταζητούμενη 0–3.</p>
      </div>
      <div className="space-y-2">
        <div className="bach-kicker">📖 Στο Βιβλίο της Νύφης</div>
        <textarea className="w-full rounded-xl bg-black/40 px-3 py-2 text-sm" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ατάκα, στιγμή ή μυστικό που αποκαλύφθηκε…" />
        <div className="flex flex-wrap items-center gap-2">
          <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={ch} onChange={(e) => setCh(e.target.value)}>{BOOK_CHAPTERS.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          <button type="button" className="bach-btn" disabled={!note.trim()} onClick={() => { const t = note.trim(); run((c) => B.bookAdd(c, '📝', t, Date.now(), ch)); setNote(''); }}>📖 Καταγραφή</button>
        </div>
      </div>
    </div>
  );
}

// ---------- PDF · Τροχός Ποινών & Καταζητούμενη ----------
function WheelPanel({ cg, run, players, tgt, exec, nameOf, stopped }) {
  const b = cg.bach;
  const slots = B.wheelSlotsFor(cg, tgt, exec && exec !== tgt ? exec : null);
  const busy = !!b.live && !b.live.outcome;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="bach-card space-y-2">
        <div className="flex items-center gap-3"><BachArt slot="bach_penalty_wheel" icon="🎡" className="h-16 w-16 shrink-0 rounded-xl" /><div><div className="bach-kicker">🎡 Τροχός Ποινών · {nameOf(tgt)}</div><div className="text-xs opacity-70">Γυρίζει στην TV και σταματά μόνο σε θέση που επιτρέπουν τα όρια. Για μονομαχίες διάλεξε αντίπαλη στο «Εκτελεί».</div></div></div>
        <button type="button" className="bach-btn h-14 w-full text-lg" disabled={stopped || busy || !tgt || !slots.length} onClick={() => run((c) => B.spinPenaltyWheel(c, tgt, { exec: exec && exec !== tgt ? exec : null, players }), `🎡 Τροχός Ποινών · ${nameOf(tgt)}`)}>{busy ? 'Τρέχει ήδη σκηνή' : !slots.length ? '⛔ Καμία θέση δεν ταιριάζει στα όρια' : `🎡 Γύρνα τον τροχό (${slots.length}/${PENALTY_WHEEL.length} θέσεις)`}</button>
        <div className="space-y-1">
          {PENALTY_WHEEL.map((w) => {
            const on = slots.some((x) => x.id === w.id);
            return <div key={w.id} className={`rounded-xl px-3 py-1.5 text-sm ${on ? 'bg-white/10' : 'bg-white/5 opacity-40'}`}><b>{w.icon} {w.title}</b> <span className="text-xs opacity-70">· {fmtSecs(w.secs)} · ✅ {deltaText(w.ok) || '—'}{w.no && Object.keys(w.no).length ? ` · ❌ ${deltaText(w.no)}` : ''}{!on ? ` · ${(w.vs || w.pair) && !exec ? '👥 χρειάζεται αντίπαλη' : lockNoteOf(cg, tgt, w.needs)}` : ''}</span></div>;
          })}
        </div>
      </div>
      <div className="bach-card space-y-2">
        <div className="bach-kicker">🚨 Καταζητούμενη 0–3</div>
        {WANTED_LEVELS.map((w) => (
          <div key={w.level} className="rounded-xl bg-white/10 px-3 py-2 text-sm">
            <b>{w.level} · {w.title}</b>
            <div className="text-xs opacity-80">⛓️ {w.bind} · 🔥 {w.penalty}</div>
            <div className="text-xs opacity-70">{w.rule}</div>
            <div className="mt-1 flex flex-wrap gap-1">{players.filter((p) => (E.statsOf(cg, p.id).wanted || 0) === w.level).map((p) => <span key={p.id} className="bach-chip">{p.name} · 🪙 {E.statsOf(cg, p.id).tokens}</span>)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
const lockNoteOf = (cg, pid, needs) => { const bl = B.blockedBy(cg, pid, needs); return bl.length ? `⛔ ${bl.map((x) => limitOf(x)?.label || x).join(', ')}` : ''; };

// ---------- PDF · Τράπουλα Bachelorette (μέσα από το ίδιο σύστημα καρτών: TV & κινητά) ----------
const DECK_KINDS = [['event', '🔥', '18+'], ['twist', '🌀', 'Twist'], ['defense', '🛡️', 'Defense'], ['warrant', '🚨', 'Warrant'], ['heist', '💰', 'Heist']];
function DeckPanel({ cg, up, players, log, polls, stopped, rehearsal }) {
  const [pick, setPick] = useState('');
  const [roles, setRoles] = useState({});
  if (cg.vcard) return <V21CardsControl cg={cg} up={up} players={players} log={log} polls={polls} rehearsal={rehearsal} />;
  const used = cg.bach.deckUsed || [];
  const card = BACH_DECK.find((c) => c.id === pick);
  const draw = (kind) => { const r = B.drawBachCard(cg, kind); if (r.id) { if (r.cg !== cg) { const du = r.cg.bach.deckUsed; up((c) => ({ ...c, bach: { ...c.bach, deckUsed: du } })); } setPick(r.id); setRoles({}); } };
  const ready = card && Object.keys(card.roles).every((k) => roles[k]) && new Set(Object.values(roles)).size === Object.keys(card.roles).length;
  return (
    <div className="space-y-3">
      <div className="bach-card space-y-2">
        <div className="bach-kicker">🎴 Τράβηξε κάρτα (χωρίς επανάληψη · {BACH_DECK.length - used.length}/{BACH_DECK.length} στην τράπουλα)</div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="bach-btn" disabled={stopped} onClick={() => draw(null)}>🎴 Τυχαία κάρτα</button>
          {DECK_KINDS.map(([k, icon, label]) => <button key={k} type="button" className="bach-btn bach-btn--ghost" disabled={stopped} onClick={() => draw(k)}>{icon} {label} ({B.deckLeft(cg, k).length})</button>)}
        </div>
        {DECK_KINDS.map(([k, icon, label]) => (
          <div key={k} className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="text-xs font-semibold opacity-70">{icon} {label}:</span>
            {BACH_DECK.filter((c) => c.kind === k).map((c) => {
              const gone = c.once && (cg.bach.deckOnce || []).includes(c.id);
              return <button key={c.id} type="button" disabled={gone} onClick={() => { setPick(c.id); setRoles({}); }} className={`rounded-full border px-3 py-1 ${pick === c.id ? 'border-[#E8C26B] bg-[#E8C26B]/15' : 'border-white/15 bg-white/5'} ${used.includes(c.id) ? 'opacity-50' : ''} disabled:opacity-25`}>{c.name}{gone ? ' ✓' : ''}</button>;
            })}
          </div>
        ))}
      </div>
      {card && (
        <div className="bach-card space-y-2">
          <div className="flex gap-3"><BachArt slot={card.photo} icon="🎴" className="h-20 w-20 shrink-0 rounded-xl" /><div><div className="font-black">{card.title}</div><p className="text-sm opacity-85">{card.text}</p></div></div>
          {Object.entries(card.roles).map(([k, r]) => (
            <PlayerPick key={k} cg={cg} players={players} value={roles[k] || ''} onChange={(v) => setRoles((x) => ({ ...x, [k]: v }))} label={r.label} allowEmpty />
          ))}
          {(card.halfLive || card.outcomes.some((o) => o.swapLive || o.bachLive)) && <p className="text-xs opacity-70">Επηρεάζει τη ζωντανή σκηνή που τρέχει τώρα{cg.bach.live && !cg.bach.live.outcome ? ` («${cg.bach.live.title}»)` : ' — αυτή τη στιγμή δεν τρέχει σκηνή'}.</p>}
          <button type="button" className="bach-btn" disabled={stopped || !ready} onClick={() => { up((c) => V.startCard(c, card.id, roles, players, Date.now(), rehearsal ? 0.25 : 1)); log?.(`🎴 ${card.name}`); setPick(''); }}>📤 ΑΠΟΣΤΟΛΗ ΣΕ TV & ΚΙΝΗΤΑ</button>
        </div>
      )}
    </div>
  );
}

function LimitsLine({ cg, pid }) {
  const l = B.limitsOf(cg, pid);
  return (
    <div className="space-y-1 text-sm">
      <div>{l.no.length ? `⛔ ${l.no.map((x) => limitOf(x)?.label || x).join(' · ')}` : '✅ Χωρίς δηλωμένα «όχι»'}</div>
      {l.text && <div className="opacity-80">📝 «{l.text}»</div>}
      <div className="opacity-80">🪶 Γαργάλημα: {TICKLE_LEVELS[l.tickle ?? 2]} · 🦶 Πέλματα {l.foot ?? 3}/5{l.noAlcohol ? ' · 🧃 Χωρίς αλκοόλ' : ''}{l.nail ? ` · 💅 ${l.nail}` : ''}</div>
      {l.look && <div className="opacity-70">👗 {l.look}</div>}
    </div>
  );
}

function AddSecret({ run, players }) {
  const [text, setText] = useState('');
  const [by, setBy] = useState('');
  return (
    <span className="flex w-full flex-wrap gap-2">
      <input className="min-w-0 flex-1 rounded-xl bg-black/40 px-3 py-2 text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder="+ μυστικό/ιστορία (κρυφό από τη νύφη)" />
      <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={by} onChange={(e) => setBy(e.target.value)}>
        <option value="">ποια το έγραψε</option>
        {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <button type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 38 }} disabled={!text.trim() || !by} onClick={() => { run((c) => ({ ...c, bach: { ...c.bach, secrets: [...(c.bach.secrets || []), { id: `m${Date.now()}`, text: text.trim().slice(0, 400), by, byName: '', used: false }] } })); setText(''); }}>Προσθήκη</button>
    </span>
  );
}

// ---------- Ξεκίνημα ----------
function KickPanel({ cg, run, players, nameOf, tgt, stopped }) {
  const k = cg.bach.kick || {};
  const q = k.q;
  const d = k.duel;
  const [a, setA] = useState('');
  const [bb, setBb] = useState('');
  const others = players.filter((p) => !B.isBride(cg, p.id));
  const sc = B.duelScore(d);
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {[STAGE1, STAGE2, STAGE3].map((s) => (
          <button key={s.id} type="button" disabled={stopped} onClick={() => run((c) => B.kickStart(c, s.id), `🚪 ${s.title}`)} className={`bach-btn ${k.stage === s.id ? '' : 'bach-btn--ghost'}`}>{s.icon} {s.title}</button>
        ))}
      </div>
      {(k.stage === 1 || k.stage === 2) && (
        <div className="bach-card space-y-2">
          <div className="bach-kicker">{k.stage === 1 ? STAGE1.sub : STAGE2.sub}</div>
          <p className="text-xs opacity-75">{k.stage === 1 ? STAGE1.rule : STAGE2.rule}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="bach-btn" disabled={stopped || (q && !q.done) || (k.stage === 1 && B.isBride(cg, tgt))} onClick={() => run((c) => B.kickAsk(c, { pid: tgt }))}>❓ Ερώτηση {k.stage === 1 ? `σε ${nameOf(tgt)}` : 'στη νύφη'}</button>
            <span className="bach-chip">{(k.stage === 1 ? k.used1 : k.used2 || []).length}/12</span>
            {k.stage === 1 && B.isBride(cg, tgt) && <span className="bach-chip">Στο Στάδιο 1 απαντούν οι φίλες — διάλεξε άλλη στόχο</span>}
          </div>
          {q && (
            <div className="rounded-xl bg-black/30 p-3">
              <div className="text-sm opacity-70">{nameOf(q.pid)}{q.note ? ` · ${q.note}` : ''}{q.ans ? ` · σωστό: ${q.ans === 'T' ? 'ΣΩΣΤΟ' : 'ΛΑΘΟΣ'}` : ''}</div>
              <div className="font-bold">«{q.text}»</div>
              {!q.done ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="bach-btn bach-btn--ok" onClick={() => run((c) => B.kickAnswer(c, true, { players }))}>✅ Σωστά (+2)</button>
                  <button type="button" className="bach-btn bach-btn--no" onClick={() => run((c) => B.kickAnswer(c, false, { players }))}>❌ Λάθος → {k.stage === 1 ? 'παπούτσι' : 'κάλτσα'}</button>
                  <button type="button" className="bach-btn bach-btn--pass" onClick={() => run((c) => B.kickAnswer(c, false, { pass: true, players }))}>⏭ ΠΑΣΟ (−{PASS_POINTS})</button>
                </div>
              ) : <div className="mt-1 text-sm">{q.correct ? '✅ σωστά' : '❌ λάθος'}</div>}
            </div>
          )}
        </div>
      )}
      {k.stage === 3 && (
        <div className="bach-card space-y-2">
          <div className="bach-kicker">{STAGE3.sub}</div>
          <p className="text-xs opacity-75">{STAGE3.rule}</p>
          {!B.allowedFor(cg, cg.bach.brideId, STAGE3.needs) && <div className="bach-chip">⛔ Η νύφη έχει αποκλείσει την καρέκλα — κάθεται χωρίς δέσιμο</div>}
          {!d?.a ? (
            <div className="flex flex-wrap items-center gap-2">
              <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={a} onChange={(e) => setA(e.target.value)}><option value="">Φίλη Α</option>{others.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <span>vs</span>
              <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={bb} onChange={(e) => setBb(e.target.value)}><option value="">Φίλη Β</option>{others.filter((p) => p.id !== a).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <button type="button" className="bach-btn" disabled={!a || !bb || stopped} onClick={() => run((c) => B.kickDuel(c, a, bb), `⚔️ 1v1: ${nameOf(a)} vs ${nameOf(bb)}`)}>⚔️ Μονομαχία</button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="font-bold">⚔️ {nameOf(d.a)} {sc.a} — {sc.b} {nameOf(d.b)}</div>
              {STAGE3.duelRounds.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-black/25 p-2 text-sm">
                  <span className="min-w-0 flex-1">{r.icon} <b>{r.title}</b> {r.needs && (!B.allowedFor(cg, d.a, r.needs) || !B.allowedFor(cg, d.b, r.needs)) ? '⛔ όρια' : ''}<span className="block text-xs opacity-70">{r.text}</span></span>
                  {[d.a, d.b].map((pid) => <button key={pid} type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 36 }} onClick={() => run((c) => B.kickDuelRound(c, r.id, pid))}>🏅 {nameOf(pid)}</button>)}
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                {[d.a, d.b].map((pid) => <button key={pid} type="button" className="bach-btn" onClick={() => run((c) => B.kickCrownKumpara(c, pid, { players }))}>💐 {nameOf(pid)} λύνει τη νύφη · {KUMPARA_TITLE}</button>)}
              </div>
            </div>
          )}
        </div>
      )}
      {k.stage === 'done' && <div className="bach-card">✅ Το Ξεκίνημα ολοκληρώθηκε{cg.bach.kumparaNight ? ` · 💐 ${KUMPARA_TITLE}: ${nameOf(cg.bach.kumparaNight)}` : ''}. Ο χάρτης ανοίγει κανονικά (🗺️ Πράξεις & ΣΤΟΠ).</div>}
      {k.stage !== 'done' && <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => B.kickFinish(c))}>⏭ Τέλος Ξεκινήματος</button>}
    </div>
  );
}

// ---------- Κρυμμένος Θησαυρός ----------
function HuntPanel({ cg, run, players, nameOf, stopped }) {
  const h = cg.bach.hunt;
  const [finder, setFinder] = useState('');
  if (!h) {
    return (
      <div className="bach-card space-y-2">
        <div className="flex gap-3"><BachArt slot="bach_th_start" icon={HUNT.icon} className="h-20 w-20 shrink-0 rounded-xl" /><div><div className="text-lg font-black">{HUNT.icon} {HUNT.title}</div><p className="text-xs opacity-75">3 γύροι × 03:00 · 7 κρυμμένα στοιχεία · +{HUNT.findPoints} ανά εύρημα · −1 σε όσες δεν βρουν τίποτα στον γύρο.</p></div></div>
        <ul className="list-disc space-y-1 pl-5 text-xs opacity-85">{HUNT.setup.map((s) => <li key={s}>{s}</li>)}</ul>
        <ol className="space-y-1 text-xs opacity-80">{HUNT.rounds.map((r) => <li key={r.no}><b>Γύρος {r.no} — {r.title}</b>: {r.items.map((it, i) => <span key={i} className="block pl-3">• «{it.clue}»</span>)}</li>)}</ol>
        <button type="button" className="bach-btn w-full" disabled={stopped} onClick={() => run((c) => B.huntOpen(c), `${HUNT.icon} ${HUNT.title}`)}>🗝️ Άνοιξε τον Κρυμμένο Θησαυρό (TV: κάρτα τίτλου)</button>
      </div>
    );
  }
  const r = HUNT.rounds[h.round];
  const it = B.huntItem(h);
  const left = B.huntLeft(h);
  return (
    <div className="bach-card space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1"><div className="bach-kicker">{HUNT.title} · Γύρος {r.no}/3 — {r.title}</div><div className="text-sm opacity-75">{r.sub}</div></div>
        {(h.phase === 'search' || h.frozenLeft != null) && <div className="show-led text-4xl tabular-nums">{fmtSecs(left)}</div>}
      </div>
      {h.phase === 'ready' && <div className="flex flex-wrap gap-2">{HUNT.rounds.map((x, i) => <button key={x.no} type="button" className={`bach-btn ${i === 0 ? '' : 'bach-btn--ghost'}`} disabled={stopped} onClick={() => run((c) => B.huntStartRound(c, i))}>▶ Έναρξη Γύρου {x.no}</button>)}</div>}
      {h.phase === 'between' && <button type="button" className="bach-btn w-full" disabled={stopped} onClick={() => run((c) => B.huntStartRound(c, h.round + 1))}>▶ Έναρξη Γύρου {h.round + 2} — {HUNT.rounds[h.round + 1]?.title}</button>}
      {it && ['search', 'trial', 'found'].includes(h.phase) && (
        <div className="rounded-xl bg-black/30 p-3">
          <div className="text-xs opacity-70">Στοιχείο {h.item + 1}/{r.items.length} του γύρου{it.grand ? ' · 🏆 Μεγάλος Θησαυρός' : it.key ? ' · 🔑 το κλειδί' : ''}</div>
          <div className="font-bold">🧩 «{it.clue}»</div>
          {it.note && <div className="text-xs opacity-75">{it.note}</div>}
          {h.finds[`${h.round}:${h.item}`] && <div className="text-sm">✅ Το βρήκε: <b>{nameOf(h.finds[`${h.round}:${h.item}`])}</b></div>}
        </div>
      )}
      {h.phase === 'search' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm opacity-75">Οι παίκτριες πατούν «Βρέθηκε» στο κινητό — ή καταχώρισέ το εδώ:</span>
          <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={finder} onChange={(e) => setFinder(e.target.value)}><option value="">ποια το βρήκε</option>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button type="button" className="bach-btn" disabled={!finder || stopped} onClick={() => { run((c) => B.huntFound(c, finder, { players })); setFinder(''); }}>✅ Βρέθηκε (+{HUNT.findPoints})</button>
          <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => B.huntEndRound(c, players))}>{left === 0 ? '⏰ Έληξε ο χρόνος →' : '⏭'} Τέλος γύρου (−1 σε όσες δεν βρήκαν)</button>
        </div>
      )}
      {['trial', 'found'].includes(h.phase) && (
        <div className="flex flex-wrap gap-2">
          <span className="text-sm opacity-75">{cg.bach.live && !cg.bach.live.outcome ? 'Η δοκιμασία του στοιχείου τρέχει πιο πάνω ↑' : 'Η δοκιμασία ολοκληρώθηκε.'}</span>
          <button type="button" className="bach-btn" disabled={!!(cg.bach.live && !cg.bach.live.outcome)} onClick={() => run((c) => B.huntNext(B.clearLive(c)))}>▶ Ξεπάγωμα & επόμενο στοιχείο</button>
        </div>
      )}
      {h.phase === 'roundEnd' && <button type="button" className="bach-btn w-full" onClick={() => run((c) => B.huntEndRound(c, players))}>🏁 Κλείσε τον Γύρο {r.no} (−1 σε όσες δεν βρήκαν)</button>}
      {h.phase === 'over' && <div className="text-sm">🏁 Ο Κρυμμένος Θησαυρός τελείωσε — η βαθμολογία ενημερώθηκε.</div>}
      <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => B.huntClose(c))}>✖ Κλείσιμο παιχνιδιού & επιστροφή στη ροή της πράξης</button>
    </div>
  );
}

// ---------- Κλέφτες & Αστυνόμοι ----------
function CopsPanel({ cg, run, players, nameOf, stopped }) {
  const c = cg.bach.cops;
  const [cop, setCop] = useState('');
  const [thief, setThief] = useState('');
  const [loot, setLoot] = useState(false);
  const [escaped, setEscaped] = useState({});
  if (!c) {
    return (
      <div className="bach-card space-y-2">
        <div className="flex gap-3"><BachArt slot="bach_cr_start" icon={COPS.icon} className="h-20 w-20 shrink-0 rounded-xl" /><div><div className="text-lg font-black">{COPS.icon} {COPS.title}</div><p className="text-xs opacity-75">3 γύροι · 00:15 προετοιμασία + 02:45 καταδίωξη · σύλληψη +{COPS.arrestPoints} (+{COPS.lootBonus} με Λεία) · διαφυγή {deltaText(COPS.escape)}.</p></div></div>
        <ul className="list-disc space-y-1 pl-5 text-xs opacity-85">{COPS.setup.map((s) => <li key={s}>{s}</li>)}</ul>
        <button type="button" className="bach-btn w-full" disabled={stopped || players.length < 2} onClick={() => run((x) => B.copsOpen(x, players), `${COPS.icon} ${COPS.title}`)}>🚓 Μοίρασε ρόλους & άνοιξε το παιχνίδι</button>
      </div>
    );
  }
  const r = COPS.rounds[c.round];
  const left = B.copsLeft(c);
  const cops = players.filter((p) => c.roles[p.id] === 'cop');
  const thieves = players.filter((p) => c.roles[p.id] === 'thief');
  const arrest = B.copsCurrentArrest(c);
  return (
    <div className="bach-card space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1"><div className="bach-kicker">{COPS.title} · Γύρος {r.no}/3 — {r.title}</div><div className="text-sm opacity-75">{r.sub}</div></div>
        {['prep', 'chase', 'interrogation'].includes(c.phase) && <div className="text-center"><div className="text-xs opacity-70">{c.phase === 'prep' ? 'Προετοιμασία' : c.phase === 'chase' ? 'Καταδίωξη' : 'Ανάκριση (παγωμένο)'}</div><div className="show-led text-4xl tabular-nums">{fmtSecs(left)}</div></div>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 text-sm">
        <div className="rounded-xl bg-black/25 p-2"><b>🦹 Κλέφτες</b>{thieves.map((p) => <div key={p.id} className="flex items-center justify-between"><BachName cg={cg} pid={p.id} name={p.name} />{['ready', 'between'].includes(c.phase) && <button type="button" className="text-xs underline" onClick={() => run((x) => B.copsSetRole(x, p.id, 'cop'))}>→ Αστυνόμος</button>}</div>)}</div>
        <div className="rounded-xl bg-black/25 p-2"><b>👮 Αστυνόμοι</b>{cops.map((p) => <div key={p.id} className="flex items-center justify-between"><BachName cg={cg} pid={p.id} name={p.name} />{['ready', 'between'].includes(c.phase) && <button type="button" className="text-xs underline" onClick={() => run((x) => B.copsSetRole(x, p.id, 'thief'))}>→ Κλέφτης</button>}</div>)}</div>
      </div>
      <div className="text-xs opacity-75">🦹 Αποστολή Κλεφτών: {r.thiefMission}{cg.bach.kumparaNight ? ` · 💐 ${nameOf(cg.bach.kumparaNight)} έχει 1 «Άλλοθι» ανά γύρο` : ''}</div>
      {['ready', 'between'].includes(c.phase) && (
        <button type="button" className="bach-btn w-full" disabled={stopped} onClick={() => run((x) => B.copsStartRound(x, c.phase === 'ready' ? 0 : c.round + 1))}>▶ Έναρξη Γύρου {c.phase === 'ready' ? 1 : c.round + 2}{COPS.rounds[c.phase === 'ready' ? 0 : c.round + 1]?.swap ? ' (εναλλαγή ρόλων)' : ''}</button>
      )}
      {c.phase === 'prep' && <button type="button" className="bach-btn w-full" onClick={() => run((x) => B.copsChase(x))}>🚨 Καταδίωξη (02:45)</button>}
      {c.phase === 'chase' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={cop} onChange={(e) => setCop(e.target.value)}><option value="">Αστυνόμος</option>{cops.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <span>έπιασε</span>
            <select className="rounded-xl bg-black/40 px-2 py-2 text-sm" value={thief} onChange={(e) => setThief(e.target.value)}><option value="">Κλέφτη</option>{thieves.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={loot} onChange={(e) => setLoot(e.target.checked)} /> κρατούσε Λεία (+1)</label>
            <button type="button" className="bach-btn" disabled={!cop || !thief || stopped} onClick={() => { run((x) => B.copsArrest(x, cop, thief, { withLoot: loot, players })); setThief(''); setLoot(false); }}>🚔 Σύλληψη</button>
          </div>
          <div className="rounded-xl bg-black/25 p-2 text-sm">
            <div className="font-semibold">🏁 Λήξη γύρου — ποιοι Κλέφτες κράτησαν τη Λεία ως το τέλος;</div>
            <div className="flex flex-wrap gap-2">{thieves.map((p) => <label key={p.id} className="flex items-center gap-1"><input type="checkbox" checked={!!escaped[p.id]} onChange={(e) => setEscaped((s) => ({ ...s, [p.id]: e.target.checked }))} /> {p.name}</label>)}</div>
            <button type="button" className="bach-btn mt-2" onClick={() => { run((x) => B.copsEndRound(x, Object.keys(escaped).filter((k) => escaped[k]), { players })); setEscaped({}); }}>{left === 0 ? '⏰ ' : ''}Λήξη Γύρου {r.no} ({deltaText(COPS.escape)} σε όσους διέφυγαν)</button>
          </div>
        </div>
      )}
      {c.phase === 'interrogation' && arrest && (
        <div className="space-y-2 rounded-xl bg-black/30 p-3">
          <div className="font-bold">🚔 {nameOf(arrest.cop)} → {nameOf(arrest.thief)} · Ζώνη Ανάκρισης</div>
          <div className="flex flex-wrap gap-2">
            {r.trials.map((t, i) => <button key={t.id} type="button" className="bach-btn bach-btn--ghost" disabled={stopped || !B.allowedFor(cg, arrest.thief, t.needs)} onClick={() => run((x) => B.copsTrial(x, i))}>{t.title}{!B.allowedFor(cg, arrest.thief, t.needs) ? ' ⛔' : ''}</button>)}
          </div>
          <div className="flex flex-wrap gap-2">
            {cg.bach.kumparaNight && c.alibiRound !== c.round && <button type="button" className="bach-btn bach-btn--veto" onClick={() => run((x) => B.copsAlibi(x, { players }))}>💐 Άλλοθι Κουμπάρας (ακύρωση σύλληψης)</button>}
            <button type="button" className="bach-btn bach-btn--ghost" disabled={E.statsOf(cg, arrest.thief).loot < 1} onClick={() => run((x) => B.copsRansom(x, { players }))}>💰 Λύτρα: 1 Λεία → λύση νωρίτερα</button>
            <button type="button" className="bach-btn" onClick={() => run((x) => B.copsResume(B.clearLive(x)))}>▶ Ξεπάγωμα καταδίωξης</button>
          </div>
        </div>
      )}
      {c.phase === 'over' && <div className="text-sm">🏁 Κλέφτες & Αστυνόμοι τελείωσε — η βαθμολογία ενημερώθηκε.</div>}
      <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((x) => B.copsClose(x))}>✖ Κλείσιμο παιχνιδιού & επιστροφή στη ροή της πράξης</button>
    </div>
  );
}

// ---------- Φινάλε & Βιβλίο ----------
function FinalePanel({ cg, run, players, snaps = [], sessionCode, rehearsal, log, setScreen }) {
  const f = cg.bach.finale || {};
  const [saving, setSaving] = useState('');
  // 27.0.0 · + φωτογραφίες Paparazzi
  const book = useMemo(() => ({ ...B.buildBook(cg, players, { sessionCode }), snaps: snapCaptions(snaps, cg, players) }), [cg, players, sessionCode, snaps]);
  const done = { dond: Object.keys(cg.boxDone || {}).length > 0, queen: !!f.queenAt, sparklers: !!f.sparklersAt, crown: !!f.crownAt, book: !!f.savedAt };
  const save = async () => {
    setSaving('Αποθήκευση…');
    try {
      if (!rehearsal) await saveBrideBook(sessionCode || 'bachelorette', withPhotos(book));
      run((c) => ({ ...c, bach: { ...c.bach, finale: { ...c.bach.finale, savedAt: Date.now() } } }));
      setSaving(rehearsal ? 'Πρόβα: δεν αποθηκεύτηκε στο αρχείο (μόνο λήψη).' : '✅ Αποθηκεύτηκε (Admin → Παίκτριες → 👰 Bachelorette).');
      log?.('📖 Το Βιβλίο της Νύφης αποθηκεύτηκε');
    } catch (e) { setSaving(`Δεν αποθηκεύτηκε: ${e?.message || 'σφάλμα'}`); }
  };
  return (
    <div className="space-y-3">
      {FINALE_STEPS.map((s, i) => (
        <div key={s.id} className="bach-card flex flex-wrap items-center gap-3">
          <span className="text-3xl">{done[s.id] ? '✅' : s.icon}</span>
          <div className="min-w-0 flex-1"><div className="font-black">{i + 1}. {s.title}</div><div className="text-xs opacity-75">{s.text}</div></div>
          {s.id === 'dond' && <button type="button" className="bach-btn bach-btn--ghost" onClick={() => setScreen?.(5)}>👑 Πόντοι & Κατάταξη →</button>}
          {s.id === 'queen' && <button type="button" className="bach-btn" onClick={() => run((c) => B.crownQueen(c))}>👑 Στέψη στην TV</button>}
          {s.id === 'sparklers' && <button type="button" className="bach-btn" onClick={() => run((c) => B.sparklers(c))}>🎇 Βεγγαλικά στην TV</button>}
          {s.id === 'crown' && <button type="button" className="bach-btn" onClick={() => run((c) => B.crownWinner(c, players))}>🏆 Στέψη Νικήτριας</button>}
          {s.id === 'book' && (
            <span className="flex flex-wrap gap-2">
              <button type="button" className="bach-btn" onClick={save}>📖 Αποθήκευση</button>
              <button type="button" className="bach-btn" onClick={() => { setSaving('Φτιάχνεται το PDF…'); downloadBookPdf(book).then(() => setSaving('📕 Το PDF κατέβηκε.')).catch((e) => setSaving(`Δεν έγινε PDF: ${e?.message || 'σφάλμα'}`)); }}>📕 PDF με φωτογραφίες</button>
              <button type="button" className="bach-btn bach-btn--ghost" onClick={() => downloadBook(book)}>⬇️ Σελίδα (HTML)</button>
            </span>
          )}
        </div>
      ))}
      {saving && <div className="bach-chip">{saving}</div>}
      <div className="bach-card space-y-1 text-sm">
        <div className="bach-kicker">📖 Προεπισκόπηση — Το Βιβλίο της Νύφης</div>
        <div>👑 Βασίλισσα: <b>{book.queen}</b> · 🏆 Νικήτρια: <b>{book.winner?.name || '—'}</b> · 💐 Κουμπάρα: <b>{book.kumpara || '—'}</b> · Αποστολές {book.missions.done}/{book.missions.target}</div>
        <div className="max-h-48 overflow-auto text-xs opacity-80">{book.moments.slice().reverse().map((m, i) => <div key={i}>{m.icon} {m.text}</div>)}</div>
      </div>
    </div>
  );
}

// ---------- Μήτρα ορίων ----------
function LimitsMatrix({ cg, players }) {
  return (
    <div className="bach-card overflow-x-auto">
      <div className="bach-kicker mb-2">🛡️ Μήτρα ορίων & ασφάλειας — τι κόβεται πριν ξεκινήσει</div>
      <table className="w-full text-xs">
        <thead><tr><th className="p-1 text-left">Παίκτρια</th>{LIMITS.map((l) => <th key={l.id} title={l.label} className="p-1">{l.icon}</th>)}<th className="p-1">🪶</th><th className="p-1">🧃</th></tr></thead>
        <tbody>
          {players.map((p) => {
            const l = B.limitsOf(cg, p.id);
            return (
              <tr key={p.id} className="border-t border-white/10">
                <td className="p-1 font-semibold"><BachName cg={cg} pid={p.id} name={p.name} />{l.relation ? <span className="block opacity-60">{l.relation}</span> : null}</td>
                {LIMITS.map((x) => <td key={x.id} className="p-1 text-center">{l.no.includes(x.id) ? '⛔' : '·'}</td>)}
                <td className="p-1 text-center">{l.tickle ?? 2}</td>
                <td className="p-1 text-center">{l.noAlcohol ? '✓' : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs opacity-70">⛔ = «Τι δεν θέλεις να γίνει» από τη φόρμα. 🪶 = κλίμακα γαργαλήματος (0 = απαγορεύεται). Τα όρια τα βλέπει μόνο το Tablet και η ίδια η παίκτρια.</p>
      {players.filter((p) => B.limitsOf(cg, p.id).text).map((p) => <p key={p.id} className="text-xs">📝 <b>{p.name}</b>: «{B.limitsOf(cg, p.id).text}»</p>)}
    </div>
  );
}

// ---------- Αόρατος «σκηνοθέτης»: τρέχει πάντα στο Tablet (όποια καρτέλα κι αν είναι ανοιχτή) ----------
// Εφαρμόζει τις ενέργειες των κινητών (ΠΑΣΟ, Βέτο, «Βρέθηκε», Άλλοθι, «Ολοκληρώθηκε») και απονέμει την Ανθοδέσμη.
export function BachDirector({ cg, up, players = [], polls = {}, log, mirror = false, stopped = false, sessionCode = '' }) {
  const has = !!cg?.bach;
  useEffect(() => { if (!mirror && has) up((c) => B.holdAll(c, stopped)); }, [stopped, mirror, has]);  
  // Κλείσιμο πράξης → γυρίζει μόνη της η Ανθοδέσμη.
  const due = B.bouquetDue(cg);
  useEffect(() => {
    if (mirror || stopped || !due) return undefined;
    const t = setTimeout(() => up((c) => (B.bouquetDue(c) ? B.spinBouquet(c, players) : c)), 1500);
    return () => clearTimeout(t);
  }, [due, stopped, mirror]);  
  // Τα 00:15 της προετοιμασίας τελείωσαν → ξεκινά η καταδίωξη.
  const prepUntil = cg?.bach?.cops?.phase === 'prep' ? cg.bach.cops.until : null;
  useEffect(() => {
    if (mirror || stopped || !prepUntil) return undefined;
    const t = setTimeout(() => up((c) => B.copsChase(c)), Math.max(0, prepUntil - Date.now()));
    return () => clearTimeout(t);
  }, [prepUntil, stopped, mirror]);  
  // Πρόβα: οι εικονικές ψηφίζουν από τον ίδιο δρόμο με τα κινητά.
  const vote = cg?.bach?.live && !cg.bach.live.outcome && cg.bach.live.vote?.open ? cg.bach.live.vote : null;
  useEffect(() => {
    if (mirror || stopped || !vote || !sessionCode) return undefined;
    const ts = players.filter((p) => p.bot && !(vote.exclude || []).includes(p.id)).map((p, i) => setTimeout(() => {
      const o = players.filter((x) => x.id !== p.id);
      const choice = vote.kind === 'who' ? o[Math.floor(Math.random() * o.length)]?.id : Math.random() < 0.7 ? 'yes' : 'no';
      request('POST', '/api/entities/poll', { sessionCode, playerId: p.id, kind: 'bach', at: vote.at, choice }).catch(() => {});
    }, 1500 + i * 500));
    return () => ts.forEach(clearTimeout);
  }, [vote?.at, stopped, mirror]);  
  const lastKey = useRef('');
  const evKey = JSON.stringify((polls?.bachx?.list || []).map((e) => e.t));
  useEffect(() => {
    if (mirror || !cg?.bach) return;
    if (evKey === lastKey.current) return;
    lastKey.current = evKey;
    const r = B.applyPhoneEvents(cg, polls, { players });
    if (r.cg !== cg) { up((c) => B.applyPhoneEvents(c, polls, { players }).cg); r.lines.forEach((x) => log?.(x)); }
  }, [evKey, mirror]);  
  const bq = cg?.bach?.bouquet;
  useEffect(() => {
    if (mirror || !bq || bq.applied) return undefined;
    const t = setTimeout(() => up((c) => B.applyBouquet(c, { players })), Math.max(0, 7000 - (Date.now() - bq.at)));
    return () => clearTimeout(t);
  }, [bq?.at, bq?.applied, mirror]);  
  return null;
}

// ---------- 29.0.0 · 🥂 Glam Party 18+ (από το 18.html): Ταμπλό «Bach-Ville» · Drop Your Panties · Bra Pong ----------
function GlamPanel({ cg, run, players, nameOf, polls, stopped }) {
  const b = cg.bach;
  const busy = !!(b.live && !b.live.outcome);
  const board = G.boardOf(cg);
  const panties = G.pantiesOf(cg);
  const pong = G.pongOf(cg);
  const decl = G.pantiesDecl(cg, polls);
  const declN = Object.keys(decl).length;
  const leftN = Object.keys(decl).filter((pid) => !(panties?.used || []).includes(pid)).length;
  const [shooter, setShooter] = useState('');
  const shotBy = shooter || players[0]?.id || '';
  const turnPid = G.boardTurnPid(cg);
  return (
    <div className="space-y-3">
      <div className="bach-card text-xs opacity-85">🎀 {GLAM_SAFETY.join(' · ')} Οι προκλήσεις ακολουθούν τα όρια της φόρμας: ό,τι είναι εκτός ορίων γίνεται «Ελεύθερη στάση» (+1).</div>

      <div className="bach-card space-y-2">
        <div className="flex gap-3"><BachArt slot={GLAM_BOARD_INFO.photo} icon={GLAM_BOARD_INFO.icon} className="h-20 w-20 shrink-0 rounded-xl" /><div className="min-w-0"><div className="text-lg font-black">{GLAM_BOARD_INFO.icon} {GLAM_BOARD_INFO.title}</div><p className="text-xs opacity-75">{GLAM_BOARD_INFO.text}</p></div></div>
        {!board ? <button type="button" className="bach-btn w-full" disabled={stopped || players.length < 2} onClick={() => run((c) => G.boardOpen(c, players), `${GLAM_BOARD_INFO.icon} ${GLAM_BOARD_INFO.title}`)}>▶ Άνοιξε το Ταμπλό (TV: η διαδρομή)</button> : (
          <>
            <div className="flex flex-wrap gap-1.5">{board.order.map((pid) => <span key={pid} className="bach-chip" style={pid === turnPid && !board.winner ? { background: 'rgba(232,194,107,.35)' } : undefined}>{pid === board.winner ? '🏁 ' : ''}{nameOf(pid)} · #{(board.pos[pid] || 0) + 1}</span>)}</div>
            {board.roll && <div className="text-sm opacity-80">Τελευταία: {nameOf(board.roll.pid)} έφερε 🎲 {board.roll.n}{board.roll.back ? ' (Πίσω 3)' : ''} → #{board.tile + 1} {GLAM_BOARD[board.tile]?.label}</div>}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="bach-btn" disabled={stopped || busy || !!board.winner} onClick={() => run((c) => G.boardRoll(c, players))}>🎲 Ζάρι για {nameOf(turnPid)}</button>
              {busy && <span className="bach-chip">⏳ Πρώτα κλείσε τη σκηνή που τρέχει (πάνω)</span>}
              {board.winner && <span className="bach-chip">🏁 Τερμάτισε: {nameOf(board.winner)}</span>}
              <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => G.boardClose(c))}>✖ Κλείσιμο Ταμπλό</button>
            </div>
          </>
        )}
      </div>

      <div className="bach-card space-y-2">
        <div className="flex gap-3"><BachArt slot={PANTIES_INFO.photo} icon={PANTIES_INFO.icon} className="h-20 w-20 shrink-0 rounded-xl" /><div className="min-w-0"><div className="text-lg font-black">{PANTIES_INFO.icon} {PANTIES_INFO.title}</div><p className="text-xs opacity-75">{PANTIES_INFO.text}</p></div></div>
        {!panties ? <button type="button" className="bach-btn w-full" disabled={stopped || players.length < 3} onClick={() => run((c) => G.pantiesOpen(c), `${PANTIES_INFO.icon} ${PANTIES_INFO.title}`)}>▶ Άνοιξε τις δηλώσεις στα κινητά</button> : (
          <>
            <div className="flex flex-wrap gap-1.5">
              <span className="bach-chip">📱 δήλωσαν {declN}/{players.length}</span>
              <span className="bach-chip">👙 μένουν {leftN}</span>
              {players.filter((p) => !decl[p.id]).map((p) => <span key={p.id} className="bach-chip opacity-70">⏳ {p.name}</span>)}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="bach-btn" disabled={stopped || busy || !leftN} onClick={() => run((c) => G.pantiesRound(c, decl, players), '👙 Νέο κομμάτι στον δίσκο')}>👙 Νέο κομμάτι στην TV</button>
              <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => G.pantiesClose(c))}>✖ Κλείσιμο</button>
            </div>
          </>
        )}
      </div>

      <div className="bach-card space-y-2">
        <div className="flex gap-3"><BachArt slot={PONG_INFO.photo} icon={PONG_INFO.icon} className="h-20 w-20 shrink-0 rounded-xl" /><div className="min-w-0"><div className="text-lg font-black">{PONG_INFO.icon} {PONG_INFO.title}</div><p className="text-xs opacity-75">{PONG_INFO.text}</p></div></div>
        {!pong ? <button type="button" className="bach-btn w-full" disabled={stopped} onClick={() => run((c) => G.pongOpen(c), `${PONG_INFO.icon} ${PONG_INFO.title}`)}>▶ Άνοιξε το Bra Pong (TV: ο τοίχος με τους στόχους)</button> : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <PlayerPick cg={cg} players={players} value={shotBy} onChange={setShooter} label="Ρίχνει" />
              <span className="bach-chip">Βολές {pong.shots} · Ευστοχίες {pong.hits}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PONG_TARGETS.map((t) => <button key={t.id} type="button" className={`bach-btn ${pong.cleared.includes(t.id) ? 'bach-btn--ghost' : ''}`} disabled={stopped || busy || !shotBy} onClick={() => run((c) => G.pongShot(c, shotBy, t.id, players))}>{pong.cleared.includes(t.id) ? '✓ ' : ''}🎯 {t.id} · +{t.points}</button>)}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="bach-btn bach-btn--ghost" disabled={stopped || busy || !shotBy} onClick={() => run((c) => G.pongShot(c, shotBy, null, players))}>😅 Άστοχη</button>
              <button type="button" className="bach-btn bach-btn--ghost" onClick={() => run((c) => G.pongClose(c))}>✖ Κλείσιμο</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

