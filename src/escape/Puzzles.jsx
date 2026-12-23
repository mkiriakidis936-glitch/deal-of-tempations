// 22.0.0 · PUZZLE BUILDER (20 γρίφοι) & DIGITAL LOCKS (10 κλειδαριές) · widgets για κινητό / TV / προεπισκόπηση.
import React, { useMemo, useRef, useState } from 'react';
import { SYMBOL_SET, COLOR_SET, puzzleType } from './types';

const shuffleBy = (arr, seed) => { const a = [...arr]; let s = seed || 7; for (let i = a.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const seedOf = (id) => [...String(id)].reduce((s, c) => s + c.charCodeAt(0), 1);

// ---------- Κλειδαριές (για γρίφους με απάντηση κειμένου) ----------
function Keypad({ onSubmit, letters = false }) {
  const [v, setV] = useState('');
  const keys = letters ? 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'.split('') : '123456789'.split('').concat(['⌫', '0', '✔']);
  const press = (k) => (k === '⌫' ? setV(v.slice(0, -1)) : k === '✔' ? (onSubmit(v), setV('')) : setV((v + k).slice(0, 16)));
  return <div className="esk"><div className="esk-screen">{v || '—'}</div><div className={`esk-keys${letters ? ' is-letters' : ''}`}>{keys.map((k) => <button key={k} type="button" onClick={() => press(k)}>{k}</button>)}</div>{letters && <div className="esk-row"><button type="button" onClick={() => setV(v.slice(0, -1))}>⌫</button><button type="button" onClick={() => { onSubmit(v); setV(''); }}>✔ ΑΝΟΙΓΜΑ</button></div>}</div>;
}
function Dials({ count = 4, onSubmit, set = '0123456789'.split(''), safe = false }) {
  const [v, setV] = useState(Array(count).fill(0));
  const turn = (i, d) => setV(v.map((x, j) => (j === i ? (x + d + set.length) % set.length : x)));
  return <div className={`esd${safe ? ' is-safe' : ''}`}><div className="esd-row">{v.map((x, i) => <div key={i} className="esd-dial"><button type="button" onClick={() => turn(i, 1)}>▲</button><b>{set[x]}</b><button type="button" onClick={() => turn(i, -1)}>▼</button></div>)}</div><button type="button" className="esd-go" onClick={() => onSubmit(v.map((x) => set[x]).join(''))}>{safe ? '⟳ ΑΝΟΙΓΜΑ ΧΡΗΜΑΤΟΚΙΒΩΤΙΟΥ' : '🔓 ΑΝΟΙΓΜΑ'}</button></div>;
}
function SeqPick({ set, onSubmit, render, max = 8 }) {
  const [v, setV] = useState([]);
  return <div className="ess"><div className="ess-out">{v.length ? v.map((x, i) => <span key={i}>{render(x)}</span>) : '—'}</div><div className="ess-set">{set.map((x) => <button key={x} type="button" onClick={() => setV([...v, x].slice(0, max))}>{render(x)}</button>)}</div><div className="esk-row"><button type="button" onClick={() => setV(v.slice(0, -1))}>⌫</button><button type="button" onClick={() => { onSubmit(v.join(',')); setV([]); }}>✔</button></div></div>;
}
function Switches({ count = 6, onSubmit }) {
  const [v, setV] = useState(Array(count).fill(0));
  return <div className="esw"><div className="esw-row">{v.map((x, i) => <button key={i} type="button" className={x ? 'is-on' : ''} onClick={() => setV(v.map((y, j) => (j === i ? 1 - y : y)))}>{x ? 'ON' : 'OFF'}</button>)}</div><button type="button" className="esd-go" onClick={() => onSubmit(v.join(''))}>⚡ ΕΝΕΡΓΟΠΟΙΗΣΗ</button></div>;
}
function ItemLock({ p, inventory = [], onSubmit, kind }) {
  const need = p.needItems || [];
  const have = need.filter((id) => inventory.some((x) => x.id === id));
  return <div className="esi"><p>{kind === 'card' ? '💳 Πέρασε την κάρτα πρόσβασης' : kind === 'multi' ? `🗝 Χρειάζονται ${need.length} κλειδιά · έχετε ${have.length}` : '🗝 Χρησιμοποίησε το ψηφιακό κλειδί'}</p><button type="button" className={`esd-go${kind === 'card' ? ' esi-swipe' : ''}`} disabled={have.length < need.length} onClick={() => onSubmit('key')}>{kind === 'card' ? '▭ SWIPE' : '🔓 ΞΕΚΛΕΙΔΩΜΑ'}</button></div>;
}
export function LockInput({ p, onSubmit, inventory }) {
  const len = Math.max(3, Math.min(8, p.len || String(p.answer || '').split('|')[0].replace(/,/g, '').length || 4));
  switch (p.lock) {
    case 'safe': return <Dials count={len} safe onSubmit={onSubmit} />;
    case 'padlock': return <Dials count={len} onSubmit={onSubmit} />;
    case 'letters': return <Keypad letters onSubmit={onSubmit} />;
    case 'symbols': return <SeqPick set={SYMBOL_SET} render={(x) => x} onSubmit={onSubmit} />;
    case 'colors': return <SeqPick set={COLOR_SET.map((c) => c[0])} render={(x) => <i className="esc-dot" style={{ background: COLOR_SET.find((c) => c[0] === x)[1] }} />} onSubmit={onSubmit} />;
    case 'switches': return <Switches count={len} onSubmit={onSubmit} />;
    case 'card': case 'key': case 'multi': return <ItemLock p={p} kind={p.lock} inventory={inventory} onSubmit={onSubmit} />;
    case 'keypad': return <Keypad onSubmit={onSubmit} />;
    default: return <TextIn onSubmit={onSubmit} />;
  }
}
function TextIn({ onSubmit, ph = 'Απάντηση…' }) {
  const [v, setV] = useState('');
  return <form className="esk-row" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onSubmit(v.trim()); setV(''); } }}><input className="ui-input" value={v} onChange={(e) => setV(e.target.value)} placeholder={ph} aria-label="Απάντηση" /><button type="submit">✔</button></form>;
}

