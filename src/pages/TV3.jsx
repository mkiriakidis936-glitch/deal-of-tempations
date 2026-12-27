import {Console365} from '@/experience365/Live';
import {active,Live} from '@/factory/Show';
import React from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { DeskCast } from '@/desk/cast'; // 19.0.0
import EscapeTV from '@/escape/TV'; // 22.0.0
import { followSession } from '@/lib/activeSession';
import { useGameScreen } from '@/lib/gameScreen';
import { useTick } from '@/lib/modeKit';
import { CamFeed } from '@/components/tv/TVCamera';
import { movieArt } from '@/lib/movieArt'; // 11.1.0

// 10.0.0 · 📺 TV 3: οι κάμερες ζωντανά (η επιλεγμένη μεγάλη) και οι ⭐ στιγμές που κράτησες στο Control Room
// (αν δεν κράτησες ακόμα, τα πιο πρόσφατα 📸 Paparazzi). Άνοιγμα: /tv3?code=ΚΩΔΙΚΟΣ ή χωρίς κωδικό = η ζωντανή μετάδοση.
const ROT = 6000;
export default function TV3() {
  useGameScreen('tv');
  useTick(true, 1000);
  const { session, state, joinByCode, lastJoinOffline } = useGameSession({ autoLoad: false });
  React.useEffect(() => followSession(joinByCode, lastJoinOffline), [joinByCode, lastJoinOffline]);
  const code = session?.sessionCode || '';
  if (!code) return <div className="tv3 tv3--empty">🎥 TV 3 · περιμένει ενεργή βραδιά…</div>;
  if(active(state,'tv3'))return <><Live state={state} screen="tv3"/><Console365 code={code} sessionState={state} screen="tv3"/><DeskCast state={state} sessionCode={code} screen="tv3" />{state?.mg?.cg?.escRoom && <EscapeTV cg={state.mg.cg} players={state.players || []} screen="tv3" />}</>;
  const cams = state?.cameras || [];
  const sel = state?.camera?.camId;
  const big = cams.find((c) => c.camId === sel) || cams[0] || null;
  const small = cams.filter((c) => c !== big).slice(0, 3);
  const kept = (state?.keptMoments || []).slice(-12);
  const moments = (kept.length ? kept : (state?.snaps || []).slice(-12)).filter((m) => m?.url);
  const players = state?.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  const cur = moments.length ? moments[Math.floor(Date.now() / ROT) % moments.length] : null;
  return (
    <div className="tv3">
      <Console365 code={code} sessionState={state} screen="tv3"/><DeskCast state={state} sessionCode={code} screen="tv3" />{/* 19.0.0 */}
      {state?.mg?.cg?.escRoom && <EscapeTV cg={state.mg.cg} players={state.players || []} screen="tv3" />}{/* 22.0.0 */}
      {movieArt('bg_tv3') && <img className="tv3__bg" src={movieArt('bg_tv3')} alt="" />}
      <header className="tv3__top"><b>DEAL OF TEMPATIONS</b><span>🎥 ΚΑΜΕΡΕΣ & ΣΤΙΓΜΕΣ</span><i>● LIVE · {code}</i></header>
      <div className={`tv3__grid${big ? '' : ' is-nocam'}`}>
        {big && (
          <section className="tv3__big">
            <CamFeed key={big.camId} sessionCode={code} camId={big.camId} className="tv3__v" />
            <span className="tv3__tag">ΚΑΜΕΡΑ · {String(big.label || '').toLocaleUpperCase('el') || '1'}</span>
          </section>
        )}
        <aside className="tv3__side">
          {small.map((c) => (
            <div key={c.camId} className="tv3__cam"><CamFeed sessionCode={code} camId={c.camId} className="tv3__v" /><span className="tv3__tag">{String(c.label || '').toLocaleUpperCase('el')}</span></div>
          ))}
          <div className="tv3__mom">
            {cur ? <><img key={cur.url} src={cur.url} alt="" />{movieArt('tv3_frame') && <img className="tv3__frame" src={movieArt('tv3_frame')} alt="" />}<span className="tv3__tag is-gold">{kept.length ? '⭐ ΣΤΙΓΜΗ' : '📸 PAPARAZZI'}{cur.trial?.pid ? ` · ${String(nameOf(cur.trial.pid)).toLocaleUpperCase('el')}` : ''}</span></>
              : <div className="tv3__none">Οι στιγμές της βραδιάς θα εμφανιστούν εδώ</div>}
          </div>
        </aside>
      </div>
      {moments.length > 1 && <footer className="tv3__strip">{moments.map((m) => <img key={m.url} src={m.url} alt="" className={m === cur ? 'is-on' : ''} />)}</footer>}
    </div>
  );
}
