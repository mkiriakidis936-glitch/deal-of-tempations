// 36.1.0 · Admin → Χάρτης media:
//  «🎞️ Εφέ ταινίας»: αργό ζουμ / σβήσιμο / βινιέτα / μπάρες σε κάθε φωτογραφία του παιχνιδιού, ανά οθόνη (TV, κινητό, Tablet).
//  «🎬 Ταινία-μοντάζ»: όλες οι ανεβασμένες φωτογραφίες γίνονται μία ταινία (κεφάλαια ή τυχαία σειρά, επιλογή μία-μία),
//   τη βλέπεις πρώτα, και μετά μπαίνει στις στιγμές που διαλέγεις (πριν τη βραδιά, αρχή, διάλειμμα, φινάλε) ώστε να παίζει στην TV.
// Οι ρυθμίσεις αποθηκεύονται στο ov.cinema (ισχύουν σε όλες τις οθόνες σε ≤15″). Ίδιος μηχανισμός με το «Βίντεο ανασκόπησης».
import { useMemo, useState } from 'react';
import { makeRecapVideo, montageSequence, montagePhotos } from '@/lib/recapVideo';
import { uploadMedia } from '@/lib/media';
import { CINEMA_DEFAULTS } from '@/data/brandArt';

// Στιγμές της βραδιάς → η θέση βίντεο που παίζει τότε στην TV.
const MOMENTS = [
  ['preMovieVideo', '🌙 Πριν τη βραδιά'],
  ['gameMovieVideo', '🎬 Αρχή της βραδιάς'],
  ['breakOutVideo', '☕ Στο διάλειμμα'],
  ['recapVideo', '👑 Στο φινάλε'],
];
const MOVIE_DEFAULTS = { groups: [], secs: 2, order: 'story', moments: ['gameMovieVideo'], skip: [] };
const pill = (on) => `rounded-full px-3 py-1.5 text-xs font-semibold ${on ? 'bg-[#E8C26B] text-black' : 'bg-white/10'}`;
const btn = 'h-10 rounded-full px-4 text-sm font-bold disabled:opacity-50';

