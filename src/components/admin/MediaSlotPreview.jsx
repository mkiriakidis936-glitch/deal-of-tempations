import React, { useEffect, useState } from 'react';
import ScaledFrame from '@/components/shared/ScaledFrame';
import { partnerOf, isWide, SCREEN_OF, screenSrc, promptOf, shownName } from '@/lib/mediaShape'; // 24.1.0 · 25.0.1
import { mediaKindOf } from '@/lib/mediaKind';
import { SURFACE_LABELS, NEED_LABELS, STATUS_LABELS } from '@/lib/mediaManifest';

// 13.3.0 · «🔍 Προβολή»: ένα αρχείο μεγάλο + ΣΕ ΠΟΙΑ ΘΕΣΗ μπαίνει + ΠΩΣ θα φαίνεται σε κάθε οθόνη
// (μικρή μακέτα TV / κινητού / Tablet / Site). 24.1.0 · ολόκληρη φωτογραφία όπως στην εφαρμογή (23.0.4), κινητό 9:16,
// η 9:16 στο κινητό και η _16x9 στην TV, «▶ Δες τη στην οθόνη».

// Σχήμα κάθε οθόνης (πλάτος / ύψος).
const TALL = new Set(['mobile', 'forms', 'memories']);
const FRAME = {
  tv: { ratio: '16 / 9', w: 220, label: '📺 TV' },
  mobile: { ratio: '9 / 16', w: 110, label: '📱 Κινητό' },
  tablet: { ratio: '4 / 3', w: 170, label: '📟 Tablet' },
  site: { ratio: '16 / 9', w: 220, label: '🌐 Site', browser: true },
  promo: { ratio: '16 / 9', w: 220, label: '📣 Promo', browser: true },
  forms: { ratio: '3 / 4', w: 120, label: '📝 Φόρμα' },
  memories: { ratio: '3 / 4', w: 120, label: '💌 Αναμνήσεις' },
  admin: { ratio: '16 / 9', w: 180, label: '🔧 Admin', browser: true },
};

// Τι σχήμα περιμένει η θέση, από το όνομα αρχείου.
export function shapeHint(filename = '', kind = 'image') {
  const f = filename.toLowerCase();
  if (/_16x9/.test(f)) return 'Οριζόντιο 16:9 (π.χ. 1920×1080)';
  if (/_9x16/.test(f)) return 'Κάθετο 9:16 (π.χ. 1080×1920)';
  if (/_4x5/.test(f)) return 'Κάθετο 4:5 (π.χ. 1080×1350)';
  if (/_4x3/.test(f)) return 'Οριζόντιο 4:3 (π.χ. 1600×1200)';
  if (/^icon_|emblem|\.png$/.test(f)) return 'Τετράγωνο PNG με διάφανο φόντο';
  if (kind === 'video') return 'Βίντεο MP4 οριζόντιο 16:9';
  if (kind === 'audio') return 'Ήχος MP3';
  return 'Οριζόντια φωτογραφία (κόβεται στο κέντρο)';
}

function Media({ url, className = '', style, controls = false }) {
  const kind = mediaKindOf(url);
  if (!url) return <div className={`flex items-center justify-center bg-[color:var(--pg-1c1820,#1c1820)] text-[11px] text-white/35 ${className}`} style={style}>κενό</div>;
  if (kind === 'video') return <video src={controls ? url : `${url}#t=0.5`} muted={!controls} controls={controls} autoPlay={controls} playsInline preload="metadata" className={`object-cover ${className}`} style={style} />;
  if (kind === 'audio') return <div className={`flex items-center justify-center bg-[color:var(--pg-1c1820,#1c1820)] ${className}`} style={style}>{controls ? <audio src={url} controls /> : '🎵'}</div>;
  return <img src={url} alt="" data-fit="cover" className={`object-contain ${className}`} style={style} />;
}

function Mock({ surface, url }) {
  const f = FRAME[surface] || FRAME.tv;
  return (
    <figure className="shrink-0 space-y-1" style={{ width: f.w }}>
      <div className="overflow-hidden bg-black" style={{ borderRadius: surface === 'mobile' ? 16 : 8, boxShadow: '0 0 0 3px var(--pg-26202b,#26202B)' }}>
        {f.browser && <div className="flex h-3 items-center gap-0.5 bg-[color:var(--pg-1c1820,#1c1820)] px-1"><i className="h-1 w-1 rounded-full bg-[#FF5F57]" /><i className="h-1 w-1 rounded-full bg-[#FEBC2E]" /><i className="h-1 w-1 rounded-full bg-[#28C840]" /></div>}
        {/* 24.1.0 · όπως η εφαρμογή: ολόκληρη η φωτογραφία, θολό αντίγραφό της γύρω-γύρω */}
        <div className="relative w-full overflow-hidden" style={{ aspectRatio: f.ratio }}>
          {url && mediaKindOf(url) !== 'video' && mediaKindOf(url) !== 'audio' && <img src={url} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'blur(14px) brightness(.55)', transform: 'scale(1.15)' }} />}
          <Media url={url} className="relative block h-full w-full" style={{ objectFit: 'contain' }} />
        </div>
      </div>
      <figcaption className="text-center text-[11px] text-white/60">{f.label}</figcaption>
    </figure>
  );
}

