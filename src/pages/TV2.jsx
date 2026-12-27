import {Console365} from '@/experience365/Live';
import {active,Live} from '@/factory/Show';
import EscapeTV from '@/escape/TV'; // 22.0.0
import WorldView from '@/world/World'; // 21.0.0
import { world } from '@/world/config';
import {Tower} from '@/tower/LazyTower'; // 25.0.0 · φορτώνει μόνο όταν παίζεται
import React, { useEffect, useState } from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { DeskCast } from '@/desk/cast'; // 19.0.0
import { followSession } from '@/lib/activeSession';

import { useGameScreen } from '@/lib/gameScreen';
import * as E from '@/lib/campaignEngine';
import WorldMap from '@/components/modes/WorldMap';
import { BoardTrack } from '@/components/modes/MovieBoardTV';
import { colorOf } from '@/components/modes/MovieGameUI';
import { currentComment } from '@/lib/commentator';
import { classOf } from '@/data/modes/classes';
import { TV2_VIEWS, tv2Views } from '@/lib/tv2';
import { useAuth } from '@/lib/AuthContext';
import { TournamentBracket } from '@/components/modes/TournamentTV'; // 34.0.0 · ταμπλό πρωταθλήματος

// 32.5.0 · Release 3.0 Beta 5 · 📺 ΔΕΥΤΕΡΗ TV: 4 μικρές οθόνες (2×2). Τι δείχνει η καθεμία το διαλέγεις από το Control Panel.
// Άνοιγμα: /tv2?code=ΚΩΔΙΚΟΣ (ή χωρίς κωδικό: η ενεργή βραδιά). Τα «📱 κινητό παίκτριας» θέλουν συνδεδεμένο Admin στη συσκευή.

function useNow(ms = 500) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

function Quad({ view, state, code }) {
  const now = useNow(500);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const cg = state?.mg?.cg || null;
  const players = (state?.players || []).filter(Boolean);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const q = `code=${encodeURIComponent(code)}`;
  const meta = TV2_VIEWS.find((v) => v.id === view.split(':')[0]) || TV2_VIEWS[0];
  const label = view.startsWith('phone:') ? `📱 ${nameOf(view.slice(6))}` : `${meta.icon} ${meta.label}`;
  let body = null;
  if (view === 'tv' && window.__sim17) body = <div className="tv2-frame" style={{position:'relative',overflow:'hidden'}}>{window.__sim17.mirror?.()}</div>;
  else if (view === 'tv') body = <iframe title="TV" src={`${origin}/tv?${q}&preview=1`} className="tv2-frame" />;
  else if (view.startsWith('phone:') && !isAdmin) body = <div className="tv2-empty">📱 Η οθόνη κινητού θέλει σύνδεση Admin σε αυτή τη συσκευή</div>;
  else if (view.startsWith('phone:')) body = <iframe title="Κινητό" src={`${origin}/play/preview?${q}&player=${encodeURIComponent(view.slice(6))}`} className="tv2-frame tv2-frame--phone" />;
  else if (!cg) body = <div className="tv2-empty">Περιμένει την έναρξη της βραδιάς…</div>;
  else if (view === 'rank') {
    const rank = E.ranking(cg, players, { final: cg.status === 'finale' || !!cg.finalLock });
    body = (
      <ol className="tv2-rank">
        {rank.map((r, i) => (
          <li key={r.id} style={{ borderColor: colorOf(players, r.id) }}>
            <b>{i + 1}</b><span>{classOf(r.stats.cls)?.icon || ''} {r.name}{E.isJailed(cg, r.id) ? ' ⛓️' : ''}</span>
            <small>Lv{E.xpBar(cg, r.id).lv}</small><strong>{r.score}</strong>
          </li>
        ))}
      </ol>
    );
  } else if (view === 'map') {
    const act = E.currentAct(cg);
    body = world().enabled ? <WorldView cg={cg} players={players} className="tv2-world" nameOf={nameOf} /> : <WorldMap active={act.continent} conquered={Object.fromEntries(Object.entries(cg.conquered || {}).map(([k, v]) => [k, v]))} pawns={players.map((p) => ({ id: p.id, name: p.name, color: colorOf(players, p.id) }))} className="tv2-map" />;
  } else if (view === 'board') {
    body = cg.board?.on ? <div className="tv2-board"><BoardTrack cg={cg} players={players} nameOf={nameOf} u={(n) => `${(n * 0.5).toFixed(2)}vw`} /></div> : <div className="tv2-empty">Το ταμπλό δεν παίζει τώρα</div>;
  } else if (view === 'moment') {
    const c = currentComment(cg, now);
    body = (
      <div className="tv2-moment">
        {c && <div className="tv2-moment__big">🎙️ {c.text}</div>}
        <ul>{(cg.log || []).slice(0, 7).map((l, i) => <li key={`${l.t}${i}`}>{l.text}</li>)}</ul>
      </div>
    );
  } else if (view === 'tour') {
    body = cg.tour ? <TournamentBracket cg={cg} nameOf={nameOf} emblems={state?.villa?.emblems || {}} /> : <div className="tv2-empty">Δεν παίζει πρωτάθλημα τώρα</div>;
  } else if (view === 'levels') {
    body = (
      <div className="tv2-levels">
        {E.ranking(cg, players, { final: cg.status === 'finale' || !!cg.finalLock }).map((r) => { const b = E.xpBar(cg, r.id); return <div key={r.id}><span>{r.name} · Lv{b.lv}</span><i><em style={{ width: `${b.pct}%` }} /></i><small>{b.xp} XP · 🃏 {(r.stats.cards || []).length}</small></div>; })}
      </div>
    );
  }
  return <section className="tv2-quad"><header className="tv2-quad__tag">{label}</header><div className="tv2-quad__body">{body}</div></section>;
}

export default function TV2() {
  useGameScreen('tv');
  const { session, state, joinByCode, lastJoinOffline } = useGameSession({ autoLoad: false });
  useEffect(() => followSession(joinByCode, lastJoinOffline), [joinByCode, lastJoinOffline]);
  const code = session?.sessionCode || '';
  if (!code) return <div className="tv2-page tv2-empty">📺 TV 2 · περιμένει ενεργή βραδιά…</div>;
  const W = (x) => <>{x}<Console365 code={code} sessionState={state} screen="tv2"/><DeskCast state={state} sessionCode={code} screen="tv2" />{state?.mg?.cg?.escRoom && <EscapeTV cg={state.mg.cg} players={state.players || []} screen="tv2" />}</>; // 19.0.0 · Director's Desk · 22.0.0 Escape
  if(active(state,'tv2'))return W(<Live state={state} screen="tv2"/>);
  if(state?.tower)return W(<Tower screen="map" state={state}/>);
  const views = tv2Views(state);
  // 34.0.0 · Όσο τρέχει Πρωτάθλημα, η δεύτερη TV δείχνει ολόκληρο το ταμπλό (TOURNAMENT MODE - ΠΡΩΤΑΘΛΗΜΑ).
  const cg = state?.mg?.cg;
  if (cg?.tour?.id) {
    const players = (state?.players || []).filter(Boolean);
    return W(<div className="tv2-page" style={{ display: 'block' }}><TournamentBracket cg={cg} nameOf={(id) => players.find((p) => p.id === id)?.name || '—'} emblems={state?.villa?.emblems || {}} /></div>);
  }
  return W(<div className="tv2-page">{views.map((v, i) => <Quad key={`${i}:${v}`} view={v} state={state} code={code} />)}</div>);
}
