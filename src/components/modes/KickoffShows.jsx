import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { movieArt , kickStage3Slot, deckPhoto } from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import * as K from '@/lib/kickoff';
import { STAGES, CAPTURE_CARDS, TRANSITION_CARD, FREE_CARD } from '@/data/modes/kickoffContent';

// 21.0.0 · «ΤΟ ΞΕΚΙΝΗΜΑ» στην TV (καμβάς 1920×1080): ερώτηση Σωστό/Λάθος, μετρητής παπουτσιών/καλτσών,
// σύλληψη (καρέκλα & hogtie), σκορ 1v1, χρόνος γαργαλήματος, λύσιμο, κάρτα μετάβασης.

export const kickTvVisible = (cg, now = Date.now()) => K.kickActive(cg) || (cg?.kick?.stage === 'done' && cg.kick.doneAt && now - cg.kick.doneAt < 12_000 && cg.kick.s3?.freed);
const gold = '#F7E3A8';
const tvArt = (slot) => movieArt(`${slot}_tv`) || movieArt(slot);

function Counters({ cg, order, nameOf, stage, active }) {
  // 8.0.0 · κάρτες παικτριών κάτω: φωτογραφία, όνομα, πόντοι και ό,τι της έμεινε (παπούτσια/κάλτσες)· η σειρά της σε χρυσό.
  const up = (x) => String(x || '').toLocaleUpperCase('el');
  return (
    <div className="absolute flex flex-wrap items-center justify-center" style={{ left: 90, right: 90, top: 836, gap: 22 }}>
      {tvArt('mech_counter') && <img src={tvArt('mech_counter')} alt="" style={{ height: 92, borderRadius: 16, objectFit: 'cover', boxShadow: '0 0 0 2px rgba(232,194,107,.6)' }} />}
      {order.map((pid) => {
        const shoes = K.piecesLeft(cg, pid, 1);
        const socks = K.piecesLeft(cg, pid, 2);
        const pts = cg.players?.[pid]?.points || 0;
        return (
          <div key={pid} className={`st8-chip${active === pid ? ' is-on' : ''}`}>
            <Face photo={selfieById(pid)} name={nameOf(pid)} size={64} />
            <div>
              <b>{up(nameOf(pid))}</b>
              <small>{pts} ΠΟΝΤΟΙ · <span style={{ color: stage === 1 ? gold : undefined }}>👟{shoes}</span> <span style={{ color: stage === 2 ? gold : undefined }}>🧦{socks}</span></small>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function KickTV({ cg, nameOf, players = [], now = Date.now() }) {
  const k = cg.kick;
  if (k.stage === 'done') {
    return (
      <StudioCanvas tone="siren">
        <StudioSet />
        <LogoPlate a="ΗΠΕΙΡΟΣ 2" b="ΣΥΛΛΗΨΗ & ΛΗΣΤΕΙΑ" />
        <div className="absolute flex flex-col items-center justify-center text-center text-white" style={{ left: 260, right: 260, top: 200, bottom: 120, gap: 30 }}>
          <div style={{ font: '900 60px/1.1 Georgia', color: gold }}>{TRANSITION_CARD.title}</div>
          <div style={{ font: '700 34px/1.35 Arial' }}>{TRANSITION_CARD.text}</div>
        </div>
      </StudioCanvas>
    );
  }
  const stage = k.stage;
  if (stage === 1 || stage === 2) {
    // 8.0.0 · διάταξη «εκπομπής»: φωτογραφία σε κάδρο αριστερά, κάρτα δεξιά, οι παίκτριες κάτω.
    const q = k.q;
    const photo = tvArt(STAGES[stage].photo);
    const left = q && !q.done ? Math.max(0, Math.ceil((q.until - now) / 1000)) : null;
    const up = (x) => String(x || '').toLocaleUpperCase('el');
    return (
      <StudioCanvas tone={stage === 1 ? 'gold' : 'pink'}>
        <StudioSet />
        <LogoPlate a="ΤΟ" b="ΞΕΚΙΝΗΜΑ" />
        <div className="absolute flex items-stretch text-white" style={{ left: 90, right: 90, top: 170, height: 620, gap: 44 }}>
          <div className="st8-glass relative self-center" style={{ padding: 14, flex: 'none' }}>{/* 16:9 ολόκληρη, χωρίς κόψιμο */}
            {photo ? <img src={photo} alt="" style={{ width: 900, height: 506, objectFit: 'cover', borderRadius: 18, display: 'block' }} /> : <div style={{ width: 900, height: 506, borderRadius: 18, background: 'rgba(0,0,0,.35)' }} />}
            <div className="st8-label" style={{ left: 36, top: 36 }}>LIVE FEED · LOUNGE</div>
          </div>
          <div className="st8-glass flex flex-1 flex-col items-center justify-center text-center" style={{ padding: '36px 46px', gap: 26, minWidth: 0 }}>
            <div style={{ font: '900 40px Arial', letterSpacing: 2, color: 'var(--pg-e8c26b,#E8C26B)' }}>{up(STAGES[stage].title)}</div>
            {q ? (
              <>
                <div className="flex w-full items-center" style={{ gap: 18 }}>
                  <span style={{ flex: 1, height: 2, background: 'linear-gradient(90deg,transparent,var(--pg-e8c26b,#E8C26B))' }} />
                  <span className="st8-pill"><Face photo={selfieById(q.pid)} name={nameOf(q.pid)} size={66} />{up(nameOf(q.pid))}</span>
                  <span style={{ flex: 1, height: 2, background: 'linear-gradient(90deg,var(--pg-e8c26b,#E8C26B),transparent)' }} />
                </div>
                <div style={{ font: '800 46px/1.28 Arial', color: '#fff' }}>«{q.text}»</div>
                {!q.done ? (
                  <>
                    <div className="show-led" style={{ fontSize: 88 }}>{left}″</div>
                    <div style={{ font: '700 28px Arial', color: 'rgba(255,255,255,.8)' }}>📱 ΣΩΣΤΟ ή ΛΑΘΟΣ; Απαντά από το κινητό της</div>
                  </>
                ) : (
                  <>
                    <div className={`st8-res ${q.ok ? 'ok' : 'bad'}`}>{q.ok ? '✓ ΣΩΣΤΑ' : `✕ ${q.choice ? 'ΛΑΘΟΣ' : 'ΤΕΛΟΣ ΧΡΟΝΟΥ'}`} — Η σωστή απάντηση: {q.ans === 'T' ? 'ΣΩΣΤΟ' : 'ΛΑΘΟΣ'}</div>
                    {q.ok ? <div style={{ font: '700 30px Arial', color: 'rgba(255,255,255,.85)' }}>Περνά στην επόμενη</div>
                      : q.piece && <div style={{ font: '700 30px Arial', color: 'rgba(255,255,255,.85)' }}>{q.opp ? `Η ${nameOf(q.opp)} ` : ''}{stage === 1 ? 'βγάζει το ένα παπούτσι' : 'βγάζει τη μία κάλτσα'}</div>}
                  </>
                )}
              </>
            ) : stage === 1 && k.ready2 ? (
              <div style={{ font: '900 44px/1.3 Arial', color: '#5CF08F' }}>Βγήκαν όλα τα παπούτσια!<br /><span style={{ color: '#fff', fontSize: 34 }}>Σε λίγο: Στάδιο 2 · Κάλτσες μία-μία</span></div>
            ) : <div style={{ font: '700 34px/1.35 Arial' }}>{STAGES[stage].rule}</div>}
          </div>
        </div>
        <Counters cg={cg} order={k.order || []} nameOf={nameOf} stage={stage} active={q?.pid} />
      </StudioCanvas>
    );
  }
  // ---------- Στάδιο 3 ----------
  const s3 = k.s3 || {};
  if (!s3.chair) {
    const photo = tvArt(STAGES[3].photo);
    return (
      <StudioCanvas tone="siren">
        <StudioSet />
        <LogoPlate a="ΣΤΑΔΙΟ 3" b="ΣΥΛΛΗΨΗ" />
        <div className="absolute flex items-center justify-center text-center text-white" style={{ left: 160, right: 160, top: 170, bottom: 120, gap: 50 }}>
          {photo && <img src={photo} alt="" style={{ height: 560, borderRadius: 26, boxShadow: '0 0 0 4px #FF3B5C, 0 0 70px rgba(255,59,92,.45)' }} />}
          <div className="flex flex-col items-center" style={{ gap: 24, maxWidth: 900 }}>
            <div style={{ font: '900 64px Georgia', color: gold }}>Η ώρα της Σύλληψης & της Ανάκρισης</div>
            <div style={{ font: '700 32px/1.35 Arial' }}>{STAGES[3].rule}</div>
          </div>
        </div>
      </StudioCanvas>
    );
  }
  const card = K.currentCard(s3);
  const tl = K.tickleLeft(s3, now);
  const capture = s3.nails === 'same' ? CAPTURE_CARDS.same : s3.nails === 'diff' ? CAPTURE_CARDS.diff : { title: 'ΣΥΛΛΗΨΗ | ΕΛΕΓΧΟΣ ΝΥΧΙΩΝ', text: 'Η διοργανώτρια ελέγχει τα νύχια των ποδιών: ίδια νύχια = ίδιο δέσιμο.' };
  const photo = deckPhoto('DUEL_CARDS', card?.id) || tvArt(kickStage3Slot(s3)); // 22.4.0 · 11.7.0 · φωτογραφία κάρτας μονομαχίας
  const BIND = { chair: '🪑 ΚΑΡΕΚΛΑ', hogtie: '⛓️ ΠΛΗΡΕΣ HOGTIE' };
  const bound = (which) => {
    const pid = s3[which];
    const how = K.bindingOf(s3, which);
    const nail = K.nailOf(cg, players, pid);
    const hot = s3.tickle && tl > 0 && s3.tickle.target === which;
    return (
      <div className="flex flex-col items-center" style={{ gap: 10, padding: 18, borderRadius: 26, width: 360, background: 'rgba(10,6,16,.85)', border: `3px solid ${hot ? '#E0577F' : s3.freed === which ? '#5CF08F' : 'rgba(232,194,107,.6)'}`, boxShadow: hot ? '0 0 60px rgba(224, 87, 127,.7)' : 'none' }}>
        <Face photo={selfieById(pid)} name={nameOf(pid)} size={130} />
        <div style={{ font: '900 36px Georgia', color: '#fff' }}>{nameOf(pid)}</div>
        <div style={{ font: '800 26px Arial', color: s3.freed === which ? '#5CF08F' : gold }}>{s3.freed === which ? '🔓 ΛΥΘΗΚΕ' : how ? BIND[how] : '…'}{s3.mask && s3.freed !== which ? ' · 😴 μάσκα' : ''}</div>
        <div style={{ font: '700 22px Arial', color: '#ddd' }}>💅 {K.nailHidden(nail) ? 'κρυφό χρώμα' : nail}</div>
        {hot && <div style={{ font: '900 30px Arial', color: '#E0577F' }}>🪶 γαργάλημα · {tl}″</div>}
      </div>
    );
  };
  return (
    <StudioCanvas tone="siren">
      <StudioSet photo={photo} />
      <LogoPlate a="ΣΤΑΔΙΟ 3" b="ΑΝΑΚΡΙΣΗ" />
      <div className="absolute flex flex-col items-center text-center text-white" style={{ left: 120, right: 120, top: 140, bottom: 40, gap: 22 }}>
        <div style={{ font: '900 40px Georgia', color: gold }}>{s3.freed ? FREE_CARD.title : s3.free ? FREE_CARD.title : capture.title}</div>
        <div className="flex items-start justify-center" style={{ gap: 40 }}>
          {bound('chair')}
          <div className="flex flex-col items-center" style={{ gap: 14, width: 640 }}>
            <div style={{ font: '800 26px Arial', color: '#E8C26B', letterSpacing: 2 }}>1v1</div>
            <div className="flex items-center" style={{ gap: 22 }}>
              <Face photo={selfieById(s3.a)} name={nameOf(s3.a)} size={84} />
              <div className="show-led" style={{ fontSize: 80 }}>{(s3.score || {})[s3.a] || 0}–{(s3.score || {})[s3.b] || 0}</div>
              <Face photo={selfieById(s3.b)} name={nameOf(s3.b)} size={84} />
            </div>
            <div style={{ font: '800 26px Arial' }}>{nameOf(s3.a)} εναντίον {nameOf(s3.b)}</div>
            {s3.freed ? (
              <div style={{ font: '900 40px Georgia', color: '#5CF08F' }}>🔓 Η {nameOf(s3.finalWinner)} έλυσε την {nameOf(s3[s3.freed])}!</div>
            ) : s3.free ? (
              <div style={{ font: '900 38px Georgia', color: gold }}>🏆 {nameOf(s3.finalWinner)}: ποια θα λύσεις;</div>
            ) : s3.pick ? (
              <div style={{ font: '800 34px Arial', color: gold }}>🎯 Η {nameOf(s3.pick.pid)} διαλέγει ποια δεμένη θα γαργαλήσει η {nameOf(s3.pick.loser)}…</div>
            ) : (
              <>
                <div style={{ font: '900 34px Georgia', color: gold }}>{card.title}</div>
                <div style={{ font: '700 24px/1.35 Arial', color: '#eee' }}>{card.text}</div>
              </>
            )}
            {tl > 0 && s3.tickle && <div style={{ font: '900 34px Arial', color: '#E0577F' }}>🪶 Η {nameOf(s3.tickle.pid)} γαργαλάει · {tl}″</div>}
          </div>
          {bound('hog')}
        </div>
        {s3.deal && <div style={{ font: '800 30px Arial', color: '#5CF08F' }}>🤝 Σύμμαχοι για την επόμενη πράξη: {nameOf(s3.ally?.a)} & {nameOf(s3.ally?.b)}</div>}
      </div>
    </StudioCanvas>
  );
}