// entries: οι θέσεις (από buildMediaManifest) όπου μπαίνει αυτό το αρχείο (ή [μία θέση] όταν ανοίγει από τον Χάρτη).
export default function MediaSlotPreview({ url, name = '', entries = [], all = [], onClose }) {
  const [screen, setScreen] = useState(null); // 24.1.0 · { surface, entry }
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  const kind = mediaKindOf(url) || entries[0]?.kind || 'image';
  return (
    <div role="dialog" aria-modal="true" aria-label="Προβολή αρχείου" className="fixed inset-0 z-[200] flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-4xl overflow-auto rounded-t-3xl bg-[color:var(--pg-141117,#141117)] text-[color:var(--pg-f5f1e8,#F5F1E8)] sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[color:color-mix(in_srgb,var(--pg-141117,#141117)_95%,transparent)] px-4 py-3 backdrop-blur">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">🔍 Προβολή</div>
            <div className="truncate font-mono text-[13px]">{name || entries[0]?.filename || 'αρχείο'}</div>
          </div>
          <button type="button" onClick={onClose} className="h-9 shrink-0 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold">Κλείσιμο</button>
        </div>
        <div className="space-y-4 p-4">
          <div className="overflow-hidden rounded-2xl bg-black">
            {url ? <Media url={url} controls className="mx-auto block max-h-[46vh] w-full object-contain" style={{ objectFit: 'contain' }} />
              : <div className="flex h-40 items-center justify-center text-sm text-white/45">Δεν έχει ανέβει ακόμα αρχείο σε αυτή τη θέση — έτσι θα μείνει κενή η θέση.</div>}
          </div>
          {!entries.length && (
            <div className="rounded-2xl bg-[#FF9F0A]/10 px-3 py-2.5 text-sm text-[#FFC266]">
              Αυτό το αρχείο <b>δεν είναι σε καμία θέση</b> — δεν εμφανίζεται πουθενά στην εφαρμογή. Για να μπει μόνο του, το όνομά του πρέπει να είναι ίδιο με το όνομα μιας θέσης (Χάρτης media).
            </div>
          )}
          {entries.length > 1 && <div className="text-sm text-white/70">Αυτό το αρχείο μπαίνει σε <b>{entries.length} θέσεις</b>:</div>}
          {entries.map((e) => (
            <section key={e.id} className="space-y-3 rounded-2xl bg-black/30 p-3">
              <div className="space-y-1">
                <div className="text-[12px] text-white/50">{e.groupLabel}</div>
                <div className="text-base font-bold">{e.label}</div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full bg-white/10 px-2 py-0.5">{STATUS_LABELS[e.status] || e.status}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5">{NEED_LABELS[e.need] || e.need}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[color:var(--pg-e8c26b,#E8C26B)]">{shownName(e.filename)}</span>
                </div>
              </div>
              <dl className="grid gap-2 text-sm sm:grid-cols-[150px_1fr]">
                <dt className="text-white/50">Πού & πότε φαίνεται</dt><dd>{e.where}</dd>
                <dt className="text-white/50">Οθόνες</dt><dd>{e.surfaces.length ? e.surfaces.map((s) => SURFACE_LABELS[s] || s).join(' · ') : 'Καμία (δεν εμφανίζεται)'}</dd>
                <dt className="text-white/50">Σχήμα αρχείου</dt><dd>{shapeHint(e.filename, e.kind)}</dd>
                {e.aliases?.length > 0 && <><dt className="text-white/50">Δέχεται και τα ονόματα</dt><dd className="font-mono text-[12px] text-white/70">{e.aliases.join(' · ')}</dd></>}
              </dl>
              {e.surfaces.length > 0 && kind !== 'audio' && (() => {
                // 24.1.0 · Κινητό + TV μαζί: η 9:16 στις κάθετες οθόνες, η _16x9 στις οριζόντιες (ίδια θέση, δύο αρχεία).
                const mate = partnerOf(e, all);
                const own = url || e.url || '';
                const wide = isWide(e) ? own : mate ? mate.url || '' : own;
                const tall = isWide(e) ? (mate ? mate.url || '' : own) : own;
                const surf = [...new Set([...e.surfaces, ...(mate?.surfaces || [])])].filter((s) => FRAME[s]);
                const p = promptOf(e.filename);
                return <div className="space-y-2">
                  {p && <div className="text-[12px] text-white/60">📝 Prompt <b>#{p.n}</b> · {p.file}</div>}
                  {mate && !mate.url && <div className="rounded-xl bg-[#FF9F0A]/10 px-3 py-2 text-[13px] text-[#FFC266]">⚠ Λείπει η έκδοση {isWide(e) ? 'κινητού (9:16)' : 'TV (16:9)'} · <span className="font-mono">{mate.filename}</span></div>}
                  <div className="text-[12px] text-white/50">Έτσι θα φαίνεται (ολόκληρη, όπως στην εφαρμογή):</div>
                  <div className="flex flex-wrap items-end gap-4">{surf.map((s) => <Mock key={s} surface={s} url={TALL.has(s) ? tall : wide} />)}</div>
                  <div className="flex flex-wrap gap-2">{surf.filter((s) => SCREEN_OF[s]).map((s) => <button key={s} type="button" onClick={() => setScreen(screen?.surface === s && screen.entry === e.id ? null : { surface: s, entry: e.id })} className={`h-8 rounded-full px-3 text-xs font-semibold ${screen?.surface === s && screen.entry === e.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>▶ Δες τη στην οθόνη · {SCREEN_OF[s].label}</button>)}</div>
                  {screen && screen.entry === e.id && SCREEN_OF[screen.surface] && <div className="space-y-1">
                    <ScaledFrame src={screenSrc(screen.surface, e)} title={`Πραγματική οθόνη ${SCREEN_OF[screen.surface].label}`} w={SCREEN_OF[screen.surface].w} h={SCREEN_OF[screen.surface].h} max={0.6} frameKey={screen.surface + e.id} />
                    <div className="text-[11px] text-white/50">Η πραγματική σελίδα, μικραμένη. Η φωτογραφία φαίνεται όταν η οθόνη φτάσει στο σημείο «{e.where}».</div>
                  </div>}
                </div>;
              })()}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
