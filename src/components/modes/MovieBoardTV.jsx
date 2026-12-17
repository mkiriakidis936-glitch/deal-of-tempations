import React from 'react';
import { selfieById } from '@/lib/selfies';
import { RollingDie, useBoardWalk } from '@/components/modes/MovieMotion';
import { vgSfx } from '@/lib/modeKit'; // 31.0.0 · ήχος βήματος
import Dice3D from '@/components/three/Dice3D';
import { PlayerAvatar, colorOf } from '@/components/modes/MovieGameUI';
import { BOARD_SQUARES, SQUARE_KINDS } from '@/data/modes/movieBoard';
import { turnPid, powerOf } from '@/lib/movieBoardEngine';
import Scene3D from '@/components/three/Scene3D'; // 15.8.0
import { buildDungeonBoard } from '@/components/three/scenes/dungeonBoard';

// Η ΤΑΙΝΙΑ · TV — 3D ζάρι και ταμπλό ηπείρου με τα πιόνια των παικτριών.

export const DICE_MS = 2400;

// Κύβος που κυλάει ~2.4″ και σταματά δείχνοντας «value» (κίνηση με χρονόμετρο· δεν τη σβήνει το flat layer).
export function DiceCube({ value = 1, at = 0, size }) {
  // 13.1.0 · 3D ζάρι· χωρίς 3D (ή σε αδύναμη TV) το γνωστό 2D.
  return <Dice3D value={value} at={at} ms={DICE_MS} size={size || undefined} bleed={false} fallback={<RollingDie value={value} at={at} ms={DICE_MS} size={size} />} />;
}

