// 25.1.0 · Worker ορθογραφίας: φορτώνει το ελληνικό λεξικό μία φορά και ελέγχει λέξεις χωρίς να «κολλάει» το Admin.
import nspell from 'nspell';

let spell = null;
self.onmessage = async (e) => {
  const m = e.data || {};
  try {
    if (m.type === 'init') {
      const h = { headers: m.token ? { Authorization: `Bearer ${m.token}` } : {} };
      const [aff, dic] = await Promise.all(['aff', 'dic'].map((f) => fetch(`${m.base}/api/spell/dict/${f}`, h).then((r) => { if (!r.ok) throw new Error('Δεν φορτώθηκε το λεξικό.'); return r.text(); })));
      spell = nspell(aff, dic);
      self.postMessage({ type: 'ready' });
    } else if (m.type === 'check') {
      if (!spell) throw new Error('Το λεξικό δεν είναι έτοιμο.');
      const out = {};
      for (const w of m.words || []) {
        const lower = w.toLocaleLowerCase('el-GR');
        if (spell.correct(w) || spell.correct(lower)) continue;
        out[w] = spell.suggest(lower).slice(0, 5).map((s) => (w === w.toLocaleUpperCase('el-GR') ? s.toLocaleUpperCase('el-GR') : w[0] === w[0].toLocaleUpperCase('el-GR') ? s[0].toLocaleUpperCase('el-GR') + s.slice(1) : s));
      }
      self.postMessage({ type: 'result', id: m.id, out });
    }
  } catch (err) { self.postMessage({ type: 'error', id: m.id, error: err.message || 'Σφάλμα' }); }
};
