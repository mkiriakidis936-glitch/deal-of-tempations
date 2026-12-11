import { loadAv } from '@/lib/avDevices';
import { getToken } from '@/api/apiClient';

// Ζωντανή κάμερα → TV μέσω WebRTC. Η εικόνα πηγαίνει απευθείας από συσκευή σε συσκευή (ίδιο WiFi)·
// ο server μεταφέρει μόνο τη «χειραψία». Μόνο εικόνα, χωρίς ήχο (για να μη γίνεται μικροφωνισμός).
const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

async function call(method, path, body, admin = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (admin) { const t = getToken(); if (t) headers.Authorization = `Bearer ${t}`; }
  const res = await fetch(`${API}/api/camera${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Σφάλμα ${res.status}`), { status: res.status });
  return data;
}

// Περιμένει να μαζευτούν οι διαδρομές δικτύου (χωρίς trickle ICE) — έως 4″.
function gathered(pc) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { pc.removeEventListener('icegatheringstatechange', check); clearTimeout(timer); resolve(); };
    const check = () => { if (pc.iceGatheringState === 'complete') done(); };
    const timer = setTimeout(done, 4000);
    pc.addEventListener('icegatheringstatechange', check);
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const code = (c) => encodeURIComponent(String(c || '').toUpperCase());

export async function openCameraStream(facingMode = 'environment') {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Αυτή η συσκευή δεν δίνει πρόσβαση σε κάμερα από τον browser.');
  return navigator.mediaDevices.getUserMedia({ video: { ...(loadAv().camera ? { deviceId: { exact: loadAv().camera } } : { facingMode }), width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } }, audio: false });
}

// ---------- Αποστολέας (Tablet με login, ή κινητό-κάμερα με εισιτήριο QR του Στούντιο) ----------
export async function startCameraSender({ sessionCode, stream, onViewers, ticket = '', label = '', presenter = null }) {
  // 19.0.0 · presenter = { playerId, pin }: η Παρουσιάστρια ανοίγει κάμερα από το κινητό της.
  const { camId, camKey } = presenter
    ? await call('POST', `/${code(sessionCode)}/presenter-cam`, { playerId: presenter.playerId, pin: presenter.pin, label })
    : ticket
      ? await call('POST', `/${code(sessionCode)}/cam`, { ticket, label })
      : await call('POST', `/${code(sessionCode)}/start`, { label }, true);
  const admin = !ticket && !presenter;
  const peers = new Map();
  let stopped = false;

  const answer = async ({ viewerId, sdp }) => {
    const pc = new RTCPeerConnection(ICE);
    peers.set(viewerId, pc);
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    pc.addEventListener('connectionstatechange', () => {
      if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) { pc.close(); peers.delete(viewerId); onViewers?.(peers.size); }
      if (pc.connectionState === 'connected') onViewers?.(peers.size);
    });
    await pc.setRemoteDescription({ type: 'offer', sdp });
    await pc.setLocalDescription(await pc.createAnswer());
    await gathered(pc);
    await call('POST', `/${code(sessionCode)}/answer`, { camId, camKey, viewerId, sdp: pc.localDescription.sdp }, admin);
  };

  (async () => {
    while (!stopped) {
      try {
        const { pending } = await call('GET', `/${code(sessionCode)}/pending?camId=${camId}&key=${encodeURIComponent(camKey || '')}`, null, admin);
        for (const item of pending) if (!peers.has(item.viewerId)) await answer(item).catch(() => {});
      } catch (error) { if (error.status === 404) break; }
      await sleep(1500);
    }
  })();

  return {
    camId,
    async stop() {
      stopped = true;
      peers.forEach((pc) => pc.close());
      peers.clear();
      stream.getTracks().forEach((track) => track.stop());
      await call('DELETE', `/${code(sessionCode)}/cam/${camId}?key=${encodeURIComponent(camKey || '')}`, null, admin).catch(() => {});
    },
  };
}

// ---------- Θεατής (TV) ----------
// Επιστρέφει συνάρτηση διακοπής. Ξαναδοκιμάζει μόνο του αν χαθεί η σύνδεση.
export function watchCamera({ sessionCode, camId, onStream, onStatus }) {
  let stopped = false;
  let pc = null;

  const connect = async () => {
    while (!stopped) {
      try {
        onStatus?.('connecting');
        pc = new RTCPeerConnection(ICE);
        pc.addTransceiver('video', { direction: 'recvonly' });
        const lost = new Promise((resolve) => {
          pc.addEventListener('track', (event) => onStream?.(event.streams[0] || new MediaStream([event.track])));
          pc.addEventListener('connectionstatechange', () => {
            if (pc.connectionState === 'connected') onStatus?.('live');
            if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) resolve();
          });
        });
        await pc.setLocalDescription(await pc.createOffer());
        await gathered(pc);
        const { viewerId } = await call('POST', `/${code(sessionCode)}/viewer`, { camId, sdp: pc.localDescription.sdp });
        let answer = null;
        for (let i = 0; i < 20 && !stopped && !answer; i += 1) {
          await sleep(1000);
          ({ answer } = await call('GET', `/${code(sessionCode)}/viewer/${viewerId}`));
        }
        if (!answer) throw new Error('Η κάμερα δεν απάντησε.');
        await pc.setRemoteDescription({ type: 'answer', sdp: answer });
        await lost;
      } catch { /* ξαναδοκιμάζει παρακάτω */ }
      pc?.close();
      if (!stopped) { onStatus?.('retry'); await sleep(3000); }
    }
  };
  connect();
  return () => { stopped = true; pc?.close(); };
}

// 19.0.0 · Δημόσιο LIVE λινκ: κωδικός βραδιάς + ενεργές κάμερες (μόνο όσο είναι ανοιχτό από τη διοργανώτρια).
const device = () => { try { let d = localStorage.getItem('dot_live_device'); if (!d) { d = Math.random().toString(36).slice(2, 12); localStorage.setItem('dot_live_device', d); } return d; } catch { return ''; } };
export const fetchLive = (token) => call('GET', `/live/${encodeURIComponent(String(token || ''))}?device=${encodeURIComponent(device())}`);
// 20.0.0 · «Η αγαπημένη του κοινού»: ψήφος θεατή (1 ανά συσκευή, αλλάζει)
export const voteFan = (token, pid) => call('POST', `/live/${encodeURIComponent(String(token || ''))}/fan`, { pid, device: device() });
// 4.0.0 · 🗳️ Κοινό ψηφίζει
export const votePoll = (token, pollId, opt) => call('POST', `/live/${encodeURIComponent(String(token || ''))}/poll`, { pollId, opt, device: device() });
