import React, { useCallback, useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import ComicPanel from '@/components/comic/ComicPanel';
import ComicButton from '@/components/comic/ComicButton';
import {
  pushSupported, isStandalone, isIOS, currentSubscription, enablePush, disablePush,
  sendTestPush, pushStatus, canInstall, onInstallChange, promptInstall,
} from '@/lib/push';

const when = (d) => new Date(d).toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short' });

export default function AdminNotifications() {
  const [on, setOn] = useState(false);
  const [status, setStatus] = useState({ devices: [], history: [] });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [installable, setInstallable] = useState(canInstall());

  const supported = pushSupported() && import.meta.env.PROD;
  const needsInstall = isIOS() && !isStandalone();
  const perm = typeof Notification !== 'undefined' ? Notification.permission : 'denied';

  const load = useCallback(async () => {
    try {
      const next = await pushStatus();
      setStatus({ devices: Array.isArray(next?.devices) ? next.devices : [], history: Array.isArray(next?.history) ? next.history : [] });
      setOn(!!(await currentSubscription()));
    } catch (e) { setMsg({ ok: false, text: e.message }); }
  }, []);

  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden&&!busy)load();},30000);return ()=>clearInterval(timer);},[busy,load]);
  useEffect(() => { load(); return onInstallChange(() => setInstallable(canInstall())); }, [load]);

  async function deleteAllHistory() {
    if (!status.history.length || !window.confirm('Να διαγραφούν ΟΛΕΣ οι τελευταίες ειδοποιήσεις από το ιστορικό; Η ενέργεια δεν αναιρείται.')) return;
    setBusy(true);
    setMsg(null);
    try {
      await request('DELETE', '/api/push/notifications');
      setStatus((current) => ({ ...current, history: [] }));
      setMsg({ ok: true, text: 'Διαγράφηκαν όλες οι τελευταίες ειδοποιήσεις.' });
    } catch (error) { setMsg({ ok: false, text: error.message || 'Η μαζική διαγραφή απέτυχε.' }); }
    finally { setBusy(false); }
  }

  async function deleteHistoryItem(item) {
    if (!window.confirm('Να διαγραφεί αυτή η ειδοποίηση από το ιστορικό;')) return;
    try {
      await request('DELETE', `/api/push/notifications/${item.id}`);
      setStatus((current) => ({ ...current, history: current.history.filter((entry) => entry.id !== item.id) }));
    } catch (error) { setMsg({ ok: false, text: error.message || 'Η διαγραφή απέτυχε.' }); }
  }

  const run = async (fn, okText) => {
    setBusy(true); setMsg(null);
    try { const result=await fn(); setMsg(result?.message ? {ok:result.success,text:result.message} : okText ? { ok: true, text: okText } : null); await load(); }
    catch (e) { setMsg({ ok: false, text: e.message }); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-3">
      <ComicPanel className="bg-card space-y-3">
        <div className="font-heading text-xl text-primary">🔔 Ειδοποιήσεις (PUSH)</div>
        <p className="text-xs font-body text-foreground/70">
          Παίρνεις ειδοποίηση στη συσκευή σου όταν υποβάλλεται νέα αίτηση από την ενιαία δημόσια φόρμα <b>/forms</b> ή όταν συμπληρώνεται το <b>VIP ερωτηματολόγιο</b>.
          Ενεργοποίησέ τες σε κάθε συσκευή που θες (κινητό, MacBook).
        </p>

        {!supported && (
          <div className="text-sm text-amber-300 font-bold">
            {import.meta.env.PROD ? 'Αυτός ο browser δεν υποστηρίζει ειδοποιήσεις.' : 'Οι ειδοποιήσεις δουλεύουν μόνο στο deploy, όχι στο npm run dev.'}
          </div>
        )}
        {needsInstall && (
          <div className="text-sm text-amber-300 font-bold">
            📱 Στο iPhone/iPad: πάτα Κοινοποίηση ⬆️ → «Προσθήκη στην οθόνη Αφετηρίας», άνοιξε την εφαρμογή από εκεί, και μετά ενεργοποίησε τις ειδοποιήσεις.
          </div>
        )}
        {perm === 'denied' && supported && (
          <div className="text-sm text-red-400 font-bold">Οι ειδοποιήσεις είναι μπλοκαρισμένες για αυτό το site. Άλλαξέ το από τις ρυθμίσεις του browser/συσκευής.</div>
        )}

        <div className="flex flex-wrap gap-2 items-center">
          {on ? (
            <ComicButton variant="dark" disabled={busy} onClick={() => run(disablePush, 'Απενεργοποιήθηκαν σε αυτή τη συσκευή.')}>🔕 Απενεργοποίηση εδώ</ComicButton>
          ) : (
            <ComicButton disabled={busy || !supported || needsInstall} onClick={() => run(enablePush, 'Ενεργοποιήθηκαν ✓')}>🔔 Ενεργοποίηση σε αυτή τη συσκευή</ComicButton>
          )}
          <ComicButton variant="green" disabled={busy || !status.devices.some(d=>d.admin)} onClick={() => run(()=>sendTestPush())}>Δοκιμή Admin</ComicButton>
          <span className="text-xs font-bold">{on ? '✅ Ενεργές εδώ' : '⚪ Ανενεργές εδώ'}</span>
        </div>
        {msg && <div className={`text-sm font-bold ${msg.ok ? 'text-green-400' : 'text-red-400'}`}>{msg.text}</div>}

        {!!status.devices.length && (
          <div className="text-xs text-foreground/70">
            <div className="font-bold mb-1">Συσκευές με ειδοποιήσεις ({status.devices.length}):</div>
            {status.devices.map((d, i) => <div key={d.id || i} className="flex flex-wrap items-center gap-2 py-2"><span>{d.device || 'Συσκευή'} · {d.admin?'Admin':''} {d.player_id?'Παίκτρια · '+d.session_code:''} · {when(d.created_date)}</span><button className="underline" disabled={busy} onClick={()=>run(()=>sendTestPush(d.id))}>Δοκιμή</button></div>)}
          </div>
        )}
      </ComicPanel>

      <ComicPanel className="bg-card space-y-2">
        <div className="font-heading text-lg">📲 Εγκατάσταση ως εφαρμογή</div>
        {isStandalone() ? (
          <div className="text-sm font-bold text-green-400">✅ Τρέχεις ήδη ως εγκατεστημένη εφαρμογή.</div>
        ) : (
          <>
            {installable && <ComicButton onClick={() => promptInstall()}>📲 Εγκατάσταση τώρα</ComicButton>}
            <ul className="text-xs text-foreground/70 space-y-1 list-disc pl-4">
              <li><b>Κινητό iPhone/iPad (Safari):</b> Κοινοποίηση ⬆️ → Προσθήκη στην οθόνη Αφετηρίας.</li>
              <li><b>Κινητό Android (Chrome):</b> μενού ⋮ → Εγκατάσταση εφαρμογής.</li>
              <li><b>MacBook (Chrome/Edge):</b> εικονίδιο εγκατάστασης δεξιά στη μπάρα διευθύνσεων.</li>
              <li><b>MacBook (Safari):</b> Αρχείο → Προσθήκη στο Dock.</li>
            </ul>
          </>
        )}
      </ComicPanel>

      <ComicPanel className="bg-card space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-heading text-lg">🕘 Τελευταίες ειδοποιήσεις</div><ComicButton size="sm" variant="red" disabled={busy || !status.history.length} onClick={deleteAllHistory}>Διαγραφή όλων</ComicButton></div>
        {!status.history.length && <div className="text-xs text-foreground/60">Δεν έχει έρθει καμία ακόμα.</div>}
        {status.history.map((n) => (
          <div key={n.id} className="flex items-start gap-2 border-2 border-border/40 rounded-lg p-2 bg-secondary/40"><a href={n.url || '/admin'} className="min-w-0 flex-1 hover:underline"><div className="text-sm font-bold">{n.title}</div><div className="text-xs text-foreground/70">{n.body}</div><div className="text-[10px] text-foreground/50">{when(n.created_date)}</div></a><ComicButton size="sm" variant="red" onClick={() => deleteHistoryItem(n)}>Διαγραφή</ComicButton></div>
        ))}
      </ComicPanel>
    </div>
  );
}
