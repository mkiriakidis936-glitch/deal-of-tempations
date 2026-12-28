import React, { useEffect, useMemo, useState } from 'react';
import { appApi } from '@/api/apiClient';
import { MEDIA_KEY, fetchOverrides } from '@/lib/media';
import { speakGreek } from '@/components/tv/TVAnnouncer';
import { nameKeyOf, setPronounce } from '@/lib/pronounce';

// 25.1.0 · Προφορά ονομάτων: πώς λέει η φωνή της TV το όνομα κάθε παίκτριας («Μαρία, ήρθε η σειρά σου!»).
export default function Pronounce({ session, volume = 1 }) {
  const [rec, setRec] = useState(null);
  const [map, setMap] = useState({});
  const [names, setNames] = useState([]);
  const [extra, setExtra] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    fetchOverrides().then((r) => { setRec(r); setMap(r?.value?.pronounce || {}); }).catch(() => setMsg('Δεν φορτώθηκαν οι ρυθμίσεις.'));
    appApi.entities.PlayerProfile.filter({}, { limit: 500 }).then((r) => setNames((r.items || []).map((p) => p.playerName || p.name).filter(Boolean))).catch(() => {});
  }, []);
  const list = useMemo(() => {
    const all = [...(session?.state?.players || []).map((p) => p.name), ...names, ...Object.keys(map)].filter(Boolean);
    const seen = new Set();
    return all.filter((n) => { const k = nameKeyOf(n); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.localeCompare(b, 'el'));
  }, [session, names, map]);
  const valOf = (n) => map[n] ?? map[Object.keys(map).find((k) => nameKeyOf(k) === nameKeyOf(n))] ?? '';
  const setVal = (n, v) => setMap((m) => { const o = { ...m }; for (const k of Object.keys(o)) if (nameKeyOf(k) === nameKeyOf(n)) delete o[k]; o[n] = v; return o; });
  const save = async () => {
    try {
      const clean = Object.fromEntries(Object.entries(map).filter(([k, v]) => k.trim() && String(v).trim()));
      const r = rec?.id ? (await fetchOverrides()) || rec : null;
      const value = { ...(r?.value || {}), pronounce: clean };
      if (r?.id) await appApi.entities.AppSetting.update(r.id, { value });
      else setRec(await appApi.entities.AppSetting.create({ key: MEDIA_KEY, value }));
      setPronounce(clean);
      setMsg('Αποθηκεύτηκε ✓ · οι TV το παίρνουν στο επόμενο άνοιγμα.');
    } catch (e) { setMsg(e.message || 'Δεν αποθηκεύτηκε.'); }
  };
  const test = (n) => { const r = speakGreek(`${valOf(n) || n}, ήρθε η σειρά σου!`, { volume }); if (r !== 'ok') setMsg('Δεν βρέθηκε διαθέσιμη ελληνική φωνή.'); };
  return <div className="ns-stack">
    <h3>🗣️ Προφορά ονομάτων</h3>
    <p>Η φωνή της TV λέει τα πραγματικά ονόματα («Μαρία, ήρθε η σειρά σου!»). Αν κάποιο ακούγεται λάθος, γράψε πώς να το πει (π.χ. με τόνο ή συλλαβές).</p>
    <div className="grid gap-2">{list.map((n) => <div key={n} className="flex flex-wrap items-center gap-2">
      <b className="min-w-[9rem]">{n}</b>
      <input aria-label={`Προφορά ${n}`} value={valOf(n)} placeholder={n} maxLength={60} onChange={(e) => setVal(n, e.target.value)} />
      <button type="button" onClick={() => test(n)}>▶ Άκου</button>
    </div>)}</div>
    <div className="flex flex-wrap items-center gap-2"><input aria-label="Νέο όνομα" value={extra} placeholder="Άλλο όνομα…" maxLength={40} onChange={(e) => setExtra(e.target.value)} /><button type="button" disabled={!extra.trim()} onClick={() => { setVal(extra.trim(), ''); setExtra(''); }}>+ Προσθήκη</button></div>
    <div className="ns-tags"><button type="button" className="ns-main" onClick={save}>Αποθήκευση προφοράς</button></div>
    {msg && <p>{msg}</p>}
  </div>;
}
