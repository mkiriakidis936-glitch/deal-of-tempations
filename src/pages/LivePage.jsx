import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchLive, watchCamera, voteFan, votePoll } from '@/lib/liveCamera';
import { movieArt } from '@/lib/movieArt';
import { useAudioUnlocked, unlockAudio } from '@/lib/audioUnlock';

// 19.0.0 · ΔΗΜΟΣΙΟ LIVE ΛΙΝΚ (/live/<token>): όσες/όσοι δεν παίζουν βλέπουν ζωντανά την TV της βραδιάς
// και τις κάμερες — χωρίς κινητά, χωρίς Tablet, χωρίς QR εισόδου. Λειτουργεί μόνο όσο η διοργανώτρια το έχει ανοιχτό.
const TVScreen = lazy(() => import('@/pages/TV'));

function CameraView({ sessionCode, camId, mode }) {
  const video = useRef(null);
  const [status, setStatus] = useState('connecting');
  useEffect(() => watchCamera({
    sessionCode, camId, onStatus: setStatus,
    onStream: (stream) => { if (video.current) { video.current.srcObject = stream; video.current.play().catch(() => {}); } },
  }), [sessionCode, camId]);
  const full = mode === 'full';
  return (
    <div className={full ? 'fixed inset-0 z-[90] bg-black' : 'fixed bottom-[11vh] right-[2vw] z-[90] overflow-hidden rounded-2xl bg-black'}
      style={full ? undefined : { width: 'min(34vw, 520px)', aspectRatio: '16/9', boxShadow: '0 0 0 3px #E8C26B, 0 20px 60px rgba(0,0,0,.7)' }}>
      <video ref={video} muted playsInline autoPlay className="h-full w-full" style={{ objectFit: full ? 'contain' : 'cover' }} />
      <span className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1 text-xs font-black text-white">● ΚΑΜΕΡΑ ΖΩΝΤΑΝΑ</span>
      {status !== 'live' && <div className="absolute inset-0 grid place-items-center text-sm text-white/80">{status === 'retry' ? 'Επανασύνδεση με την κάμερα…' : 'Σύνδεση με την κάμερα…'}</div>}
    </div>
  );
}

