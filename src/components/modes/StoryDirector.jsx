// 34.0.0 · Ο Σκηνοθέτης στο Tablet. Οι προτάσεις μένουν εδώ μέχρι να εγκριθούν.
import { useState } from 'react';
import { proposals, approve, closeScene, finale, stageOf } from '@/lib/story';

const btn = 'rounded-xl px-4 py-3 font-bold disabled:opacity-40';

export default function StoryDirector({ cg, up, players, stopped }) {
  const [open, setOpen] = useState(false);
  const [skip, setSkip] = useState(0);
  const [draft, setDraft] = useState(null);
  const [withBonus, setWithBonus] = useState(false);
  const history = cg.story?.history || [];
  const list = proposals(cg, players);
  const scene = draft || list[skip % (list.length || 1)];
  const reset = () => { setDraft(null); setWithBonus(false); };
  const send = () => { up((c) => approve(c, scene, players, { withBonus })); reset(); setSkip(0); };

  return (
    <section className="rounded-2xl border border-white/15 bg-black/50 p-3 text-white">
      <button type="button" className="w-full text-left font-bold" aria-expanded={open} onClick={() => setOpen(!open)}>
        🎬 Σκηνοθέτης · {stageOf(history.length)} · {history.length} σκηνές {open ? '▲' : '▼'}
      </button>
      {open && !scene && <p className="mt-2">Πρόσθεσε παίκτριες για να ξεκινήσει η ιστορία.</p>}
      {open && scene && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-white/60">Πρόταση · ρόλος: {scene.role}</p>
          <input aria-label="Τίτλος σκηνής" className="w-full rounded-xl bg-white/10 p-3 font-bold" value={scene.title} onChange={(e) => setDraft({ ...scene, title: e.target.value })} />
          <textarea aria-label="Αφήγηση" rows={4} className="w-full rounded-xl bg-white/10 p-3" value={scene.text} onChange={(e) => setDraft({ ...scene, text: e.target.value })} />
          {!!scene.bonus && <label className="flex items-center gap-2"><input type="checkbox" checked={withBonus} onChange={(e) => setWithBonus(e.target.checked)} /> Ανατροπή: +{scene.bonus} πόντος στην πρωταγωνίστρια</label>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={stopped} className={`${btn} bg-emerald-700`} onClick={send}>✅ Έγκριση & TV</button>
            <button type="button" className={`${btn} bg-white/10`} onClick={() => { reset(); setSkip(skip + 1); }}>✖ Απόρριψη, άλλη</button>
            {cg.story?.live && <button type="button" className={`${btn} bg-white/10`} onClick={() => up(closeScene)}>Κλείσιμο σκηνής</button>}
            <button type="button" disabled={!history.length} className={`${btn} bg-white/10`} onClick={() => { setWithBonus(false); setDraft(finale(cg, players)); }}>🏆 Σκηνή φινάλε</button>
          </div>
          {history.slice(-5).reverse().map((h) => <p key={h.at} className="text-sm text-white/60">{h.stage} · {h.title}</p>)}
        </div>
      )}
    </section>
  );
}
