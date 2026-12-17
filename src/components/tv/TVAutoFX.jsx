import { useEffect, useRef, useState } from 'react';
import { djSfx, studioSfx } from '@/lib/modeKit';
import { Confetti } from '@/components/modes/MovieGameUI';
import { selfieById } from '@/lib/selfies';
import { currentAct } from '@/lib/campaignEngine';
import { contArt, movieArt } from '@/lib/movieArt';
import { GoldenTV, TwistTV } from '@/components/modes/Show11UI'; // 11.0.0
import { RULE_CARDS } from '@/data/modes/showExtras11';

// 10.0.0 · 🤖 Αυτόματος σκηνοθέτης στην TV:
//  · ✨ Είσοδος παίκτριας (check-in στο Admin ή κουμπί στο Control Room): όνομα & φωτογραφία, χειροκρότημα (τα φώτα πάνε χρυσά από τον server)
//  · 🏆 Νίκη δοκιμασίας: κομφετί, ήχος «Πάρτι», ενημέρωση βαθμολογίας (υπάρχει ήδη)
// Κάθε γραμμή κλείνει από το Control Room (state.autoDir.<id> === false). Μόνο φρέσκα γεγονότα (≤ 8″) παίζουν.
const FRESH = 8000;
export default function TVAutoFX({ state, muted, sessionCode = '' }) {
  const auto = state?.autoDir || {};
  const entry = state?.entry;
  const win = state?.mg?.cg?.winFx;
  const [show, setShow] = useState(null);
  // 11.0.0 · 🎬 Αλλαγή πράξης: ανακοίνωση ηπείρου + 10″ αντίστροφη μέτρηση (τα φώτα της ηπείρου από τον server)
  const cg = state?.mg?.cg;
  const actAt = cg?.status === 'active' ? cg.actStartedAt : null;
  const seenA = useRef(actAt || 0);
  const [intro, setIntro] = useState(null);
  // 11.0.0 · 📜 Κάρτες κανόνων: την πρώτη φορά που ξεκινά ένα παιχνίδι στη βραδιά, 3 κάρτες × 4″
  const game = cg?.game || '';
  const prevGame = useRef(game);
  const [rules, setRules] = useState(null);
  useEffect(() => {
    const was = prevGame.current; prevGame.current = game;
    if (!game || game === was || auto.rules === false || !RULE_CARDS[game]) return undefined;
    const key = `dot_rules:${sessionCode}:${game}`;
    try { if (sessionStorage.getItem(key)) return undefined; sessionStorage.setItem(key, '1'); } catch { /* */ }
    setRules({ game, at: Date.now() });
    const iv = setInterval(() => tick((n) => n + 1), 500);
    const t = setTimeout(() => { setRules(null); clearInterval(iv); }, 12500);
    return () => { clearTimeout(t); clearInterval(iv); };
  }, [game]); // eslint-disable-line react-hooks/exhaustive-deps
  const [, tick] = useState(0);
  useEffect(() => {
    if (!actAt || actAt === seenA.current) return undefined;
    seenA.current = actAt;
    if (auto.act === false || Date.now() - actAt > 10000) return undefined;
    let a = null; try { a = currentAct(cg); } catch { /* */ }
    if (!a) return undefined;
    play(() => studioSfx.drumroll?.(2.4));
    setIntro({ at: actAt, no: a.index + 1, total: a.total, name: a.info?.name || '', icon: contArt('icon', a.continent), hero: movieArt(`intro_${a.continent}`) || contArt('hero', a.continent), title: a.title || '' });
    const i = setInterval(() => tick((n) => n + 1), 250);
    const t = setTimeout(() => { setIntro(null); clearInterval(i); }, Math.max(0, 10000 - (Date.now() - actAt)));
    return () => { clearInterval(i); clearTimeout(t); };
  }, [actAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const seenE = useRef(entry?.at || 0);
  const seenW = useRef(win?.at || 0);
  const play = (fn) => { if (!muted) { try { fn(); } catch { /* χωρίς ήχο */ } } };
  useEffect(() => {
    if (!entry?.at || entry.at === seenE.current) return undefined;
    seenE.current = entry.at;
    if (auto.entry === false || Date.now() - entry.at > FRESH) return undefined;
    const p = (state?.players || []).find((x) => x.id === entry.pid);
    const name = p?.name || entry.name || '';
    if (!name) return undefined;
    play(() => studioSfx.applause?.(4));
    setShow({ kind: 'entry', name, photo: p?.photoUrl || selfieById(entry.pid) || '', at: entry.at });
    const t = setTimeout(() => setShow(null), 7000);
    return () => clearTimeout(t);
  }, [entry?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!win?.at || win.at === seenW.current) return undefined;
    seenW.current = win.at;
    if (auto.win === false || Date.now() - win.at > FRESH) return undefined;
    play(() => djSfx.party?.());
    setShow({ kind: 'win', at: win.at });
    const t = setTimeout(() => setShow(null), 5000);
    return () => clearTimeout(t);
  }, [win?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  if (rules && !intro) {
    const r = RULE_CARDS[rules.game];
    const i = Math.min(2, Math.floor((Date.now() - rules.at) / 4000));
    return (
      <div className="pointer-events-none fixed inset-0 z-[86] flex items-center justify-center" style={{ background: 'radial-gradient(circle at 50% 45%, rgba(122,24,64,.5), rgba(0,0,0,.9))' }}>
        {movieArt('bg_rules') && <img src={movieArt('bg_rules')} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.3 }} />}
        <div style={{ position: 'relative', width: 'min(80vw, 140vh)', textAlign: 'center', color: '#fff' }}>
          <div style={{ font: '900 3vh Arial', letterSpacing: '.5em', color: 'var(--pg-ff4fa3,#FF4FA3)' }}>ΠΩΣ ΠΑΙΖΕΤΑΙ · {i + 1}/3</div>
          {movieArt(`rule_${rules.game}_${i + 1}`) ? <img key={`img${i}`} src={movieArt(`rule_${rules.game}_${i + 1}`)} alt="" style={{ width: '58vh', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: '2.4vh', margin: '2vh auto', display: 'block', border: '.4vh solid var(--pg-e8c26b,#E8C26B)' }} /> : <div style={{ fontSize: '12vh', lineHeight: 1.2 }}>{r.icon}</div>}
          <div style={{ font: '900 7vh Georgia, serif', color: 'var(--pg-e8c26b,#E8C26B)' }}>{r.name.toLocaleUpperCase('el')}</div>
          <div key={i} style={{ marginTop: '4vh', padding: '4vh 5vh', borderRadius: '3vh', background: 'rgba(0,0,0,.45)', border: '.4vh solid var(--pg-e8c26b,#E8C26B)', font: '800 5vh Arial', lineHeight: 1.3, animation: 'tvafxn .6s ease-out' }}>{r.cards[i]}</div>
        </div>
        <style>{'@keyframes tvafxn{0%{transform:scale(1.1);opacity:0}100%{transform:scale(1);opacity:1}}'}</style>
      </div>
    );
  }
  if (intro) {
    const left = Math.max(0, Math.ceil((10000 - (Date.now() - intro.at)) / 1000));
    return (
      <div className="pointer-events-none fixed inset-0 z-[86] flex items-center justify-center" style={{ background: 'radial-gradient(circle at 50% 42%, rgba(122,24,64,.55), rgba(0,0,0,.92))' }}>
        {intro.hero && <img src={intro.hero} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.35 }} />}
        <div style={{ position: 'relative', textAlign: 'center', color: '#fff' }}>
          <div style={{ font: '900 3.2vh Arial', letterSpacing: '.6em', color: 'var(--pg-ff4fa3,#FF4FA3)' }}>ΠΡΑΞΗ {String(intro.no).padStart(2, '0')} / {String(intro.total).padStart(2, '0')}</div>
          {intro.icon && <img src={intro.icon} alt="" style={{ width: '26vh', height: '26vh', objectFit: 'contain', margin: '2vh auto', display: 'block', filter: 'drop-shadow(0 0 4vh rgba(232,194,107,.6))' }} />}
          <div style={{ font: '900 10vh Georgia, serif', lineHeight: 1.05, color: 'var(--pg-e8c26b,#E8C26B)', textShadow: '0 1vh 4vh rgba(0,0,0,.6)' }}>{String(intro.name).toLocaleUpperCase('el')}</div>
          {intro.title && intro.title !== intro.name && <div style={{ font: '700 3.4vh Arial', letterSpacing: '.2em', marginTop: '1vh', opacity: 0.9 }}>{String(intro.title).toLocaleUpperCase('el')}</div>}
          <div style={{ marginTop: '4vh', font: '700 2.6vh Arial', letterSpacing: '.4em', opacity: 0.8 }}>ΞΕΚΙΝΑΜΕ ΣΕ</div>
          <div key={left} style={{ font: '900 16vh Georgia, serif', lineHeight: 1, color: '#fff', animation: 'tvafxn 1s ease-out' }}>{left}</div>
        </div>
        <style>{'@keyframes tvafxn{0%{transform:scale(1.4);opacity:0}30%{transform:scale(1);opacity:1}100%{opacity:1}}'}</style>
      </div>
    );
  }
  const extra = <><GoldenTV cg={cg} players={state?.players || []} /><TwistTV cg={cg} players={state?.players || []} /></>; // 11.0.0
  if (!show) return extra;
  if (show.kind === 'win') return <>{extra}<div className="pointer-events-none fixed inset-0 z-[87]">{movieArt('bg_win') && Date.now() - show.at < 3000 && <img src={movieArt('bg_win')} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45 }} />}<Confetti count={90} /></div></>;
  return (
    <>{extra}
    <div className="pointer-events-none fixed inset-0 z-[87] flex items-center justify-center" style={{ background: 'radial-gradient(circle at 50% 45%, rgba(232,194,107,.25), rgba(0,0,0,.75))' }}>
      <style>{'@keyframes tvafx{0%{transform:scale(.6);opacity:0}15%{transform:scale(1.04);opacity:1}85%{opacity:1}100%{transform:scale(1);opacity:0}}'}</style>
      {movieArt('bg_entry') && <img src={movieArt('bg_entry')} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.4 }} />}
      <Confetti count={60} />
      <div key={show.at} style={{ animation: 'tvafx 7s ease-out forwards', textAlign: 'center', color: '#fff' }}>
        {show.photo && <div style={{ width: '34vh', height: '34vh', margin: '0 auto 3vh', borderRadius: '50%', backgroundImage: `url("${show.photo}")`, backgroundSize: 'cover', backgroundPosition: 'center top', border: '0.8vh solid var(--pg-e8c26b,#E8C26B)', boxShadow: '0 0 8vh rgba(232,194,107,.6)' }} />}
        <div style={{ font: '900 3.4vh Arial', letterSpacing: '.5em', color: 'var(--pg-ff4fa3,#FF4FA3)' }}>ΚΑΛΩΣ ΗΡΘΕΣ</div>
        <div style={{ font: '900 12vh Georgia, serif', lineHeight: 1.05, color: 'var(--pg-e8c26b,#E8C26B)', textShadow: '0 1vh 4vh rgba(0,0,0,.6)' }}>{String(show.name).toLocaleUpperCase('el')}</div>
        <div style={{ font: '700 3vh Arial', letterSpacing: '.3em', opacity: 0.85 }}>DEAL OF TEMPATIONS</div>
      </div>
    </div>
    </>
  );
}
