import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VIDEOS_OFF } from '@/data/lightMedia'; // χωρίς βίντεο
import { ART } from '@/data/brandArt';
import Ambient3D from '@/components/three/Ambient3D';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { contArt } from '@/lib/movieArt';

// 15.8.0 · εντυπωσιακό link: κουμπιά «Δες τώρα / Κλείσε θέση», οι 5 ήπειροι με φωτογραφία και τελικό CTA.
const CONT_FALLBACK = [ART.heist1, ART.heist5, ART.heist3, ART.heist8, ART.group];

// 14.0.0 · /movie — «Η Ταινία»: ξεχωριστή δημόσια σελίδα για να βλέπει κανείς την ταινία του παιχνιδιού.
// Όλα (τίτλοι, αφίσα, βίντεο, σειρά, κωδικός, χρώματα, κουμπί) ρυθμίζονται από το Admin → 🎬 Η Ταινία.
const KEY_STORE = 'dot_movie_key';
const resumeKey = (url) => `dot_movie_pos:${url}`;
const fmt = (s) => { const n = Math.max(0, Math.floor(s || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const readPos = (url) => { try { return Number(localStorage.getItem(resumeKey(url))) || 0; } catch { return 0; } };
const writePos = (url, t) => { try { if (t > 5) localStorage.setItem(resumeKey(url), String(Math.floor(t))); else localStorage.removeItem(resumeKey(url)); } catch { /* χωρίς storage */ } };

async function fetchMovie(key) {
  const res = await fetch('/api/movie', { headers: key ? { 'X-Movie-Key': key } : {}, cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data?.error || 'Δεν φορτώθηκε το βίντεο.'); e.status = res.status; throw e; }
  return data;
}

export default function MoviePage() {
  const [movie, setMovie] = useState(null);
  const [err, setErr] = useState('');
  const [key, setKey] = useState(() => { try { return sessionStorage.getItem(KEY_STORE) || ''; } catch { return ''; } });
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [index, setIndex] = useState(0);
  const [durations, setDurations] = useState({});
  const [shared, setShared] = useState('');
  const videoRef = useRef(null);
  const playerRef = useRef(null);

  const load = useCallback(async (k) => {
    setBusy(true); setErr('');
    try {
      const m = await fetchMovie(k);
      setMovie(m);
      if (k) { try { sessionStorage.setItem(KEY_STORE, k); } catch { /* */ } }
    } catch (e) {
      if (e.status === 403 && k) { try { sessionStorage.removeItem(KEY_STORE); } catch { /* */ } setKey(''); setMovie((m) => m || { locked: true, hasPassword: true, enabled: true }); }
      setErr(e.message);
    } finally { setBusy(false); }
  }, []);
  useEffect(() => { load(key); }, []);
  useEffect(() => {
    if (!movie) return;
    document.title = [movie.title, movie.subtitle].filter(Boolean).join(' — ') || 'DEAL OF TEMPATIONS';
  }, [movie?.title, movie?.subtitle]);

  const videos = useMemo(() => movie?.videos || [], [movie]);
  const current = videos[index] || null;
  const accent = movie?.accent || '#E8C26B';
  const accent2 = movie?.accent2 || '#FF2FB3';

  // Συνέχεια από εκεί που σταμάτησε (ανά βίντεο, σε αυτή τη συσκευή).
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !current) return undefined;
    const onMeta = () => {
      setDurations((d) => ({ ...d, [current.url]: v.duration }));
      const pos = readPos(current.url);
      if (pos && pos < (v.duration || 0) - 10) v.currentTime = pos;
    };
    let last = 0;
    const onTime = () => { if (Date.now() - last > 3000) { last = Date.now(); writePos(current.url, v.currentTime); } };
    const onEnd = () => {
      writePos(current.url, 0);
      if (movie?.autoplayNext !== false && index < videos.length - 1) setIndex((i) => i + 1);
    };
    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('ended', onEnd);
    return () => { v.removeEventListener('loadedmetadata', onMeta); v.removeEventListener('timeupdate', onTime); v.removeEventListener('ended', onEnd); };
  }, [current?.url, index, videos.length, movie?.autoplayNext]);

  const choose = (i) => {
    setIndex(i);
    requestAnimationFrame(() => {
      playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => videoRef.current?.play?.().catch(() => {}), 150);
    });
  };
  const share = async () => {
    const url = window.location.origin + '/movie';
    try {
      if (navigator.share) { await navigator.share({ title: movie?.title || 'DEAL OF TEMPATIONS', url }); return; }
      await navigator.clipboard.writeText(url); setShared('Ο σύνδεσμος αντιγράφηκε ✓'); setTimeout(() => setShared(''), 2500);
    } catch { /* ακυρώθηκε */ }
  };
  const unlock = (e) => { e.preventDefault(); if (!typed.trim()) return; setKey(typed.trim()); load(typed.trim()); };

  const poster = movie?.poster || ART.siteHero || ART.poster || '';
  const bg = { '--accent': accent, '--accent2': accent2 };

  return (
    <div className="movie-page relative min-h-screen overflow-x-hidden bg-[#07060B] text-[#F5F1E8]" style={bg}>
      {/* Φόντο: αφίσα + διαβαθμίσεις + ζωντανό 3D (αν το επιτρέπει η συσκευή) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        {poster && <img src={poster} alt="" className="h-full w-full scale-105 object-cover opacity-35 blur-[2px]" />}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(7,6,11,0.2),#07060B_70%)]" />
        <div className="absolute inset-0" style={{ background: `radial-gradient(60% 50% at 80% 10%, ${accent2}33, transparent 70%), radial-gradient(50% 40% at 10% 90%, ${accent}22, transparent 70%)` }} />
      </div>
      {movie?.show3d !== false && <Ambient3D kind="brand" opacity={0.75} />}

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 pt-5">
        <a href="/site" className="flex items-center gap-2 text-sm font-semibold tracking-[0.18em] text-white/80">
          {ART.emblem && <img src={ART.emblem} alt="" className="h-8 w-8 rounded-lg" />}
          <span className="hidden sm:inline">DEAL OF TEMPATIONS</span>
        </a>
        <button type="button" onClick={share} className="movie-glass rounded-full px-4 py-2 text-sm font-semibold">↗ Κοινοποίηση</button>
      </header>
      {shared && <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full bg-black/80 px-4 py-2 text-sm">{shared}</div>}

      <main className="relative z-10 mx-auto max-w-6xl px-5 pb-20">
        {/* Τίτλος */}
        <section className="pt-14 text-center sm:pt-20">
          {movie?.tagline && <p className="text-[11px] font-bold uppercase tracking-[0.42em]" style={{ color: accent }}>{movie.tagline}</p>}
          <h1 className="movie-title mt-4 font-display text-[clamp(2.6rem,8vw,6.5rem)] font-black leading-[0.95] tracking-tight">{movie?.title || 'DEAL OF TEMPATIONS'}</h1>
          {movie?.subtitle && <p className="mt-3 text-[clamp(1.2rem,3vw,2rem)] font-light tracking-[0.1em] text-white/85">{movie.subtitle}</p>}
          {movie?.description && <p className="mx-auto mt-6 max-w-2xl whitespace-pre-line text-[17px] leading-relaxed text-white/70">{movie.description}</p>}
          {!VIDEOS_OFF && movie?.enabled !== false && !movie?.locked && movie && (
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button type="button" onClick={() => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="movie-cta inline-flex h-14 items-center rounded-full px-8 text-lg font-bold text-black">▶ Δες το βίντεο</button>
              <a href="/forms" className="movie-glass inline-flex h-14 items-center rounded-full px-7 text-base font-semibold">Κλείσε θέση στη βραδιά</a>
            </div>
          )}
        </section>

        {!movie && !err && <div className="mt-16 flex justify-center"><div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20" style={{ borderTopColor: accent }} /></div>}
        {!movie && err && <p className="mx-auto mt-12 max-w-md rounded-2xl bg-black/50 p-4 text-center text-white/80">{err}</p>}

        {movie && movie.enabled === false && (
          <section className="movie-glass mx-auto mt-14 max-w-xl rounded-3xl p-8 text-center">
            <div className="text-4xl">🎬</div>
            <div className="mt-3 text-2xl font-bold">Σύντομα</div>
            <p className="mt-2 text-white/65">Το βίντεο ετοιμάζεται. Ξαναπέρασε σε λίγο.</p>
          </section>
        )}

        {movie?.enabled !== false && movie?.locked && (
          <form onSubmit={unlock} className="movie-glass mx-auto mt-14 max-w-md rounded-3xl p-7 text-center">
            <div className="text-4xl">🔐</div>
            <div className="mt-3 text-xl font-bold">Ιδιωτική προβολή</div>
            <p className="mt-1 text-sm text-white/60">Βάλε τον κωδικό που σου δόθηκε.</p>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} type="password" autoComplete="off" placeholder="Κωδικός" aria-label="Κωδικός προβολής"
              className="mt-5 h-12 w-full rounded-2xl border border-white/15 bg-black/40 px-4 text-center text-lg tracking-[0.3em] outline-none focus:border-[var(--accent)]" />
            {err && <p className="mt-3 text-sm text-[#FF8A80]">{err}</p>}
            <button type="submit" disabled={busy} className="movie-cta mt-5 h-12 w-full rounded-full text-base font-bold text-black disabled:opacity-60">{busy ? '…' : '▶ Άνοιγμα'}</button>
          </form>
        )}

        {!VIDEOS_OFF && movie?.enabled !== false && !movie?.locked && movie && (
          <>
            {/* Player */}
            <section ref={playerRef} className="mt-12">
              {current ? (
                <div className="movie-frame overflow-hidden rounded-[28px]">
                  <video key={current.url} ref={videoRef} src={current.url} poster={current.poster || poster || undefined} controls playsInline preload="metadata"
                    controlsList="nodownload" className="block aspect-video w-full bg-black" />
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: accent }}>{videos.length > 1 ? `Μέρος ${index + 1} από ${videos.length}` : 'Τώρα παίζει'}</div>
                      <div className="truncate text-xl font-bold">{current.title}</div>
                      {current.desc && <div className="mt-0.5 text-sm text-white/60">{current.desc}</div>}
                    </div>
                    <div className="flex gap-2">
                      <button type="button" disabled={index === 0} onClick={() => choose(index - 1)} className="movie-glass h-10 rounded-full px-4 text-sm font-semibold disabled:opacity-30">‹ Προηγ.</button>
                      <button type="button" disabled={index >= videos.length - 1} onClick={() => choose(index + 1)} className="movie-glass h-10 rounded-full px-4 text-sm font-semibold disabled:opacity-30">Επόμ. ›</button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="movie-glass rounded-3xl p-8 text-center text-white/70">Δεν έχει ανέβει ακόμη βίντεο.</div>
              )}
            </section>

            {/* Κεφάλαια */}
            {movie.showChapters !== false && videos.length > 1 && (
              <section className="mt-12">
                <h2 className="mb-4 text-[12px] font-bold uppercase tracking-[0.35em] text-white/60">Κεφάλαια</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {videos.map((v, i) => {
                    const pos = readPos(v.url); const dur = durations[v.url];
                    return (
                      <button key={v.id || v.url} type="button" onClick={() => choose(i)}
                        className={`movie-card group text-left ${i === index ? 'is-active' : ''}`}>
                        <div className="relative aspect-video overflow-hidden rounded-2xl bg-black/60">
                          {(v.poster || poster) && <img src={v.poster || poster} alt="" loading="lazy" className="h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-90" />}
                          <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                          <span className="absolute inset-0 flex items-center justify-center"><span className="movie-play flex h-14 w-14 items-center justify-center rounded-full text-xl text-black">{i === index ? '❚❚' : '▶'}</span></span>
                          {dur > 0 && pos > 0 && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/15"><span className="block h-full" style={{ width: `${Math.min(100, (pos / dur) * 100)}%`, background: accent }} /></span>}
                        </div>
                        <div className="mt-3 font-semibold">{v.title}</div>
                        <div className="text-sm text-white/55">{[dur ? fmt(dur) : '', pos > 0 ? `συνέχεια από ${fmt(pos)}` : ''].filter(Boolean).join(' · ') || v.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

        {movie?.enabled !== false && !movie?.locked && movie && (
          <section className="mt-16">
            <h2 className="mb-4 text-center text-[12px] font-bold uppercase tracking-[0.35em] text-white/60">Ένας χάρτης · πέντε ήπειροι</h2>
            <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
              {CONTINENTS.map((c, i) => (
                <div key={c.id} className="movie-card relative aspect-[3/4] w-[58vw] max-w-[240px] shrink-0 snap-center overflow-hidden rounded-2xl lg:w-auto lg:max-w-none">
                  <img src={contArt('card', c.id) || contArt('hero', c.id) || CONT_FALLBACK[i]} alt="" loading="lazy" onError={(e) => { e.currentTarget.src = CONT_FALLBACK[i]; }} className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <div className="text-[10px] font-bold tracking-[0.3em]" style={{ color: accent }}>ΗΠΕΙΡΟΣ {c.no}</div>
                    <div className="mt-1 font-display text-lg leading-tight">{c.name}</div>
                    <div className="mt-1 line-clamp-2 text-xs text-white/65">{c.motif}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {!(movie?.ctaLabel && movie?.ctaUrl) && movie && (
          <section className="mt-16 text-center">
            <a href="/forms" className="movie-cta inline-flex h-14 items-center rounded-full px-8 text-lg font-bold text-black">Ζήσε τη βραδιά — κλείσε θέση →</a>
          </section>
        )}
        {movie?.ctaLabel && movie?.ctaUrl && (
          <section className="mt-16 text-center">
            <a href={movie.ctaUrl} className="movie-cta inline-flex h-14 items-center rounded-full px-8 text-lg font-bold text-black">{movie.ctaLabel} →</a>
          </section>
        )}
        {movie?.credits && <footer className="mt-16 text-center text-xs tracking-[0.2em] text-white/40">{movie.credits}</footer>}
      </main>
    </div>
  );
}
