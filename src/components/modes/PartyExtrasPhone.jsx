import React from 'react';
import { useTick } from '@/lib/modeKit';
import * as PX from '@/lib/partyExtras';
import { canSnap } from '@/lib/paparazzi';
import { useSelfieUpload } from '@/components/play/SelfieCard';

// 27.0.0 · Κινητό: 🕵️ ο μυστικός μου στόχος · 📱 Μάχη Κινητών · 👹 Ο Τελικός Εχθρός.
// Η Μάχη στέλνει ΕΝΑ αποτέλεσμα στο τέλος· ο Εχθρός δέσμες χτυπημάτων κάθε ~2″ (όχι ένα αίτημα ανά πάτημα).

export function MissionCard({ cg, me, players }) {
  const [open, setOpen] = React.useState(false);
  const m = cg?.missions?.[me.id];
  if (!m) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  return (
    <button type="button" onClick={() => setOpen((v) => !v)} className="gx-glass w-full p-4 text-left">
      <div className="ui-eyebrow">🕵️ Ο μυστικός σου στόχος</div>
      <div className="mt-1 text-[17px] font-semibold">{open ? PX.missionText(m, nameOf) : 'Πάτα για να τον δεις (μην τον δείξεις σε καμία!)'}</div>
      {/* 36.0.0 · η μπάρα προόδου φαίνεται πάντα (όπως στη φωτογραφία του κινητού)· το κείμενο του στόχου μένει κρυφό ως το πάτημα */}
      {(() => {
        const g = PX.missionProgress(cg, me.id, players);
        if (!g) return null;
        const pct = g.need ? Math.round((g.value / g.need) * 100) : g.state === 'done' ? 100 : g.state === 'lost' ? 0 : 50;
        const col = g.state === 'done' ? '#30D158' : g.state === 'lost' ? '#FF3B5C' : '#E8C26B';
        return (
          <div className="mt-2">
            <div className="flex justify-between text-sm font-bold"><span>📈 Πρόοδος</span><span style={{ color: col }}>{g.need ? `${pct}% · ${g.label}` : g.label}</span></div>
            <div className="mt-1 h-4 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${col}, #FFF1C4)` }} />
            </div>
          </div>
        );
      })()}
      {open && <div className="mt-1 text-xs opacity-70">Αποκαλύπτεται στο φινάλε · +{PX.MISSION_BONUS} πόντοι αν τα καταφέρεις.</div>}
    </button>
  );
}

export function BattlePhone({ cg, me, sendAction }) {
  const b = cg.battle;
  useTick(!!b && !b.doneAt, 100);
  const [count, setCount] = React.useState(0);
  const [sent, setSent] = React.useState(false);
  const [early, setEarly] = React.useState(false);
  const [reactMs, setReactMs] = React.useState(null);
  const [motion, setMotion] = React.useState(false);
  const key = b?.at;
  React.useEffect(() => { setCount(0); setSent(false); setEarly(false); setReactMs(null); setMotion(false); }, [key]);
  const now = b?.pausedAt || Date.now(); // 29.1.2 · ΣΤΟΠ: ο χρόνος μένει παγωμένος
  const mine = b?.results?.[me.id];
  // Κούνημα: devicemotion (στο iPhone ζητά άδεια με το πρώτο πάτημα)
  React.useEffect(() => {
    if (!b || b.kind !== 'shake' || !motion) return undefined;
    let last = 0;
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a) return;
      const g = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
      const t = Date.now();
      if (g > 20 && t - last > 120 && !b.pausedAt && t >= b.startAt && t < b.until) { last = t; setCount((c) => c + 1); }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [b?.kind, b?.startAt, b?.until, b?.pausedAt, motion]);
  // Αποστολή αποτελέσματος στο τέλος (tap/shake) — μία φορά
  React.useEffect(() => {
    if (!b || sent || mine != null || b.kind === 'react') return;
    if (!b.pausedAt && Date.now() >= b.until) { setSent(true); sendAction('cg_battle', { value: count }); }
  });
  if (!b) return null;
  const def = PX.BATTLES[b.kind];
  if (b.doneAt) {
    const pos = (b.rank || []).findIndex((r) => r.pid === me.id);
    return <div className="gx-glass p-5 text-center"><div className="ui-eyebrow">📱 {def.title}</div><div className="ui-title mt-1">{pos >= 0 ? `#${pos + 1}` : '—'}</div>{pos >= 0 && pos < PX.BATTLE_PRIZE.length && <div className="one-move up mt-2">+{PX.BATTLE_PRIZE[pos]} πόντοι</div>}</div>;
  }
  const pre = now < b.startAt;
  const done = mine != null || sent;
  const tap = () => {
    if (done || b.pausedAt) return;
    const t = Date.now();
    if (b.kind === 'react') {
      if (t < b.startAt) return;
      if (t < b.goAt) { setEarly(true); setSent(true); sendAction('cg_battle', { value: -1 }); return; }
      const ms = t - b.goAt; setReactMs(ms); setSent(true); sendAction('cg_battle', { value: ms }); return;
    }
    if (b.kind === 'shake' && !motion) {
      const DME = window.DeviceMotionEvent;
      if (DME && typeof DME.requestPermission === 'function') DME.requestPermission().then((r) => setMotion(r === 'granted')).catch(() => {});
      else if (DME) setMotion(true);
    }
    if (t >= b.startAt && t < b.until) setCount((c) => c + 1);
  };
  const goNow = b.kind === 'react' && now >= b.goAt;
  return (
    <button type="button" onPointerDown={tap} className="gx-glass flex min-h-[46vh] w-full select-none flex-col items-center justify-center gap-2 p-5 text-center" style={{ touchAction: 'manipulation', background: goNow && !done ? 'linear-gradient(180deg,#5CD68F,#2E8C55)' : undefined }}>
      <div className="ui-eyebrow">📱 Μάχη Κινητών · {def.icon}</div>
      <div className="ui-title">{def.title}</div>
      <div className="text-sm opacity-80">{def.text}</div>
      {pre && <div className="ui-title text-[64px]">{Math.ceil((b.startAt - now) / 1000)}</div>}
      {!pre && b.kind !== 'react' && <div className="ui-title text-[64px] tabular-nums">{count}</div>}
      {!pre && b.kind !== 'react' && <div className="text-sm">{done ? '✓ Στάλθηκε' : `${Math.max(0, Math.ceil((b.until - now) / 1000))}″`}</div>}
      {!pre && b.kind === 'react' && <div className="ui-title text-[56px]">{early ? '✖ Νωρίς!' : reactMs != null ? `${reactMs} ms` : goNow ? 'ΤΩΡΑ!' : 'Περίμενε…'}</div>}
      {b.kind === 'shake' && !motion && !pre && <div className="text-xs opacity-70">Πάτα μία φορά για να ενεργοποιηθεί το κούνημα· αλλιώς πάτα την οθόνη.</div>}
    </button>
  );
}

