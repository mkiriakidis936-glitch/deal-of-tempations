// 20.1.0 · DEAL Signature Edition στην TV: The Contract (παρουσίαση προσφοράς), τύποι DEAL, ειδικές βαλίτσες, φωνή & αντιδράσεις Τραπεζίτη.
import React, { useEffect, useRef } from 'react';
import * as DP from '@/lib/dealPlus';
import { BankerFigure } from '@/components/modes/StudioShows';
import { dondOfferLeft } from '@/lib/movieGamesEngine';
import { movieArt } from '@/lib/movieArt'; // 23.1.1
import './deal-plus.css';

function useVoice(src, key) {
  const last = useRef('');
  useEffect(() => {
    if (!src || !key || last.current === key) return;
    last.current = key;
    try { const a = new Audio(src); a.play().catch(() => {}); } catch { /* χωρίς ήχο */ }
  }, [src, key]);
}

export function DealPlusTV({ d, name, now, banker }) {
  const B = banker || DP.dealPlus().banker;
  const dp = d.dp;
  const type = DP.DEAL_TYPES[dp.type] || DP.DEAL_TYPES.classic;
  useVoice(B.voice, d.status === 'offer_wait' || d.status === 'offer' ? `${d.round}:${d.offerAt || 'call'}` : '');
  const recent = d.lastOpened && now - d.lastOpened.at < 6000 ? d.boxes.find((b) => b.no === d.lastOpened.no) : null;
  const special = recent?.special ? DP.CASE_KINDS[recent.special] : null;
  const p = dp.pending;
  const left = dondOfferLeft(d, now);
  const t = DP.tally(d);
  const reaction = d.decision && d.decidedAt && now - d.decidedAt < 6000 ? B.reactions?.[d.decision] : '';
  const contract = dp.contract || {};
  return (
    <>
      <div className="dpx-type">✦ {type[0].toUpperCase()}</div>
      {special && <div className="dpx-special">{movieArt(`s23_case_${recent.special}_tv`) && <img className="dpx-special-img" src={movieArt(`s23_case_${recent.special}_tv`)} alt="" />}<b>{special[0]} {special[1]}</b><span>{special[2]}{recent.extra ? ` · ${recent.extra}` : ''}</span></div>}
      {d.status === 'offer' && !p && (
        <div className={`dpx-contract dpx-${dp.look || 'gold'}`}>
          {movieArt('s23_contract_tv') ? <img className="dpx-contract-img" src={movieArt('s23_contract_tv')} alt="" /> : <BankerFigure size={150} photo={B.photo} />}
          <div className="dpx-paper">
            <small>{(contract.title || "THE BANKER'S OFFER").toUpperCase()}</small>
            <p className="dpx-for">για την {name}{B.name ? ` · από ${B.name}` : ''}</p>
            {dp.type === 'secret'
              ? <h3>🤫 ΜΥΣΤΙΚΗ ΠΡΟΣΦΟΡΑ<em>Μόνο εκείνη τη βλέπει στο κινητό της</em></h3>
              : dp.type === 'double'
                ? <div className="dpx-two"><h3>① {d.offer}</h3><h3>② {d.offer2 || '—'}</h3></div>
                : <h3>{d.offer}</h3>}
            {dp.type === 'mystery' && <p className="dpx-note">ή μια ΚΛΕΙΣΤΗ βαλίτσα στην τύχη</p>}
            {dp.type === 'exchange' && <p className="dpx-note">ή ΑΛΛΑΓΗ της βαλίτσας της</p>}
            {dp.type === 'escape' && <p className="dpx-note">Για να δεχτεί, πρέπει να λύσει γρίφο</p>}
            {dp.type === 'team' && <p className="dpx-note">👥 Αποφασίζει η ομάδα · ΣΥΜΦΩΝΙΑ {t.deal} · ΟΧΙ {t.nodeal}</p>}
            <div className="dpx-sign"><span>{B.name || 'Ο Τραπεζίτης'}</span><span>{name}</span></div>
            {left != null && <div className="show-led dpx-led">{left}″</div>}
          </div>
        </div>
      )}
      {p && (
        <div className="dpx-pending">
          {p.kind === 'unlock' && <><b>🔐 Η βαλίτσα {p.no} είναι κλειδωμένη</b><span>{name}: λύσε τον γρίφο στο κινητό σου</span><h3>{p.q}</h3></>}
          {p.kind === 'escape' && <><b>🔐 ESCAPE DEAL</b><span>Για να υπογράψει, η {name} λύνει τον γρίφο</span><h3>{p.q}</h3></>}
          {(p.kind === 'swap' || p.kind === 'exchange') && <><b>🔄 ΑΝΤΑΛΛΑΓΗ;</b><span>Η {name} αποφασίζει αν αλλάζει τη βαλίτσα {d.myBox}</span></>}
        </div>
      )}
      {dp.type === 'final' && d.status === 'final' && dp.finalOptions?.length > 0 && (
        <div className="dpx-pending"><b>🏁 THE FINAL DEAL</b>{dp.finalOptions.map((o, i) => <h4 key={i}>{i + 1}. {o}</h4>)}</div>
      )}
      {reaction && <div className="dpx-reaction">“{reaction}”</div>}
    </>
  );
}
