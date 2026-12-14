import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { movieArt , kickStage3Slot} from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import * as K from '@/lib/kickoff';
import { STAGES, CAPTURE_CARDS, TRANSITION_CARD, FREE_CARD } from '@/data/modes/kickoffContent';

// 21.0.0 · «ΤΟ ΞΕΚΙΝΗΜΑ» στην TV (καμβάς 1920×1080): ερώτηση Σωστό/Λάθος, μετρητής παπουτσιών/καλτσών,
// σύλληψη (καρέκλα & hogtie), σκορ 1v1, χρόνος γαργαλήματος, λύσιμο, κάρτα μετάβασης.

export const kickTvVisible = (cg, now = Date.now()) => K.kickActive(cg) || (cg?.kick?.stage === 'done' && cg.kick.doneAt && now - cg.kick.doneAt < 12_000 && cg.kick.s3?.freed);
const gold = '#F7E3A8';
const tvArt = (slot) => movieArt(`${slot}_tv`) || movieArt(slot);

function Counters({ cg, order, nameOf, stage }) {
  return (
    <div className="absolute flex flex-wrap items-center justify-center" style={{ left: 120, right: 120, bottom: 40, gap: 14 }}>
      {/* 22.4.0 · Μετρητής παπουτσιών/καλτσών */}
      {tvArt('mech_counter') && <img src={tvArt('mech_counter')} alt="" style={{ height: 70, borderRadius: 14, objectFit: 'cover', boxShadow: '0 0 0 2px rgba(232,194,107,.6)' }} />}
      {order.map((pid) => {
        const shoes = K.piecesLeft(cg, pid, 1);
        const socks = K.piecesLeft(cg, pid, 2);
        return (
          <div key={pid} className="flex items-center" style={{ gap: 10, padding: '8px 18px 8px 8px', borderRadius: 999, background: 'rgba(10,6,16,.85)', border: '2px solid rgba(232,194,107,.6)' }}>
            <Face photo={selfieById(pid)} name={nameOf(pid)} size={54} />
            <div style={{ font: '800 24px Arial', color: '#fff' }}>{nameOf(pid)}</div>
            <div style={{ font: '800 26px Arial', color: stage === 1 ? gold : '#aaa' }}>👟{shoes}</div>
            <div style={{ font: '800 26px Arial', color: stage === 2 ? gold : '#aaa' }}>🧦{socks}</div>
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
    const q = k.q;
    const photo = tvArt(STAGES[stage].photo);
    const left = q && !q.done ? Math.max(0, Math.ceil((q.until - now) / 1000)) : null;
    return (
      <StudioCanvas tone={stage === 1 ? 'gold' : 'pink'}>
        <StudioSet />
        <LogoPlate a="ΤΟ" b="ΞΕΚΙΝΗΜΑ" />
        <div className="absolute flex items-center text-white" style={{ left: 140, right: 140, top: 150, bottom: 170, gap: 50 }}>
          {photo && <img src={photo} alt="" style={{ width: 760, height: 428, objectFit: 'cover', borderRadius: 26, boxShadow: '0 0 0 4px #E8C26B, 0 0 70px rgba(232,194,107,.45)' }} />}
          {/* 36.0.0 · σκούρο πάνελ πίσω από το κείμενο: πάνω στους ουρανοξύστες δεν διαβαζόταν */}
          <div className="flex flex-1 flex-col items-center text-center" style={{ gap: 22, padding: '28px 30px', borderRadius: 26, background: 'rgba(8,5,12,.82)', boxShadow: '0 0 0 2px rgba(232,194,107,.45), 0 30px 80px rgba(0,0,0,.6)', position: 'relative', zIndex: 2 }}>
            <div style={{ font: '900 40px Arial', letterSpacing: 2, color: '#E8C26B' }}>{STAGES[stage].title}</div>
            {q ? (
              <>
                <div className="flex items-center" style={{ gap: 16 }}>
                  <Face photo={selfieById(q.pid)} name={nameOf(q.pid)} size={90} />
                  <div style={{ font: '900 44px Georgia' }}>{nameOf(q.pid)}</div>
                </div>
                <div style={{ font: '800 44px/1.25 Georgia', color: gold }}>«{q.text}»</div>
                {!q.done ? (
                  <>
                    <div className="show-led" style={{ fontSize: 96 }}>{left}″</div>
                    <div style={{ font: '800 28px Arial' }}>📱 ΣΩΣΤΟ ή ΛΑΘΟΣ; Απαντά από το κινητό της</div>
                  </>
                ) : (
                  <>
                    <div style={{ font: '900 50px Arial', color: q.ok ? '#5CF08F' : '#FF6B7F' }}>{q.ok ? '✅ ΣΩΣΤΑ! Περνά στην επόμενη' : `❌ ${q.choice ? 'ΛΑΘΟΣ' : 'ΤΕΛΟΣ ΧΡΟΝΟΥ'}!`}</div>
                    <div style={{ font: '800 30px Arial' }}>Η σωστή απάντηση: {q.ans === 'T' ? 'ΣΩΣΤΟ' : 'ΛΑΘΟΣ'}</div>
                    {!q.ok && q.piece && <div style={{ font: '800 32px Arial', color: gold }}>{q.opp ? `Η ${nameOf(q.opp)} ` : ''}{stage === 1 ? 'βγάζει το ένα παπούτσι 👟' : 'βγάζει τη μία κάλτσα 🧦'}</div>}
                  </>
                )}
              </>
            ) : stage === 1 && k.ready2 ? (
              <div style={{ font: '900 46px Georgia', color: '#5CF08F' }}>👟 Βγήκαν όλα τα παπούτσια!<br />Σε λίγο: Στάδιο 2 · Κάλτσες μία-μία</div>
            ) : <div style={{ font: '800 34px Arial' }}>{STAGES[stage].rule}</div>}
          </div>
        </div>
        <Counters cg={cg} order={k.order || []} nameOf={nameOf} stage={stage} />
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
  const photo = tvArt(kickStage3Slot(s3)); // 22.4.0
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
