import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, PrizeBoard, Face } from '@/components/modes/StudioKit'; // 18.0.0
import { selfieById } from '@/lib/selfies';
import { BgVideo } from '@/lib/videoPolicy';
import { continentOf, WANTED_LEVELS } from '@/data/modes/campaignContent';
import { firstArt, wheelPhoto } from '@/lib/movieArt';
import { KnockoutBoard, boardLanded, BankerFigure, SHOWS_CSS } from '@/components/modes/StudioShows'; // 19.0.0
import { boardOn, boardShift, pollTally } from '@/lib/showExtras';
import SmartImg from '@/components/shared/SmartImg';
import { DiceCube, DICE_MS } from '@/components/modes/MovieBoardTV';
import { useWheelAngle, OpeningCase, DrawRoulette } from '@/components/modes/MovieMotion';
import Wheel3D from '@/components/three/Wheel3D';
import NameDrum3D from '@/components/three/NameDrum3D'; // 15.2.0 · κύλινδρος κλήρωσης
import { GirlsGamesTV } from '@/components/modes/GirlsGames'; // 15.5.0
import { dondOfferLeft, CHAIR_SECS } from '@/lib/movieGamesEngine';
import { RankBox, ShowFoot, ChairTV, SF_CSS } from '@/components/modes/ShowFrames'; // 34.0.0 · εικόνες 7–10
import { squareOf, SQUARE_KINDS, BOARD_TEXT } from '@/data/modes/movieBoard';
import { PlayerAvatar, WantedStars, colorOf } from '@/components/modes/MovieGameUI';
import {
  wheelOf, wheelItem, WHEEL_TV, WHEEL_LABEL, fillAll, CHAIR_TEXT, TOD_TEXT, DOND_TEXT, DOND_BOXES, DOND_ROUNDS, GUESS_TEXT, BEERPONG,
  MANDATORY_STAGES, WARRANT_TEXT, WANTED_TEXT, MOST_WANTED_TEXT, ARREST_WHEEL_TEXT,
} from '@/data/modes/movieGames';

// Η ΤΑΙΝΙΑ · TV σαν τηλεοπτικό show: Τροχοί που γυρίζουν, Deal or No Deal, Καρέκλα, ανακοινώσεις-διαταγές.
// Η TV δείχνει μόνο δημόσια στοιχεία (τα κλειστά κουτιά & το αντικείμενο του «Μάντεψε» δεν φτάνουν εδώ).

// 18.0.0 · όλες οι οθόνες του show ζουν μέσα στον καμβά 1920×1080 του στούντιο → σταθερά px (κλιμακώνονται μαζί του)
const u = (n) => `${(n * 15.5).toFixed(1)}px`;
const SPIN_MS = 4500;
const DRAW_MS = 3800;
// 11.0.0 · Χρώματα game show (μόνο εμφάνιση)
const SEG_COLORS = ['#C2305E', '#15121a', '#E8C26B', '#7a1f3d', '#F7E3A8', '#2a2430', '#b08c3e', '#C4007F', '#1fa66b']; // 15.14.0 · παλέτα Grand Lounge

