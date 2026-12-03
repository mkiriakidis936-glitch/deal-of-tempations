import React from 'react';
import { BgVideo } from '@/lib/videoPolicy';
import { isVideoUrl } from '@/lib/mediaKind';
import { continentOf, WANTED_LEVELS } from '@/data/modes/campaignContent';
import { firstArt, wheelPhoto } from '@/lib/movieArt';
import SmartImg from '@/components/shared/SmartImg';
import { DiceCube, DICE_MS } from '@/components/modes/MovieBoardTV';
import { useWheelAngle, OpeningCase, DrawRoulette } from '@/components/modes/MovieMotion';
import Wheel3D from '@/components/three/Wheel3D';
import GiftCrown3D from '@/components/three/GiftCrown3D';
import NameDrum3D from '@/components/three/NameDrum3D'; // 15.2.0 · κύλινδρος κλήρωσης
import { GirlsGamesTV } from '@/components/modes/GirlsGames'; // 15.5.0
import { dondOfferLeft } from '@/lib/movieGamesEngine';
import { squareOf, SQUARE_KINDS, BOARD_TEXT } from '@/data/modes/movieBoard';
import { PlayerAvatar, WantedStars, colorOf } from '@/components/modes/MovieGameUI';
import {
  wheelOf, wheelItem, WHEEL_TV, WHEEL_LABEL, fillAll, CHAIR_TEXT, TOD_TEXT, DOND_TEXT, DOND_BOXES, GUESS_TEXT, BEERPONG,
  MANDATORY_STAGES, WARRANT_TEXT, WANTED_TEXT, MOST_WANTED_TEXT, ARREST_WHEEL_TEXT,
} from '@/data/modes/movieGames';

// Η ΤΑΙΝΙΑ · TV σαν τηλεοπτικό show: Τροχοί που γυρίζουν, Deal or No Deal, Καρέκλα, ανακοινώσεις-διαταγές.
// Η TV δείχνει μόνο δημόσια στοιχεία (τα κλειστά κουτιά & το αντικείμενο του «Μάντεψε» δεν φτάνουν εδώ).

const u = (n) => `min(${n}vw, ${n * 1.75}vh)`;
const SPIN_MS = 4500;
const DRAW_MS = 3800;
// 11.0.0 · Χρώματα game show (μόνο εμφάνιση)
const SEG_COLORS = ['#FF2FB3', '#15121a', '#E8C26B', '#7a1f3d', '#F7E3A8', '#2a2430', '#b08c3e', '#C4007F', '#1fa66b']; // 15.14.0 · παλέτα Grand Lounge

function Art({ src }) {
  if (!src) return null;
  return isVideoUrl(src)
    ? <BgVideo src={src} className="absolute inset-0 h-full w-full object-cover opacity-20" />
    : <img key={src} src={src} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="absolute inset-0 h-full w-full object-cover opacity-20" />;
}

