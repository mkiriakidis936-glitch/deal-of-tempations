import React from 'react';
import * as E from '@/lib/campaignEngine';
import * as B from '@/lib/bacheloretteEngine';
import { useTick } from '@/lib/modeKit';
import { continentOf } from '@/data/modes/campaignContent';
import { STAGE1, STAGE2, STAGE3, HUNT, COPS, BACH_TITLE, KUMPARA_TITLE, PASS_POINTS, PENALTY_WHEEL, WANTED_LEVELS } from '@/data/bachelorette';
import { BACH_CSS, BachArt, MissionsMeter, WeddingCountdown, fmtSecs, accentStyle } from '@/components/bachelorette/BachUi';
import { tvArtOf, deckPhoto } from '@/lib/movieArt';
// 11.7.0 · 🃏 φωτογραφία της κάρτας/δοκιμασίας/ποινής που παίζεται (Admin → Φωτογραφίες → «🃏 Κάρτες»)
const BACH_DECKS = ['BRIDE_CARDS', 'BACH_DECK', 'PENALTY_WHEEL', 'DILEMMAS', 'ALL_TRIALS', 'BACH_MISSIONS'];
export const bachCardPhoto = (ref) => BACH_DECKS.map((d) => deckPhoto(d, ref)).find(Boolean) || '';
import * as R4 from '@/lib/release4'; // 4.0.0 · 👰 Η νύφη κάνει κουμάντο
import { GLAM_BOARD, GLAM_BOARD_INFO, GLAM_TYPES, PANTIES_INFO, PONG_INFO, PONG_TARGETS } from '@/data/bachGlam'; // 29.0.0

// 24.0.0 · Bachelorette Edition — TV (κοινή οθόνη της παρέας). Μπαίνει ΠΑΝΩ από την TV του παιχνιδιού:
// μικρή ταυτότητα στη γωνία όλη την ώρα, και ολόκληρη οθόνη μόνο όσο τρέχει κάτι του Bachelorette.
// Ποτέ κρυφές πληροφορίες: ποια έγραψε το μυστικό μόνο μετά την αποκάλυψη· η «αγγίζουσα» του Πέπλου ποτέ.
const vu = (n) => `min(${n}vw, ${n * 1.6}vh)`;

export default function BachTVLayer({ state }) {
  useTick(true, 500);
  const cg = state?.mg?.cg;
  if (!cg?.bach) return null;
  const players = state.players || [];
  const now = Date.now();
  const full = B.bachTvVisible(cg, now) && !(state.mg?.stop || state.stopActive);
  const cmd = R4.brideCmdVisible(cg, now) && !(state.mg?.stop || state.stopActive); // 4.0.0
  return (
    <div className="bach-skin" style={accentStyle(cg)}>
      <style>{BACH_CSS}</style>
      {cmd ? <BrideCmdTV cg={cg} players={players} now={now} /> : full ? <BachTVFull cg={cg} players={players} polls={state.polls || {}} now={now} /> : <BachTVBadge cg={cg} players={players} />}
    </div>
  );
}

function BachTVBadge({ cg, players }) {
  const b = cg.bach;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  const act = E.currentAct(cg);
  const d = B.daysToWedding(cg);
  // Μία λεπτή «ταυτότητα» πάνω-αριστερά (το LIVE της TV είναι πάνω-δεξιά, τα flash κάτω).
  return (
    <div className="pointer-events-none fixed z-[65] flex items-center text-white" style={{ left: vu(1.2), top: vu(1.1), gap: vu(0.6), fontSize: vu(0.95) }}>
      <span className="bach-chip" style={{ background: 'rgba(36,16,31,.85)', boxShadow: '0 0 0 1px var(--bach-accent)' }}>👰 <b className="bach-bride">{b.brideName || nameOf(b.brideId)}</b></span>
      {d != null && <span className="bach-chip" style={{ background: 'rgba(36,16,31,.85)' }}><span className="bach-ring">💍</span> {d > 0 ? `${d} μέρες` : d === 0 ? 'σήμερα!' : '✓'}</span>}
      <span className="bach-chip" style={{ background: 'rgba(36,16,31,.85)' }}>💍 {continentOf(act.continent).name}</span>
      <span className="bach-chip" style={{ background: 'rgba(36,16,31,.85)' }}>👑 {B.missionsText(cg)}</span>
      {b.kumparaNight && <span className="bach-chip" style={{ background: 'rgba(36,16,31,.85)' }}>💐 {nameOf(b.kumparaNight)}</span>}
    </div>
  );
}

