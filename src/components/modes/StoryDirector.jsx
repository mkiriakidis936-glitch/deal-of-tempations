// 34.0.0 · Ο Σκηνοθέτης στο Tablet. Οι προτάσεις μένουν εδώ μέχρι να εγκριθούν.
import { useState } from 'react';
import { proposals, approve, closeScene, finale, stageOf } from '@/lib/story';

async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 640 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.6);
}

const btn = 'rounded-xl px-4 py-3 font-bold disabled:opacity-40';

export default function StoryDirector({ cg, up, players, stopped }) {
  const [open, setOpen] = useState(true); // 36.0.0 · ανοιχτή από την αρχή, όπως στη φωτογραφία του Tablet
  const [skip, setSkip] = useState(0);
  const [draft, setDraft] = useState(null);
  const [withBonus, setWithBonus] = useState(false);
  const history = cg.story?.history || [];
  const list = proposals(cg, players);
  const scene = draft || list[skip % (list.length || 1)];
  const reset = () => { setDraft(null); setWithBonus(false); };
  const send = () => { up((c) => approve(c, scene, players, { withBonus })); reset(); setSkip(0); };

  return (
    <section className="rounded-[22px] border-2 p-4 text-white" style={{ borderColor: 'rgba(232,194,107,.55)', background: 'linear-gradient(180deg,rgba(40,20,48,.92),rgba(14,10,20,.95))' }}>
      <button type="button" className="flex w-full items-center justify-between gap-2 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="text-2xl font-black tracking-wide text-[#E8C26B]">📖 ΠΡΟΤΑΣΗ ΣΚΗΝΗΣ</span>
        <span className="text-base font-bold text-white/70">{stageOf(history.length)} · {history.length} σκηνές {open ? '▲' : '▼'}</span>
      </button>
      {open && !scene && <p className="mt-2">Πρόσθεσε παίκτριες για να ξεκινήσει η ιστορία.</p>}
      {open && scene && (
        <div className="mt-3 space-y-2">
          <p className="text-base text-white/70">Ρόλος: <b className="text-white">{scene.role}</b></p>
          <input aria-label="Τίτλος σκηνής" className="w-full rounded-xl bg-white/10 p-3 text-xl font-black" value={scene.title} onChange={(e) => setDraft({ ...scene, title: e.target.value })} />
          <textarea aria-label="Αφήγηση" rows={3} className="w-full rounded-xl bg-white/10 p-3 text-lg" value={scene.text} onChange={(e) => setDraft({ ...scene, text: e.target.value })} />
          <label className="block text-sm">📷 Εικόνα σκηνής<input type="file" accept="image/*" className="block w-full" onChange={(e) => { const file = e.target.files[0]; if (file) shrink(file).then((image) => setDraft({ ...scene, image })).catch(() => {}); }} /></label>
          {scene.image && <img src={scene.image} alt="" className="max-h-32 rounded-xl" />}
          {!!scene.bonus && <label className="flex items-center gap-2"><input type="checkbox" checked={withBonus} onChange={(e) => setWithBonus(e.target.checked)} /> Ανατροπή: +{scene.bonus} πόντος στην πρωταγωνίστρια</label>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={stopped} className={`${btn} min-h-[64px] flex-[2_1_320px] text-lg font-black text-black`} style={{ background: 'linear-gradient(180deg,#FFF1C4,#E8C26B 55%,#B8892B)', boxShadow: '0 10px 30px rgba(232,194,107,.35)' }} onClick={send}>✅ ΕΓΚΡΙΣΗ ΣΚΗΝΗΣ (ΠΡΟΒΟΛΗ ΣΤΗΝ TV)</button>
            <button type="button" className={`${btn} min-h-[64px] flex-[1_1_200px] bg-[#C2183A] text-lg font-black`} onClick={() => { reset(); setSkip(skip + 1); }}>🔄 ΑΛΛΑΓΗ ΠΡΟΤΑΣΗΣ</button>
            {cg.story?.live && <button type="button" className={`${btn} bg-white/10`} onClick={() => up(closeScene)}>Κλείσιμο σκηνής</button>}
            <button type="button" disabled={!history.length} className={`${btn} bg-white/10`} onClick={() => { setWithBonus(false); setDraft(finale(cg, players)); }}>🏆 Σκηνή φινάλε</button>
          </div>
          {history.slice(-5).reverse().map((h) => <p key={h.at} className="text-sm text-white/60">{h.stage} · {h.title}</p>)}
        </div>
      )}
    </section>
  );
}
