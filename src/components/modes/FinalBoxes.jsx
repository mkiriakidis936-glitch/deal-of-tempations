import React from 'react';
import { inviteBox, openFinalBox, pendingRisk } from '@/lib/campaignEngine';
import './final-boxes.css';

const signed = (n) => (n > 0 ? '+' : '') + n;
const numbers = [1, 2, 3, 4];

function Cases({ result, onPick, pending = 0 }) {
  return <div className="fb-cases">{numbers.map((box) => {
    const picked = result?.box === box;
    const value = result?.values?.[box - 1];
    const Tag = onPick ? 'button' : 'div';
    return <Tag key={box} className={'fb-case' + (picked ? ' fb-picked' : '')}
      style={{ '--delay': (picked ? 0 : 0.3 + box * 0.09) + 's' }}
      {...(onPick ? { type: 'button', 'aria-label': 'Κουτί ' + box, onClick: () => onPick(box), disabled: !!pending } : {})}>
      <span className="fb-number">{value == null ? (pending === box ? '…' : box) : signed(value)}</span>
      <span className="fb-caption">{picked ? 'ΕΠΙΛΟΓΗ' : 'ΚΟΥΤΙ 0' + box}</span>
    </Tag>;
  })}</div>;
}

export function BoxesPanel({ cg, players, up }) {
  const turn = cg.boxTurn;
  if (cg.miniFinaleAt) return null;
  const count = players.filter((p) => cg.boxDone?.[p.id]).length;
  return <section className="fb-panel">
    <div className="fb-label">ΤΕΛΙΚΟΣ ΓΥΡΟΣ · {count} / {players.length}</div>
    <h3>Τα τέσσερα κουτιά</h3>
    <p>{cg.status !== 'finale' ? 'Διαθέσιμα στο φινάλε.' : cg.votes?.open ? 'Κλείσε πρώτα την ψηφοφορία.' :
      pendingRisk(cg) ? 'Ολοκλήρωσε πρώτα το Τελευταίο Ρίσκο.' : turn ? 'Η παίκτρια επιλέγει στο κινητό της. Μπορείς επίσης να ανοίξεις το κουτί της εδώ.' :
      count === players.length ? 'Όλες οι επιλογές καταχωρίστηκαν.' : 'Κάθε παίκτρια έχει δική της τετράδα με +5, +2, −2 και −4.'}</p>
    {players.map(({ id, name }) => {
      const result = cg.boxDone?.[id];
      const active = turn?.pid === id;
      return <div className="fb-row" key={id}>
        <strong>{name}</strong>
        {result ? <span>Κουτί {result.box}　<b>{signed(result.val)}</b></span> :
          active ? <button type="button" onClick={() => up((c) => ({ ...c, boxTurn: null }))}>Ακύρωση</button> :
          <button type="button" disabled={!!(turn || pendingRisk(cg) || cg.finalLock || cg.votes?.open || cg.status !== 'finale')}
            onClick={() => up((c) => inviteBox(c, id))}>Σειρά της →</button>}
        {active && <Cases onPick={(box) => up((c) => c.boxTurn?.at === turn.at ? openFinalBox(c, id, box) : c)} />}
      </div>;
    })}
  </section>;
}

export function BoxPhone({ cg, me, sendAction }) {
  const turn = cg.boxTurn;
  const result = cg.boxDone?.[me.id];
  const [pending, setPending] = React.useState(0);
  React.useEffect(() => {
    if (!pending) return undefined;
    const id = setTimeout(() => setPending(0), 3500);
    return () => clearTimeout(id);
  }, [pending]);
  if (result?.box) return <div className="fb-panel" role="status">Κουτί {result.box}　<strong>{signed(result.val)} στο τελικό σου σκορ</strong></div>;
  if (turn?.pid !== me.id || cg.finalLock) return null;
  return <section className="fb-panel fb-mobile">
    <div className="fb-label">ΜΕΓΑΛΟ ΦΙΝΑΛΕ</div><h3>Η σειρά σου, {me.name}!</h3>
    <p aria-live="polite">{pending ? 'Η επιλογή σου καταχωρίζεται…' : 'Άνοιξε ένα κουτί. Κρύβουν +5, +2, −2 και −4.'}</p>
    <Cases pending={pending} onPick={(value) => {
      setPending(value);
      sendAction('cg_final_box', { value, turnAt: turn.at });
    }} />
  </section>;
}

export function BoxStage({ cg, nameOf }) {
  const result = cg.boxTurn ? null : cg.boxReveal;
  return <section className={'fb-stage' + (result ? ' fb-open' : '')}>
    <div className="fb-label">ΜΕΓΑΛΟ ΦΙΝΑΛΕ　 /　 ΤΑ ΤΕΣΣΕΡΑ ΚΟΥΤΙΑ</div>
    <h2>{nameOf((cg.boxTurn || result).pid)}</h2>
    <Cases result={result} />
    <div className="fb-outcome">{result ? 'Κουτί ' + result.box + '　·　' + signed(result.values[result.box - 1]) + ' στο τελικό σκορ' : 'Διάλεξε ένα κουτί από το κινητό σου'}</div>
  </section>;
}
