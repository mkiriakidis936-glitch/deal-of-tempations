import React, { useEffect, useRef, useState } from 'react';
import { appApi } from '@/api/apiClient';
import { uploadMedia } from '@/lib/media';
import { getActiveSessionCode } from '@/lib/activeSession';
import { loadWardrobe, saveWardrobe } from '@/lib/giftWardrobe';
import { newGift, prefsSummary, GIFT_COLORS, fits } from '@/lib/gifts';
import { SHOE_STYLES } from '@/data/modes/movieMedia';

// 20.0.0 · 🎁 ΝΤΟΥΛΑΠΑ ΔΩΡΩΝ (Admin → Καλεσμένες): τα αληθινά δώρα της βραδιάς (φωτογραφία, νούμερο, στυλ, χρώμα, για ποια)
// + οι απαντήσεις κάθε καλεσμένης από το κινητό (νούμερο, στυλ, χρώματα, τακούνι) ώστε να αγοράσεις τα σωστά.
// Στο παιχνίδι: η νικήτρια διαλέγει 1 από 3 κλειστά κουτιά ΜΟΝΟ με δώρα στο νούμερό της· η TV δείχνει τη φωτογραφία του δώρου.
export default function GiftWardrobe() {
  const [rec, setRec] = useState({ id: null, list: [] });
  const [session, setSession] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);
  const target = useRef(null);

  const reload = async () => {
    try { setRec(await loadWardrobe()); } catch (e) { setMsg(e.message || 'Δεν φορτώθηκε.'); }
    try {
      const code = await getActiveSessionCode({ real: true }); // 10.0.1 · όχι η πρόβα
      if (code) { const { items } = await appApi.entities.GameSession.filter({ sessionCode: code }, { sort: '-created_date', limit: 1 }); setSession(items?.[0] || null); }
    } catch { /* χωρίς βραδιά */ }
  };
  useEffect(() => { reload(); }, []);

  const save = async (list) => {
    setBusy('save'); setMsg('');
    try { const r = await saveWardrobe(rec.id, list); setRec({ id: rec.id || r?.id || null, list }); setMsg('Αποθηκεύτηκε ✓'); }
    catch (e) { setMsg(e.message || 'Δεν αποθηκεύτηκε.'); }
    setBusy('');
  };
  const patch = (id, p) => setRec((r) => ({ ...r, list: r.list.map((g) => (g.id === id ? { ...g, ...p } : g)) }));
  const onPhoto = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    const id = target.current;
    if (!f || !id) return;
    setBusy(id);
    try { const up = await uploadMedia(f); if (up?.url) { const list = rec.list.map((g) => (g.id === id ? { ...g, photo: up.url } : g)); await save(list); } }
    catch (err) { setMsg(err.message || 'Η φωτογραφία δεν ανέβηκε.'); }
    setBusy('');
  };

  const players = session?.state?.players || [];
  const answers = prefsSummary(players, session?.state?.giftPrefs || {});
  const free = rec.list.filter((g) => !g.used);
  const input = 'w-full rounded-xl bg-black/30 px-2 py-1.5 text-[14px] text-white ring-1 ring-white/15';

  return (
    <div className="space-y-5 text-white">
      <div>
        <h2 className="text-xl font-black">🎁 Ντουλάπα Δώρων</h2>
        <p className="text-sm opacity-70">Πρόσθεσε τα αληθινά δώρα (π.χ. παπούτσια) με φωτογραφία και νούμερο. Στο παιχνίδι, η νικήτρια διαλέγει από 3 κλειστά κουτιά — μόνο με δώρα στο νούμερό της — και η TV δείχνει τη φωτογραφία του δώρου.</p>
      </div>

      <section className="space-y-2 rounded-3xl bg-white/5 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black">👭 Τι απάντησαν οι καλεσμένες {session ? `· βραδιά ${session.sessionCode}` : ''}</h3>
          <span className="text-xs opacity-60">Οι απαντήσεις έρχονται από το κινητό της καθεμιάς («🎁 Για το δώρο σου»).</span>
        </div>
        {!answers.length ? <p className="text-sm opacity-60">Καμία ενεργή βραδιά με καλεσμένες ακόμα.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs opacity-60"><tr><th className="py-1 pr-2">Καλεσμένη</th><th className="pr-2">Νο</th><th className="pr-2">Στυλ</th><th className="pr-2">Χρώματα</th><th className="pr-2">Τακούνι</th><th className="pr-2">Ποτέ</th><th>Δώρα που ταιριάζουν</th></tr></thead>
              <tbody>
                {answers.map((a) => (
                  <tr key={a.pid} className="border-t border-white/10">
                    <td className="py-1.5 pr-2 font-semibold">{a.name}</td>
                    {a.done ? <>
                      <td className="pr-2 font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">{a.size}</td>
                      <td className="pr-2">{a.styles.join(', ') || '—'}</td>
                      <td className="pr-2">{a.colors.join(', ') || '—'}</td>
                      <td className="pr-2">{a.heel || '—'}</td>
                      <td className="pr-2">{a.never || '—'}</td>
                      <td>{free.filter((g) => fits(g, session.state.giftPrefs[a.pid])).length}</td>
                    </> : <td colSpan={6} className="text-white/50">δεν απάντησε ακόμα</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setRec((r) => ({ ...r, list: [...r.list, newGift()] }))} className="h-11 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-5 font-black text-black">＋ Νέο δώρο</button>
          <button type="button" disabled={busy === 'save'} onClick={() => save(rec.list)} className="h-11 rounded-full bg-white/15 px-5 font-black disabled:opacity-50">💾 Αποθήκευση</button>
          <span className="text-sm opacity-70">{rec.list.length} δώρα · {free.length} διαθέσιμα</span>
          {msg && <span role="status" className="text-sm text-[#7BE495]">{msg}</span>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhoto} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rec.list.map((g) => (
            <div key={g.id} className={`space-y-2 rounded-2xl p-3 ${g.used ? 'bg-white/5 opacity-60' : 'bg-white/10'}`}>
              <button type="button" onClick={() => { target.current = g.id; fileRef.current?.click(); }} className="grid aspect-[4/5] w-full place-items-center overflow-hidden rounded-xl bg-black/40 text-sm text-white/60">
                {busy === g.id ? 'Ανέβασμα…' : g.photo ? <img src={g.photo} alt="" className="h-full w-full object-cover" /> : '📷 Φωτογραφία δώρου'}
              </button>
              <input className={input} placeholder="Τι είναι; (π.χ. Γούνινες παντόφλες γκρι)" value={g.title} onChange={(e) => patch(g.id, { title: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className={input} inputMode="decimal" placeholder="Νούμερο (κενό = για όλες)" value={g.size} onChange={(e) => patch(g.id, { size: e.target.value.replace(/[^0-9.,]/g, '').replace(',', '.') })} />
                <select className={input} value={g.style} onChange={(e) => patch(g.id, { style: e.target.value })}>
                  <option value="">Στυλ —</option>
                  {SHOE_STYLES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
                </select>
                <select className={input} value={g.color} onChange={(e) => patch(g.id, { color: e.target.value })}>
                  <option value="">Χρώμα —</option>
                  {GIFT_COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input className={input} placeholder="Για ποια; (όνομα ή κενό)" value={g.forName} onChange={(e) => patch(g.id, { forName: e.target.value })} />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" checked={!!g.used} onChange={(e) => patch(g.id, { used: e.target.checked })} /> Δόθηκε</label>
                <button type="button" onClick={() => { if (window.confirm(`Διαγραφή «${g.title || 'δώρο'}»;`)) save(rec.list.filter((x) => x.id !== g.id)); }} className="text-[#FF8A80] underline">Διαγραφή</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
