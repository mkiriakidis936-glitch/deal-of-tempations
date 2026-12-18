import React, { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { appApi, request } from '@/api/apiClient';

// 29.0.0 · 💎 VIP προσκλήσεις από την αρχή: μία προσωπική πρόσκληση ΑΝΑ ΚΟΠΕΛΑ (μαύρο-χρυσό, φάκελος με σφραγίδα).
// Για εξαιρετικές περιπτώσεις και παρέες κοριτσιών χωρίς όρια. Η φόρμα της καταλήγει στις Αιτήσεις όπως όλες.
const linkOf = (inv) => (inv?.token ? `${window.location.origin}/vip/${inv.token}` : '');
const shareText = (inv) => `💎 ${inv.guestName}, έχεις μια προσωπική VIP πρόσκληση στο DEAL OF TEMPATIONS${inv.eventDate ? ` · ${inv.eventDate}` : ''}: ${linkOf(inv)}`;

export default function AdminDigitalInvitations({initialEventId}) {
  const [events,setEvents]=useState([]);
  const [dotEventId,selectEvent]=useState(initialEventId||'');
  useEffect(()=>{appApi.entities.DotEvent.filter({},{limit:1000}).then(({items})=>setEvents(items.filter(e=>['prep','arrival'].includes(e.status)))).catch(e=>setMsg(e.message));},[]);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ guestName: '', eventDate: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [qr, setQr] = useState('');
  const load = useCallback(async () => {
    try {
      const { items: rows } = await appApi.entities.VIPInvitation.filter({}, { sort: '-created_date', limit: 200 });
      setItems((rows || []).filter((x) => x.v29));
    } catch (e) { setMsg(e?.message || 'Δεν φορτώθηκαν οι προσκλήσεις.'); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const visible=dotEventId ? items.filter(i=>i.dotEventId===dotEventId) : items;
  const create = async () => {
    setBusy(true); setMsg('');
    try {
      const inv = await request('POST', '/api/entities/vip-invitations', {...form,dotEventId,eventDate:form.eventDate||events.find(e=>e.id===dotEventId)?.date||''});
      setForm({ guestName: '', eventDate: form.eventDate, note: form.note });
      setMsg(`✓ Έτοιμη η πρόσκληση για ${inv.guestName}`);
      setQr(inv.id);
      await load();
    } catch (e) { setMsg(e?.message || 'Δεν δημιουργήθηκε.'); }
    setBusy(false);
  };
  const remove = async (inv) => {
    if (!window.confirm(`Διαγραφή της πρόσκλησης της ${inv.guestName}; Το link σταματά να δουλεύει (και φεύγει η αίτησή της αν δεν έχει εγκριθεί).`)) return;
    try { await request('DELETE', `/api/entities/vip-invitations/${inv.id}`); await load(); } catch (e) { setMsg(e?.message || 'Δεν διαγράφηκε.'); }
  };
  const copy = async (inv) => { try { await navigator.clipboard.writeText(linkOf(inv)); setMsg(`✓ Αντιγράφηκε το link της ${inv.guestName}`); } catch { window.prompt('Αντέγραψε το link:', linkOf(inv)); } };
  const inp = 'w-full rounded-xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_30%,transparent)] bg-black/40 px-3 py-2 text-sm text-white';
  return (
    <div className="a2-page space-y-4">
      <div className="rounded-3xl p-5" style={{ background: 'linear-gradient(135deg,var(--pg-17110a,#17110A),var(--pg-050403,#050403))', border: '1px solid rgba(232,194,107,.55)' }}>
        <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-[color:var(--pg-e8c26b,#E8C26B)]">💎 VIP · χωρίς όρια</div>
        <h2 className="mt-1 font-heading text-2xl text-[color:var(--pg-f7e3a8,#F7E3A8)]">Νέα προσωπική πρόσκληση</h2>
        <p className="mt-1 text-sm text-white/65">Ένα link για κάθε κοπέλα. Ανοίγει σαν φάκελος με σφραγίδα, με το όνομά της. Η φόρμα ρωτά τι θέλει να της τύχει οπωσδήποτε και μυστικά για τις άλλες· το 18+ και η λέξη ΣΤΟΠ μένουν πάντα. Στο Tablet πατάς «💎 VIP» για VIP βραδιά.</p>
        <label className="mt-4 grid gap-2 text-sm">Διοργάνωση
          <select className={inp} value={dotEventId} onChange={e=>{selectEvent(e.target.value);setMsg('');setQr('');setForm(old=>({...old,eventDate:''}));}}>
            <option value="">Χωρίς σύνδεση · όλες οι προσκλήσεις</option>
            {events.map(e=><option key={e.id} value={e.id}>{e.title} · {e.room_code} {e.date?.replace('T',' ')}</option>)}
          </select>
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <input className={inp} value={form.guestName} maxLength={60} onChange={(e) => setForm({ ...form, guestName: e.target.value })} placeholder="Όνομα κοπέλας *" />
          <input className={inp} value={form.eventDate} maxLength={60} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} placeholder="Πότε (π.χ. Σάββατο 20/12 · 21:00)" />
          <input className={inp} value={form.note} maxLength={300} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Προσωπικό μήνυμα (προαιρετικό)" />
        </div>
        <button type="button" disabled={busy || !form.guestName.trim() || (!!dotEventId && !events.some(e=>e.id===dotEventId))} onClick={create} className="mt-3 h-12 w-full rounded-full bg-gradient-to-r from-[color:var(--pg-f7e3a8,#F7E3A8)] via-[color:var(--pg-e8c26b,#E8C26B)] to-[color:var(--pg-b8892b,#B8892B)] font-black text-black disabled:opacity-40">💌 Δημιουργία πρόσκλησης</button>
        {msg && <p className="mt-2 text-sm text-[color:var(--pg-f7e3a8,#F7E3A8)]">{msg}</p>}
      </div>

      <div className="space-y-2">
        <div className="text-sm font-bold text-white/70">Προσκλήσεις ({visible.length}) · ✅ = συμπλήρωσε τη φόρμα (δες Παίκτριες → Αιτήσεις)</div>
        {!visible.length && <p className="text-sm text-white/50">Καμία ακόμα.</p>}
        {visible.map((inv) => (
          <div key={inv.id} className="rounded-2xl bg-black/30 p-3" style={{ border: '1px solid rgba(232,194,107,.25)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">{inv.submittedAt ? '✅' : '✉️'} {inv.guestName}{inv.roomCode?' · '+inv.roomCode:''}{inv.eventDate ? <span className="ml-2 text-xs font-normal text-white/60">{inv.eventDate}</span> : null}</div>
                <div className="truncate text-xs text-white/45">{linkOf(inv)}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" className="a2-mini a2-mini--gold" onClick={() => copy(inv)}>Αντιγραφή</button>
                <a className="a2-mini" href={`https://wa.me/?text=${encodeURIComponent(shareText(inv))}`} target="_blank" rel="noreferrer">WhatsApp</a>
                <button type="button" className="a2-mini" onClick={() => setQr(qr === inv.id ? '' : inv.id)}>QR</button>
                <a className="a2-mini" href={linkOf(inv)} target="_blank" rel="noreferrer">Άνοιγμα</a>
                <button type="button" className="a2-mini" onClick={() => remove(inv)}>Διαγραφή</button>
              </div>
            </div>
            {qr === inv.id && <div className="mt-3 inline-block rounded-2xl bg-white p-3"><QRCodeSVG value={linkOf(inv)} size={168} /></div>}
          </div>
        ))}
      </div>
    </div>
  );
}