function Stage({ art, kicker, title, text, children, tone = '#FF3B5C', player, color, compact = false }) {
  // 15.15.0 · compact: οθόνες με μεγάλο γραφικό (Τροχός) — μικρότερος τίτλος/avatar ώστε ο υπότιτλος να μη χάνεται κάτω από τον τροχό στα 720p
  return (
    <div className="mvg-tv show-stage relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden text-center text-white" style={{ padding: `${u(5.5)} ${u(4)} ${u(3)}` }}>
      <Art src={art} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(70% 60% at 50% 35%, ${tone}40, transparent 70%)` }} />
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between" style={{ padding: `${u(1.3)} ${u(2.2)}` }}>
        <div className="text-left">
          <div className="show-title" style={{ fontSize: u(1.4) }}>Deal of Temptation</div>
          <div className="show-kicker" style={{ fontSize: u(0.7) }}>Η Ταινία · Live</div>
        </div>
        <span className="show-lower" style={{ fontSize: u(1.05) }}><span className="flex items-center" style={{ gap: u(0.4) }}><span className="gx-live-dot" />ON AIR</span></span>
      </div>
      <div className="relative flex w-full max-w-[1600px] flex-col items-center" style={{ gap: u(1.1) }}>
        {player && <div className="mv-rise"><PlayerAvatar name={player} color={color} size={u(compact ? 5 : 7.5)} /></div>}
        {kicker && <div className="mv-rise show-kicker" style={{ fontSize: u(1.15) }}>{kicker}</div>}
        {title && <div className="mv-rise show-sign show-bulbs" style={{ '--bulb': u(0.75), padding: `${u(0.8)} ${u(2.6)}` }}><div className="show-title" style={{ fontSize: u(compact ? 2.4 : 3.2) }}>{title}</div></div>}
        {text && <div className="mv-rise relative z-[2] max-w-[85%] text-white/85" style={{ fontSize: u(compact ? 1.4 : 1.6), animationDelay: '.2s' }}>{text}</div>}
        {children}
      </div>
    </div>
  );
}

// 13.1.0 · 3D Τροχός (ίδια γωνία & χρόνος)· χωρίς 3D το 2D από κάτω.
const wheelTarget = (wheel, w) => 360 * 6 - (Math.max(0, wheel.index) + 0.5) * (360 / w.items.length);
function SpinningWheel({ wheel, w }) {
  return (
    <Wheel3D items={w.items} colors={SEG_COLORS} target={wheelTarget(wheel, w)} at={wheel.at} ms={SPIN_MS} id={w.id} color={w.color} index={wheel.index}
      size="min(26vw, 38vh)" fallback={<SpinningWheel2D wheel={wheel} w={w} />} />
  );
}

// Ο Τροχός: κομμάτια ίσου μεγέθους, δείκτης πάνω· γυρίζει ~4.5″ και σταματά στο κληρωμένο κομμάτι.
function SpinningWheel2D({ wheel, w }) {
  const n = w.items.length;
  const seg = 360 / n;
  const target = wheelTarget(wheel, w);
  const { angle: rot } = useWheelAngle(wheel.at, SPIN_MS, target);
  const R = 200;
  const pt = (deg, r = R) => [R + r * Math.sin((deg * Math.PI) / 180), R - r * Math.cos((deg * Math.PI) / 180)];
  return (
    <div className="mvg-float relative" style={{ width: 'min(26vw, 40vh)', height: 'min(26vw, 40vh)', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.8))' }}>
      <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2" style={{ width: 0, height: 0, borderLeft: `${u(1.4)} solid transparent`, borderRight: `${u(1.4)} solid transparent`, borderTop: `${u(2.6)} solid #F7E3A8`, filter: 'drop-shadow(0 0 8px rgba(247,227,168,.8))' }} />
      <svg viewBox="0 0 400 400" className="h-full w-full" style={{ transform: `rotate(${rot}deg)` }}>
        <defs>
          <radialGradient id="mvw-hub" cx="35%" cy="30%" r="80%"><stop offset="0%" stopColor="#FFF1C7" /><stop offset="55%" stopColor="#E8C26B" /><stop offset="100%" stopColor="#8A6420" /></radialGradient>
        </defs>
        <circle cx={R} cy={R} r={R} fill="#000" />
        {w.items.map((it, i) => {
          const a0 = i * seg; const a1 = (i + 1) * seg;
          const [x0, y0] = pt(a0); const [x1, y1] = pt(a1);
          const mid = a0 + seg / 2; const [tx, ty] = pt(mid, R * 0.6);
          const label = it.title.length > 22 ? `${it.title.slice(0, 21)}…` : it.title;
          return (
            <g key={it.id}>
              <path d={`M${R},${R} L${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} Z`} fill={SEG_COLORS[i % SEG_COLORS.length]} stroke="#000" strokeWidth="2" />
              <text x={tx} y={ty} fill="#fff" fontSize="13" fontWeight="800" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${mid - 90} ${tx} ${ty})`}>{label}</text>
            </g>
          );
        })}
        <circle cx={R} cy={R} r={R - 4} fill="none" stroke="#E8C26B" strokeWidth="8" />
        <circle cx={R} cy={R} r={R - 9} fill="none" stroke="#8A6420" strokeWidth="2" />
        {Array.from({ length: 24 }, (_, k) => { const [lx, ly] = pt(k * 15, R - 4); return <circle key={k} cx={lx} cy={ly} r="4.2" fill={k % 2 ? '#FFF1C7' : '#FF6B85'} />; })}
        <circle cx={R} cy={R} r="40" fill="url(#mvw-hub)" stroke="#0B0B0F" strokeWidth="3" />
        <circle cx={R} cy={R} r="30" fill="#0B0B0F" stroke={w.color} strokeWidth="5" />
        <text x={R} y={R} fill={w.color} fontSize="26" fontWeight="900" textAnchor="middle" dominantBaseline="middle">{w.id}</text>
      </svg>
    </div>
  );
}

// Χρονόμετρο-δαχτυλίδι: χρυσό που αδειάζει, κόκκινο στα τελευταία 5″.
function TimerRing({ left, total }) {
  const T = Math.max(1, total || left);
  const frac = Math.max(0, Math.min(1, left / T));
  const r = 54; const c = 2 * Math.PI * r;
  const hot = left <= 5;
  return (
    <div className="relative" style={{ width: u(12), height: u(12) }}>
      <svg viewBox="0 0 120 120" className="h-full w-full" style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="rgba(0,0,0,.55)" stroke="rgba(255,255,255,.10)" strokeWidth="9" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={hot ? '#FF453A' : '#E8C26B'} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: 'stroke-dashoffset 1s linear', filter: `drop-shadow(0 0 8px ${hot ? 'rgba(255,69,58,.8)' : 'rgba(232,194,107,.8)'})` }} />
      </svg>
      <div className={`absolute inset-0 flex items-center justify-center font-black tabular-nums ${hot ? 'text-[#FF6961]' : 'gx-gold'}`} style={{ fontSize: u(4.4) }}>{left}</div>
    </div>
  );
}

const lastContinent = (cg, act) => {
  const idx = Object.keys(cg.conquered || {}).map(Number).sort((a, b) => b - a)[0];
  return continentOf((cg.conquered || {})[idx]?.continent || act.continent).name;
};

// Επιστρέφει την οθόνη του show που πρέπει να φαίνεται τώρα, ή null (τότε η TV δείχνει την κανονική σκηνή).
export function showScreen({ cg, act, nameOf, artFor, statsOf, now = Date.now(), players = [] }) {
  const art = (id) => artFor(id, act.continent);
  const col = (pid) => colorOf(players, pid);
  const continent = lastContinent(cg, act);
  const alt = Math.floor(now / 6000) % 2 === 1;

  // 0. Ζαριά στο ταμπλό: 3D ζάρι ~2.4″, μετά το τετράγωνο όπου έπεσε (σύνολο ~6″).
  const rl = cg.board?.on ? cg.board.roll : null;
  // Αν μετά τη ζαριά ξεκίνησε ήδη Τροχός/δοκιμασία/κάρτα, η σκηνή του ζαριού δίνει τη θέση της.
  const newerScene = rl && ((cg.wheel && !cg.wheel.done && cg.wheel.at > rl.at) || (cg.trial && !cg.trial.done && cg.trial.at > rl.at) || (cg.card && cg.card.at > rl.at) || (cg.game && ((cg.tod?.at || 0) > rl.at)));
  if (rl && !newerScene && now - rl.at < DICE_MS + 3600) {
    const name = nameOf(rl.pid);
    const landed = now - rl.at >= DICE_MS;
    const sq = squareOf(rl.to);
    const k = SQUARE_KINDS[sq.kind] || {};
    return (
      <Stage art={art('wheel')} kicker={landed ? `${k.icon || '🎲'} ΤΕΤΡΑΓΩΝΟ ${rl.to} · ${k.label || ''}` : '🎲 ΖΑΡΙ'} tone={landed ? (k.color || '#E8C26B') : '#E8C26B'}
        title={landed ? fillAll(sq.title, { name }) : BOARD_TEXT.tvTurn(name)} text={landed ? fillAll(sq.tv, { name }) : ''} player={name} color={col(rl.pid)}>
        <div className="flex items-center justify-center" style={{ gap: u(3) }}>
          <DiceCube value={rl.value} at={rl.at} />
          {landed && <div className="mv-rise gx-gold font-black tabular-nums" style={{ fontSize: u(7) }}>{rl.value}</div>}
        </div>
      </Stage>
    );
  }

  // 0β. Κλήρωση «ποια μπαίνει στη σκηνή»: ρουλέτα με τις παίκτριες (~3.8″), μετά το όνομα· σύνολο ~8″.
  const dr = cg.drawn;
  const afterDraw = dr && ((cg.wheel && !cg.wheel.done && cg.wheel.at > dr.at) || (cg.trial && !cg.trial.done && cg.trial.at > dr.at) || (cg.card && cg.card.at > dr.at) || (rl && rl.at > dr.at) || (cg.game && ((cg.tod?.at || cg.dond?.at || 0) > dr.at)));
  if (dr?.pid && !afterDraw && now - dr.at < DRAW_MS + 4200) {
    const name = nameOf(dr.pid);
    const landed = now - dr.at >= DRAW_MS;
    const nail = statsOf?.(cg, dr.pid)?.nail;
    return (
      <Stage art={art('mandatory')} kicker="🎰 ΚΛΗΡΩΣΗ" tone="#E8C26B" title={landed ? name : 'ΠΟΙΑ ΜΠΑΙΝΕΙ ΣΤΗ ΣΚΗΝΗ;'} text={landed ? (nail ? `💅 ${nail}` : 'Μπαίνει στη σκηνή!') : ''}>
        <NameDrum3D players={players} winner={dr.pid} at={dr.at} ms={DRAW_MS} colorOf={col} height={u(17)} fallback={<DrawRoulette players={players} winner={dr.pid} at={dr.at} ms={DRAW_MS} colorOf={col} u={u} />} />
      </Stage>
    );
  }

  // 1. Τροχός Ποινής
  const wl = cg.wheel;
  if (wl && (!wl.done || (wl.reason === 'mandatory' && now - (wl.doneAt || 0) < 10000))) {
    const w = wheelOf(wl.id);
    const item = wheelItem(wl.id, wl.itemId);
    const name = nameOf(wl.pid);
    const mand = wl.reason === 'mandatory';
    if (wl.done) {
      const t = MANDATORY_STAGES.done.tv;
      return <Stage art={art('mandatory')} kicker="ΔΙΑΤΑΓΗ" title={fillAll(t.title, { name, continent })} text={fillAll(t.text, { name, continent })} tone="#45D98A" player={name} color={col(wl.pid)} />;
    }
    const spinning = now - wl.at < SPIN_MS;
    const arrest = cg.announce?.kind === 'arrestwheel' && Math.abs((cg.announce.at || 0) - wl.at) < 3000 ? ARREST_WHEEL_TEXT.tv(`${wl.id}ος`) : null;
    const head = spinning
      ? (mand ? MANDATORY_STAGES.spin.tv(WHEEL_LABEL[wl.id]) : arrest || WHEEL_TV.spin(w, name))
      : item ? (mand ? MANDATORY_STAGES.spin.tvResult(item.title) : WHEEL_TV.result(item, name)) : { title: 'PASS', text: 'Καμία ποινή εντός των ορίων της — ο γύρος συνεχίζεται.' };
    const left = wl.until ? Math.max(0, Math.ceil((wl.until - now) / 1000)) : null;
    return (
      <Stage compact art={art('wheel')} kicker={WHEEL_LABEL[wl.id]} title={fillAll(head.title, { name, continent })} text={fillAll(head.text, { name, continent })} player={spinning ? name : undefined} color={col(wl.pid)}>
        {/* 15.2.0 · τροχός + 3D ποινή + διαταγή χωράνε πάντα στο πλάτος της TV (πριν ο τροχός κοβόταν αριστερά) */}
        <div className="flex w-full items-center justify-center" style={{ gap: u(1.6) }}>
          <div className="shrink-0"><SpinningWheel wheel={wl} w={w} /></div>
          {/* 16.1.0 · η πραγματική φωτογραφία της ποινής (κοπέλες με χειροπέδες/σχοινί/σαγιονάρες), ολόκληρη */}
          {!spinning && item && wheelPhoto(item.id, true) && (
            <SmartImg src={wheelPhoto(item.id, true)} hint={`wheel_${item.id}`} whole className="mv-rise shrink-0 rounded-3xl" style={{ width: u(30), aspectRatio: '4/3', boxShadow: '0 0 0 2px rgba(232,194,107,.6), 0 24px 60px rgba(0,0,0,.6)' }} />
          )}
          {!spinning && item && (
            <div className="mv-rise mvg-glass mvg-sheen min-w-0 max-w-[34vw] text-left" style={{ padding: u(1.6), background: 'linear-gradient(160deg,rgba(255,59,92,.35),rgba(0,0,0,.6))' }}>
              <div className="font-semibold uppercase tracking-[0.3em] text-[#FF6B85]" style={{ fontSize: u(1) }}>ΔΙΑΤΑΓΗ · {name}</div>
              <div className="font-black" style={{ fontSize: u(2.2) }}>{item.title}</div>
              <div className="text-white/85" style={{ fontSize: u(1.35) }}>{fillAll(item.tv, { name })}</div>
              {left !== null && <div className="gx-gold font-black tabular-nums" style={{ fontSize: u(5) }}>{left}″</div>}
              <div className="text-white/60" style={{ fontSize: u(1) }}>{wl.confirmed ? '📱 Επιβεβαιώθηκε' : '📱 Αναμονή επιβεβαίωσης στο κινητό'}</div>
            </div>
          )}
        </div>
      </Stage>
    );
  }

  // 2. Ανακοινώσεις-διαταγές (ένταλμα, Wanted Level, Καταζητούμενη)
  const an = cg.announce;
  if (an && now - an.at < 12000 && an.kind !== 'arrestwheel') {
    const name = nameOf(an.pid);
    const level = an.level ?? statsOf(cg, an.pid).wanted;
    const t = an.kind === 'warrant' ? (alt ? WARRANT_TEXT.tvActive : WARRANT_TEXT.tv)
      : an.kind === 'wanted' ? (level >= 3 ? WANTED_TEXT.tvEscalate : WANTED_TEXT.tv)
        : (alt ? MOST_WANTED_TEXT.tvOrder : MOST_WANTED_TEXT.tv);
    return (
      <Stage art={firstArt('wanted_poster_bg') || art('warrant')} kicker={an.kind === 'mostwanted' ? '🎯 ΚΑΤΑΖΗΤΟΥΜΕΝΗ' : an.kind === 'wanted' ? '⭐ WANTED LEVEL' : '🚨 ΕΝΤΑΛΜΑ'} title={fillAll(t.title, { name, continent, level })} text={fillAll(t.text, { name, continent, level })} player={name} color="#FF453A">
        <WantedStars n={level} size={u(3.4)} />
        <div className="text-white/70" style={{ fontSize: u(1.2) }}>{WANTED_LEVELS[level]?.label}</div>
      </Stage>
    );
  }

  // 3. Υποχρεωτική κλήρωση μετά την ήπειρο
  const m = cg.mandatory;
  if (m?.pending) {
    const name = m.pid ? nameOf(m.pid) : '';
    const t = m.pid ? (alt ? MANDATORY_STAGES.drawn.tv2 : MANDATORY_STAGES.drawn.tv) : (alt ? MANDATORY_STAGES.closing.tv2 : MANDATORY_STAGES.closing.tv);
    return (
      <Stage art={art('mandatory')} kicker="⚠️ ΥΠΟΧΡΕΩΤΙΚΟ ΓΕΓΟΝΟΣ" title={fillAll(t.title, { name, continent })} text={fillAll(t.text, { name, continent })}>
        {m.pid && m.drawnAt && now - m.drawnAt < DRAW_MS
          ? <NameDrum3D players={players} winner={m.pid} at={m.drawnAt} ms={DRAW_MS} colorOf={col} height={u(17)} fallback={<DrawRoulette players={players} winner={m.pid} at={m.drawnAt} ms={DRAW_MS} colorOf={col} u={u} />} />
          : m.pid ? <div className="mv-rise flex items-center" style={{ gap: u(1.6) }}><PlayerAvatar name={name} color={col(m.pid)} size={u(8)} /><span className="gx-gold font-black" style={{ fontSize: u(6) }}>{name}</span></div> : <div className="mv-pulse font-black" style={{ fontSize: u(5) }}>🎲</div>}
      </Stage>
    );
  }

  // 4. Τα 4 παιχνίδια — όταν τελειώσει ένα παιχνίδι, η TV γυρίζει μόνη της στη σκηνή μετά από 20″.
  const OVER = 20000;
  const gameOver = (cg.game === 'tod' && cg.tod?.result && now - (cg.tod.resultAt || 0) > OVER)
    || (cg.game === 'beerpong' && cg.bp?.winner && now - (cg.bp.lastAt || 0) > OVER)
    || (cg.game === 'guess' && cg.guess?.result && now - (cg.guess.resultAt || 0) > OVER)
    || (cg.game === 'dond' && ['won', 'lost'].includes(cg.dond?.status) && now - (cg.dond.awardedAt || 0) > OVER);
  if (gameOver) { /* συνεχίζει στην Καρέκλα ή στην κανονική σκηνή */ } else if (cg.game === 'tod' && cg.tod) {
    const td = cg.tod; const name = nameOf(td.pid);
    const t = td.result === 'wrong' ? TOD_TEXT.tvWrong : td.result === 'refuse' ? TOD_TEXT.tvRefuse : td.choice === 'truth' ? TOD_TEXT.tvTruth : td.choice === 'dare' ? TOD_TEXT.tvDare : TOD_TEXT.tvChoose;
    const chair = cg.chair?.active && cg.chair.pid === td.pid;
    return (
      <Stage art={art(chair ? 'chair' : 'tod')} kicker={chair ? fillAll(CHAIR_TEXT.tvLocked.title, { name }) : '🎭 1ο ΠΑΙΧΝΙΔΙ'} title={fillAll(t.title, { name })} text={fillAll(t.text, { name })} player={name} color={col(td.pid)}>
        {!td.choice && (
          <div className="flex" style={{ gap: u(2.4), fontSize: u(2.8) }}>
            <span className="gx-glass font-black" style={{ padding: `${u(1)} ${u(2.4)}`, borderRadius: u(2), border: '2px solid rgba(247,227,168,.6)', boxShadow: '0 0 40px rgba(247,227,168,.3)', color: '#9BE3FF' }}>ΑΛΗΘΕΙΑ</span>
            <span className="gx-glass font-black" style={{ padding: `${u(1)} ${u(2.4)}`, borderRadius: u(2), border: '2px solid rgba(255,69,58,.6)', boxShadow: '0 0 40px rgba(255,69,58,.3)', color: '#FF8A80' }}>ΘΑΡΡΟΣ</span>
          </div>
        )}
        {td.cardTitle && (
          <div className="mv-rise gx-glass max-w-[80%]" style={{ padding: u(1.8), border: '1px solid rgba(232,194,107,.5)', boxShadow: '0 0 60px rgba(232,194,107,.2)' }}>
            <div className="font-semibold uppercase tracking-[0.3em] text-[#E8C26B]" style={{ fontSize: u(1) }}>ΔΙΑΤΑΓΗ · {td.cardTitle}</div>
            <div className="font-bold" style={{ fontSize: u(2) }}>{td.cardText}</div>
          </div>
        )}
        {td.result === 'ok' && <div className="font-black text-[#45D98A]" style={{ fontSize: u(2.5) }}>✅ ΕΚΤΕΛΕΣΤΗΚΕ</div>}
      </Stage>
    );
  }
  if (!gameOver && cg.game === 'beerpong' && cg.bp) {
    const bp = cg.bp;
    const Rack = ({ left, team, names, ids = [] }) => (
      <div className="flex flex-col items-center" style={{ gap: u(0.8) }}>
        <div className="font-bold" style={{ fontSize: u(1.6) }}>Ομάδα {team}</div>
        <div className="flex" style={{ gap: u(0.4) }}>{ids.map((id) => <PlayerAvatar key={id} name={nameOf(id)} color={col(id)} size={u(2.8)} />)}</div>
        <div className="text-white/60" style={{ fontSize: u(1.1) }}>{names}</div>
        <div className="flex flex-col items-center" style={{ gap: u(0.4) }}>
          {[4, 3, 2, 1].map((row, r) => (
            <div key={row} className="flex" style={{ gap: u(0.4) }}>
              {Array.from({ length: row }).map((_, i) => {
                const idx = [0, 4, 7, 9][r] + i;
                return <span key={i} className="inline-block rounded-full" style={{ width: u(3.2), height: u(3.2), background: idx < left ? 'radial-gradient(circle at 50% 38%, #FFD1D8 0 18%, #FF3B5C 22%, #A3122C 78%)' : 'rgba(255,255,255,.06)', border: idx < left ? '2px solid #FF8A9C' : '2px dashed rgba(255,255,255,.12)', boxShadow: idx < left ? '0 0 16px rgba(255,59,92,.6), inset 0 -4px 6px rgba(0,0,0,.35)' : 'none' }} />;
              })}
            </div>
          ))}
        </div>
        <div className="gx-gold font-black tabular-nums" style={{ fontSize: u(4) }}>{left}</div>
      </div>
    );
    return (
      <Stage art={art('beerpong')} kicker="🍺 2ο ΠΑΙΧΝΙΔΙ" title={bp.winner ? `ΝΙΚΗ ΓΙΑ ΤΗΝ ΟΜΑΔΑ ${bp.winner === 'a' ? 'Α' : 'Β'}` : BEERPONG.text.title} text={bp.winner ? 'ΔΙΑΤΑΓΗ: Η χαμένη ομάδα περνάει από τον Τροχό Ποινής.' : BEERPONG.text.text}>
        <div className="flex items-start justify-center" style={{ gap: u(8) }}>
          <Rack left={bp.cupsA} team="Α" names={bp.a.map(nameOf).join(' · ')} ids={bp.a} />
          <Rack left={bp.cupsB} team="Β" names={bp.b.map(nameOf).join(' · ')} ids={bp.b} />
        </div>
      </Stage>
    );
  }
  if (!gameOver && cg.game === 'guess' && cg.guess) {
    const g = cg.guess; const name = nameOf(g.pid);
    const left = g.until ? Math.max(0, Math.ceil((g.until - now) / 1000)) : 0;
    return (
      <Stage art={art('guess')} kicker="🙈 3ο ΠΑΙΧΝΙΔΙ" title={fillAll(GUESS_TEXT.tv.title, { name })} text={fillAll(GUESS_TEXT.tv.text, { name })} player={name} color={col(g.pid)}>
        {!g.result && left > 0 && <TimerRing left={left} total={g.secs || Math.max(left, Math.ceil(((g.until || now) - (g.at || now)) / 1000)) || left} />}
        {!g.result && left === 0 && <div className="mv-pulse font-black text-[#FF453A]" style={{ fontSize: u(4) }}>⏰ ΤΕΛΟΣ ΧΡΟΝΟΥ — ΑΠΑΝΤΗΣΕ ΤΩΡΑ</div>}
        {g.result && <div className="font-black" style={{ fontSize: u(3), color: g.result === 'ok' ? '#45D98A' : '#FF453A' }}>{g.result === 'ok' ? '✅ ΤΟ ΒΡΗΚΕ' : '❌ ΑΠΟΤΥΧΙΑ — ΤΡΟΧΟΣ ΠΟΙΝΗΣ'}</div>}
      </Stage>
    );
  }
  if (cg.game === 'gg' && cg.gg) return <GirlsGamesTV gg={cg.gg} players={players} now={now} u={u} />; // 15.5.0
  if (!gameOver && cg.game === 'dond' && cg.dond) return <DondTV d={cg.dond} nameOf={nameOf} art={art('dond')} now={now} col={col} />;

  // 5. Καρέκλα Ανάκρισης
  const ch = cg.chair;
  if (ch?.active || (ch?.outAt && now - ch.outAt < 8000)) {
    const name = nameOf(ch.pid);
    const t = !ch.active ? CHAIR_TEXT.tvExit : now - ch.at < 10000 ? CHAIR_TEXT.tvEnter : CHAIR_TEXT.tvLocked;
    return <Stage art={art('chair')} kicker="🪑 ΚΑΡΕΚΛΑ ΑΝΑΚΡΙΣΗΣ" title={fillAll(t.title, { name })} text={fillAll(t.text, { name })} player={name} color={col(ch.pid)} />;
  }
  return null;
}

// 15.1.0 · 💼 Deal or No Deal στην TV (PDF Version 15): 3D αμφιθέατρο κουτιών, 3D πλευρικοί πίνακες που σβήνουν
// με λάμψη, αιωρούμενη κάρτα προσφοράς Banker με αντίστροφη μέτρηση, DEAL / NO DEAL που σφραγίζει, ιστορικό
// επιλογών και απονομή «ΕΛΕΥΘΕΡΙΑ ΚΟΠΕΛΑΣ + ΔΩΡΟ». Μόνο τρία σύντομα βίντεο: είσοδος, τελικά κουτιά, απονομή.
const DOND_HIST_TEXT = {
  start: () => '💼 Ξεκίνησε το Deal or No Deal',
  pick: (h) => `🎯 Διάλεξε το κουτί ${h.no}`,
  open: (h) => `📦 Κουτί ${h.no}: ${h.label}`,
  offer: (h) => `☎️ Banker: ${h.text}`,
  deal: (h) => `🤝 DEAL: ${h.text}`,
  nodeal: () => '✋ NO DEAL',
  reveal: (h) => `🎁 Το κουτί της (${h.no}): ${h.label}`,
  award: (h) => (h.win ? '🕊️ ΕΛΕΥΘΕΡΙΑ + ΔΩΡΟ' : 'Χωρίς ελευθερία'),
};
const DOND_CSS = `
.dnd-case { position: relative; display: flex; align-items: center; justify-content: center; border-radius: 1vw; overflow: hidden;
  background: linear-gradient(180deg,#2b2733 0%,#121016 55%,#08070a 100%); border: 2px solid #C99B2E;
  box-shadow: inset 0 2px 0 rgba(255,255,255,.12), inset 0 -6px 14px rgba(0,0,0,.6), 0 10px 24px rgba(0,0,0,.55); }
.dnd-case::before { content: ''; position: absolute; inset: 12% 6% auto; height: 2px; background: linear-gradient(90deg,transparent,#E8C26B,transparent); opacity: .55; }
.dnd-case__handle { position: absolute; top: 4%; left: 50%; width: 26%; height: 9%; translate: -50% 0; border: 2px solid #C99B2E; border-bottom: 0; border-radius: 8px 8px 0 0; }
.dnd-case__no { font-weight: 900; color: #F7E3A8; text-shadow: 0 2px 0 #6b4d14, 0 0 18px rgba(232,194,107,.45); font-variant-numeric: tabular-nums; }
.dnd-case__mine { position: absolute; bottom: 6%; left: 0; right: 0; text-align: center; font-weight: 900; letter-spacing: .18em; color: #000; }
.dnd-case.is-mine { background: linear-gradient(180deg,#FFF1C4,#E8C26B 45%,#A87A22); border-color: #FFF1C4; box-shadow: 0 0 0 3px rgba(255,241,196,.5), 0 0 40px rgba(232,194,107,.75); }
.dnd-case.is-mine .dnd-case__no { color: #1a1206; text-shadow: none; }
.dnd-case.is-mine .dnd-case__handle { border-color: #6b4d14; }
.dnd-case.is-open { border-style: dashed; background: rgba(10,9,13,.82); box-shadow: none; }
.dnd-case.is-open::before { display: none; }
.dnd-case__label { padding: 0 6%; text-align: center; font-weight: 900; line-height: 1.12; }
.dnd-case.is-trap .dnd-case__label { color: #FF6B7F; } .dnd-case.is-trap { border-color: rgba(255,107,127,.6); }
.dnd-case.is-big .dnd-case__label { color: #5CF08F; } .dnd-case.is-big { border-color: rgba(92,240,143,.6); }
.dnd-case.is-mid .dnd-case__label { color: #F7E3A8; }
.dnd-case.is-opening { animation: dnd-pop .9s ease-out; }
@keyframes dnd-pop { 0% { transform: scale(1.12); box-shadow: 0 0 60px #E8C26B } 100% { transform: scale(1) } }
.dnd-side { perspective: 900px; }
.dnd-plates { display: flex; flex-direction: column; transform-style: preserve-3d; animation: dnd-float 6s ease-in-out infinite; }
.dnd-side--l .dnd-plates { transform: rotateY(18deg); }
.dnd-side--r .dnd-plates { transform: rotateY(-18deg); animation-delay: -3s; }
@keyframes dnd-float { 0%,100% { translate: 0 0 } 50% { translate: 0 -0.6vh } }
.dnd-plate { position: relative; border-radius: 12px; font-weight: 900; box-shadow: inset 0 1px 0 rgba(255,255,255,.25), 0 8px 22px -8px rgba(0,0,0,.8); transform: translateZ(0); transition: opacity .6s, filter .6s; }
.dnd-plate.is-out { opacity: .22; filter: grayscale(1); text-decoration: line-through; }
.dnd-plate.is-pop { animation: dnd-pop 1.1s ease-out; }
@keyframes dnd-pop { 0% { box-shadow: 0 0 0 0 rgba(255,255,255,.95); transform: scale(1.12) } 40% { box-shadow: 0 0 40px 12px rgba(255,255,255,.75) } 100% { box-shadow: none; transform: scale(1) } }
.dnd-offer { transform-style: preserve-3d; animation: dnd-offer-in .8s cubic-bezier(.2,.9,.3,1.2) both, dnd-offer-hover 4s ease-in-out .8s infinite; }
@keyframes dnd-offer-in { from { opacity: 0; transform: perspective(900px) rotateX(55deg) translateY(6vh) scale(.7) } to { opacity: 1; transform: perspective(900px) rotateX(8deg) } }
@keyframes dnd-offer-hover { 0%,100% { transform: perspective(900px) rotateX(8deg) rotateY(-4deg) } 50% { transform: perspective(900px) rotateX(4deg) rotateY(4deg) translateY(-0.8vh) } }
.dnd-btn { border-radius: 22px; font-weight: 900; letter-spacing: .04em; box-shadow: inset 0 2px 0 rgba(255,255,255,.35), 0 14px 30px -10px rgba(0,0,0,.8); transform: perspective(600px) rotateX(14deg); }
.dnd-btn--deal { background: linear-gradient(180deg,#5CF08F,#1FA855); color: #04210f; }
.dnd-btn--nodeal { background: linear-gradient(180deg,#FF6B7F,#C8102E); color: #fff; }
.dnd-btn.is-dim { opacity: .25; filter: grayscale(.8); }
.dnd-stamp { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.dnd-stamp > span { border: .35em solid currentColor; border-radius: 18px; padding: .1em .5em; font-weight: 900; letter-spacing: .08em; background: rgba(0,0,0,.35);
  animation: dnd-stamp .55s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes dnd-stamp { from { opacity: 0; transform: scale(2.6) rotate(-14deg) } to { opacity: 1; transform: scale(1) rotate(-8deg) } }
.dnd-hist { display: flex; gap: 1.2em; white-space: nowrap; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
.dnd-hist > span { flex: none; opacity: .85 } .dnd-hist > span:last-child { opacity: 1; color: #F7E3A8 }
.dnd-free { position: relative; display: inline-flex; align-items: center; gap: .4em; }
.dnd-cuff { display: inline-block; animation: dnd-break-l 1.4s cubic-bezier(.3,.6,.4,1) .4s both; }
.dnd-cuff--r { animation-name: dnd-break-r; }
@keyframes dnd-break-l { 0% { transform: none; opacity: 1 } 30% { transform: rotate(-12deg) } 100% { transform: translate(-6vw, 4vh) rotate(-80deg); opacity: 0 } }
@keyframes dnd-break-r { 0% { transform: none; opacity: 1 } 30% { transform: rotate(12deg) } 100% { transform: translate(6vw, 4vh) rotate(80deg); opacity: 0 } }
@media (prefers-reduced-motion: reduce) { .dnd-plates, .dnd-offer, .dnd-plate.is-pop, .dnd-stamp > span, .dnd-cuff { animation: none !important } }
`;

function DondTV({ d, nameOf, art, now, col = () => '#E8C26B' }) {
  const name = nameOf(d.pid);
  const prize = nameOf(d.prizePid);
  const openedValues = new Set(d.boxes.filter((b) => b.open).map((b) => b.value));
  const recent = d.lastOpened && now - d.lastOpened.at < 6000 ? d.boxes.find((b) => b.no === d.lastOpened.no) : null;
  let t = d.status === 'pick' ? DOND_TEXT.tvPick : DOND_TEXT.tvStart;
  if (recent) t = recent.wheel ? DOND_TEXT.tvTrap(`${recent.wheel}ος`, name) : DOND_TEXT.tvOpened(recent.no);
  if (d.status === 'offer') t = d.round >= 3 ? { title: DOND_TEXT.tvFinalOffer.title, text: `${DOND_TEXT.tvOffer(d.offer).text} ${DOND_TEXT.tvFinalOffer.text}` } : DOND_TEXT.tvOffer(d.offer);
  if (d.decision === 'nodeal' && d.decidedAt && now - d.decidedAt < 6000 && !recent) t = DOND_TEXT.tvNoDeal;
  if (d.status === 'deal') t = DOND_TEXT.tvDeal;
  if (d.status === 'revealed') t = { title: `ΤΟ ΚΟΥΤΙ ΤΗΣ: ${d.result?.text || ''}`, text: DOND_TEXT.tvFinalOffer.text };
  if (d.status === 'won') t = DOND_TEXT.tvWin;
  if (d.status === 'lost') t = DOND_TEXT.tvEnd;
  const board = [...DOND_BOXES].sort((a, b) => a.value - b.value);
  const half = Math.ceil(board.length / 2);
  const mineBox = d.boxes.find((b) => b.no === d.myBox);
  // Το κουτί που ανοίγει τώρα: το τελευταίο που άνοιξε, ή στο τέλος το δικό της.
  const opening = recent ? { ...recent, at: d.lastOpened.at }
    : d.status === 'revealed' && mineBox && now - (d.revealedAt || 0) < 9000 ? { ...mineBox, at: d.revealedAt || now } : null;
  const popValue = recent && now - d.lastOpened.at < 4500 ? recent.value : null;
  // Τρία σύντομα βίντεο μόνο: είσοδος (πρώτα 15″), τελικά κουτιά, απονομή.
  const video = d.status === 'won' ? firstArt('vid_dond_award')
    : ['final', 'revealed'].includes(d.status) ? firstArt('vid_dond_final')
      : d.status === 'pick' && now - (d.at || 0) < 15000 ? firstArt('vid_dond_intro') : '';
  const left = dondOfferLeft(d, now);
  const decided = d.decision && d.decidedAt && now - d.decidedAt < 5000 ? d.decision : d.status === 'deal' ? 'deal' : null;
  const hist = (Array.isArray(d.history) ? d.history : []).slice(-7).map((h) => DOND_HIST_TEXT[h.t]?.(h)).filter(Boolean);
  const Plate = ({ b }) => {
    const out = openedValues.has(b.value);
    return (
      <div className={`dnd-plate truncate ${out ? 'is-out' : ''} ${popValue === b.value ? 'is-pop' : ''} ${b.kind === 'big' ? 'bg-[#E8C26B] text-black' : b.kind === 'trap' ? 'bg-[#3A0A12] text-[#FF8A9C]' : 'bg-[#1c1820] text-white'}`}
        style={{ fontSize: u(1.05), padding: `${u(0.35)} ${u(0.7)}` }}>{b.label}</div>
    );
  };
  // 16.1.1 · Κουτιά σαν τηλεοπτικό show: 16 μεγάλοι χαρτοφύλακες σε 4×4, ευανάγνωστοι από τον καναπέ.
  // Κλειστό = μαύρο-χρυσό με νούμερο · Της παίκτριας = χρυσό που λάμπει · Ανοιχτό = τι είχε μέσα (πράσινο καλό / κόκκινο ποινή).
  const caseGrid = (
    <div className="flex h-full w-full items-center justify-center">
      <div className="grid h-full w-full grid-cols-4 grid-rows-4" style={{ gap: u(0.7), maxWidth: u(62) }}>
        {d.boxes.map((b) => {
          const mine = b.no === d.myBox;
          const tone = b.kind === 'trap' ? 'trap' : b.kind === 'big' ? 'big' : 'mid';
          return (
            <div key={b.no} className={`dnd-case ${b.open ? `is-open is-${tone}` : ''} ${mine ? 'is-mine' : ''} ${opening?.no === b.no ? 'is-opening' : ''}`}>
              {!b.open && <span className="dnd-case__handle" aria-hidden="true" />}
              {b.open
                ? <><span className="absolute left-[7%] top-[6%] font-black text-white/45" style={{ fontSize: u(0.8) }}>#{b.no}</span><span className="dnd-case__label" style={{ fontSize: u(1.05) }}>{b.label}</span></>
                : <span className="dnd-case__no" style={{ fontSize: u(2.6) }}>{b.no}</span>}
              {mine && !b.open && <span className="dnd-case__mine" style={{ fontSize: u(0.7) }}>ΤΟ ΚΟΥΤΙ ΤΗΣ</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
  return (
    <div className="mvg-tv relative grid min-h-screen w-full grid-cols-[1fr_3fr_1fr] items-center overflow-hidden show-stage text-white" style={{ gap: u(1.4), padding: `${u(1.6)} ${u(1.8)}`, background: 'radial-gradient(90% 70% at 50% 0%, #3b2a0a, #07060a 70%)' }}>
      <style>{DOND_CSS}</style>
      <Art src={video || art} />
      <div className="mvg-floor" />
      <div className="dnd-side dnd-side--l relative"><div className="dnd-plates" style={{ gap: u(0.4) }}>{board.slice(0, half).map((b) => <Plate key={b.id} b={b} />)}</div></div>

      <div className="relative flex h-full flex-col items-center text-center" style={{ gap: u(0.6) }}>
        <div className="flex items-center" style={{ gap: u(0.8) }}>
          <PlayerAvatar name={name} color={col(d.pid)} size={u(3.4)} />
          <span className="gx-gold font-black" style={{ fontSize: u(1.4) }}>→</span>
          <PlayerAvatar name={prize} color={col(d.prizePid)} size={u(3.4)} />
          <div className="text-left">
            <div className="font-semibold uppercase tracking-[0.3em] text-[#E8C26B]" style={{ fontSize: u(0.9) }}>💼 4ο ΠΑΙΧΝΙΔΙΟ · DEAL OR NO DEAL</div>
            <div className="text-white/80" style={{ fontSize: u(1.05) }}>{name} για την ελευθερία της {prize} + δώρο · Γύρος {Math.min(d.round + 1, 5)}</div>
          </div>
        </div>
        <div className="mv-rise mvg-title3d font-black leading-tight" style={{ fontSize: u(2.3) }}>{fillAll(t.title, { name: prize })}</div>
        <div className="max-w-[92%] text-white/85" style={{ fontSize: u(1.2) }}>{fillAll(t.text, { name: prize })}</div>

        {/* 3D αμφιθέατρο (χωρίς 3D: το 2D πλέγμα) */}
        <div className="relative w-full flex-1" style={{ minHeight: u(22) }}>
          <div className="absolute inset-0">{caseGrid}</div>
          {opening && <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55"><OpeningCase no={opening.no} label={opening.label} kind={opening.kind} at={opening.at} size={u(18)} /></div>}

          {d.status === 'offer' && (
            <div className="absolute inset-x-0 top-[8%] flex flex-col items-center" style={{ gap: u(1) }}>
              <div className="dnd-offer rounded-[28px] border-2 border-[#E8C26B] bg-[#0b0a0f]/90 text-center shadow-[0_30px_80px_-20px_rgba(232,194,107,.7)]" style={{ padding: `${u(1)} ${u(2.2)}` }}>
                <div className="font-semibold uppercase tracking-[0.35em] text-[#E8C26B]" style={{ fontSize: u(0.9) }}>☎️ Προσφορά Banker</div>
                <div className="font-black text-[#F7E3A8]" style={{ fontSize: u(2.4) }}>{d.offer}</div>
                {left != null && <div className="show-led" style={{ fontSize: u(2.2) }}>{left}″</div>}
              </div>
              <div className="flex" style={{ gap: u(2) }}>
                <div className="dnd-btn dnd-btn--deal" style={{ fontSize: u(2.2), padding: `${u(0.6)} ${u(2.4)}` }}>DEAL</div>
                <div className="dnd-btn dnd-btn--nodeal" style={{ fontSize: u(2.2), padding: `${u(0.6)} ${u(2)}` }}>NO DEAL</div>
              </div>
            </div>
          )}
          {decided && (
            <div className="dnd-stamp" style={{ fontSize: u(4.4), color: decided === 'deal' ? '#5CF08F' : '#FF6B7F' }}>
              <span>{decided === 'deal' ? '🔒 DEAL' : '🔒 NO DEAL'}</span>
            </div>
          )}
          {d.status === 'won' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55" style={{ gap: u(1) }}>
              
              <div className="flex items-center" style={{ gap: u(1) }}>
                <span className="gx-gold font-black" style={{ fontSize: u(3.2) }}>{prize}</span>
              </div>
              <GiftCrown3D at={d.awardedAt} size={u(18)} fallback={<span style={{ fontSize: u(8) }}>🎁</span>} />
              <div className="rounded-2xl border-2 border-[#E8C26B] bg-black/70 font-black uppercase tracking-[0.12em] text-[#F7E3A8]" style={{ fontSize: u(1.8), padding: `${u(0.5)} ${u(1.4)}` }}>Ελευθερία κοπέλας + δώρο</div>
            </div>
          )}
        </div>

        {hist.length > 0 && <div className="dnd-hist w-full text-white/80" style={{ fontSize: u(1), paddingBottom: u(0.4) }}>{hist.map((h, i) => <span key={i}>{h}</span>)}</div>}
      </div>

      <div className="dnd-side dnd-side--r relative"><div className="dnd-plates" style={{ gap: u(0.4) }}>{board.slice(half).map((b) => <Plate key={b.id} b={b} />)}</div></div>
    </div>
  );
}

// Ενεργά εντάλματα (για την πλαϊνή στήλη της κανονικής σκηνής).
export function warrantLines(cg, players, nameOf, act) {
  const continent = continentOf(act.continent).name;
  return players.filter((p) => cg.players?.[p.id]?.flags?.warrant).map((p) => fillAll(WARRANT_TEXT.tvActive.title, { name: nameOf(p.id), continent }));
}