function Stage({ kicker, title, text, children, tone = '#FF3B5C', player, color, compact = false, bg = '', extra = null }) {
  // 18.0.0 · ΣΤΟΥΝΤΙΟ: ίδιο σκηνικό με το Deal or No Deal (τοίχοι με φώτα, πόλη, χρυσό λογότυπο).
  // Φωτογραφίες ΜΟΝΟ όπου έχουν νόημα (ποινή, τροχός, κάρτα) — όχι ως φόντο.
  return (
    <StudioCanvas>
      <StudioSet photo={bg} /> {/* 22.4.0 · φόντο οθόνης όπου υπάρχει (π.χ. Αφίσα Καταζητούμενης) */}
      <LogoPlate />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(40% 45% at 50% 50%, ${tone}33, transparent 70%)` }} />
      <div className="mvg-tv absolute flex flex-col items-center justify-center text-center text-white" style={{ left: extra ? 120 : 340, right: extra ? 400 : 340, top: 120, bottom: extra ? 80 : 30, gap: u(1.1) }}>
        {player && <div className="mv-rise"><PlayerAvatar name={player} color={color} size={u(compact ? 5 : 7.5)} /></div>}
        {kicker && <div className="mv-rise show-kicker" style={{ fontSize: u(1.15) }}>{kicker}</div>}
        {title && <div className="mv-rise show-sign show-bulbs" style={{ '--bulb': u(0.75), padding: `${u(0.8)} ${u(2.6)}` }}><div className="show-title" style={{ fontSize: u(compact ? 2.4 : 3.2) }}>{title}</div></div>}
        {text && <div className="mv-rise relative z-[2] max-w-[92%] text-white/85" style={{ fontSize: u(compact ? 1.4 : 1.6), animationDelay: '.2s' }}>{text}</div>}
        {children}
      </div>
      {extra}
    </StudioCanvas>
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
export function showScreen({ cg, act, nameOf, artFor, statsOf, now = Date.now(), players = [], polls = {}, prefs = {} }) {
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
    // 19.0.0 · Ταμπλό ποινών (Knockout): τρέχει μέχρι το ΣΤΟΠ της παίκτριας από το κινητό
    const board = boardOn(prefs);
    const spinning = board ? !boardLanded(wl, polls, now) : now - wl.at < SPIN_MS;
    const arrest = cg.announce?.kind === 'arrestwheel' && Math.abs((cg.announce.at || 0) - wl.at) < 3000 ? ARREST_WHEEL_TEXT.tv(`${wl.id}ος`) : null;
    const head = spinning
      ? (mand ? MANDATORY_STAGES.spin.tv(WHEEL_LABEL[wl.id]) : arrest || WHEEL_TV.spin(w, name))
      : item ? (mand ? MANDATORY_STAGES.spin.tvResult(item.title) : WHEEL_TV.result(item, name)) : { title: 'ΠΑΣΟ', text: 'Καμία ποινή εντός των ορίων της — ο γύρος συνεχίζεται.' };
    const left = wl.until ? Math.max(0, Math.ceil((wl.until + (board ? boardShift(wl, polls) : 0) - now) / 1000)) : null;
    // 34.0.0 · Εικόνα 8: «ΚΛΗΡΩΣΗ ΓΙΑ: ΟΝΟΜΑ» · «ΠΕΡΙΣΤΡΟΦΗ…» · ΚΑΤΑΤΑΞΗ δεξιά · μπάρα «ΣΤΟΠ & ΠΑΣΟ ΛΥΝΟΥΝ ΑΜΕΣΩΣ · ΛΕΙΑ · TOKEN»
    const wheelExtra = <><style>{SF_CSS}</style><RankBox cg={cg} players={players} /><ShowFoot cg={cg} players={players} /></>;
    return (
      <Stage compact art={art('wheel')} extra={wheelExtra} kicker={board && spinning ? `${WHEEL_LABEL[wl.id]} · ${name}, πάτα ΣΤΟΠ στο κινητό!` : `${WHEEL_LABEL[wl.id]} · ΚΛΗΡΩΣΗ ΓΙΑ: ${String(name).toLocaleUpperCase('el')}`} title={spinning ? `ΚΛΗΡΩΣΗ ΓΙΑ: ${String(name).toLocaleUpperCase('el')} · ΠΕΡΙΣΤΡΟΦΗ…` : fillAll(head.title, { name, continent })} text={board && spinning ? '' : fillAll(head.text, { name, continent })} player={spinning ? name : undefined} color={col(wl.pid)}>
        {/* 15.2.0 · τροχός + 3D ποινή + διαταγή χωράνε πάντα στο πλάτος της TV (πριν ο τροχός κοβόταν αριστερά) */}
        <div className="flex w-full items-center justify-center" style={{ gap: u(1.6) }}>
          {board ? (spinning && <div className="shrink-0"><style>{SHOWS_CSS}</style><KnockoutBoard wl={wl} w={w} polls={polls} round /></div>)
            : <div className="shrink-0"><SpinningWheel wheel={wl} w={w} /></div>}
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
      <Stage bg={firstArt('wanted_poster_bg')} art={firstArt('wanted_poster_bg') || art('warrant')} kicker={an.kind === 'mostwanted' ? '🎯 ΚΑΤΑΖΗΤΟΥΜΕΝΗ' : an.kind === 'wanted' ? '⭐ ΕΠΙΠΕΔΟ ΚΑΤΑΔΙΩΞΗΣ' : '🚨 ΕΝΤΑΛΜΑ'} title={fillAll(t.title, { name, continent, level })} text={fillAll(t.text, { name, continent, level })} player={name} color="#FF453A">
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
    // 34.0.0 · Εικόνα 7: η Καρέκλα Ανάκρισης με χρονόμετρο, ερώτηση, κανόνα αποτελέσματος και ΚΑΤΑΤΑΞΗ κάτω
    if (chair) {
      const left = td.cardAt && !td.result ? Math.max(0, CHAIR_SECS - Math.floor((now - td.cardAt) / 1000)) : null;
      return <ChairTV name={name} pid={td.pid} question={td.cardText || (td.choice ? '' : 'ΑΛΗΘΕΙΑ Ή ΘΑΡΡΟΣ;')} left={left} kicker={td.choice === 'truth' ? 'ΑΛΗΘΕΙΑ' : td.choice === 'dare' ? 'ΘΑΡΡΟΣ' : name} result={td.result} cg={cg} players={players} />;
    }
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
            <div className="font-semibold uppercase tracking-[0.3em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(1) }}>ΔΙΑΤΑΓΗ · {td.cardTitle}</div>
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
                return <span key={i} className="inline-block rounded-full" style={{ width: u(3.2), height: u(3.2), background: idx < left ? 'radial-gradient(circle at 50% 38%, #FFD1D8 0 18%, var(--pg-ff3b5c,#FF3B5C) 22%, #A3122C 78%)' : 'rgba(255,255,255,.06)', border: idx < left ? '2px solid #FF8A9C' : '2px dashed rgba(255,255,255,.12)', boxShadow: idx < left ? '0 0 16px rgba(255,59,92,.6), inset 0 -4px 6px rgba(0,0,0,.35)' : 'none' }} />;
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
  if (cg.game === 'gg' && cg.gg) return <StudioCanvas><StudioSet /><LogoPlate /><div className="absolute" style={{ left: 340, right: 340, top: 120, bottom: 30 }}><GirlsGamesTV gg={cg.gg} players={players} now={now} u={u} /></div></StudioCanvas>; // 15.5.0 · 18.0.0 στούντιο
  if (!gameOver && cg.game === 'dond' && cg.dond) return <DondTV d={cg.dond} nameOf={nameOf} now={now} polls={polls} />;

  // 5. Καρέκλα Ανάκρισης
  const ch = cg.chair;
  if (ch?.active || (ch?.outAt && now - ch.outAt < 8000)) {
    const name = nameOf(ch.pid);
    const t = !ch.active ? CHAIR_TEXT.tvExit : now - ch.at < 10000 ? CHAIR_TEXT.tvEnter : CHAIR_TEXT.tvLocked;
    if (ch.active) return <ChairTV name={name} pid={ch.pid} question={fillAll(t.text, { name })} left={null} kicker={name} cg={cg} players={players} />; // 34.0.0 · εικόνα 7
    return <Stage art={art('chair')} kicker="🪑 ΚΑΡΕΚΛΑ ΑΝΑΚΡΙΣΗΣ" title={fillAll(t.title, { name })} text={fillAll(t.text, { name })} player={name} color={col(ch.pid)} />;
  }
  return null;
}

// 15.1.0 · 💼 Deal or No Deal στην TV (PDF Version 15): 3D αμφιθέατρο κουτιών, 3D πλευρικοί πίνακες που σβήνουν
// με λάμψη, αιωρούμενη κάρτα προσφοράς Banker με αντίστροφη μέτρηση, DEAL / NO DEAL που σφραγίζει, ιστορικό
// επιλογών και απονομή «ΕΛΕΥΘΕΡΙΑ ΚΟΠΕΛΑΣ + ΔΩΡΟ». Μόνο τρία σύντομα βίντεο: είσοδος, τελικά κουτιά, απονομή.
const _DOND_HIST_TEXT = {
  start: () => '💼 Ξεκίνησε το Deal or No Deal',
  pick: (h) => `🎯 Διάλεξε το κουτί ${h.no}`,
  open: (h) => `📦 Κουτί ${h.no}: ${h.label}`,
  offer: (h) => `☎️ Τραπεζίτης: ${h.text}`,
  deal: (h) => `🤝 ΣΥΜΦΩΝΙΑ: ${h.text}`,
  nodeal: () => '✋ ΟΧΙ ΣΥΜΦΩΝΙΑ',
  reveal: (h) => `🎁 Το κουτί της (${h.no}): ${h.label}`,
  award: (h) => (h.win ? '🕊️ ΕΛΕΥΘΕΡΙΑ + ΔΩΡΟ' : 'Χωρίς ελευθερία'),
};
const DOND_CSS = `
.dg{position:absolute;left:330px;right:330px;top:182px;display:flex;flex-direction:column;align-items:center;gap:26px;z-index:5}
.dg__row{display:flex;gap:22px}
.dg__c{position:relative;width:132px;height:94px;border-radius:12px;background:linear-gradient(180deg,#ffe58a,#d6a32e 55%,#a5741a);border:3px solid #fff1bf;box-shadow:0 8px 0 #6e4a10,0 12px 24px rgba(0,0,0,.5);display:grid;place-items:center;font:900 50px Arial;color:#3a2606}
.dg__c::before{content:'';position:absolute;top:-17px;left:50%;transform:translateX(-50%);width:44px;height:17px;border:5px solid #d6a32e;border-bottom:0;border-radius:10px 10px 0 0}
.dg__c.is-open{background:linear-gradient(180deg,#4a4d58,#2a2c33);border-color:#6a6d78;color:#8a8d98;box-shadow:0 8px 0 #15161a}
.dg__c.is-open::before{border-color:#4a4d58}
.dg__c.is-open::after{content:'✕';position:absolute;inset:0;display:grid;place-items:center;color:#ff3b4a;font:900 96px/1 Arial}
.dg__c.is-mine{outline:5px solid #3ee6e0;outline-offset:5px;box-shadow:0 0 34px #3ee6e0}
.dg__c.is-hot{animation:dg-hot .6s ease-in-out infinite alternate}
.dg__c small{position:absolute;bottom:-28px;left:50%;transform:translateX(-50%);font:900 15px Arial;letter-spacing:1px;color:#3ee6e0;white-space:nowrap}
@keyframes dg-hot{to{transform:translateY(-8px) scale(1.06)}}
.dg-on .st-player,.dg-on .st-count{bottom:150px}

.dnd-case { position: relative; display: flex; align-items: center; justify-content: center; border-radius: 1vw; overflow: hidden;
  background: linear-gradient(180deg,#2b2733 0%,#121016 55%,#08070a 100%); border: 2px solid var(--pg-c99b2e,#C99B2E);
  box-shadow: inset 0 2px 0 rgba(255,255,255,.12), inset 0 -6px 14px rgba(0,0,0,.6), 0 10px 24px rgba(0,0,0,.55); }
.dnd-case::before { content: ''; position: absolute; inset: 12% 6% auto; height: 2px; background: linear-gradient(90deg,transparent,var(--pg-e8c26b,#E8C26B),transparent); opacity: .55; }
.dnd-case__handle { position: absolute; top: 4%; left: 50%; width: 26%; height: 9%; translate: -50% 0; border: 2px solid var(--pg-c99b2e,#C99B2E); border-bottom: 0; border-radius: 8px 8px 0 0; }
.dnd-case__no { font-weight: 900; color: var(--pg-f7e3a8,#F7E3A8); text-shadow: 0 2px 0 #6b4d14, 0 0 18px rgba(232,194,107,.45); font-variant-numeric: tabular-nums; }
.dnd-case__mine { position: absolute; bottom: 6%; left: 0; right: 0; text-align: center; font-weight: 900; letter-spacing: .18em; color: #000; }
.dnd-case.is-mine { background: linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 45%,#A87A22); border-color: var(--pg-fff1c4,#FFF1C4); box-shadow: 0 0 0 3px rgba(255,241,196,.5), 0 0 40px rgba(232,194,107,.75); }
.dnd-case.is-mine .dnd-case__no { color: #1a1206; text-shadow: none; }
.dnd-case.is-mine .dnd-case__handle { border-color: #6b4d14; }
.dnd-case.is-open { border-style: dashed; background: rgba(10,9,13,.82); box-shadow: none; }
.dnd-case.is-open::before { display: none; }
.dnd-case__label { padding: 0 6%; text-align: center; font-weight: 900; line-height: 1.12; }
.dnd-case.is-trap .dnd-case__label { color: var(--pg-ff6b7f,#FF6B7F); } .dnd-case.is-trap { border-color: rgba(255,107,127,.6); }
.dnd-case.is-big .dnd-case__label { color: #5CF08F; } .dnd-case.is-big { border-color: rgba(92,240,143,.6); }
.dnd-case.is-mid .dnd-case__label { color: var(--pg-f7e3a8,#F7E3A8); }
.dnd-case.is-opening { animation: dnd-pop .9s ease-out; }
@keyframes dnd-pop { 0% { transform: scale(1.12); box-shadow: 0 0 60px var(--pg-e8c26b,#E8C26B) } 100% { transform: scale(1) } }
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
.dnd-btn--nodeal { background: linear-gradient(180deg,var(--pg-ff6b7f,#FF6B7F),#C8102E); color: #fff; }
.dnd-btn.is-dim { opacity: .25; filter: grayscale(.8); }
.dnd-stamp { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.dnd-stamp > span { border: .35em solid currentColor; border-radius: 18px; padding: .1em .5em; font-weight: 900; letter-spacing: .08em; background: rgba(0,0,0,.35);
  animation: dnd-stamp .55s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes dnd-stamp { from { opacity: 0; transform: scale(2.6) rotate(-14deg) } to { opacity: 1; transform: scale(1) rotate(-8deg) } }
.dnd-hist { display: flex; gap: 1.2em; white-space: nowrap; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
.dnd-hist > span { flex: none; opacity: .85 } .dnd-hist > span:last-child { opacity: 1; color: var(--pg-f7e3a8,#F7E3A8) }
.dnd-free { position: relative; display: inline-flex; align-items: center; gap: .4em; }
.dnd-cuff { display: inline-block; animation: dnd-break-l 1.4s cubic-bezier(.3,.6,.4,1) .4s both; }
.dnd-cuff--r { animation-name: dnd-break-r; }
@keyframes dnd-break-l { 0% { transform: none; opacity: 1 } 30% { transform: rotate(-12deg) } 100% { transform: translate(-6vw, 4vh) rotate(-80deg); opacity: 0 } }
@keyframes dnd-break-r { 0% { transform: none; opacity: 1 } 30% { transform: rotate(12deg) } 100% { transform: translate(6vw, 4vh) rotate(80deg); opacity: 0 } }
@media (prefers-reduced-motion: reduce) { .dnd-plates, .dnd-offer, .dnd-plate.is-pop, .dnd-stamp > span, .dnd-cuff { animation: none !important } }
`;

// 34.4.0 · Εικόνα 9: οι 16 χρυσές βαλίτσες σε 3 σειρές, με κόκκινο ✕ σε όσες άνοιξαν.
function CaseGrid({ boxes = [], myBox, hotNo = null }) {
  const sorted = [...boxes].sort((a, b) => a.no - b.no);
  const rows = [sorted.slice(0, 6), sorted.slice(6, 12), sorted.slice(12)].filter((r) => r.length);
  return (
    <div className="dg">
      {rows.map((row, i) => (
        <div key={i} className="dg__row">
          {row.map((b) => (
            <div key={b.no} className={`dg__c${b.open ? ' is-open' : ''}${b.no === myBox ? ' is-mine' : ''}${hotNo === b.no ? ' is-hot' : ''}`}>
              {b.no}{b.no === myBox && !b.open && <small>ΤΟ ΚΟΥΤΙ ΣΟΥ</small>}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
function DondTV({ d, nameOf, now, polls = {} }) {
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
  // 18.0.0 · ΣΤΟΥΝΤΙΟ: σκηνή game show — σκαλιά με κοπέλες που κρατούν τα κουτιά, πίνακες ΠΟΙΝΕΣ / ΔΩΡΑ, χρυσό λογότυπο.
  const lowBoard = board.slice(0, half).map((b) => ({ label: b.label, trap: b.kind === 'trap', gone: openedValues.has(b.value), pop: popValue === b.value }));
  const highBoard = board.slice(half).reverse().map((b) => ({ label: b.label, trap: b.kind === 'trap', gone: openedValues.has(b.value), pop: popValue === b.value }));
  const need = DOND_ROUNDS[Math.min(d.round || 0, DOND_ROUNDS.length - 1)];
  const toOpen = d.status === 'open' ? Math.max(0, need - (d.openedInRound || 0)) : null;
  const prompt = d.status === 'pick' ? 'ΔΙΑΛΕΞΕ ΤΟ ΚΟΥΤΙ ΣΟΥ' : d.status === 'open' && !recent ? 'ΑΝΟΙΞΕ ΕΝΑ ΚΟΥΤΙ' : fillAll(t.title, { name: prize });
  return (
    <StudioCanvas tone="night">
      <style>{DOND_CSS}</style>
      <div className="dg-on">
      <StudioSet />
      <LogoPlate a="DEAL OR" b="NO DEAL" />
      <div className="st-sub">{name} · για την ελευθερία της {prize} + δώρο · Γύρος {Math.min((d.round || 0) + 1, 5)}</div>
      <PrizeBoard side="l" title="ΠΟΙΝΕΣ & ΜΙΚΡΑ" items={lowBoard} />
      <PrizeBoard side="r" title="ΔΩΡΑ" items={highBoard} />
      <CaseGrid boxes={d.boxes} myBox={d.myBox} hotNo={opening?.no ?? null} />
      <div className="st-player"><Face photo={selfieById(d.pid)} name={name} /><div><small>ΠΑΙΖΕΙ</small><b>{name}</b></div></div>
      <div className="st-prompt">{prompt}{!['pick', 'open'].includes(d.status) || recent ? <small>{fillAll(t.text, { name: prize })}</small> : null}</div>
      {toOpen != null && <div className="st-count">ΚΟΥΤΙΑ ΓΙΑ<br />ΑΝΟΙΓΜΑ<b>{toOpen}</b></div>}
      {opening && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.55)', zIndex: 8 }}><OpeningCase no={opening.no} label={opening.label} kind={opening.kind} at={opening.at} size="360px" /></div>}
      {/* 19.0.0 · Ο Banker τηλεφωνεί: σιλουέτα/φωτογραφία, η προσφορά με τη φωνή του και η ψήφος του κοινού */}
      {d.status === 'offer_wait' && (
        <div className="st-panel" style={{ left: '50%', top: 560, transform: 'translateX(-50%)', padding: '16px 40px', display: 'flex', alignItems: 'center', gap: 30 }}>
          <style>{SHOWS_CSS}</style>
          <BankerFigure size={170} ringing />
          <div style={{ textAlign: 'left' }}>
            <div style={{ color: '#E8C26B', font: '800 22px Arial', letterSpacing: 6 }}>📞 ΧΤΥΠΑΕΙ ΤΟ ΤΗΛΕΦΩΝΟ…</div>
            <div style={{ color: '#F7E3A8', font: '900 52px Georgia', margin: '6px 0' }}>Ο ΤΡΑΠΕΖΙΤΗΣ ΚΑΛΕΙ</div>
            <div style={{ color: '#cfc7d6', font: '600 24px Arial' }}>Σε λίγο η προσφορά του για την {name}.</div>
          </div>
        </div>
      )}
      {d.status === 'offer' && (() => {
        const tally = pollTally(polls?.banker, d.offerAt);
        const tot = (tally.deal || 0) + (tally.nodeal || 0);
        return (
          <div className="st-panel" style={{ left: '50%', top: 556, transform: 'translateX(-50%)', padding: '14px 36px', display: 'flex', alignItems: 'center', gap: 28 }}>
            <style>{SHOWS_CSS}</style>
            <BankerFigure size={170} />
            <div style={{ textAlign: 'center', minWidth: 640 }}>
              <div style={{ color: '#E8C26B', font: '800 20px Arial', letterSpacing: 6 }}>📞 ΠΡΟΣΦΟΡΑ ΤΡΑΠΕΖΙΤΗ</div>
              <div style={{ color: '#F7E3A8', font: '900 40px Georgia', margin: '4px 0', whiteSpace: 'nowrap' }}>{d.offer}</div>
              <div style={{ display: 'flex', gap: 24, alignItems: 'center', justifyContent: 'center', marginTop: 6 }}>
                {left != null && <div className="show-led" style={{ fontSize: 40 }}>{left}″</div>}
                <div className="dnd-btn dnd-btn--deal" style={{ fontSize: 28, padding: '8px 26px', whiteSpace: 'nowrap' }}>ΣΥΜΦΩΝΙΑ</div>
                <div className="dnd-btn dnd-btn--nodeal" style={{ fontSize: 28, padding: '8px 26px', whiteSpace: 'nowrap' }}>ΟΧΙ ΣΥΜΦΩΝΙΑ</div>
              </div>
              <div style={{ marginTop: 8, color: '#fff', font: '800 20px Arial', letterSpacing: 2 }}>👥 ΤΟ ΚΟΙΝΟ ΛΕΕΙ: ΣΥΜΦΩΝΙΑ {tally.deal || 0} · ΟΧΙ {tally.nodeal || 0}</div>
              {tot > 0 && <div style={{ margin: '8px auto 0', width: 520, height: 18, borderRadius: 9, overflow: 'hidden', display: 'flex', boxShadow: '0 0 0 2px #E8C26B' }}><div style={{ width: `${((tally.deal || 0) / tot) * 100}%`, background: '#5CF08F' }} /><div style={{ flex: 1, background: '#FF6B7F' }} /></div>}
            </div>
          </div>
        );
      })()}
      {decided && <div className="dnd-stamp" style={{ fontSize: 110, color: decided === 'deal' ? '#5CF08F' : '#FF6B7F', zIndex: 9 }}><span>{decided === 'deal' ? '🔒 ΣΥΜΦΩΝΙΑ' : '🔒 ΟΧΙ ΣΥΜΦΩΝΙΑ'}</span></div>}
      {d.status === 'won' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, background: 'rgba(0,0,0,.6)', zIndex: 9 }}>
          <Face photo={selfieById(d.prizePid)} name={prize} size={200} />
          <span className="gx-gold" style={{ font: '900 80px Georgia' }}>{prize}</span>
          <div style={{ border: '3px solid #E8C26B', background: 'rgba(0,0,0,.7)', color: '#F7E3A8', font: '900 40px Arial', padding: '12px 34px', borderRadius: 18, letterSpacing: 3 }} className="uppercase">Ελευθερία κοπέλας + δώρο</div>
        </div>
      )}
      {video && <BgVideo src={video} className="absolute inset-0 h-full w-full object-cover" style={{ opacity: 0.18, zIndex: 0, pointerEvents: 'none' }} />}
      </div>
    </StudioCanvas>
  );
}

// Ενεργά εντάλματα (για την πλαϊνή στήλη της κανονικής σκηνής).
export function warrantLines(cg, players, nameOf, act) {
  const continent = continentOf(act.continent).name;
  return players.filter((p) => cg.players?.[p.id]?.flags?.warrant).map((p) => fillAll(WARRANT_TEXT.tvActive.title, { name: nameOf(p.id), continent }));
}