// Ταμπλό 18 τετραγώνων σε 2 σειρές (φιδάκι), με τα πιόνια στις θέσεις τους. Η παίκτρια που έχει σειρά λάμπει.
export function BoardTrack({ cg, players = [], nameOf, u }) {
  const b = cg.board;
  const walk = useBoardWalk(b?.pos || {}, b?.order || [], b?.roll?.at || 0, { waitMs: DICE_MS }); // 29.5.0 · τετράγωνο-τετράγωνο
  const walkKey = JSON.stringify(walk);
  const firstWalk = React.useRef(true);
  React.useEffect(() => { if (firstWalk.current) { firstWalk.current = false; return; } try { vgSfx.step(); } catch { /* */ } }, [walkKey]); // 31.0.0 · «τικ» σε κάθε τετράγωνο
  if (!b?.on) return null;
  const turn = turnPid(cg);
  const n = BOARD_SQUARES.length;
  const half = Math.ceil(n / 2);
  const rows = [BOARD_SQUARES.slice(0, half).map((s, i) => [s, i]), BOARD_SQUARES.slice(half).map((s, i) => [s, i + half]).reverse()];
  const lastTo = b.roll?.to;
  return (
    <div className="flex h-full flex-col" style={{ gap: u(0.7) }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center" style={{ gap: u(1) }}>
          <div className="font-semibold uppercase tracking-[0.25em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(0.95) }}>🎲 Ταμπλό ηπείρου</div>
          {/* 30.0.0 · μπάρα POWER της ζαριάς, όπως στα video games */}
          {b.roll && Date.now() - b.roll.at < 6000 && (
            <div className="vg-power" style={{ fontSize: u(0.8) }}><span>POWER{b.roll.two ? ' 🎲🎲' : ''}</span><div><i style={{ width: `${(b.roll.value / (b.roll.two ? 12 : 6)) * 100}%` }} /></div><b>{b.roll.value}</b></div>
          )}
          {/* 31.4.0 · ⚡ power-up / 🛡️ ασπίδα στη ζαριά */}
          {b.roll && Date.now() - b.roll.at < 6000 && b.roll.got && <div className="vg-pu-pop" style={{ fontSize: u(1) }}>⚡ {powerOf(b.roll.got)?.icon} {powerOf(b.roll.got)?.label}!</div>}
          {b.roll && Date.now() - b.roll.at < 6000 && b.roll.shielded && <div className="vg-pu-pop" style={{ fontSize: u(1) }}>🛡️ ΑΣΠΙΔΑ!</div>}
        </div>
        {turn && !b.allDone && (
          <div className="flex items-center font-black" style={{ gap: u(0.6), fontSize: u(1.25) }}>
            <PlayerAvatar name={nameOf(turn)} color={colorOf(players, turn)} size={u(2.4)} />
            {b.pending ? `${nameOf(b.pending.pid)} — εκτελεί το τετράγωνο` : `Σειρά: ${nameOf(turn)} — ρίχνει το ζάρι`}
          </div>
        )}
        {b.allDone && <div className="gx-gold font-black" style={{ fontSize: u(1.25) }}>👑 Όλες τερμάτισαν</div>}
      </div>
      {/* 15.8.0 · 3D ταμπλό: δωμάτια με πυρσούς, φιγούρες που περπατούν· η κάμερα ακολουθεί όποια παίζει. Χωρίς 3D: το 2D ταμπλό. */}
      <Scene3D build={buildDungeonBoard} idle fps={40} sized className="min-h-0 flex-1 overflow-hidden rounded-[1.2vw]"
        label={turn ? `Ταμπλό: παίζει η ${nameOf(turn)}` : 'Ταμπλό ηπείρου'}
        data={{
          squares: BOARD_SQUARES.map((s, i) => ({ kind: s.kind, title: b.pu?.[String(i)] ? `${s.title} ⚡${powerOf(b.pu[String(i)])?.icon || ''}` : s.title, icon: SQUARE_KINDS[s.kind]?.icon, color: SQUARE_KINDS[s.kind]?.color })), // 31.4.0 · power-ups
          pos: b.pos, order: b.order, turn: b.allDone ? null : turn, hot: lastTo, night: !!cg.night,
          colors: Object.fromEntries(b.order.map((id) => [id, colorOf(players, id)])),
          names: Object.fromEntries(b.order.map((id) => [id, nameOf(id)])),
          photos: Object.fromEntries(b.order.map((id) => [id, selfieById(id)]).filter(([, v]) => v)), // 17.0.0
        }}
        fallback={(
        <div className="gx-track vg-mat flex h-full min-h-0 flex-1 flex-col" style={{ gap: u(0.8) }}>
          {rows.map((row, r) => (
            <div key={r} className="grid min-h-0 flex-1" style={{ gridTemplateColumns: `repeat(${half}, minmax(0, 1fr))`, gap: u(0.6) }}>
              {row.map(([s, i]) => {
                const k = SQUARE_KINDS[s.kind] || {};
                const here = b.order.filter((id) => (walk[id] ?? b.pos[id] ?? 0) === i);
                const hot = i === lastTo;
                return (
                  <div key={s.id} className={`gx-sq flex flex-col ${hot ? 'is-hot' : ''}`} style={{ '--sq': k.color || '#555', padding: u(0.5) }}>
                    <div className="flex items-center justify-between" style={{ fontSize: u(1.1), opacity: 0.75 }}><b>{i}</b>{b.pu?.[String(i)] && <span className="vg-pu-tag">⚡{powerOf(b.pu[String(i)])?.icon}</span>}</div>
                    <div className="text-center leading-none" style={{ fontSize: u(3.8), marginTop: u(0.4) }} aria-hidden="true">{k.icon}</div>
                    <div className="text-center font-black uppercase" style={{ fontSize: u(1.0), lineHeight: 1.12, marginTop: u(0.5), overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{s.title}</div>
                    <div className="flex flex-1 flex-wrap content-center items-center justify-center" style={{ gap: u(0.2), marginTop: u(0.3) }}>
                      {here.map((id) => (
                        <span key={id} className={id === turn ? 'gx-pawn-turn' : ''}><PlayerAvatar name={nameOf(id)} color={colorOf(players, id)} size={u(here.length > 2 ? 2.9 : here.length > 1 ? 3.6 : 5.2)} /></span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        )} />
    </div>
  );
}