export function BossPhone({ cg, sendAction }) {
  const b = cg.boss;
  useTick(!!b && !b.doneAt, 200);
  const pending = React.useRef(0);
  // Δέσμη ανά ~2″ (μία κίνηση, όχι μία ανά πάτημα)
  React.useEffect(() => {
    if (!b || b.doneAt) return undefined;
    const t = setInterval(() => {
      const n = Math.min(40, pending.current);
      if (n > 0 && !b.pausedAt && Date.now() < b.until) { pending.current -= n; sendAction('cg_boss', { value: n }); }
    }, PX.BOSS_WINDOW_MS);
    return () => clearInterval(t);
  }, [b?.at, b?.doneAt, b?.pausedAt]);
  const [mine, setMine] = React.useState(0);
  if (!b) return null;
  const now = b.pausedAt || Date.now(); // 29.1.2 · ΣΤΟΠ
  const pct = Math.round((b.hp / Math.max(1, b.max)) * 100);
  if (b.doneAt) return <div className="gx-glass p-5 text-center"><div className="ui-eyebrow">👹 Ο Τελικός Εχθρός</div><div className="ui-title mt-1">{b.won ? 'ΝΙΚΗΘΗΚΕ! 🎉' : 'Άντεξε…'}</div>{b.won && <div className="one-move up mt-2">+{PX.BOSS_WIN.points} πόντοι</div>}</div>;
  const hit = () => { if (!b.pausedAt && now >= b.startAt && now < b.until) { pending.current += 1; setMine((x) => x + 1); try { navigator.vibrate?.(15); } catch { /* */ } } };
  return (
    <button type="button" onPointerDown={hit} className="gx-glass flex min-h-[46vh] w-full select-none flex-col items-center justify-center gap-3 p-5 text-center" style={{ touchAction: 'manipulation' }}>
      <div className="ui-eyebrow">👹 Ο Τελικός Εχθρός</div>
      <div style={{ fontSize: 96, lineHeight: 1 }}>👹</div>
      <div className="h-4 w-full overflow-hidden rounded-full" style={{ background: 'rgba(255,240,210,.08)' }}><div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'linear-gradient(90deg,#7A1840,#C2305E)' }} /></div>
      <div className="ui-title">{now < b.startAt ? 'Ετοιμάσου…' : 'ΧΤΥΠΑ!'}</div>
      <div className="text-sm opacity-80">Χτυπήματα σου: {mine} · {b.sync ? '✓ συγχρονισμένες' : '⚠ χτυπήστε όλες μαζί'}</div>
    </button>
  );
}

// 27.0.0 · 📸 Paparazzi: όσο κάνει δοκιμασία ΑΛΛΗ παίκτρια, βγάζεις φωτογραφία και πετάγεται αμέσως στην TV.
export function PaparazziButton({ cg, me, sessionCode }) {
  const { pick, busy, err, field } = useSelfieUpload(sessionCode, me?.id, 'snap');
  if (!canSnap(cg, me?.id)) return null;
  return (
    <div className="gx-glass p-3">
      {field}
      <button type="button" onClick={pick} disabled={busy} className="ui-btn ui-btn--primary h-12 w-full text-[16px]">{busy ? 'Ανεβαίνει…' : '📸 Paparazzi — φωτογράφισέ τη για την TV'}</button>
      {err && <div role="alert" className="mt-1 text-[13px] text-[#FF6961]">{err}</div>}
    </div>
  );
}