// 4.0.0 · 👰 Η νύφη κάνει κουμάντο: η κάρτα της νύφης σε όλη την οθόνη, με χρονόμετρο όπου χρειάζεται.
function BrideCmdTV({ cg, players, now }) {
  const c = cg.bach.cmd;
  const def = R4.brideCmdOf(c.id);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const left = c.until ? Math.max(0, Math.ceil((c.until - now) / 1000)) : null;
  return (
    <Frame cg={cg} kicker="👑 Η ΝΥΦΗ ΚΑΝΕΙ ΚΟΥΜΑΝΤΟ">
      <div className="text-center" style={{ display: 'grid', gap: vu(1.2), justifyItems: 'center' }}>
        <div style={{ fontSize: vu(9) }}>{def?.icon}</div>
        <Big size={5.4}>{def?.title}{c.target ? ` · ${nameOf(c.target)}` : ' · ΟΛΕΣ'}</Big>
        <div style={{ fontSize: vu(2) }}>{def?.text}</div>
        {c.done ? <div className="bach-chip" style={{ fontSize: vu(1.6) }}>✔ Εκτελέστηκε</div> : left != null && <Timer secs={left} frozen={false} />}
      </div>
    </Frame>
  );
}

function Frame({ cg, kicker, children }) {
  const bg = tvArtOf(B.bachSlot(cg)) || tvArtOf('bach_tv_background');
  return (
    <div className="fixed inset-0 z-[70] overflow-hidden text-white" style={{ background: '#120D0A' }}>
      {bg && <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center opacity-60" style={{ backgroundImage: `url("${bg}")` }} />}
      <div aria-hidden="true" className="bach-veil" style={{ position: 'absolute' }} />
      <div className="relative flex h-full flex-col" style={{ padding: vu(2.4), gap: vu(1.2) }}>
        <div className="flex items-center justify-between">
          <div className="bach-kicker" style={{ fontSize: vu(1.1) }}>👰 {BACH_TITLE}</div>
          <div className="flex items-center" style={{ gap: vu(0.8), fontSize: vu(1) }}><WeddingCountdown cg={cg} /><span className="bach-chip">👑 {B.missionsText(cg)}</span></div>
        </div>
        {kicker && <div className="bach-kicker" style={{ fontSize: vu(1.4) }}>{kicker}</div>}
        <div className="flex min-h-0 flex-1 flex-col justify-center">{children}</div>
        <div className="flex justify-center" style={{ gap: vu(1), fontSize: vu(0.95) }}>
          <span className="bach-chip">🛑 ΣΤΟΠ = όλα σταματούν</span><span className="bach-chip">⏭ ΠΑΣΟ = −{PASS_POINTS}</span><span className="bach-chip">🔄 Βέτο νύφης {cg.bach.vetoUsed ? '✓ χρησιμοποιήθηκε' : '×1'}</span><span className="bach-chip">🧃 Πάντα και χωρίς αλκοόλ</span>
        </div>
      </div>
    </div>
  );
}

const Big = ({ children, size = 4.6, className = '' }) => <div className={`bach-title ${className}`} style={{ fontSize: vu(size), lineHeight: 1.08 }}>{children}</div>;
// Τελευταία 10″: κόκκινο και παλμός (PDF · προειδοποίηση λήξης).
const Timer = ({ secs, frozen }) => <div className={`show-led tabular-nums ${secs > 0 && secs <= 10 && !frozen ? 'animate-pulse' : ''}`} style={{ fontSize: vu(6), color: secs > 0 && secs <= 10 && !frozen ? '#ff5a6e' : undefined }}>{fmtSecs(secs)}{frozen ? <span style={{ fontSize: vu(1.4) }}> ⏸</span> : null}</div>;
// Κατάσταση παίκτριας: Καταζητούμενη 0–3 & Tokens.
function StatusChips({ cg, pid, nameOf }) {
  if (!pid) return null;
  const s = E.statsOf(cg, pid);
  const w = WANTED_LEVELS[Math.min(3, s.wanted || 0)];
  return <span className="bach-chip" style={{ background: s.wanted >= 3 ? 'rgba(200,30,60,.85)' : undefined }}>{nameOf(pid)} · 🚨 {s.wanted || 0}/3 {w.title}{s.wanted >= 3 ? ' · ΔΙΠΛΗ ΠΟΙΝΗ' : ''} · 🪙 {s.tokens}</span>;
}

function BachTVFull({ cg, players, polls, now }) {
  const b = cg.bach;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const who = (id) => (B.isBride(cg, id) ? <span className="bach-bride">👑 {nameOf(id)}</span> : B.isKumparaNight(cg, id) ? <>💐 {nameOf(id)}</> : nameOf(id));

  // Η Ανθοδέσμη (τροχός)
  if (b.bouquet && now - b.bouquet.at < 15000) {
    const list = players.length ? players : [{ id: b.bouquet.pid, name: '—' }];
    const idx = Math.max(0, list.findIndex((p) => p.id === b.bouquet.pid));
    const seg = 360 / list.length;
    const turns = 6 * 360 + (360 - (idx * seg + seg / 2));
    const spun = now - b.bouquet.at > 150;
    const landed = now - b.bouquet.at > 6300;
    const colors = ['#E8C26B', '#7A1840', '#B88A35', '#C2305E', '#F3DFAE', '#3A2C1F']; // 27.0.0 · χρώματα Ταινίας
    return (
      <Frame cg={cg} kicker={`💐 Η Ανθοδέσμη · κλείσιμο Πράξης ${(b.bouquet.act || 0) + 1}`}>
        <div className="grid items-center" style={{ gridTemplateColumns: '1fr 1fr', gap: vu(3) }}>
          <div className="relative mx-auto" style={{ width: vu(34), height: vu(34) }}>
            <div className="absolute left-1/2 z-10 -translate-x-1/2" style={{ top: `calc(-1 * ${vu(1.6)})`, fontSize: vu(3) }}>🔻</div>
            <div className="bach-wheel h-full w-full rounded-full" style={{ transform: `rotate(${spun ? turns : 0}deg)`, background: `conic-gradient(${list.map((p, i) => `${colors[i % colors.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})`, boxShadow: '0 0 60px rgba(244,167,185,.5)' }}>
              {list.map((p, i) => (
                <div key={p.id} className="absolute left-1/2 top-1/2 origin-left font-black text-[#FFF6DA] [text-shadow:0_1px_3px_rgba(0,0,0,.85)]" style={{ transform: `rotate(${i * seg + seg / 2 - 90}deg) translateX(${vu(6)})`, fontSize: vu(1.3) }}>{p.name}</div>
              ))}
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ fontSize: vu(5) }}>💐</div>
          </div>
          <div>
            {landed ? (
              <>
                <div className="bach-kicker" style={{ fontSize: vu(1.4) }}>Την ανθοδέσμη πιάνει…</div>
                <Big size={6}>{who(b.bouquet.pid)}</Big>
                <div style={{ fontSize: vu(2.2) }} className="mt-2">{b.bouquet.icon} {b.bouquet.label}</div>
                <div style={{ fontSize: vu(1.4) }} className="mt-2 opacity-75">…και κατά το σενάριο, είναι η επόμενη που παντρεύεται! 💍</div>
              </>
            ) : <Big size={4}>Ο τροχός γυρίζει…</Big>}
          </div>
        </div>
      </Frame>
    );
  }

  // Τροχός Ποινών
  if (b.pwheel && now < b.pwheel.until) {
    const list = PENALTY_WHEEL;
    const idx = Math.max(0, list.findIndex((w) => w.id === b.pwheel.slot));
    const seg = 360 / list.length;
    const turns = 6 * 360 + (360 - (idx * seg + seg / 2));
    const spun = now - b.pwheel.at > 150;
    const landed = now - b.pwheel.at > 4800;
    const colors = ['#7A1840', '#E8C26B', '#C2305E', '#F3DFAE', '#B88A35', '#3A2C1F']; // 27.0.0 · χρώματα Ταινίας
    const w = list[idx];
    return (
      <Frame cg={cg} kicker={`🎡 Τροχός Ποινών · ${nameOf(b.pwheel.pid)}`}>
        <div className="grid items-center" style={{ gridTemplateColumns: '1fr 1fr', gap: vu(3) }}>
          <div className="relative mx-auto" style={{ width: vu(34), height: vu(34) }}>
            <div className="absolute left-1/2 z-10 -translate-x-1/2" style={{ top: `calc(-1 * ${vu(1.6)})`, fontSize: vu(3) }}>🔻</div>
            <div className="bach-wheel h-full w-full rounded-full" style={{ transform: `rotate(${spun ? turns : 0}deg)`, background: `conic-gradient(${list.map((x, i) => `${colors[i % colors.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})`, boxShadow: '0 0 60px rgba(224,69,123,.5)' }}>
              {list.map((x, i) => (
                <div key={x.id} className="absolute left-1/2 top-1/2 origin-left" style={{ transform: `rotate(${i * seg + seg / 2 - 90}deg) translateX(${vu(9)})`, fontSize: vu(2.2) }}>{x.icon}</div>
              ))}
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ fontSize: vu(5) }}>🎡</div>
          </div>
          <div>{landed ? <><div className="bach-kicker" style={{ fontSize: vu(1.4) }}>Ο τροχός σταμάτησε στο…</div><Big size={4.6}>{w.icon} {w.title}</Big><div style={{ fontSize: vu(1.7) }} className="mt-3 opacity-85">{w.text}</div></> : <Big size={4}>Ο τροχός γυρίζει…</Big>}</div>
        </div>
      </Frame>
    );
  }

  // Ζωντανή σκηνή
  const l = b.live;
  if (l && (!l.outcome || now - (l.doneAt || 0) < (B.finaleScene(b, now) ? 0 : 12000))) {
    const left = B.liveSecondsLeft(cg, now);
    const sameVote = polls?.bach && Number(polls.bach.at) === Number(l.vote?.at);
    const t = sameVote ? polls.bach.tally || B.tally(polls.bach.votes || {}) : {};
    const n = sameVote ? polls.bach.n ?? Object.keys(polls.bach.votes || {}).length : 0;
    const outcomeTxt = l.outcome === 'ok' && l.okLabel ? `✅ ${l.okLabel}` : l.outcome === 'no' && l.noLabel ? `❌ ${l.noLabel}` : { ok: '✅ Τα κατάφερε!', no: '❌ Δεν τα κατάφερε', pass: `⏭ ΠΑΣΟ (−${PASS_POINTS})`, stop: '🛑 ΣΤΟΠ — όλα σταμάτησαν', veto: '🔄 Βέτο της Νύφης', cancel: '✖ Ακυρώθηκε' }[l.outcome];
    return (
      <Frame cg={cg} kicker={`${l.icon} ${l.kind === 'game' ? 'Παιχνίδι' : l.kind === 'card' ? 'Κάρτα Νύφης' : l.kind === 'wheel' ? 'Τροχός Ποινών' : l.kind === 'dilemma' && l.icon === '🎙️' ? 'Ανάκριση 18+' : l.kind === 'dilemma' ? 'Πικάντικο Δίλημμα 18+' : l.kind === 'scene' ? 'Βραδινή Σκηνή 18+' : l.kind === 'karaoke' ? 'Karaoke' : l.kind === 'hunt' ? HUNT.title : l.kind === 'cops' ? `${COPS.title} · Ζώνη Ανάκρισης` : 'Δοκιμασία'}`}>
        <div className="grid items-center" style={{ gridTemplateColumns: l.secs ? '1.6fr 1fr' : '1fr', gap: vu(3) }}>
          <div className="min-w-0">
            {bachCardPhoto(l.ref) && !l.hidden && <img src={bachCardPhoto(l.ref)} alt="" style={{ width: '100%', maxHeight: vu(22), objectFit: 'cover', borderRadius: vu(1.2), marginBottom: vu(1.2) }} />}
            <Big size={4.4}>{l.title}</Big>
            {l.pid && <div style={{ fontSize: vu(2.4) }} className="mt-2 font-black">{who(l.pid)}{l.exec ? <span className="opacity-70" style={{ fontSize: vu(1.5) }}> · {l.okExec || l.noExec ? 'απέναντι στην' : 'με την'} {nameOf(l.exec)}</span> : null}</div>}
            {l.pid && <div className="mt-2 flex flex-wrap" style={{ gap: vu(0.6), fontSize: vu(1.1) }}><StatusChips cg={cg} pid={l.pid} nameOf={nameOf} />{l.exec && <StatusChips cg={cg} pid={l.exec} nameOf={nameOf} />}</div>}
            {l.hidden ? <div style={{ fontSize: vu(2) }} className="mt-3 opacity-90">🎙️ Η ανακρίτρια ετοιμάζει την ερώτηση… κοιτάξτε την οθόνη!</div>
              : <div style={{ fontSize: vu(l.ref === 'who_said' ? 2.6 : 1.9) }} className={`mt-3 ${l.ref === 'who_said' ? 'italic' : 'opacity-90'}`}>{l.ref === 'who_said' ? `«${l.text}»` : l.text}</div>}
            {l.ref === 'party_vote' && <div style={{ fontSize: vu(2.4) }} className="mt-4 font-black">{l.outcome ? (l.data?.top || []).map((x) => <span key={x} className="mx-2">👑 {who(x)}</span>) : `🗳️ Ψηφίστε από το κινητό${n ? ` · ψήφισαν ${n}` : ''}`}</div>}
            {l.ref === 'glam_panties' && !l.data?.revealed && <div style={{ fontSize: vu(1.9) }} className="mt-4">🗳️ Ψηφίστε από το κινητό: σε ποια ανήκει;{n ? ` · ψήφισαν ${n}` : ''}</div>}
            {l.ref === 'who_said' && !l.data?.revealed && <div style={{ fontSize: vu(1.7) }} className="mt-4">🗳️ Ψηφίστε από το κινητό: ποια φίλη το έγραψε;{n ? ` · ψήφισαν ${n}` : ''}</div>}
            {l.ref === 'who_said' && l.data?.revealed && <div style={{ fontSize: vu(2.6) }} className="mt-4 font-black">✍️ Το έγραψε: {l.data.by ? who(l.data.by) : l.data.byName || 'μια φίλη'} <span style={{ fontSize: vu(1.5) }} className="opacity-75">· σωστές {l.data.right || 0} · λάθος {l.data.wrong || 0}</span></div>}
            {l.ref === 'groom_or_ex' && !l.outcome && <div style={{ fontSize: vu(1.7) }} className="mt-4">🗳️ Η παρέα ψηφίζει: ειλικρινής ή μπλόφα; {t.yes || t.no ? `· ✅ ${t.yes || 0} · 🤥 ${t.no || 0}` : ''}</div>}
            {l.ref === 'n8' && !l.outcome && <div style={{ fontSize: vu(2) }} className="mt-4">🗳️ Στέφουμε τη νύφη; 👑 {t.yes || 0} · 😈 {t.no || 0}</div>}
            {l.ref === 'groom_or_ex' && l.data?.bindStep && <div style={{ fontSize: vu(2) }} className="mt-4 font-bold">⛓️ {l.data.bindStep}</div>}
            {l.ref === 'veil' && <div style={{ fontSize: vu(2) }} className="mt-4">🙈 Γύρος {l.data.round}/{l.data.rounds}{l.data.guess ? ` · η νύφη είπε: ${nameOf(l.data.guess)} ${(l.data.log || []).slice(-1)[0]?.ok ? '✅' : '❌'}` : l.data.round ? ' · ποια την αγγίζει;' : ''}</div>}
            {outcomeTxt && <div style={{ fontSize: vu(3) }} className="mt-5 font-black">{outcomeTxt}</div>}
          </div>
          {l.secs > 0 && !l.outcome && !l.hidden && <div className="text-center"><Timer secs={left} frozen={l.frozenLeft != null} /></div>}
        </div>
      </Frame>
    );
  }

  // 29.0.0 · 🥂 Glam Party 18+: ταμπλό με πιόνια · τοίχος Bra Pong · δηλώσεις Panties (όσο δεν τρέχει σκηνή)
  if (b.glamBoard) {
    const g = b.glamBoard;
    const turn = g.order[g.turn % g.order.length];
    return (
      <Frame cg={cg} kicker={`${GLAM_BOARD_INFO.icon} ${GLAM_BOARD_INFO.title}`}>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: vu(0.7) }}>
          {GLAM_BOARD.map((t) => {
            const here = g.order.filter((pid) => (g.pos[pid] || 0) === t.index);
            return (
              <div key={t.id} className="rounded-2xl" style={{ padding: vu(0.6), minHeight: vu(7.2), background: t.index === g.tile ? 'rgba(232,194,107,.32)' : 'rgba(255,255,255,.07)', border: `1px solid ${t.index === g.tile ? 'rgba(232,194,107,.9)' : 'rgba(255,255,255,.12)'}` }}>
                <div className="flex justify-between opacity-70" style={{ fontSize: vu(0.9) }}><span>#{t.index + 1}</span><span>{GLAM_TYPES[t.type]?.icon}</span></div>
                <div className="font-black leading-tight" style={{ fontSize: vu(1.05) }}>{t.label}</div>
                <div className="flex flex-wrap" style={{ gap: vu(0.2), marginTop: vu(0.3) }}>{here.map((pid) => <span key={pid} className="rounded-full bg-black/60 font-black" style={{ fontSize: vu(0.95), padding: `0 ${vu(0.4)}` }}>{pid === g.winner ? '🏁' : ''}{nameOf(pid)}</span>)}</div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 text-center font-black" style={{ fontSize: vu(2.2) }}>{g.winner ? `🏁 Πρώτη στο FINISH: ${nameOf(g.winner)}` : `🎲 Σειρά: ${nameOf(turn)}`}{g.roll ? <span className="opacity-70" style={{ fontSize: vu(1.4) }}> · τελευταία ζαριά {nameOf(g.roll.pid)}: {g.roll.n}</span> : null}</div>
      </Frame>
    );
  }
  if (b.pong) {
    const g = b.pong;
    return (
      <Frame cg={cg} kicker={`${PONG_INFO.icon} ${PONG_INFO.title}`}>
        <div className="grid grid-cols-3" style={{ gap: vu(1.4) }}>
          {PONG_TARGETS.map((t) => {
            const hit = g.cleared.includes(t.id);
            return (
              <div key={t.id} className="rounded-3xl text-center" style={{ padding: vu(1.4), background: hit ? 'rgba(232,194,107,.30)' : 'rgba(255,255,255,.07)', border: `2px solid ${hit ? '#E8C26B' : 'rgba(255,255,255,.15)'}` }}>
                <div className="font-black" style={{ fontSize: vu(4.4) }}>{hit ? '✓' : t.id}</div>
                <div className="font-bold" style={{ fontSize: vu(1.3) }}>{t.title.replace(/^Στόχος \d · /, '')}</div>
                <div className="opacity-75" style={{ fontSize: vu(1.1) }}>+{t.points}</div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 text-center font-black" style={{ fontSize: vu(2) }}>🎯 Βολές {g.shots} · Ευστοχίες {g.hits}{g.last ? <span className="opacity-75" style={{ fontSize: vu(1.4) }}> · {nameOf(g.last.pid)}: {g.last.target ? `στόχος ${g.last.target}` : 'άστοχη'}</span> : null}</div>
      </Frame>
    );
  }
  if (b.panties) {
    const sameP = polls?.bachp && Number(polls.bachp.at) === Number(b.panties.openAt);
    const n = sameP ? Object.keys(polls.bachp.decl || {}).length : 0;
    return (
      <Frame cg={cg} kicker={`${PANTIES_INFO.icon} ${PANTIES_INFO.title}`}>
        <div className="text-center">
          <div style={{ fontSize: vu(8) }}>👙</div>
          <Big size={4.4}>Δηλώστε κρυφά από το κινητό</Big>
          <div className="mt-3 opacity-85" style={{ fontSize: vu(1.8) }}>Τι φοράτε απόψε; Χρώμα & στυλ — κανείς δεν το βλέπει. Μετά η παρέα μαντεύει!</div>
          <div className="mt-4 font-black" style={{ fontSize: vu(2.4) }}>📱 δήλωσαν {n}/{players.length}{b.panties.round ? ` · γύρος ${b.panties.round}` : ''}</div>
        </div>
      </Frame>
    );
  }

  // Φινάλε: Βασίλισσα της Νύχτας / Βεγγαλικά
  const fin = B.finaleScene(b, now);
  if (fin === 'sparklers') {
    return (
      <Frame cg={cg}>
        <div className="bach-spark">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 0.2}s` }} />)}</div>
        <div className="text-center"><Big size={7}>🎇 Βεγγαλικά!</Big><div style={{ fontSize: vu(1.8) }} className="mt-3 opacity-85">Η κορύφωση της βραδιάς — μόνο σε ασφαλές σημείο, μακριά από πέπλα και υφάσματα.</div></div>
      </Frame>
    );
  }
  if (fin === 'queen') {
    return (
      <Frame cg={cg} kicker="Μεγάλο Φινάλε">
        <div className="text-center">
          <div style={{ fontSize: vu(9) }} className="bach-ring">👑</div>
          <div className="bach-kicker" style={{ fontSize: vu(1.6) }}>Βασίλισσα της Νύχτας</div>
          <Big size={8} className="bach-bride">{b.brideName || nameOf(b.brideId)}</Big>
          <div className="mx-auto mt-4" style={{ width: vu(40), fontSize: vu(1.6) }}><MissionsMeter cg={cg} big /></div>
        </div>
      </Frame>
    );
  }

  if (fin === 'crown') {
    return (
      <Frame cg={cg} kicker="Μεγάλο Φινάλε">
        <div className="text-center"><div style={{ fontSize: vu(8) }}>🏆</div><div className="bach-kicker" style={{ fontSize: vu(1.6) }}>Νικήτρια της Βραδιάς</div><Big size={8}>{b.finale.winner ? who(b.finale.winner) : '—'}</Big><div style={{ fontSize: vu(2) }} className="mt-3">🎁 Το Μεγάλο Δώρο είναι δικό της!</div></div>
      </Frame>
    );
  }
  if (fin === 'book') return <Frame cg={cg} kicker="Μεγάλο Φινάλε"><div className="text-center"><Big size={6}>📖 Το Βιβλίο της Νύφης</Big><div style={{ fontSize: vu(2) }} className="mt-3">Η βραδιά της {b.brideName || nameOf(b.brideId)} γράφτηκε για πάντα.</div></div></Frame>;
  if (B.kumparaMoment(b, now)) {
    return <Frame cg={cg} kicker="🚪 Τέλος Εκκίνησης"><div className="text-center"><div style={{ fontSize: vu(7) }}>💐</div><div className="bach-kicker" style={{ fontSize: vu(1.6) }}>{KUMPARA_TITLE}</div><Big size={7}>{nameOf(b.kumparaNight)}</Big><div style={{ fontSize: vu(1.8) }} className="mt-3">Έλυσε τη νύφη · +2 και ένα Άλλοθι σε κάθε γύρο</div></div></Frame>;
  }

  // Ξεκίνημα
  const k = b.kick || {};
  if ([1, 2, 3].includes(k.stage)) {
    const st = k.stage === 1 ? STAGE1 : k.stage === 2 ? STAGE2 : STAGE3;
    const q = k.q;
    const d = k.duel;
    const sc = B.duelScore(d);
    return (
      <Frame cg={cg} kicker={`🚪 Εκκίνηση — ${st.title}`}>
        <div className="text-center">
          <Big size={3}>{st.icon} {st.sub}</Big>
          {k.stage !== 3 && q && (
            <>
              <div style={{ fontSize: vu(2) }} className="mt-4">Απαντά: {who(q.pid)}</div>
              <Big size={3.4} className="mx-auto mt-3 max-w-[85%]">«{q.text}»</Big>
              {q.done && <div style={{ fontSize: vu(2.6) }} className="mt-4 font-black">{q.correct ? '✅ Σωστά! +2' : k.stage === 1 ? '❌ Βγαίνει ένα παπούτσι 👟' : '❌ Βγαίνει μία κάλτσα 🧦'}</div>}
            </>
          )}
          {k.stage !== 3 && !q && <div style={{ fontSize: vu(1.8) }} className="mx-auto mt-4 max-w-[80%] opacity-85">{st.rule}</div>}
          {k.stage === 3 && (
            <>
              <div style={{ fontSize: vu(2) }} className="mt-4">{who(b.brideId)} στην καρέκλα της ανάκρισης</div>
              {d?.a ? <Big size={4.4} className="mt-4">{nameOf(d.a)} {sc.a} — {sc.b} {nameOf(d.b)}</Big> : <div style={{ fontSize: vu(1.8) }} className="mt-4 opacity-80">Δύο φίλες θα μονομαχήσουν 1v1 — η νικήτρια λύνει τη νύφη και γίνεται «{KUMPARA_TITLE}».</div>}
            </>
          )}
        </div>
      </Frame>
    );
  }

  // Κρυμμένος Θησαυρός
  if (b.hunt && b.hunt.phase !== 'over') {
    const h = b.hunt;
    const r = HUNT.rounds[h.round];
    const it = B.huntItem(h);
    const left = B.huntLeft(h, now);
    const finds = Object.entries(h.finds || {});
    return (
      <Frame cg={cg} kicker={HUNT.tvTitle}>
        <div className="grid items-center" style={{ gridTemplateColumns: '1.6fr 1fr', gap: vu(3) }}>
          <div>
            <Big size={3.6}>🗝️ Γύρος {r.no} — {r.title}</Big>
            <div style={{ fontSize: vu(1.6) }} className="opacity-80">{r.sub}</div>
            {h.phase === 'ready' && <div style={{ fontSize: vu(2) }} className="mt-4">Περιμένετε τη διοργανώτρια για την εκκίνηση του Γύρου 1.</div>}
            {h.phase === 'search' && it && <Big size={3} className="mt-5">🧩 «{it.clue}»</Big>}
            {['trial', 'found'].includes(h.phase) && <div style={{ fontSize: vu(2.2) }} className="mt-5">✅ Βρέθηκε από {who(h.finds[`${h.round}:${h.item}`])}! Ο χρόνος πάγωσε.</div>}
            {['roundEnd', 'between'].includes(h.phase) && <div style={{ fontSize: vu(2.2) }} className="mt-5">🏁 Τέλος Γύρου {r.no}</div>}
            <div className="mt-4 flex flex-wrap" style={{ gap: vu(0.6), fontSize: vu(1.2) }}>{finds.map(([key, pid]) => <span key={key} className="bach-chip">🗝️ {nameOf(pid)}</span>)}</div>
          </div>
          <div className="text-center"><Timer secs={h.phase === 'ready' ? r.secs : left} frozen={h.frozenLeft != null} /></div>
        </div>
      </Frame>
    );
  }

  // Κλέφτες & Αστυνόμοι
  if (b.cops && b.cops.phase !== 'over') {
    const c = b.cops;
    const r = COPS.rounds[c.round];
    const left = B.copsLeft(c, now);
    const a = B.copsCurrentArrest(c);
    const list = (role) => players.filter((p) => c.roles[p.id] === role);
    return (
      <Frame cg={cg} kicker={COPS.tvTitle}>
        <div className="grid items-center" style={{ gridTemplateColumns: '1.6fr 1fr', gap: vu(3) }}>
          <div>
            <Big size={3.6}>🚓 Γύρος {r.no} — {r.title}</Big>
            <div style={{ fontSize: vu(1.8) }} className="mt-2">{c.phase === 'ready' ? 'Ετοιμαστείτε — μοιράστηκαν οι ρόλοι.' : c.phase === 'prep' ? '⏳ Οι Αστυνόμοι στο Σημείο Ελέγχου — μην κοιτάτε!' : c.phase === 'chase' ? '🚨 Καταδίωξη σε εξέλιξη' : c.phase === 'interrogation' ? '🚔 Σύλληψη! Ζώνη Ανάκρισης' : `🏁 Τέλος Γύρου ${r.no}`}</div>
            {c.phase === 'interrogation' && a && <Big size={3} className="mt-3">{who(a.cop)} → {who(a.thief)}</Big>}
            {B.copsNeedsCarry(cg) && <div className="mt-2" style={{ fontSize: vu(1.7) }}><b>🍢 ΣΟΥΒΛΑ ΩΣ ΤΗ ΖΩΝΗ ΑΝΑΚΡΙΣΗΣ</b> — {B.COPS_SOUVLA_TEXT}</div>}
            <div className="mt-4 grid grid-cols-2" style={{ gap: vu(1), fontSize: vu(1.5) }}>
              <div className="bach-card"><b>🦹 Κλέφτες</b>{list('thief').map((p) => <div key={p.id}>{who(p.id)}{(c.arrests || []).some((x) => x.thief === p.id && !x.cancelled) ? ' 🔒' : ''}</div>)}</div>
              <div className="bach-card"><b>👮 Αστυνόμοι</b>{list('cop').map((p) => <div key={p.id}>{who(p.id)}</div>)}</div>
            </div>
          </div>
          <div className="text-center">{['prep', 'chase', 'interrogation'].includes(c.phase) ? <Timer secs={left} frozen={c.frozenLeft != null} /> : <BachArt slot="bach_cr_start" icon="🚓" className="mx-auto rounded-3xl" style={{ width: vu(20), height: vu(20) }} />}{B.copsNeedsCarry(cg) && <BachArt slot="bach_cr_souvla" icon="🍢" className="mx-auto mt-2 rounded-3xl" style={{ width: vu(20), height: vu(20) }} />}</div>
        </div>
      </Frame>
    );
  }
  if (B.boxesOn(cg)) {
    return (
      <Frame cg={cg} kicker="Μεγάλο Φινάλε · Deal or No Deal">
        <div className="text-center"><Big size={4.6}>💼 4 κουτιά: +5 · +2 · −2 · −4</Big></div>
        <div className="mt-6 flex flex-wrap justify-center" style={{ gap: vu(1.2), fontSize: vu(1.8) }}>{players.map((p) => { const x = (cg.boxDone || {})[p.id]; return <div key={p.id} className="bach-card text-center">{who(p.id)}<div className="font-black">{x ? `📦 ${x.box}: ${x.val > 0 ? '+' : ''}${x.val}` : '🎁 …'}</div></div>; })}</div>
      </Frame>
    );
  }
  if (B.introOn(cg)) {
    return <Frame cg={cg} kicker="DEAL OF TEMPATIONS · Bachelorette Edition"><div className="text-center"><div className="bach-ring" style={{ fontSize: vu(6) }}>💍</div><Big size={3.4}>Το Bachelorette της</Big><Big size={8} className="bach-bride">{b.brideName || nameOf(b.brideId)}</Big><div style={{ fontSize: vu(2) }} className="mt-4">Εκκίνηση — Στάδιο 1 σε λίγο</div></div></Frame>;
  }
  return null;
}
