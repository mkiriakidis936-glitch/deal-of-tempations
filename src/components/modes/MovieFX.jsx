import React, { useEffect, useRef, useState } from 'react';
import { BgVideo } from '@/lib/videoPolicy';
import { MODE_MEDIA } from '@/data/brandArt';
import { CONTINENTS, continentOf } from '@/data/modes/campaignContent';
import { tvSfx, studioSfx, startMontageMusic } from '@/lib/modeKit';
import { MONTAGE_SLIDE_MS } from '@/lib/nightMontage'; // 28.0.0
import { playShowVideo } from '@/components/tv/TVShowVideos';
import { isVideoUrl } from '@/lib/mediaKind';
import Vault3D from '@/components/three/Vault3D';

// Κινηματογραφικό στρώμα της TV για «Η Ταινία»: τίτλοι αρχής, κάρτα πράξης, ήχοι, καστ, τίτλοι τέλους.
// Μόνο στην TV (Tablet και κινητά μένουν χωρίς animations). Σέβεται το prefers-reduced-motion.

export const MOVIE_CSS = `
@keyframes mv-pulse { 0%,100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.06); opacity: .85 } }
.mv-pulse { animation: mv-pulse 1.4s ease-in-out infinite }
@keyframes mv-bars { from { height: 0 } to { height: 11vh } }
@keyframes mv-fade { 0% { opacity: 0; transform: scale(1.04) } 15% { opacity: 1; transform: none } 85% { opacity: 1 } 100% { opacity: 0 } }
@keyframes mv-rise { from { opacity: 0; transform: translateY(24px); letter-spacing: .5em } to { opacity: 1; transform: none } }
@keyframes mv-line { from { transform: scaleX(0) } to { transform: scaleX(1) } }
@keyframes mv-roll { from { transform: translateY(100vh) } to { transform: translateY(-100%) } }
@keyframes mv-xfade { 0%, 100% { opacity: 0 } 8%, 92% { opacity: 1 } }
@keyframes mv-kenburns { from { transform: scale(1.02) } to { transform: scale(1.14) } }
.mv-bar { animation: mv-bars .9s cubic-bezier(.32,.72,0,1) forwards }
.mv-card { animation: mv-fade 7s ease forwards }
.mv-rise { animation: mv-rise 1.1s cubic-bezier(.32,.72,0,1) both }
.mv-line { animation: mv-line 1.2s cubic-bezier(.32,.72,0,1) both; transform-origin: center }
.mv-roll { animation: mv-roll 70s linear infinite }
.mv-kb { animation: mv-kenburns 9s ease-out both }
@media (prefers-reduced-motion: reduce) { .mv-bar, .mv-card, .mv-rise, .mv-line, .mv-roll, .mv-kb { animation: none !important } .mv-bar { height: 11vh } }
`;

const two = (n) => String(n).padStart(2, '0');

// Μαύρες μπάρες πάνω-κάτω (letterbox).
export const Letterbox = () => (
  <>
    <div aria-hidden="true" className="mv-bar pointer-events-none absolute inset-x-0 top-0 z-30 bg-black" />
    <div aria-hidden="true" className="mv-bar pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-black" />
  </>
);

// Κάρτα τίτλου πράξης (7″). Στην 1η πράξη προηγούνται οι τίτλοι αρχής της ταινίας.
export function ActTitleCard({ act, opening = false, bg = '', at = 0 }) {
  const u = (n) => `min(${n}vw, ${n * 1.75}vh)`;
  const video = /\.(mp4|m4v|webm|mov)(\?|$)/i.test(bg);
  return (
    <div className="show-stage pointer-events-none absolute inset-0 z-20 flex items-center justify-center" role="status">
      {bg && (video
        ? <BgVideo src={bg} loop={false} className="absolute inset-0 h-full w-full object-cover opacity-40" />
        : <img src={bg} alt="" className="mv-kb absolute inset-0 h-full w-full object-cover opacity-30" onError={(e) => { e.currentTarget.style.display = 'none'; }} />)}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: 'radial-gradient(60% 55% at 50% 50%, rgba(194, 48, 94,.35), rgba(20, 12, 9,.85) 80%)' }} />
      {/* 13.1.0 · η πόρτα του θησαυροφυλακίου ανοίγει πίσω από τον τίτλο (μόνο με 3D) */}
      {at > 0 && !video && <Vault3D at={at} ms={3000} />}
      {at > 0 && !video && <div aria-hidden="true" className="absolute inset-0" style={{ background: 'radial-gradient(45% 40% at 50% 50%, rgba(20, 12, 9,.55), transparent 75%)' }} />}
      <div className="mv-card relative flex flex-col items-center text-center text-white">
        {opening && <div className="mv-rise show-kicker" style={{ fontSize: u(1.2) }}>DEAL OF TEMPATIONS παρουσιάζει</div>}
        <div className="mv-rise show-lower" style={{ fontSize: u(1.6), marginTop: u(1), animationDelay: '.3s' }}><span>Πράξη {two(act.index + 1)} · {act.info.name}</span></div>
        <div className="mv-rise show-sign show-bulbs" style={{ '--bulb': u(1), padding: `${u(1.2)} ${u(3.6)}`, marginTop: u(1.8), animationDelay: '.8s' }}>
          <div className="show-title" style={{ fontSize: u(6.2) }}>{act.title}</div>
        </div>
        {act.when && <div className="mv-rise show-kicker" style={{ fontSize: u(1.3), marginTop: u(1.6), animationDelay: '1.2s' }}>Ημέρα {act.day} · {act.when}</div>}
      </div>
    </div>
  );
}

