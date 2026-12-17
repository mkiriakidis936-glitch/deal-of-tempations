import React from 'react';
import { useTick } from '@/lib/modeKit';
import { selfieById } from '@/lib/selfies';
import * as PX from '@/lib/partyExtras';
import { liveSnap, snapCaption } from '@/lib/paparazzi';

// 27.0.0 · TV: 📱 Μάχη Κινητών · 👹 Ο Τελικός Εχθρός · 🕵️ Αποκάλυψη Μυστικών Στόχων.
// Πλήρης οθόνη πάνω από τη σκηνή όσο διαρκούν (ίδιο στυλ Ταινίας).
const Face = ({ id, name, size = 64 }) => {
  const src = selfieById(id);
  return src
    ? <img src={src} alt="" className="rounded-full object-cover" style={{ width: size, height: size, boxShadow: '0 0 0 3px #120D0A, 0 0 0 5px #E8C26B' }} />
    : <div className="grid place-items-center rounded-full font-bold" style={{ width: size, height: size, background: '#2A2018', color: '#E8C26B', boxShadow: '0 0 0 3px #120D0A, 0 0 0 5px #E8C26B', fontSize: size * 0.45 }}>{(name || '?').slice(0, 1)}</div>;
};

export default function PartyExtrasTV({ cg, players = [] }) {
  const on = !!cg && (PX.battleVisible(cg) || PX.bossVisible(cg) || PX.revealVisible(cg));
  useTick(on, 250);
  if (!on) return null;
  const now = Date.now();
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  if (PX.revealVisible(cg, now)) return <RevealTV cg={cg} nameOf={nameOf} now={now} />;
  if (PX.bossVisible(cg, now)) return <BossTV cg={cg} nameOf={nameOf} now={now} />;
  return <BattleTV cg={cg} nameOf={nameOf} players={players} now={now} />;
}

function Shell({ kicker, title, children }) {
  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-[3vw]" style={{ background: 'var(--one-stage)' }}>
      <div className="w-full max-w-[1500px] text-center text-[var(--one-cream)]">
        <div className="show-kicker" style={{ fontSize: 'min(1.6vw, 2.6vh)' }}>{kicker}</div>
        <div className="one-lead__t" style={{ fontSize: 'min(5vw, 8vh)' }}>{title}</div>
        <div className="mt-[3vh]">{children}</div>
      </div>
    </div>
  );
}

function BattleTV({ cg, nameOf, players, now: realNow }) {
  const b = cg.battle;
  const now = b.pausedAt || realNow; // 29.1.2 · ΣΤΟΠ: παγωμένο χρονόμετρο
  const def = PX.BATTLES[b.kind];
  const pre = now < b.startAt;
  const running = !pre && !b.doneAt;
  const left = Math.max(0, Math.ceil((b.until - now) / 1000));
  const rank = b.doneAt ? (b.rank || []) : PX.battleRanking(b);
  const answered = Object.keys(b.results || {}).length;
  return (
    <Shell kicker={`📱 ΜΑΧΗ ΚΙΝΗΤΩΝ · ${def.icon}`} title={def.title}>
      {pre && <div className="one-lead__t" style={{ fontSize: 'min(12vw, 20vh)' }}>{Math.ceil((b.startAt - now) / 1000)}</div>}
      {running && (
        <>
          <div style={{ fontSize: 'min(2.2vw, 3.6vh)' }} className="text-white/80">{def.text}</div>
          <div className="one-lead__t mt-3" style={{ fontSize: 'min(8vw, 13vh)' }}>{b.kind === 'react' ? (now >= b.goAt ? 'ΤΩΡΑ!' : '…') : `${left}″`}</div>
          <div className="mt-2 text-white/70" style={{ fontSize: 'min(1.8vw, 3vh)' }}>Αποτελέσματα: {answered}/{players.length}</div>
        </>
      )}
      {rank.length > 0 && (
        <div className="mx-auto mt-4 grid max-w-[1100px] gap-3">
          {rank.map((r, i) => (
            <div key={r.pid} className="flex items-center gap-4 rounded-2xl px-5 py-3" style={{ background: i === 0 && b.doneAt ? 'var(--one-glass-gold)' : 'var(--one-glass)', boxShadow: 'var(--one-shadow)', animation: 'one-rise .4s var(--one-ease) both' }}>
              <div className="w-12 text-left font-black text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: 'min(2.6vw, 4.2vh)' }}>{b.kind === 'react' && r.v < 0 ? '✖' : `${i + 1}.`}</div>
              <Face id={r.pid} name={nameOf(r.pid)} />
              <div className="flex-1 text-left font-bold" style={{ fontSize: 'min(2.6vw, 4.2vh)' }}>{nameOf(r.pid)}</div>
              <div className="font-black tabular-nums text-[color:var(--pg-f7e3a8,#F7E3A8)]" style={{ fontSize: 'min(2.6vw, 4.2vh)' }}>{b.kind === 'react' && r.v < 0 ? 'Πάτησε νωρίς' : `${r.v} ${def.unit}`}</div>
              {b.doneAt && i < PX.BATTLE_PRIZE.length && !(b.kind === 'react' && r.v < 0) && <div className="one-move up" style={{ fontSize: 'min(1.8vw, 3vh)' }}>+{PX.BATTLE_PRIZE[i]}</div>}
            </div>
          ))}
        </div>
      )}
    </Shell>
  );
}

