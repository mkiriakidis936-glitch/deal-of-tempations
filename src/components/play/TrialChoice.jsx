// 33.4.0 · Δοκιμάζω / Πάσο στο κινητό, με το κόστος να φαίνεται πριν το πάτημα.
import { useState } from 'react';

// 36.0.0 · Όπως η φωτογραφία του κινητού: τρία μεγάλα κουμπιά ΔΟΚΙΜΑΖΩ · ΠΑΣΟ · ΧΡΗΣΗ TOKEN, με τις πραγματικές τιμές των κανόνων.
export default function TrialChoice({ sendAction, disabled, win = 0, tokens = 0, canToken = false, onToken }) {
  const [chosen, setChosen] = useState('');
  const pick = async (value) => {
    setChosen(value);
    try {
      if (await sendAction('cg_trial', { value }) === false) setChosen('');
    } catch { setChosen(''); }
  };
  if (chosen) return <p role="status" className="rounded-2xl bg-white/10 p-4 text-center">{chosen === 'go' ? 'Δοκιμάζεις. Καλή επιτυχία!' : 'Στάλθηκε ΠΑΣΟ.'}</p>;
  return (
    <div className="grid gap-2">
      <button type="button" disabled={disabled} onClick={() => pick('go')} className="min-h-[72px] rounded-2xl p-3 text-2xl font-black text-black disabled:opacity-40" style={{ background: 'linear-gradient(180deg,#7BE495,#30D158 55%,#1f9a40)', boxShadow: '0 8px 24px rgba(48,209,88,.35)' }}>
        ✅ ΔΟΚΙΜΑΖΩ{win ? ` (+${win})` : ''}
      </button>
      <button type="button" disabled={disabled} onClick={() => pick('pass')} className="min-h-[72px] rounded-2xl p-3 text-2xl font-black text-white disabled:opacity-40" style={{ background: 'linear-gradient(180deg,#FF6B81,#FF3B5C 55%,#C2183A)', boxShadow: '0 8px 24px rgba(255,59,92,.35)' }}>
        ⏭ ΠΑΣΟ (−2)<span className="block text-xs font-bold opacity-90">μετρά στην ισοβαθμία</span>
      </button>
      {onToken && (
        <button type="button" disabled={disabled || !canToken} onClick={onToken} className="min-h-[72px] rounded-2xl p-3 text-2xl font-black text-black disabled:opacity-40" style={{ background: 'linear-gradient(180deg,#FFF1C4,#E8C26B 55%,#B8892B)', boxShadow: '0 8px 24px rgba(232,194,107,.35)' }}>
          🪙 ΧΡΗΣΗ TOKEN (έχεις {tokens})<span className="block text-xs font-bold opacity-80">🛡️ ακυρώνει την ποινή αν αποτύχεις</span>
        </button>
      )}
    </div>
  );
}
