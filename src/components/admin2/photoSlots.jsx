import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { fetchOverrides, patchOverrides, uploadMedia } from '@/lib/media';
import { applyMediaOverrides, MODE_MEDIA } from '@/data/brandArt';
import { sectionUrl as coreUrl, withSection } from '@/components/admin2/photoSlotsCore';

export { withSection };
export const sectionUrl = (ov, id) => coreUrl(ov, id, MODE_MEDIA.deal_movie?.sections);
import { IMAGE_ACCEPT } from '@/lib/mediaKind';

// 22.0.0 · Νέο Admin · Φωτογραφίες πάνω στο ίδιο το θέμα.
// Κάθε θέμα έχει 2 θέσεις: «<slot>» (κινητό & Tablet) και «<slot>_tv» (TV 16:9).
// Γράφει στις ίδιες ρυθμίσεις (media_overrides → modeMedia.deal_movie.sections) που διαβάζουν TV, Tablet και κινητά.

const Ctx = createContext(null);

export function PhotoProvider({ children }) {
  const [ov, setOv] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const reload = useCallback(async () => {
    try { const r = await fetchOverrides(); setOv(r?.value || {}); }
    catch { setOv({}); setMsg({ ok: false, text: 'Δεν φορτώθηκαν οι φωτογραφίες.' }); }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  // Γενικό: busyId = ποια θέση δουλεύει, write(cur, url) = πού γράφεται το url στις ρυθμίσεις.
  const save = useCallback(async (busyId, file, write) => {
    setBusy(busyId); setMsg(null);
    try {
      let url = '';
      if (file) {
        const up = await uploadMedia(file);
        if (!up?.url) throw new Error('Ο server δεν επέστρεψε σύνδεσμο.');
        url = up.url;
      }
      const next = await patchOverrides((cur) => write(cur, url));
      applyMediaOverrides(next);
      setOv(next);
      setMsg({ ok: true, text: file ? 'Η φωτογραφία ανέβηκε ✓ — TV, Tablet και κινητά την παίρνουν σε λίγα δευτερόλεπτα.' : 'Η φωτογραφία αφαιρέθηκε ✓' });
    } catch (e) {
      setMsg({ ok: false, text: e.message || 'Το ανέβασμα απέτυχε.' });
    } finally { setBusy(''); }
  }, []);
  const setPhoto = useCallback((id, file) => save(id, file, (cur, url) => withSection(cur, id, url)), [save]);

  return <Ctx.Provider value={{ ov, busy, msg, setMsg, setPhoto, save, reload }}>{children}</Ctx.Provider>;
}

export const usePhotos = () => useContext(Ctx);

// Μία θέση: προεπισκόπηση + Ανέβασμα / Αλλαγή / Αφαίρεση.
export function PhotoSlot({ id, wide = false, label }) {
  const p = usePhotos();
  const input = useRef(null);
  if (!p) return null;
  const url = p.ov ? sectionUrl(p.ov, id) : '';
  const working = p.busy === id;
  return (
    <div className="a2-slot">
      <div className={`a2-slot__frame ${wide ? 'a2-slot__frame--tv' : 'a2-slot__frame--phone'} ${url ? '' : 'is-empty'}`}>
        {url ? <img src={url} alt="" loading="lazy" /> : <span>Χωρίς φωτογραφία</span>}
        {working && <div className="a2-slot__busy">Ανέβασμα…</div>}
      </div>
      <div className="a2-slot__bar">
        <span className={url ? 'a2-ok' : 'a2-miss'}>{url ? '✓' : '✗'} {label || (wide ? 'TV' : 'Κινητό & Tablet')}</span>
        <span className="a2-slot__btns">
          <button type="button" className="a2-mini a2-mini--gold" disabled={!!p.busy} onClick={() => input.current?.click()}>{url ? 'Αλλαγή' : 'Ανέβασμα'}</button>
          {url && <button type="button" className="a2-mini" disabled={!!p.busy} onClick={() => { if (window.confirm('Αφαίρεση της φωτογραφίας από αυτή τη θέση;')) p.setPhoto(id, null); }}>Αφαίρεση</button>}
        </span>
      </div>
      <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) p.setPhoto(id, f); }} />
    </div>
  );
}

// Τα δύο αρχεία ενός θέματος, δίπλα-δίπλα.
export function PhotoPair({ slot }) {
  if (!slot) return null;
  return (
    <div className="a2-pair">
      <PhotoSlot id={`${slot}_tv`} wide />
      <PhotoSlot id={slot} />
    </div>
  );
}

export function PhotoMessage() {
  const p = usePhotos();
  if (!p?.msg) return null;
  return <div className={`a2-toast ${p.msg.ok ? 'is-ok' : 'is-err'}`} role="status" onClick={() => p.setMsg(null)}>{p.msg.text}</div>;
}
