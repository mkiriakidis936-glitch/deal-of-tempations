// 34.5.0 · Tablet: άνοιγμα. TV: αγωνία → αποκάλυψη. Κινητό: τα ιδιωτικά της.
import { useState } from 'react';
import { useTick } from '@/lib/modeKit';
import { openBox, boxById } from '@/lib/surprise';

export function BoxTablet({ up, players, stopped }) {
  const [pid, setPid] = useState('');
  return (
    <div className="flex gap-2 rounded-2xl bg-white/10 p-3 text-white">
      <select aria-label="Παίκτρια για το κουτί" className="flex-1 rounded-xl bg-black/40 p-3" value={pid} onChange={(e) => setPid(e.target.value)}>
        <option value="">📦 Κουτί Έκπληξη για…</option>
        {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <button type="button" className="rounded-xl bg-pink-600 px-4 font-bold disabled:opacity-40" disabled={!pid || stopped} onClick={() => { up((c) => openBox(c, pid, players)); setPid(''); }}>Άνοιξε</button>
    </div>
  );
}

export function BoxTV({ box, players = [], stopped }) {
  const age = box ? Date.now() - box.at : Infinity;
  const show = !stopped && age < 14000;
  useTick(show, 500);
  if (!show) return null;
  const b = boxById(box.id);
  const name = players.find((p) => p.id === box.pid)?.name;
  const opened = age >= 5000;
  return (
    <div role="status" className="fixed inset-0 z-[290] flex flex-col items-center justify-center gap-6 bg-black text-center text-white">
      <p className="text-3xl">{name}</p>
      <p className={`text-[10rem] leading-none ${opened ? '' : 'motion-safe:animate-bounce'}`}>{opened ? b.icon : '📦'}</p>
      {opened ? (<><p className="tracking-[0.4em] text-amber-300">{b.kind.toLocaleUpperCase('el')}</p><h2 className="text-6xl font-black">{b.title}</h2><p className="text-3xl">{b.text}</p></>) : <p className="text-4xl">Τι κρύβει το κουτί;</p>}
    </div>
  );
}

export function BoxPhone({ cg, pid }) {
  const mine = cg?.boxItems?.[pid];
  const fresh = cg?.box?.pid === pid && Date.now() - cg.box.at < 5000; // όχι spoiler πριν την TV
  useTick(fresh, 500);
  if (fresh || (!mine?.missions.length && !mine?.collect.length)) return null;
  return (
    <details className="rounded-2xl bg-white/10 p-4 text-white">
      <summary className="font-bold">📦 Από τα κουτιά σου {mine.collect.join('')}</summary>
      {mine.missions.map((m, i) => <p key={i} className="mt-2 text-sm">🤫 {m}</p>)}
    </details>
  );
}