// Ήχοι σκηνής: κάρτα πράξης, μετάβαση, κλήρωση, δοκιμασία, στέψη.
// 19.0.0 · Η φωνή του Banker (σύνθεση ομιλίας του browser, ελληνικά, βαθιά φωνή).
export function bankerSays(text) {
  try {
    const synth = window.speechSynthesis;
    if (!synth || !text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'el-GR'; u.pitch = 0.55; u.rate = 0.9; u.volume = 1;
    const v = synth.getVoices().find((x) => /^el/i.test(x.lang));
    if (v) u.voice = v;
    synth.cancel(); synth.speak(u);
  } catch { /* χωρίς σύνθεση ομιλίας */ }
}

export function useMovieSounds(cg, { board = false, muted = false } = {}) {
  const prev = useRef({});
  useEffect(() => {
    if (!cg) return;
    const p = prev.current;
    const preview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1';
    const play = (name) => { if (preview || muted) return; try { tvSfx[name]?.(); } catch { /* χωρίς ήχο */ } };
    // 19.0.0 · ήχος στούντιο (τύμπανα, χειροκρότημα, σήμα, τηλέφωνο Banker)
    const st = (name, ...a) => { if (preview || muted) return; try { studioSfx[name]?.(...a); } catch { /* χωρίς ήχο */ } };
    const later = (ms, fn) => setTimeout(fn, ms);
    const first = p.status === undefined;
    if (!first) {
      if (cg.actStartedAt && cg.actStartedAt !== p.actStartedAt) later(300, () => st('jingle'));
      if (cg.dond?.status === 'offer_wait' && p.dondStatus !== 'offer_wait') st('phone');
      if (cg.dond?.offerAt && cg.dond.offerAt !== p.offerAt) { st('hit'); if (!muted && !preview) later(700, () => bankerSays(cg.dond.dp?.type === 'secret' ? 'Μυστική προσφορά. Μόνο εκείνη τη βλέπει στο κινητό της.' : `Ο Τραπεζίτης προσφέρει: ${cg.dond.offer || ''}`)); }
      if (cg.dond?.decidedAt && cg.dond.decidedAt !== p.decidedAt) { if (cg.dond.decision === 'deal') { st('cymbal'); st('applause', 3.5); } else st('hit'); }
      if (cg.dond?.lastOpened?.at && cg.dond.lastOpened.at !== p.boxAt) { st('drumroll', 1.1); later(1150, () => st('whoosh')); }
      if (cg.dond?.revealedAt && cg.dond.revealedAt !== p.revealedAt) st('drumroll', 2.2);
      if (cg.dond?.awardedAt && cg.dond.awardedAt !== p.awardAt) { if (cg.dond.status === 'won') { st('jingle'); later(900, () => st('applause', 4)); } else st('sad'); }
      if (cg.trial?.at && cg.trial.at !== p.trialAt && !cg.trial.done) st('hit');
      if (cg.trial?.done && cg.trial.at === p.trialAt && !p.trialDone) { if (cg.trial.outcome === 'win') st('applause', 2.5); else if (cg.trial.outcome === 'lose') st('sad'); }
      if (cg.gold?.at && cg.gold.at !== p.goldAt) { st('cymbal'); play('golden'); }
      if (cg.gold?.result && !p.goldDone) { if (cg.gold.result.pid && cg.gold.prize === 'gift') { st('hit'); later(400, () => st('applause', 3)); } else if (cg.gold.result.pid) st('sad'); else st('buzzer'); }
      if (cg.duel?.at && cg.duel.at !== p.duelAt) st('jingle');
      if (cg.duel?.phase === 'reveal' && p.duelPhase !== 'reveal') { st('drumroll', 2.4); later(2500, () => { st('jingle'); st('applause', 5); }); }
      if (cg.status === 'finale' && p.status !== 'finale') { st('drumroll', 2.5); later(2600, () => st('applause', 6)); }
      if (board && cg.wheel?.at && cg.wheel.at !== p.wheelAt) { /* το ταμπλό παίζει μόνο του τους ήχους του */ }
    }
    if (p.status && cg.status !== p.status) play(cg.status === 'finale' ? 'crown' : cg.status === 'transition' ? 'news' : cg.status === 'standby' ? 'round' : 'drama');
    if (cg.drawn?.at && cg.drawn.at !== p.drawnAt && p.drawnAt !== undefined) play('dice');
    if (cg.trial?.at && cg.trial.at !== p.trialAt && !cg.trial.done && p.trialAt !== undefined) play(cg.trial.id === 'hogtie' ? 'arrest' : cg.trial.id === 'tickle' ? 'tickle' : 'alert');
    // Βίντεο εκπομπής: διάλειμμα, φινάλε, ένταλμα/Wanted, ελευθερία, σύλληψη (μόνο αν έχουν ανέβει).
    if (p.status && cg.status !== p.status) {
      if (cg.status === 'standby') playShowVideo('breakOutVideo');
      else if (p.status === 'standby') playShowVideo('breakBackVideo');
      if (cg.status === 'finale') playShowVideo('recapVideo', 'winnerRevealVideo');
    }
    if (cg.announce?.at && cg.announce.at !== p.announceAt && p.announceAt !== undefined && cg.announce.kind !== 'arrestwheel') playShowVideo('stinger_wanted');
    if (cg.dond?.awardedAt && cg.dond.awardedAt !== p.awardAt && p.awardAt !== undefined && cg.dond.status === 'won') playShowVideo('stinger_immunity');
    if (cg.trial?.at && cg.trial.at !== p.trialAt && !cg.trial.done && p.trialAt !== undefined && cg.trial.id === 'hogtie') playShowVideo('stinger_arrest');
    if (cg.board?.roll?.at && cg.board.roll.at !== p.rollAt && p.rollAt !== undefined) { play('dice'); setTimeout(() => play('round'), 2400); }
    if (!board && cg.wheel?.at && cg.wheel.at !== p.wheelAt && p.wheelAt !== undefined) { play('dice'); setTimeout(() => play('alert'), 4600); }
    if (cg.announce?.at && cg.announce.at !== p.announceAt && p.announceAt !== undefined) play(cg.announce.kind === 'mostwanted' ? 'crown' : 'arrest');
    if (cg.mandatory?.at && cg.mandatory.at !== p.mandatoryAt && p.mandatoryAt !== undefined) play('news');
    if (cg.mandatory?.drawnAt && cg.mandatory.drawnAt !== p.mDrawnAt && p.mDrawnAt !== undefined) play('dice');
    if (cg.chair?.at && cg.chair.at !== p.chairAt && p.chairAt !== undefined) play('arrest');
    prev.current = { status: cg.status, actStartedAt: cg.actStartedAt || null, drawnAt: cg.drawn?.at || null, trialAt: cg.trial?.at || null,
      wheelAt: cg.wheel?.at || null, announceAt: cg.announce?.at || null, mandatoryAt: cg.mandatory?.at || null, mDrawnAt: cg.mandatory?.drawnAt || null,
      boxAt: cg.dond?.lastOpened?.at || null, offerAt: cg.dond?.offerAt || null, awardAt: cg.dond?.awardedAt || null, chairAt: cg.chair?.at || null, rollAt: cg.board?.roll?.at || null,
      dondStatus: cg.dond?.status || null, decidedAt: cg.dond?.decidedAt || null, revealedAt: cg.dond?.revealedAt || null, trialDone: !!cg.trial?.done,
      goldAt: cg.gold?.at || null, goldDone: !!cg.gold?.result, duelAt: cg.duel?.at || null, duelPhase: cg.duel?.phase || null };
  }, [muted, board, cg?.dond?.status, cg?.dond?.decidedAt, cg?.dond?.revealedAt, cg?.trial?.done, cg?.gold?.at, cg?.gold?.result, cg?.duel?.at, cg?.duel?.phase, cg?.status, cg?.actStartedAt, cg?.drawn?.at, cg?.trial?.at, cg?.wheel?.at, cg?.announce?.at, cg?.mandatory?.at, cg?.mandatory?.drawnAt, cg?.dond?.lastOpened?.at, cg?.dond?.offerAt, cg?.dond?.awardedAt, cg?.chair?.at, cg?.board?.roll?.at]);
}

// «Πρωταγωνιστούν»: το καστ πριν από την πρώτη πράξη.
export function CastScreen({ players = [], cg, statsOf }) {
  const u = (n) => `min(${n}vw, ${n * 1.75}vh)`;
  return (
    <div className="show-stage relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-[5vw] text-white">
      <div className="mv-rise show-kicker" style={{ fontSize: u(1.2) }}>Απόψε</div>
      <div className="mv-rise show-sign show-bulbs" style={{ '--bulb': u(0.9), padding: `${u(0.9)} ${u(3.2)}`, marginTop: u(1), animationDelay: '.3s' }}><div className="show-title" style={{ fontSize: u(5) }}>DEAL OF TEMPATIONS</div></div>
      <div className="mv-rise show-lower" style={{ fontSize: u(1.4), marginTop: u(1.6), animationDelay: '.8s' }}><span>Οι διαγωνιζόμενες</span></div>
      <div className="grid w-full max-w-[1500px] grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" style={{ gap: u(1.2), marginTop: u(1.6) }}>
        {players.map((p, i) => {
          const nail = statsOf(cg, p.id).nail;
          return (
            <div key={p.id} className="mv-rise text-center" style={{ animationDelay: `${1 + i * 0.25}s` }}>
              <div className="font-black" style={{ fontSize: u(2.6) }}>{p.name}</div>
              <div className="text-white/55" style={{ fontSize: u(1.05) }}>{nail ? `💅 ${nail}` : 'ως η ίδια'}</div>
            </div>
          );
        })}
      </div>
      <div className="mv-rise text-white/50" style={{ fontSize: u(1.1), marginTop: u(2), animationDelay: `${1.2 + players.length * 0.25}s` }}>Σε {CONTINENTS.length} ηπείρους · {CONTINENTS.map((c) => c.short).join(' · ')}</div>
    </div>
  );
}

// Φωτογραφίες για το μοντάζ: ενότητες της Ταινίας, κάθε ηπείρου και τα gallery τους.
export function montagePhotos(movieModeId) {
  const out = [];
  const add = (url) => { if (url && !isVideoUrl(url) && !out.includes(url)) out.push(url); };
  const m = MODE_MEDIA[movieModeId] || {};
  (m.sections || []).forEach((s) => add(s.image));
  (m.gallery || []).forEach(add);
  CONTINENTS.forEach((c) => { const cm = MODE_MEDIA[c.id] || {}; add(cm.hero); (cm.gallery || []).forEach(add); (cm.sections || []).forEach((s) => add(s.image)); add(cm.cover); });
  return out.slice(0, 24);
}

// Τίτλοι τέλους: κυλιόμενοι, με μοντάζ φωτογραφιών στο φόντο.
export function EndCredits({ cg, players = [], rank = [], acts = [], nameOf, photos = [], slides = [], muted = false }) {
  const u = (n) => `min(${n}vw, ${n * 1.75}vh)`;
  const [i, setI] = useState(0);
  useEffect(() => { if (photos.length < 2) return undefined; const id = setInterval(() => setI((x) => (x + 1) % photos.length), 4500); return () => clearInterval(id); }, [photos.length]);
  // 28.0.0 · 🎞️ Μοντάζ της βραδιάς (σέλφι, Paparazzi, στιγμές) με μουσική
  const [k, setK] = useState(0);
  useEffect(() => { if (slides.length < 2) return undefined; const id = setInterval(() => setK((x) => (x + 1) % slides.length), MONTAGE_SLIDE_MS); return () => clearInterval(id); }, [slides.length]);
  useEffect(() => { if (muted) return undefined; return startMontageMusic(); }, [muted]);
  const slide = slides.length ? slides[k % slides.length] : null;
  const moments = (cg.log || []).filter((l) => /👑|✅|🧦|🔒|⚡|🎨|💅/.test(l.text)).slice(0, 12).reverse();
  const winner = rank[0];
  const Line = ({ a, b }) => <div className="vg-credits__line flex justify-between" style={{ gap: u(2), fontSize: u(1.45), padding: `${u(0.25)} 0` }}><span className="text-white/55">{a}</span><span className="font-semibold">{b}</span></div>;
  return (
    <div className="show-stage vg-credits relative min-h-screen w-full overflow-hidden text-white">
      {!slide && photos[i] && <img key={photos[i]} src={photos[i]} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="mv-kb absolute inset-0 h-full w-full object-cover" style={{ opacity: 0.32 }} />}
      {slide && <img key={`bg${slide.url}`} src={slide.url} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" style={{ opacity: 0.22, filter: 'blur(28px) saturate(1.2)' }} />}
      <div className="vg-credits__shade absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(20, 12, 9,.95), rgba(15,13,19,.75), rgba(15,13,19,.3))' }} />
      <Letterbox />
      {slide && (
        <div className="absolute flex flex-col items-center" style={{ right: '5vw', top: '50%', transform: 'translateY(-50%)', width: '40vw', gap: u(1.2) }}>
          <div key={slide.url + k} className="mv-kb overflow-hidden" style={{ width: '100%', aspectRatio: '1 / 1', maxHeight: '72vh', borderRadius: u(2.4), boxShadow: '0 0 0 3px rgba(232,194,107,.7), 0 40px 120px rgba(0,0,0,.7)', animation: 'mvMontage .9s ease-out' }}>
            <img src={slide.url} alt="" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          </div>
          <div key={`c${k}`} className="text-center font-semibold text-[color:var(--pg-f7e3a8,#F7E3A8)]" style={{ fontSize: u(1.6), animation: 'mvMontage .9s ease-out' }}>{slide.caption}</div>
          <style>{'@keyframes mvMontage{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}'}</style>
        </div>
      )}
      <div className={`relative h-screen overflow-hidden ${slide ? '' : 'mx-auto max-w-[900px]'}`} style={slide ? { marginLeft: '5vw', width: '45vw' } : undefined}>
        <div className="mv-roll text-center" style={{ paddingTop: u(4) }}>
          <div className="vg-credits__title font-black" style={{ fontSize: u(6) }}>DEAL OF TEMPATIONS</div>
          <div className="text-white/60" style={{ fontSize: u(1.4) }}>{acts.length} πράξεις · 5 ήπειροι</div>
          {winner && (
            <div style={{ margin: `${u(4)} 0` }}>
              <div className="font-semibold uppercase tracking-[0.35em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(1.2) }}>Η Μεγάλη Νικήτρια</div>
              <div className="vg-credits__win font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]" style={{ fontSize: u(4.4) }}>👑 {winner.name}</div>
              <div className="text-white/60" style={{ fontSize: u(1.4) }}>{winner.score} τελικοί πόντοι</div>
            </div>
          )}
          <div className="font-semibold uppercase tracking-[0.35em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(1.2), marginBottom: u(1) }}>Πρωταγωνίστησαν</div>
          {rank.map((p, k) => <Line key={p.id} a={`${k + 1}. ${p.name}`} b={`${p.score} · 💰${p.stats.loot} · 🪙${p.stats.tokens}${p.stats.nail ? ` · 💅 ${p.stats.nail}` : ''}`} />)}
          <div className="font-semibold uppercase tracking-[0.35em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(1.2), margin: `${u(4)} 0 ${u(1)}` }}>Οι πράξεις</div>
          {acts.map((a, k) => {
            const c = (cg.conquered || {})[k];
            return <Line key={k} a={`Πράξη ${two(k + 1)} · ${continentOf(c?.continent || a.continent).short}`} b={`${a.title}${c?.winner ? ` — 👑 ${nameOf(c.winner)}` : ''}`} />;
          })}
          {moments.length > 0 && (
            <>
              <div className="font-semibold uppercase tracking-[0.35em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(1.2), margin: `${u(4)} 0 ${u(1)}` }}>Στιγμές</div>
              {moments.map((m) => <div key={m.t + m.text} className="text-white/80" style={{ fontSize: u(1.3), padding: `${u(0.2)} 0` }}>{m.text}</div>)}
            </>
          )}
          <div className="font-semibold uppercase tracking-[0.35em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(1.2), margin: `${u(4)} 0 ${u(1)}` }}>Σκηνοθεσία</div>
          <div style={{ fontSize: u(1.5) }}>Η διοργανώτρια · Tablet</div>
          <div className="text-white/55" style={{ fontSize: u(1.2), marginTop: u(0.5) }}>Γυρίστηκε ζωντανά, με {players.length} κινητά και μία TV.</div>
          <div className="font-black" style={{ fontSize: u(3), margin: `${u(6)} 0 ${u(30)}` }}>ΤΕΛΟΣ</div>
        </div>
      </div>
    </div>
  );
}
