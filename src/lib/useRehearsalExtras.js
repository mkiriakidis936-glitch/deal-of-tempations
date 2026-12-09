// 29.1.0 · Πρόβα: ό,τι στην αληθινή βραδιά κάνουν άλλες συσκευές, εδώ το κάνει το Tablet για τις εικονικές,
// ΑΠΟ ΤΟΝ ΙΔΙΟ ΔΡΟΜΟ (server):
//  · ✅ Τεστ: κάθε εικονική απαντά στο POST /test-ack (όπως το κινητό της)· η TV απαντά μόνη της. Μετά διαβάζεται το αποτέλεσμα.
//  · 📱 Κονσόλα στο κινητό: οι εντολές πάνε στο POST /host-cmd (όπως από το /host) και γυρίζουν με SSE «dot-host».
//    Αν ο server αρνηθεί, η εντολή εκτελείται τοπικά και η αναφορά το γράφει.
import { useEffect, useRef } from 'react';
import { request } from '@/api/apiClient';
import { TEST_WAIT_MS } from '@/lib/nightTest';
import { markX } from '@/lib/rehearsalExtras';

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

export function useRehearsalExtras({ on, state, players, sessionCode, up, log }) {
  const testDone = useRef(0);
  const ping = state?.testPing;
  useEffect(() => {
    if (!on || !sessionCode || !ping?.reh || !ping.at || testDone.current === ping.at) return undefined;
    testDone.current = ping.at;
    let alive = true;
    const bots = (players || []).filter((p) => p.bot);
    (async () => {
      // Το state με το σήμα μπορεί να γράφεται ακόμα στον server: λίγες επαναλήψεις ανά εικονική.
      await Promise.all(bots.map(async (b) => {
        for (let i = 0; i < 6 && alive; i += 1) {
          try { await request('POST', '/api/entities/test-ack', { sessionCode, at: ping.at, who: b.id }); return; } catch { await sleep(1000); }
        }
      }));
      await sleep(Math.max(0, ping.at + TEST_WAIT_MS + 1500 - Date.now()));
      if (!alive) return;
      let ack = null;
      try { ack = await request('GET', `/api/entities/test-ack/${encodeURIComponent(sessionCode)}`); } catch { ack = null; }
      const a = ack && Number(ack.at) === Number(ping.at) ? ack : { tv: null, players: {} };
      const phones = bots.filter((b) => a.players?.[b.id]).length;
      up((c) => markX(c, { test: { tv: !!a.tv, tvMs: a.tv?.ms || 0, sound: !!a.tv?.sound, voice: !!a.tv?.voice, phones, of: bots.length } }));
      log(`✅ Πρόβα · Τεστ: TV ${a.tv ? 'απάντησε' : 'ΔΕΝ απάντησε'} · εικονικά κινητά ${phones}/${bots.length}`);
    })();
    return () => { alive = false; };
  }, [on, sessionCode, ping?.at, ping?.reh]);

  // Εντολή «κινητού»: ίδιος δρόμος με το /host. ΣΤΟΠ → συνέχεια μετά από 4″ με δεύτερο ΣΤΟΠ.
  const sendHost = async ({ action, arg = {} }, again = true) => {
    try {
      await request('POST', '/api/entities/host-cmd', { sessionCode, action, arg });
    } catch {
      up((c) => markX(c, { hostLocal: true }));
      window.dispatchEvent(new CustomEvent('dot-host', { detail: { sessionCode, action, arg, t: Date.now() } }));
    }
    if (action === 'stop' && again) setTimeout(() => { sendHost({ action: 'stop' }, false); log('📱 Πρόβα: ▶ συνέχεια μετά το ΣΤΟΠ'); }, 4000);
  };
  return { sendHost };
}
