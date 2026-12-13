// 33.4.0 · Δοκιμάζω / Πάσο στο κινητό, με το κόστος να φαίνεται πριν το πάτημα.
import { useState } from 'react';

export default function TrialChoice({ sendAction, disabled }) {
  const [chosen, setChosen] = useState('');
  const pick = async (value) => {
    setChosen(value);
    try {
      if (await sendAction('cg_trial', { value }) === false) setChosen('');
    } catch { setChosen(''); }
  };
  if (chosen) return <p role="status" className="rounded-2xl bg-white/10 p-4 text-center">{chosen === 'go' ? 'Δοκιμάζεις. Καλή επιτυχία!' : 'Στάλθηκε ΠΑΣΟ.'}</p>;
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" disabled={disabled} onClick={() => pick('go')} className="min-h-16 rounded-2xl bg-emerald-700 p-3 font-bold disabled:opacity-40">✅ Δοκιμάζω</button>
      <button type="button" disabled={disabled} onClick={() => pick('pass')} className="min-h-16 rounded-2xl bg-white/15 p-3 font-bold disabled:opacity-40">
        ⏭ Πάσο<span className="block text-xs font-normal">0 πόντοι · μετρά στην ισοβαθμία</span>
      </button>
    </div>
  );
}
