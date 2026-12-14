// 35.0.0 · Σκηνοθεσία: κόψιμο πλάνου από το Tablet ή αυτόματα από τη δράση.
import { useEffect, useState } from 'react';
import { getToken } from '@/api/apiClient';
import { pickCam } from '@/lib/cameraShots';

export default function CameraDirector({ sessionCode, players = [], camera, focusPid, updateState }) {
  const [open, setOpen] = useState(false);
  const [cams, setCams] = useState([]);
  const [roles, setRoles] = useState({});
  const [auto, setAuto] = useState(false);
  const code = encodeURIComponent(String(sessionCode || '').toUpperCase());

  useEffect(() => {
    if (!open && !auto) return undefined;
    const load = () => fetch(`/api/camera/${code}/cams`, { cache: 'no-store', headers: { Authorization: `Bearer ${getToken()}` } })
      .then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) setCams(d.cams || []); }).catch(() => {});
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [open, auto, code]);

  // 36.0.0 · το όνομα της κάμερας πάει και στην TV («ΚΑΜΕΡΑ: … · LIVE»)
  const cut = (camId) => updateState({ camera: { live: true, director: true, camId, label: cams.find((c) => c.camId === camId)?.label || '', layout: camera?.layout || 'corner', at: Date.now() } });

  // Αυτόματο: αλλάζει μόνο όταν άλλη κάμερα ταιριάζει καλύτερα.
  const best = auto ? pickCam(cams, roles, focusPid) : null;
  useEffect(() => { if (best && best !== camera?.camId) cut(best); }, [best]); // eslint-disable-line react-hooks/exhaustive-deps

  const btn = 'rounded-xl px-3 py-2 font-bold';
  return (
    <div className="max-w-full text-white">
      <button type="button" className="rounded-full bg-black/70 px-4 py-3 font-bold" aria-expanded={open} onClick={() => setOpen(!open)}>🎥 Πλάνα{auto ? ' · αυτόματο' : ''}</button>
      {open && (
        <div className="mt-2 max-h-[50vh] space-y-2 overflow-y-auto rounded-2xl bg-neutral-900 p-3">
          <label className="flex items-center gap-2"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Αυτόματη σκηνοθεσία</label>
          {!cams.length && <p className="text-sm">Καμία κάμερα. Πρόσθεσε κινητά με το QR της κάμερας από το Στούντιο.</p>}
          {cams.map((c) => (
            <div key={c.camId} className="flex flex-wrap items-center gap-2">
              <span className="min-w-24">{c.online ? '🟢' : '⚪'} {c.label}</span>
              <select aria-label={`Ρόλος: ${c.label}`} className="rounded-xl bg-black p-2" value={roles[c.camId] || ''} onChange={(e) => setRoles({ ...roles, [c.camId]: e.target.value })}>
                <option value="">χωρίς ρόλο</option><option value="wide">Γενικό</option><option value="close">Κοντινό</option>
                {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {/* Χειροκίνητο κόψιμο: υπερισχύει και κλείνει το αυτόματο. */}
              <button type="button" disabled={!c.online} className={`${btn} ${camera?.camId === c.camId ? 'bg-red-600' : 'bg-white/10'} disabled:opacity-40`} onClick={() => { setAuto(false); cut(c.camId); }}>Κόψε</button>
            </div>
          ))}
          {camera?.live && (
            <div className="flex gap-2">
              <button type="button" className={`${btn} bg-white/10`} onClick={() => updateState({ camera: { ...camera, director: true, layout: camera.layout === 'full' ? 'corner' : 'full' } })}>{camera.layout === 'full' ? 'Σε γωνία' : 'Πλήρης οθόνη'}</button>
              <button type="button" className={`${btn} bg-white/10`} onClick={() => { setAuto(false); updateState({ camera: null }); }}>Εκτός TV</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