export default function LivePage() {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState('');
  const [camMode, setCamMode] = useState('off'); // off | pip | full
  const [camIdx, setCamIdx] = useState(0);
  const [fanOpen, setFanOpen] = useState(false);
  const [myFan, setMyFan] = useState(null);
  const [myPoll, setMyPoll] = useState({}); // 4.0.0 · 🗳️ { [pollId]: optId }
  const [pollErr, setPollErr] = useState('');
  const unlocked = useAudioUnlocked();

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try { const r = await fetchLive(token); if (alive) { setInfo(r); setErr(''); if (r?.myFan) setMyFan(r.myFan); if (r?.poll?.id && r.myPoll) setMyPoll((m) => ({ ...m, [r.poll.id]: r.myPoll })); } }
      catch (e) { if (alive) setErr(e?.status === 404 ? 'Αυτό το λινκ δεν υπάρχει ή άλλαξε.' : 'Χάθηκε η σύνδεση — ξαναδοκιμάζω…'); }
    };
    load();
    const t = setInterval(load, 5000);
    return () => { alive = false; clearInterval(t); };
  }, [token]);

  // Η TV διαβάζει τον κωδικό από το URL: τον βάζουμε μία φορά (και watch=1 για προβολή θεατή).
  const code = info?.on ? info.sessionCode : '';
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!code) { setReady(false); return; }
    const u = new URL(window.location.href);
    if (u.searchParams.get('code') !== code || u.searchParams.get('watch') !== '1') {
      u.searchParams.set('code', code); u.searchParams.set('watch', '1');
      window.history.replaceState(null, '', u.toString());
    }
    setReady(true);
  }, [code]);

  const cams = info?.cams || [];
  const cam = cams[camIdx % Math.max(1, cams.length)];
  useEffect(() => { if (!cams.length && camMode !== 'off') setCamMode('off'); }, [cams.length]);

  if (!info?.on || !ready) {
    const photo = movieArt('live_waiting');
    return (
      <div className="fixed inset-0 grid place-items-center overflow-hidden bg-black p-6 text-center text-white">
        {photo && <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />}
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, rgba(10,6,20,.35), rgba(5,3,10,.92))' }} />
        <div className="relative max-w-xl space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.35em] text-[#E8C26B]">DEAL OF TEMPATIONS</div>
          <div className="text-4xl font-black" style={{ fontFamily: 'Georgia, serif' }}>{err && !info ? 'Δεν βρέθηκε η μετάδοση' : info ? 'Η μετάδοση δεν είναι ανοιχτή τώρα' : 'Σύνδεση…'}</div>
          <div className="text-white/75">{err || (info ? 'Μείνε εδώ — μόλις ξεκινήσει, η εικόνα ανοίγει μόνη της.' : 'Ετοιμάζουμε τη ζωντανή εικόνα.')}</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Suspense fallback={<div className="fixed inset-0 bg-black" />}><TVScreen /></Suspense>
      {cam && camMode !== 'off' && <CameraView key={cam.camId} sessionCode={code} camId={cam.camId} mode={camMode} />}
      <div className="fixed left-3 top-3 z-[95] flex items-center gap-2">
        <span className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-black tracking-widest text-white shadow-lg">● ΖΩΝΤΑΝΑ</span>
        {!unlocked && <button type="button" onClick={unlockAudio} className="rounded-full bg-black/70 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/30">🔊 Πάτα για ήχο</button>}
      </div>
      {/* 4.0.0 · 🗳️ Κοινό ψηφίζει: ποινή ή νικήτρια, από το κινητό του κοινού */}
      {info.poll && (info.poll.open || info.poll.result) && (
        <div className="fixed inset-x-3 top-14 z-[96] mx-auto max-w-md space-y-2 rounded-3xl bg-black/90 p-4 text-white ring-2 ring-[#64D2FF]/60 backdrop-blur">
          <div className="text-[11px] font-black uppercase tracking-[0.25em] text-[#64D2FF]">🗳️ Το κοινό ψηφίζει</div>
          <div className="text-lg font-black">{info.poll.title}</div>
          <div className="grid gap-2">
            {info.poll.options.map((o) => {
              const mine = myPoll[info.poll.id] === o.id;
              const n = Number(info.pollVotes?.[o.id]) || 0;
              const win = !info.poll.open && info.poll.result === o.id;
              return (
                <button key={o.id} type="button" disabled={!info.poll.open}
                  onClick={async () => { setPollErr(''); setMyPoll((m) => ({ ...m, [info.poll.id]: o.id })); try { const r = await votePoll(token, info.poll.id, o.id); setInfo((x) => ({ ...x, pollVotes: r.counts })); } catch (e) { setPollErr(e?.message || 'Δεν μετρήθηκε.'); } }}
                  className={`flex items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left font-bold ${win ? 'bg-[#E8C26B] text-black' : mine ? 'bg-[#64D2FF] text-black' : 'bg-white/10'}`}>
                  <span>{win ? '🏆 ' : mine ? '✓ ' : ''}{o.label}</span><span className="tabular-nums opacity-80">{n}</span>
                </button>
              );
            })}
          </div>
          {pollErr && <div className="text-xs text-[#FF9F9A]">{pollErr}</div>}
          <div className="text-[11px] text-white/50">{info.poll.open ? 'Μία ψήφος ανά συσκευή — μπορείς να την αλλάξεις όσο είναι ανοιχτή.' : 'Η ψηφοφορία έκλεισε.'}</div>
        </div>
      )}
      {/* 20.0.0 · ❤️ «Η αγαπημένη του κοινού»: οι θεατές ψηφίζουν */}
      {(info.players || []).length > 0 && (
        <div className="fixed bottom-3 left-3 z-[95]">
          {fanOpen ? (
            <div className="w-[min(92vw,360px)] space-y-2 rounded-3xl bg-black/85 p-3 text-white ring-1 ring-[#E0577F]/50 backdrop-blur">
              <div className="flex items-center justify-between"><b>❤️ Η αγαπημένη σου</b><button type="button" onClick={() => setFanOpen(false)} className="text-sm text-white/60">✕</button></div>
              <div className="grid max-h-[50vh] grid-cols-2 gap-2 overflow-auto">
                {info.players.map((p) => (
                  <button key={p.id} type="button" onClick={async () => { setMyFan(p.id); try { const r = await voteFan(token, p.id); setInfo((x) => ({ ...x, fans: r.fans })); } catch { /* */ } }}
                    className={`flex items-center gap-2 rounded-2xl p-2 text-left ${myFan === p.id ? 'bg-[#E0577F] text-black' : 'bg-white/10'}`}>
                    <span className="h-9 w-9 shrink-0 rounded-full bg-[#E8C26B] bg-cover bg-center" style={p.selfie ? { backgroundImage: `url(${p.selfie})` } : undefined} />
                    <span className="min-w-0"><b className="block truncate text-sm">{p.name}</b><span className="text-xs opacity-75">❤️ {info.fans?.[p.id] || 0}</span></span>
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-white/50">Μία ψήφος ανά συσκευή — μπορείς να την αλλάξεις. Η νικήτρια βγαίνει στο φινάλε.</div>
            </div>
          ) : <button type="button" onClick={() => setFanOpen(true)} className="rounded-full bg-[#E0577F] px-4 py-2 text-sm font-black text-black shadow-lg">❤️ {myFan ? 'Η αγαπημένη σου ✓' : 'Ψήφισε την αγαπημένη σου'}</button>}
        </div>
      )}
      <div className="fixed bottom-3 right-3 z-[95] flex flex-wrap items-center justify-end gap-2">
        {cams.length > 0 ? (
          <>
            <button type="button" onClick={() => setCamMode((m) => (m === 'off' ? 'pip' : m === 'pip' ? 'full' : 'off'))}
              className="rounded-full bg-[#E8C26B] px-4 py-2 text-sm font-black text-black shadow-lg">
              📷 {camMode === 'off' ? 'Δες την κάμερα' : camMode === 'pip' ? 'Κάμερα σε όλη την οθόνη' : 'Πίσω στην TV'}
            </button>
            {camMode !== 'off' && cams.length > 1 && <button type="button" onClick={() => setCamIdx((i) => i + 1)} className="rounded-full bg-black/70 px-3 py-2 text-sm font-bold text-white ring-1 ring-white/30">🔁 {cam?.label || 'Άλλη κάμερα'}</button>}
          </>
        ) : <span className="rounded-full bg-black/60 px-3 py-1.5 text-xs text-white/70">📷 Καμία κάμερα ανοιχτή τώρα</span>}
      </div>
    </>
  );
}
