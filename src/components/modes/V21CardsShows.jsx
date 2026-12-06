import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { movieArt } from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import { v21CardOf, CARD_KINDS } from '@/data/modes/v21Cards';

// 21.0.0 · Κάρτα v21 στην TV: τίτλος, κείμενο, ρόλοι, χρόνος, αποτέλεσμα. Ποτέ οι μυστικές επιλογές συμμάχου.
const gold = '#F7E3A8';
export function V21CardTV({ cg, nameOf, polls = {}, now = Date.now() }) {
  const v = cg.vcard;
  const card = v21CardOf(v.id);
  if (!card) return null;
  const kind = CARD_KINDS[card.kind];
  const photo = (card.photo && (movieArt(`${card.photo}_tv`) || movieArt(card.photo))) || movieArt(`${kind.photo}_tv`) || movieArt(kind.photo); // 23.0.0 · δική της φωτογραφία, αλλιώς της κατηγορίας
  const left = v.until && !v.outcome ? Math.max(0, Math.ceil((v.until - now) / 1000)) : null;
  const oc = v.outcome ? card.outcomes.find((o) => o.id === v.outcome) : null;
  const pollN = card.poll && polls?.[card.poll] && Number(polls[card.poll].at) === Number(v.at) ? (polls[card.poll].n ?? Object.keys(polls[card.poll].votes || {}).length) : 0;
  const [a, b] = card.title.split(' | ');
  return (
    <StudioCanvas tone={card.kind === 'warrant' || card.kind === 'wanted' ? 'siren' : card.kind === 'twist' ? 'pink' : 'gold'}>
      <StudioSet photo={photo} />
      <LogoPlate a={a} b={kind.icon} />
      <div className="absolute flex text-white" style={{ left: 140, right: 140, top: 160, bottom: 110, gap: 50 }}>
        {photo && <img src={photo} alt="" style={{ width: 760, height: 428, objectFit: 'cover', borderRadius: 26, boxShadow: '0 0 0 4px #E8C26B, 0 0 70px rgba(232,194,107,.4)' }} />}
        <div className="flex flex-1 flex-col items-center text-center" style={{ gap: 20 }}>
          <div style={{ font: '800 26px Arial', color: '#E8C26B', letterSpacing: 2 }}>{card.no} · {card.type || kind.label}</div>
          <div style={{ font: '900 50px/1.12 Georgia', color: gold }}>{b || card.name}</div>
          <div style={{ font: '700 28px/1.4 Arial', color: '#eee' }}>{card.text}</div>
          {left != null && <div className="show-led" style={{ fontSize: 100 }}>{left}″</div>}
          {card.poll && !oc && <div style={{ font: '800 30px Arial' }}>📱 {card.poll === 'ally' ? 'Μυστική επιλογή συμμάχου' : 'Δήλωση συμμετοχής'} · {pollN} απάντησαν</div>}
          {card.pot && <div style={{ font: '800 30px Arial', color: gold }}>💰 Κοινό έπαθλο: {cg.pot || 0} Λεία</div>}
          {oc && <div style={{ font: '900 48px Georgia', color: oc.tone === 'lose' ? '#FF6B7F' : '#5CF08F' }}>{oc.label}</div>}
          <div className="flex flex-wrap justify-center" style={{ gap: 16, marginTop: 'auto' }}>
            {Object.entries(card.roles).filter(([k]) => v.roles[k]).map(([k, r]) => (
              <div key={k} className="flex items-center" style={{ gap: 10, padding: '8px 18px 8px 8px', borderRadius: 999, background: 'rgba(10,6,16,.85)', border: '2px solid rgba(232,194,107,.6)' }}>
                <Face photo={selfieById(v.roles[k])} name={nameOf(v.roles[k])} size={56} />
                <div style={{ textAlign: 'left' }}><div style={{ font: '700 18px Arial', color: '#E8C26B' }}>{r.label}</div><div style={{ font: '900 26px Arial' }}>{nameOf(v.roles[k])}</div></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StudioCanvas>
  );
}