function BossTV({ cg, nameOf, now: realNow }) {
  const b = cg.boss;
  const now = b.pausedAt || realNow; // 29.1.2 · ΣΤΟΠ
  const pre = now < b.startAt;
  const pct = Math.round((b.hp / Math.max(1, b.max)) * 100);
  const left = Math.max(0, Math.ceil((b.until - now) / 1000));
  const top = Object.entries(b.hits || {}).sort((x, y) => y[1] - x[1]).slice(0, 5);
  return (
    <Shell kicker="👹 Ο ΤΕΛΙΚΟΣ ΕΧΘΡΟΣ" title={b.doneAt ? (b.won ? 'ΝΙΚΗΘΗΚΕ!' : 'ΑΝΤΕΞΕ…') : pre ? 'Ετοιμαστείτε…' : 'ΧΤΥΠΗΣΤΕ ΟΛΕΣ ΜΑΖΙ!'}>
      <div style={{ fontSize: 'min(14vw, 24vh)', lineHeight: 1, filter: b.doneAt && b.won ? 'grayscale(1) opacity(.5)' : 'none', animation: !b.doneAt && !pre ? 'one-breathe 0.6s ease-in-out infinite' : 'none' }}>👹</div>
      <div className="mx-auto mt-4 h-[5vh] max-w-[1100px] overflow-hidden rounded-full" style={{ background: 'rgba(255,240,210,.08)', boxShadow: 'inset 0 0 0 2px rgba(232,194,107,.5)' }}>
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: 'linear-gradient(90deg,var(--pg-7a1840,#7A1840),var(--pg-c2305e,#C2305E))' }} />
      </div>
      <div className="mt-2 flex justify-center gap-8 text-white/80" style={{ fontSize: 'min(2vw, 3.2vh)' }}>
        <span>Ζωή {pct}%</span>
        {!b.doneAt && !pre && <span>{left}″</span>}
        {!b.doneAt && !pre && <span style={{ color: b.sync ? '#5CD68F' : '#E0577F' }}>{b.sync ? '✓ Συγχρονισμένες!' : '⚠ Χτυπήστε μαζί — παίρνει ζωή!'}</span>}
      </div>
      {b.doneAt && b.won && <div className="mt-3 one-lead__t" style={{ fontSize: 'min(3vw, 5vh)' }}>Όλες +{PX.BOSS_WIN.points} πόντοι</div>}
      {top.length > 0 && <div className="mt-4 flex flex-wrap justify-center gap-5">{top.map(([pid, n]) => <div key={pid} className="flex items-center gap-2"><Face id={pid} name={nameOf(pid)} size={48} /><b style={{ fontSize: 'min(1.8vw, 3vh)' }}>{nameOf(pid)} · {n}</b></div>)}</div>}
    </Shell>
  );
}

function RevealTV({ cg, nameOf, now }) {
  const r = cg.missionReveal;
  const i = PX.revealIndex(cg, now);
  if (i >= r.order.length) {
    const done = r.order.filter((id) => r.results[id]);
    return (
      <Shell kicker="🕵️ ΜΥΣΤΙΚΟΙ ΣΤΟΧΟΙ" title={`${done.length}/${r.order.length} τα κατάφεραν`}>
        <div className="flex flex-wrap justify-center gap-5">{done.map((id) => <div key={id} className="flex items-center gap-2"><Face id={id} name={nameOf(id)} size={56} /><b style={{ fontSize: 'min(2vw, 3.2vh)' }}>{nameOf(id)} +{PX.MISSION_BONUS}</b></div>)}</div>
      </Shell>
    );
  }
  const pid = r.order[i];
  const ok = r.results[pid];
  const m = cg.missions?.[pid];
  return (
    <Shell kicker={`🕵️ ΜΥΣΤΙΚΟΣ ΣΤΟΧΟΣ ${i + 1}/${r.order.length}`} title={nameOf(pid)}>
      <div className="flex justify-center"><Face id={pid} name={nameOf(pid)} size={170} /></div>
      <div className="mx-auto mt-4 max-w-[1100px] rounded-2xl px-6 py-4" style={{ background: 'var(--one-glass)', boxShadow: 'var(--one-shadow)', fontSize: 'min(2.6vw, 4.2vh)' }}>«{PX.missionText(m, nameOf)}»</div>
      <div className="mt-4 font-black" style={{ fontSize: 'min(4vw, 6.5vh)', color: ok ? '#5CD68F' : '#E0577F', animation: 'one-lead-in .7s var(--one-ease) both' }}>{ok ? `✅ ΤΑ ΚΑΤΑΦΕΡΕ · +${PX.MISSION_BONUS}` : '❌ ΔΕΝ ΤΑ ΚΑΤΑΦΕΡΕ'}</div>
    </Shell>
  );
}

// 27.0.0 · 📸 Paparazzi στην TV: η φωτογραφία πετάγεται με φλας και κάδρο φιλμ για λίγα δευτερόλεπτα.
export function PaparazziTV({ snaps = [], players = [] }) {
  const last = (snaps || [])[snaps.length - 1];
  useTick(!!last && Date.now() - last.at < 8000, 250);
  const s = liveSnap(snaps);
  if (!s) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[78] flex items-center justify-center bg-black/45">
      <div key={s.at} className="one-snap">
        <div className="one-snap__flash" />
        <img src={s.url} alt="" />
        <div className="one-snap__cap">📸 PAPARAZZI · {snapCaption(s, players)}</div>
      </div>
    </div>
  );
}