// ---------- Διαδραστικοί γρίφοι ----------
function ImageTaps({ src, need, onSubmit, multi }) {
  const [pts, setPts] = useState([]);
  const ref = useRef(null);
  const tap = (e) => { const b = ref.current.getBoundingClientRect(); const q = { x: ((e.clientX - b.left) / b.width) * 100, y: ((e.clientY - b.top) / b.height) * 100 }; const next = multi ? [...pts, q] : [q]; setPts(next); if (!multi || next.length >= need) { onSubmit(next); if (multi) setPts([]); } };
  return <div ref={ref} className="esim" onClick={tap} role="button" tabIndex={0} aria-label="Πάτησε πάνω στην εικόνα">{src ? <img src={src} alt="" draggable={false} /> : <p>Χωρίς εικόνα</p>}{pts.map((q, i) => <i key={i} className="esim-pt" style={{ left: q.x + '%', top: q.y + '%' }} />)}{multi && <b className="esim-n">{pts.length}/{need}</b>}</div>;
}
function Tiles({ src, n = 3, sliding, onDone, seed }) {
  const N = n * n;
  const start = useMemo(() => { let a = shuffleBy([...Array(N).keys()], seed); if (a.every((x, i) => x === i)) a = [...a.slice(1), a[0]]; return a; }, [N, seed]);
  const [t, setT] = useState(start); const [sel, setSel] = useState(null);
  const done = t.every((x, i) => x === i);
  const click = (i) => {
    if (done) return;
    let next = t;
    if (sliding) { const e = t.indexOf(N - 1); const adj = [e - 1, e + 1, e - n, e + n].filter((j) => j >= 0 && j < N && !(Math.abs((j % n) - (e % n)) > 1)); if (!adj.includes(i)) return; next = [...t]; [next[i], next[e]] = [next[e], next[i]]; }
    else if (sel == null) { setSel(i); return; } else { next = [...t]; [next[i], next[sel]] = [next[sel], next[i]]; setSel(null); }
    setT(next); if (next.every((x, k) => x === k)) onDone();
  };
  return <div className="est" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>{t.map((x, i) => <button key={i} type="button" onClick={() => click(i)} className={`${sel === i ? 'is-sel' : ''}${sliding && x === N - 1 && !done ? ' is-empty' : ''}`} style={src ? { backgroundImage: `url("${src}")`, backgroundSize: `${n * 100}% ${n * 100}%`, backgroundPosition: `${((x % n) / (n - 1)) * 100}% ${(Math.floor(x / n) / (n - 1)) * 100}%` } : undefined}>{src ? '' : x + 1}</button>)}</div>;
}
function Memory({ cards, onDone, seed }) {
  const deck = useMemo(() => shuffleBy([...cards, ...cards].map((c, i) => ({ c, k: i })), seed), [cards, seed]);
  const [open, setOpen] = useState([]); const [got, setGot] = useState([]);
  const click = (i) => {
    if (open.includes(i) || got.includes(i) || open.length === 2) return;
    const o = [...open, i]; setOpen(o);
    if (o.length === 2) setTimeout(() => { if (deck[o[0]].c === deck[o[1]].c) { const g = [...got, ...o]; setGot(g); if (g.length === deck.length) onDone(); } setOpen([]); }, 700);
  };
  return <div className="esm">{deck.map((d, i) => <button key={i} type="button" onClick={() => click(i)} className={open.includes(i) || got.includes(i) ? 'is-open' : ''}>{open.includes(i) || got.includes(i) ? (/^https?:|^\//.test(d.c) ? <img src={d.c} alt="" /> : d.c) : '?'}</button>)}</div>;
}
function Maze({ grid, onDone }) {
  const rows = (grid || 'S..#\n.#..\n...E').split('\n');
  const find = (ch) => { for (let y = 0; y < rows.length; y++) { const x = rows[y].indexOf(ch); if (x >= 0) return [x, y]; } return [0, 0]; };
  const [pos, setPos] = useState(find('S')); const end = find('E');
  const move = (dx, dy) => { const x = pos[0] + dx, y = pos[1] + dy; if (y < 0 || y >= rows.length || x < 0 || x >= rows[y].length || rows[y][x] === '#') return; setPos([x, y]); if (x === end[0] && y === end[1]) onDone(); };
  return <div className="esz"><div className="esz-grid" style={{ gridTemplateColumns: `repeat(${rows[0].length},1fr)` }}>{rows.flatMap((r, y) => r.split('').map((c, x) => <i key={x + ':' + y} className={c === '#' ? 'is-wall' : c === 'E' ? 'is-end' : ''}>{pos[0] === x && pos[1] === y ? '●' : ''}</i>))}</div><div className="esz-pad"><button type="button" onClick={() => move(0, -1)}>▲</button><button type="button" onClick={() => move(-1, 0)}>◀</button><button type="button" onClick={() => move(1, 0)}>▶</button><button type="button" onClick={() => move(0, 1)}>▼</button></div></div>;
}
function Discs({ rings = ['☾☀✦♢△◯', '123456', 'ΑΒΓΔΕΖ'], onSubmit }) {
  const [v, setV] = useState(rings.map(() => 0));
  return <div className="esdisc">{rings.map((r, i) => { const chars = [...r]; return <div key={i} className="esdisc-ring" style={{ '--s': 1 - i * 0.22 }}><button type="button" onClick={() => setV(v.map((x, j) => (j === i ? (x + chars.length - 1) % chars.length : x)))}>⟲</button><b>{chars[v[i]]}</b><button type="button" onClick={() => setV(v.map((x, j) => (j === i ? (x + 1) % chars.length : x)))}>⟳</button></div>; })}<button type="button" className="esd-go" onClick={() => onSubmit(rings.map((r, i) => [...r][v[i]]).join(''))}>◎ ΕΥΘΥΓΡΑΜΜΙΣΗ</button></div>;
}
function Wires({ left = ['A', 'B', 'C', 'D'], right = ['1', '2', '3', '4'], onSubmit }) {
  const [sel, setSel] = useState(null); const [map, setMap] = useState({});
  const cols = ['#FF3B5C', '#45D98A', '#F2C94C', '#F5F5F5', '#FF9F0A', '#8E6B1F'];
  return <div className="eswire"><div className="eswire-cols"><div>{left.map((l, i) => <button key={l} type="button" className={sel === l ? 'is-sel' : ''} style={{ borderColor: cols[i % cols.length] }} onClick={() => setSel(l)}>{l}{map[l] ? ` → ${map[l]}` : ''}</button>)}</div><div>{right.map((r) => <button key={r} type="button" onClick={() => { if (sel) { setMap({ ...map, [sel]: r }); setSel(null); } }}>{r}</button>)}</div></div><button type="button" className="esd-go" disabled={Object.keys(map).length < left.length} onClick={() => onSubmit(left.map((l) => `${l}${map[l]}`).join(','))}>🔌 ΣΥΝΔΕΣΗ</button></div>;
}
function Reveal({ src, text, tool, onSubmit }) {
  const [on, setOn] = useState(false);
  return <div className="esrev"><div className={`esrev-box${on ? ' is-on' : ''}`}>{src && <img src={src} alt="" />}<p>{on ? text : '· · ·'}</p></div><button type="button" disabled={!tool} onClick={() => setOn(!on)}>🔦 {tool ? 'Χρήση εργαλείου' : 'Χρειάζεται εργαλείο'}</button><TextIn onSubmit={onSubmit} /></div>;
}

// ---------- Κοινό widget ----------
export default function PuzzleWidget({ p, onAnswer, onPress, onScan, inventory = [], info = [], run }) {
  const kind = puzzleType(p.type)[3];
  const seed = seedOf(p.id);
  const done = () => onAnswer('done');
  const head = <>{p.photo && !['hidden', 'diff', 'jigsaw', 'sliding'].includes(p.type) && <img className="esp-photo" src={p.photo} alt="" />}{p.prompt && <p className="esp-prompt">{p.prompt}</p>}{p.audio && <audio src={p.audio} controls className="esp-audio" />}{info.map((s, i) => <div key={i} className="esp-info">{s.photo && <img src={s.photo} alt="" />}{s.text}</div>)}</>;
  let body;
  if (p.type === 'hidden') body = <ImageTaps src={p.photo || p.data?.image} need={1} onSubmit={onAnswer} />;
  else if (p.type === 'diff') body = <ImageTaps src={p.photo || p.data?.image} need={p.data?.n || (p.data?.spots || []).length || 1} multi onSubmit={onAnswer} />;
  else if (p.type === 'jigsaw') body = <Tiles src={p.photo || p.data?.image} n={+p.data?.size || 3} seed={seed} onDone={done} />;
  else if (p.type === 'sliding') body = <Tiles src={p.photo || p.data?.image} n={+p.data?.size || 3} sliding seed={seed} onDone={done} />;
  else if (p.type === 'memory') body = <Memory cards={(p.data?.cards || []).length ? p.data.cards : ['☾', '☀', '✦', '♢', '△', '◯']} seed={seed} onDone={done} />;
  else if (p.type === 'maze') body = <Maze grid={p.data?.grid} onDone={done} />;
  else if (p.type === 'discs') body = <Discs rings={(p.data?.rings || []).length ? p.data.rings : undefined} onSubmit={onAnswer} />;
  else if (p.type === 'wires') body = <Wires left={p.data?.left?.length ? p.data.left : undefined} right={p.data?.right?.length ? p.data.right : undefined} onSubmit={onAnswer} />;
  else if (p.type === 'message') body = <Reveal src={p.data?.image} text={p.data?.hidden || ''} tool={!p.data?.tool || inventory.some((x) => x.id === p.data.tool)} onSubmit={onAnswer} />;
  else if (p.type === 'symbols' && !p.lock) body = <SeqPick set={SYMBOL_SET} render={(x) => x} onSubmit={onAnswer} />;
  else if (p.type === 'colors' && !p.lock) body = <SeqPick set={COLOR_SET.map((c) => c[0])} render={(x) => <i className="esc-dot" style={{ background: COLOR_SET.find((c) => c[0] === x)[1] }} />} onSubmit={onAnswer} />;
  else if (p.type === 'order' && !p.lock) body = <SeqPick set={p.data?.options?.length ? p.data.options : ['1', '2', '3', '4']} render={(x) => x} max={(p.data?.options || []).length || 8} onSubmit={onAnswer} />;
  else if (kind === 'codes') body = <><p className="esp-prompt">Βρέθηκαν {run?.progress?.[p.id] ?? (p.data?.codes || []).filter((c) => (run?.codes || []).includes(String(c).toLowerCase())).length}/{p.data?.n ?? (p.data?.codes || []).length}</p><TextIn ph="Κωδικός από QR / αντικείμενο…" onSubmit={onScan} /></>;
  else if (kind === 'press') body = <button type="button" className="esd-go es-press" onClick={onPress}>⏺ ΤΩΡΑ!</button>;
  else if (p.type === 'audio' && (p.data?.options || []).length) body = <div className="ess-set">{p.data.options.map((o) => <button key={o} type="button" onClick={() => onAnswer(o)}>{o}</button>)}</div>;
  else body = <LockInput p={p} onSubmit={onAnswer} inventory={inventory} />;
  return <div className="esp">{head}{body}</div>;
}
