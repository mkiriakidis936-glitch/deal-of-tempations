// 20.1.0 · Επιλογή κάρτας από το κινητό · TV: ανακάτεμα κλειστών καρτών → η διαλεγμένη γυρίζει (συγχρονισμένα με το κινητό).
import React, { useEffect, useState } from 'react';
import Card3D from '@/cinema/Card3D';
import { cardOf } from '@/data/modes/campaignContent';
import { cardArt, movieArt } from '@/lib/movieArt';
import { SHUFFLE_MS, FLIP_MS } from '@/lib/cardPick';
import './card-pick.css';

function useNow(active) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!active) return undefined; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, [active]);
  return now;
}

export function CardPickTV({ cg, nameOf = (x) => x }) {
  const pick = cg?.cardPick;
  const rev = cg?.cardReveal;
  const now = useNow(!!(pick || rev));
  const showRev = rev && now - rev.at < FLIP_MS;
  if (!pick && !showRev) return null;
  const options = pick ? pick.options : rev.options;
  const shuffling = pick && now - pick.at < SHUFFLE_MS;
  const pid = pick ? pick.pid : rev.pid;
  const width = options.length > 3 ? 260 : 320;
  return (
    <div className="cpk" role="status" style={movieArt('s23_cardpick_tv') ? { backgroundImage: `linear-gradient(180deg,rgba(10,6,14,.6),rgba(0,0,0,.88)),url("${movieArt('s23_cardpick_tv')}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
      <p className="cpk-title">🎴 {nameOf(pid)} {pick ? (shuffling ? '· ανακάτεμα…' : '· διάλεξε κάρτα από το κινητό σου') : '· η κάρτα σου'}</p>
      <div className={`cpk-row${shuffling ? ' is-shuffle' : ''}`}>
        {options.map((id, i) => {
          const chosen = rev && rev.index === i;
          const c = cardOf(id);
          return (
            <div key={id + i} className={`cpk-slot${chosen ? ' is-chosen' : rev ? ' is-out' : ''}`} style={{ '--i': i }}>
              <span className="cpk-no">{i + 1}</span>
              <Card3D width={width} open={!!chosen} at={chosen ? rev.at : 0} category={c?.category || ''} kicker={chosen ? `🎴 ${nameOf(pid)}` : 'DEAL OF TEMPATIONS'} title={chosen ? c?.title : ''} text={chosen ? c?.text : ''} photo={chosen ? cardArt(id, true) : ''} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CardPickMobile({ cg, me, nameOf = (x) => x, sendAction }) {
  const pick = cg.cardPick;
  const [sent, setSent] = useState(null);
  const now = useNow(!!pick);
  if (!pick) return null;
  if (pick.pid !== me?.id) return <p className="font-semibold">🎴 {nameOf(pick.pid)} διαλέγει κάρτα…</p>;
  const ready = now - pick.at >= SHUFFLE_MS / 2;
  const lock = sent === pick.at;
  return (
    <div className="space-y-2">
      <p className="font-semibold">{ready ? 'Διάλεξε μία κλειστή κάρτα. Θα γυρίσει στην TV.' : 'Ανακάτεμα στην TV…'}</p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(pick.options.length, 3)},1fr)` }}>
        {pick.options.map((id, i) => (
          <button key={id + i} type="button" disabled={!ready || lock} onClick={() => { setSent(pick.at); sendAction('cg_card_pick', { value: i }); }}
            className="flex h-28 flex-col items-center justify-center rounded-2xl font-black disabled:opacity-50"
            style={{ background: 'linear-gradient(160deg,#2b2733,#0d0c10)', boxShadow: 'inset 0 0 0 2px #C99B2E', color: '#F7E3A8' }}>
            <span className="text-3xl">{i + 1}</span><span className="text-[10px] tracking-[0.14em]">DEAL OF TEMPATIONS</span>
          </button>
        ))}
      </div>
      {lock && <p className="text-xs text-white/60">🔒 Η επιλογή σου στάλθηκε στην TV.</p>}
    </div>
  );
}
