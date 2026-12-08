import React, { useEffect, useMemo, useRef, useState } from 'react';
import { request } from '@/api/apiClient';
import * as E from '@/lib/campaignEngine';
import * as B from '@/lib/bacheloretteEngine';
import { useTick } from '@/lib/modeKit';
import {
  STAGE1, STAGE2, STAGE3, GAMES, BRIDE_CARDS, DILEMMAS, NIGHT_SCENES, TRIAL_GROUPS, KARAOKE, PARTY_VOTES, OATHS, GROOM_OR_EX, HUNT, COPS,
  FINALE_STEPS, LIMITS, TICKLE_LEVELS, KUMPARA_TITLE, PASS_POINTS, actPlanFor, limitOf,
} from '@/data/bachelorette';
import { BACH_CSS, BachArt, MissionsMeter, WeddingCountdown, BachName, SafetyLegend, fmtSecs, deltaText, accentStyle } from '@/components/bachelorette/BachUi';
import { saveBrideBook, downloadBook } from '@/lib/bachBook';

// 24.0.0 · Bachelorette Edition — Tablet (κονσόλα διοργανώτριας). Ζει σε δική του καρτέλα «👰 Bachelorette».
const TABS = [
  { id: 'now', icon: '👑', label: 'Νύφη & Στιγμή' },
  { id: 'kick', icon: '🚪', label: 'Ξεκίνημα' },
  { id: 'games', icon: '🎲', label: '5 Παιχνίδια' },
  { id: 'cards', icon: '🃏', label: 'Κάρτες Νύφης' },
  { id: 'hot', icon: '🔥', label: '18+ Διλήμματα & Σκηνές' },
  { id: 'trials', icon: '⛓️', label: 'Δοκιμασίες & Karaoke' },
  { id: 'hunt', icon: '🗝️', label: 'Κρυμμένος Θησαυρός' },
  { id: 'cops', icon: '🚓', label: 'Κλέφτες & Αστυνόμοι' },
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

export default function BachTablet({ cg, up, players = [], log, polls = {}, sessionCode = '', stopped = false, rehearsal = false, setScreen }) {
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
          <button type="button" className="bach-btn bach-btn--veto" disabled={b.vetoUsed || stopped} onClick={() => up((c) => B.applyVeto(c, { players }).cg)}>🔄 Βέτο Νύφης</button>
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
            {DILEMMAS.map((d) => (
              <button key={d.id} type="button" disabled={stopped || !ok(d.needs)} onClick={() => run((c) => B.startDilemma(c, d.id, tgt), `🔥 ${d.title} · ${nameOf(tgt)}`)}
                className={`block w-full rounded-xl px-3 py-2 text-left text-sm ${(b.used?.dilemma || []).includes(d.id) ? 'bg-white/5 opacity-60' : 'bg-white/10'} disabled:opacity-35`}>
                <b>{d.title}</b> {!ok(d.needs) && <span className="text-xs">{lockNote(d.needs)}</span>}<div className="text-xs opacity-75">{d.text}</div>
              </button>
            ))}
          </div>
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
              {g.items.map((t) => (
                <button key={t.id} type="button" disabled={stopped || !ok(t.needs)} onClick={() => run((c) => B.startTrialB(c, t.id, tgt, { exec: exec || null }), `${g.icon} ${t.title} · ${nameOf(tgt)}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2 text-left text-sm disabled:opacity-35">
                  <span>{t.title}{!ok(t.needs) && <span className="block text-xs">{lockNote(t.needs)}</span>}</span><span className="shrink-0 tabular-nums opacity-70">{t.secs ? fmtSecs(t.secs) : '—'}</span>
                </button>
              ))}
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

      {tab === 'hunt' && <HuntPanel cg={cg} run={run} players={players} nameOf={nameOf} stopped={stopped} />}
      {tab === 'cops' && <CopsPanel cg={cg} run={run} players={players} nameOf={nameOf} stopped={stopped} />}
      {tab === 'finale' && <FinalePanel cg={cg} run={run} players={players} sessionCode={sessionCode} rehearsal={rehearsal} log={log} setScreen={setScreen} />}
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
          {l.ok && !done && <p className="text-xs opacity-70">Επιτυχία: {deltaText(l.ok)}{l.mission && B.isBride(cg, l.pid) ? ' · +1 Αποστολές Νύφης' : ''}</p>}
        </div>
        {l.secs > 0 && !done && (
          <div className="text-center">
            <div className="show-led text-4xl tabular-nums">{fmtSecs(left)}</div>
            <button type="button" className="bach-btn bach-btn--ghost" style={{ minHeight: 34 }} onClick={() => up((c) => B.freezeLive(c, l.frozenLeft == null))}>{l.frozenLeft == null ? '⏸ Πάγωμα' : '▶ Συνέχεια'}</button>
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
      {!done && !isWho && !isGroom && !isVeil && l.ref !== 'n8' && l.ref !== 'party_vote' && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="bach-btn bach-btn--ok" onClick={() => res('ok')}>✅ Επιτυχία{l.ok ? ` (${deltaText(l.ok)})` : ''}</button>
          <button type="button" className="bach-btn bach-btn--no" onClick={() => res('no')}>❌ Δεν τα κατάφερε{l.no && (l.no.points || l.no.loot) ? ` (${deltaText(l.no)})` : ''}</button>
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
function FinalePanel({ cg, run, players, sessionCode, rehearsal, log, setScreen }) {
  const f = cg.bach.finale || {};
  const [saving, setSaving] = useState('');
  const book = useMemo(() => B.buildBook(cg, players, { sessionCode }), [cg, players, sessionCode]);
  const done = { dond: Object.keys(cg.boxDone || {}).length > 0, queen: !!f.queenAt, sparklers: !!f.sparklersAt, crown: !!f.crownAt, book: !!f.savedAt };
  const save = async () => {
    setSaving('Αποθήκευση…');
    try {
      if (!rehearsal) await saveBrideBook(sessionCode || 'bachelorette', book);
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
              <button type="button" className="bach-btn bach-btn--ghost" onClick={() => downloadBook(book)}>⬇️ Λήψη / εκτύπωση</button>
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
  useEffect(() => { if (!mirror && has) up((c) => B.holdAll(c, stopped)); }, [stopped, mirror, has]); // eslint-disable-line react-hooks/exhaustive-deps
  // Κλείσιμο πράξης → γυρίζει μόνη της η Ανθοδέσμη.
  const due = B.bouquetDue(cg);
  useEffect(() => {
    if (mirror || stopped || !due) return undefined;
    const t = setTimeout(() => up((c) => (B.bouquetDue(c) ? B.spinBouquet(c, players) : c)), 1500);
    return () => clearTimeout(t);
  }, [due, stopped, mirror]); // eslint-disable-line react-hooks/exhaustive-deps
  // Τα 00:15 της προετοιμασίας τελείωσαν → ξεκινά η καταδίωξη.
  const prepUntil = cg?.bach?.cops?.phase === 'prep' ? cg.bach.cops.until : null;
  useEffect(() => {
    if (mirror || stopped || !prepUntil) return undefined;
    const t = setTimeout(() => up((c) => B.copsChase(c)), Math.max(0, prepUntil - Date.now()));
    return () => clearTimeout(t);
  }, [prepUntil, stopped, mirror]); // eslint-disable-line react-hooks/exhaustive-deps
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
  }, [vote?.at, stopped, mirror]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastKey = useRef('');
  const evKey = JSON.stringify((polls?.bachx?.list || []).map((e) => e.t));
  useEffect(() => {
    if (mirror || !cg?.bach) return;
    if (evKey === lastKey.current) return;
    lastKey.current = evKey;
    const r = B.applyPhoneEvents(cg, polls, { players });
    if (r.cg !== cg) { up((c) => B.applyPhoneEvents(c, polls, { players }).cg); r.lines.forEach((x) => log?.(x)); }
  }, [evKey, mirror]); // eslint-disable-line react-hooks/exhaustive-deps
  const bq = cg?.bach?.bouquet;
  useEffect(() => {
    if (mirror || !bq || bq.applied) return undefined;
    const t = setTimeout(() => up((c) => B.applyBouquet(c, { players })), Math.max(0, 7000 - (Date.now() - bq.at)));
    return () => clearTimeout(t);
  }, [bq?.at, bq?.applied, mirror]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
