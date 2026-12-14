import { useState } from 'react';
import { recapSlides, makeRecapVideo } from '@/lib/recapVideo';
import { montageSlides, botPortrait } from '@/lib/nightMontage';
import { ranking } from '@/lib/campaignEngine';
import { selfieById } from '@/lib/selfies';

export default function RecapVideo({ cg, players, snaps = [] }) {
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [photos, setPhotos] = useState([]);
  const [music, setMusic] = useState(null);
  const make = async () => {
    setBusy(true); setError('');
    try {
      // 36.1.0 · αυτόματα: σέλφι με τη σειρά της κατάταξης + Paparazzi της βραδιάς (με λεζάντα)· ό,τι διαλέξεις έρχεται μετά
      const rank = ranking(cg, players, { final: cg.status === 'finale' });
      const night = montageSlides(cg, players, { snaps, rank, selfieOf: (id) => selfieById(id) || (players.find((p) => p.id === id)?.bot ? botPortrait(players.find((p) => p.id === id).name) : '') });
      const { blob, ext } = await makeRecapVideo(recapSlides(cg, players), { photos: [...night, ...photos], music });
      setFile({ url: URL.createObjectURL(blob), name: `vradia.${ext}` });
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <div className="mt-2 space-y-2">
      <p className="text-sm text-white/70">Μπαίνουν μόνες τους οι σέλφι και οι Paparazzi της βραδιάς ({snaps.filter((x) => x?.url).length}).</p>
      <label className="block text-sm">📷 Επιπλέον φωτογραφίες<input type="file" accept="image/*" multiple className="block w-full" onChange={(e) => setPhotos([...e.target.files])} /></label>
      <label className="block text-sm">🎵 Μουσική<input type="file" accept="audio/*" className="block w-full" onChange={(e) => setMusic(e.target.files[0] || null)} /></label>
      <button type="button" disabled={busy || !players.length} onClick={make} className="rounded-xl bg-white/10 px-3 py-3 font-bold disabled:opacity-40">{busy ? 'Γράφεται… μείνε σε αυτή την οθόνη' : '🎬 Βίντεο ανασκόπησης'}</button>
      {file && <a className="block underline" href={file.url} download={file.name}>⬇️ Κατέβασμα {file.name}</a>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