export default function MovieMontage({ ov = {}, entries = [], onSave, onPlace, disabled }) {
  const saved = ov.cinema && typeof ov.cinema === 'object' ? ov.cinema : {};
  const fx = { ...CINEMA_DEFAULTS, ...saved };
  const [movie, setMovie] = useState(() => ({ ...MOVIE_DEFAULTS, ...(saved.movie || {}) }));
  const [tab, setTab] = useState('');
  const [music, setMusic] = useState(null);
  const [busy, setBusy] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);

  const saveCinema = (patch) => onSave({ ...ov, cinema: { ...fx, ...patch, movie } });
  const setFx = (k, v) => saveCinema({ [k]: v });
  const upMovie = (patch) => setMovie((m) => ({ ...m, ...patch }));

  const groups = useMemo(() => {
    const map = new Map();
    for (const e of entries) if (e.kind === 'image' && e.status === 'ok' && e.url) map.set(e.group, e.groupLabel);
    return [...map.entries()];
  }, [entries]);
  const candidates = useMemo(() => montagePhotos(entries, { groups: movie.groups }), [entries, movie.groups]);
  const seq = useMemo(() => montageSequence(entries, { groups: movie.groups, skip: movie.skip, order: movie.order }), [entries, movie]);
  const photos = seq.filter((x) => x.url).length;
  const minutes = Math.max(1, Math.round(((photos * movie.secs) + ((seq.length - photos) * 3)) / 60));
  const slotOf = (id) => entries.find((e) => e.id === id);

  const make = async () => {
    setBusy('Ξεκινά…'); setError(''); setFile(null);
    try {
      saveCinema({}); // κρατά τις επιλογές της ταινίας
      const { blob, ext } = await makeRecapVideo([], { sequence: seq, seconds: 3, photoSeconds: movie.secs, kenBurns: true, music,
        onProgress: (i, n) => setBusy(`Γράφεται ${i}/${n} · μείνε σε αυτή την οθόνη`) });
      setFile({ blob, ext, url: URL.createObjectURL(blob), name: `deal_of_tempations_tainia.${ext}` });
    } catch (e) { setError(e.message || 'Απέτυχε.'); }
    setBusy('');
  };

  const place = async () => {
    const slots = movie.moments.map(slotOf).filter(Boolean);
    if (!file || !slots.length) return;
    const full = slots.filter((s) => s.status === 'ok');
    if (full.length && !window.confirm(`Έχουν ήδη βίντεο: ${full.map((s) => s.label).join(', ')}.\nΝα αντικατασταθούν με την ταινία;`)) return;
    setBusy('Ανέβασμα της ταινίας…'); setError('');
    try {
      const up = await uploadMedia(new File([file.blob], file.name, { type: file.blob.type }));
      if (!up?.url) throw new Error('Δεν ανέβηκε.');
      await onPlace(slots, up.url);
      setFile((f) => ({ ...f, placed: slots.map((s) => MOMENTS.find(([id]) => id === s.id)?.[1] || s.label) }));
    } catch (e) { setError(e.message || 'Απέτυχε.'); }
    setBusy('');
  };

  const toggleIn = (key, id) => upMovie({ [key]: movie[key].includes(id) ? movie[key].filter((x) => x !== id) : [...movie[key], id] });

  return (
    <div className="space-y-2 rounded-2xl bg-black/30 p-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={disabled} aria-expanded={tab === 'fx'} onClick={() => setTab(tab === 'fx' ? '' : 'fx')} className={`${btn} bg-[#E8C26B] text-black`}>🎞️ Εφέ ταινίας</button>
        <button type="button" disabled={disabled} aria-expanded={tab === 'movie'} onClick={() => setTab(tab === 'movie' ? '' : 'movie')} className={`${btn} bg-[#E8C26B] text-black`}>🎬 Ταινία-μοντάζ</button>
      </div>

      {tab === 'fx' && (
        <div className="space-y-3 text-sm">
          <p className="text-white/70">Κάθε μεγάλη φωτογραφία του παιχνιδιού (φόντα, κάρτες, δοκιμασίες) κινείται σαν ταινία. Οι αλλαγές φτάνουν σε όλες τις οθόνες σε λίγα δευτερόλεπτα.</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1">Οθόνες:</span>
            {[['tv', '📺 TV'], ['mobile', '📱 Κινητά'], ['tablet', '🎛️ Tablet']].map(([k, l]) => (
              <button key={k} type="button" disabled={disabled} aria-pressed={fx[k] !== false} onClick={() => setFx(k, fx[k] === false)} className={pill(fx[k] !== false)}>{l}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1">Κίνηση:</span>
            {[['still', 'Χωρίς'], ['soft', 'Απαλή'], ['medium', 'Μεσαία'], ['strong', 'Έντονη']].map(([k, l]) => (
              <button key={k} type="button" disabled={disabled} aria-pressed={fx.motion === k} onClick={() => setFx('motion', k)} className={pill(fx.motion === k)}>{l}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[['fade', 'Σβήσιμο εισόδου'], ['vignette', 'Βινιέτα (σκοτεινές άκρες)'], ['bars', 'Κινηματογραφικές μπάρες (TV)']].map(([k, l]) => (
              <button key={k} type="button" disabled={disabled} aria-pressed={!!fx[k]} onClick={() => setFx(k, !fx[k])} className={pill(!!fx[k])}>{fx[k] ? '✓ ' : ''}{l}</button>
            ))}
          </div>
        </div>
      )}

      {tab === 'movie' && (
        <div className="space-y-3 text-sm">
          <p className="text-white/70">Όλες οι φωτογραφίες του παιχνιδιού γίνονται μία ταινία με αργό ζουμ, σβήσιμο και λεζάντα. Τη βλέπεις πρώτα εδώ και μετά τη βάζεις στις στιγμές της βραδιάς που θέλεις.</p>
          <div>
            <div className="mb-1 font-semibold text-[#E8C26B]">Κεφάλαια {movie.groups.length ? `(${movie.groups.length})` : '(όλα)'}</div>
            <div className="flex flex-wrap gap-1.5">
              {groups.map(([id, label]) => <button key={id} type="button" aria-pressed={movie.groups.includes(id)} onClick={() => toggleIn('groups', id)} className={pill(movie.groups.includes(id))}>{label}</button>)}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1">Σειρά:</span>
            {[['story', '📖 Της ιστορίας (κεφάλαια)'], ['shuffle', '🔀 Τυχαία']].map(([k, l]) => <button key={k} type="button" aria-pressed={movie.order === k} onClick={() => upMovie({ order: k })} className={pill(movie.order === k)}>{l}</button>)}
            <span className="ml-3 mr-1">Κάθε φωτογραφία:</span>
            {[1.5, 2, 3, 4].map((n) => <button key={n} type="button" aria-pressed={movie.secs === n} onClick={() => upMovie({ secs: n })} className={pill(movie.secs === n)}>{String(n).replace('.', ',')}″</button>)}
          </div>
          <div>
            <button type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className={pill(picking)}>🖼️ Ποιες φωτογραφίες ({photos} από {candidates.length})</button>
            {picking && (
              <div className="mt-2 grid max-h-[50vh] grid-cols-4 gap-1.5 overflow-y-auto sm:grid-cols-6 lg:grid-cols-8" data-nocine>
                {candidates.map((p) => {
                  const off = movie.skip.includes(p.url);
                  return (
                    <button key={p.url} type="button" aria-pressed={!off} title={p.caption} onClick={() => toggleIn('skip', p.url)} className={`relative overflow-hidden rounded-lg ring-2 ${off ? 'opacity-35 ring-transparent' : 'ring-[#E8C26B]'}`}>
                      <img src={p.url} alt={p.caption} loading="lazy" className="aspect-video w-full object-cover" />
                      <span className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 text-[10px]">{off ? '✕' : '✓'}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1">Πότε παίζει στην TV:</span>
            {MOMENTS.map(([id, l]) => slotOf(id) && <button key={id} type="button" aria-pressed={movie.moments.includes(id)} onClick={() => toggleIn('moments', id)} className={pill(movie.moments.includes(id))}>{l}{slotOf(id).status === 'ok' ? ' · έχει βίντεο' : ''}</button>)}
          </div>
          <label className="block">🎵 Μουσική (προαιρετικά) <input type="file" accept="audio/*" className="text-xs" onChange={(e) => setMusic(e.target.files[0] || null)} /></label>
          <p className="text-white/60">{photos} φωτογραφίες · περίπου {minutes}′ ταινία (γράφεται σε όσο διαρκεί).</p>
          <button type="button" disabled={!!busy || !photos} onClick={make} className={`${btn} bg-[#E8C26B] text-black`}>{busy || '▶ Φτιάξε την ταινία'}</button>
          {file && (
            <div className="space-y-2 rounded-xl bg-white/5 p-2">
              <video src={file.url} controls className="w-full rounded-lg" />
              <div className="flex flex-wrap items-center gap-2">
                <a href={file.url} download={file.name} className={`${btn} inline-flex items-center bg-white/10`}>⬇ Κατέβασμα</a>
                <button type="button" disabled={!!busy || !movie.moments.length} onClick={place} className={`${btn} bg-[#30D158] text-black`}>📥 Βάλ' την στο παιχνίδι</button>
              </div>
              {file.placed && <p className="text-[#7BE495]">✓ Μπήκε: {file.placed.join(' · ')}.</p>}
            </div>
          )}
          {error && <p role="alert" className="text-[#FF8A80]">{error}</p>}
        </div>
      )}
    </div>
  );
}
