import { useState } from 'react';
import { recapSlides, makeRecapVideo } from '@/lib/recapVideo';

export default function RecapVideo({ cg, players }) {
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [photos, setPhotos] = useState([]);
  const [music, setMusic] = useState(null);
  const make = async () => {
    setBusy(true); setError('');
    try {
      const { blob, ext } = await makeRecapVideo(recapSlides(cg, players), { photos, music });
      setFile({ url: URL.createObjectURL(blob), name: `vradia.${ext}` });
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <div className="mt-2 space-y-2">
      <label className="block text-sm">📷 Φωτογραφίες (έως 20)<input type="file" accept="image/*" multiple className="block w-full" onChange={(e) => setPhotos([...e.target.files])} /></label>
      <label className="block text-sm">🎵 Μουσική<input type="file" accept="audio/*" className="block w-full" onChange={(e) => setMusic(e.target.files[0] || null)} /></label>
      <button type="button" disabled={busy || !players.length} onClick={make} className="rounded-xl bg-white/10 px-3 py-3 font-bold disabled:opacity-40">{busy ? 'Γράφεται… μείνε σε αυτή την οθόνη' : '🎬 Βίντεο ανασκόπησης'}</button>
      {file && <a className="block underline" href={file.url} download={file.name}>⬇️ Κατέβασμα {file.name}</a>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
