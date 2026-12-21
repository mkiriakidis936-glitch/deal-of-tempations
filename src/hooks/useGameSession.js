import { olderSnapshot } from '../lib/sessionClock.js';
import { useSyncExternalStore, useState, useEffect, useCallback, useRef } from 'react';
import { appApi, realtimeHealth } from '@/api/apiClient';
import { needsSafetyPoll, SAFETY_POLL_MS } from '@/lib/recovery'; // 28.0.0
import { syncSelfies } from '@/lib/selfies';
import { isRetryableError, retryDelayFor, setPendingWrites } from '@/lib/connectionStatus';
import { applyMuteAll } from '@/lib/muteAll';

// Offline: η τελευταία κατάσταση κάθε βραδιάς και οι αλλαγές που δεν στάλθηκαν μένουν στη συσκευή,
// ώστε μετά από ανανέωση χωρίς internet η οθόνη να συνεχίζει και οι αλλαγές να σταλούν όταν επανέλθει.
const LOCATION = new URLSearchParams(window.location.search);
const CACHE_ROLE = ['/', '/control','/host','/admin','/play/preview'].includes(window.location.pathname) ? 'manager' : 'viewer';
const LAST_KEY = ['dot_last_session_v2',CACHE_ROLE,window.location.pathname,LOCATION.get('code')||'live'].join(':');
const QUEUE_KEY = LAST_KEY.replace('dot_last_session_v2','dot_write_queue_v2');
const readJson = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; } };
const writeJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* γεμάτο/χωρίς storage */ } };
const rememberSession = (session) => { if (session?.id && session.state) writeJson(LAST_KEY, { session, at: Date.now() }); };
const cachedSession = (code) => {
  const last = readJson(LAST_KEY, null)?.session;
  if (!last) return null;
  return !code || last.sessionCode === String(code).toUpperCase() ? last : null;
};

function useLocalScreen(){
  const d=window.__sim17;
  const {session}=useSyncExternalStore(d.subscribe,d.read);
  const joinByCode=useCallback(async()=>true,[]);
  const refresh=useCallback(async()=>d.read().session,[]);
  const lastJoinOffline=useCallback(()=>false,[]);
  const createSession=useCallback(async data=>{await d.update({startLocal:data.state});return d.read().session},[]);
  const deleteSession=useCallback(async()=>{d.note('Το τέλος ελέγχεται από τη γραμμή χρόνου');return false},[]);
  return {session,state:session.state,loading:false,updateState:d.update,createSession,deleteSession,joinByCode,refresh,lastJoinOffline};
}
export function useGameSession(options){
  return typeof window!=='undefined' && window.__sim17 ? useLocalScreen() : useServerScreen(options);
}
function useServerScreen({ autoLoad = true } = {}) {
  const [session, setSession] = useState(null);
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewerPlayerId, setViewerPlayerId] = useState(null);
  const stateRef = useRef(null);
  const sessionRef = useRef(null);
  const [connectionEpoch, setConnectionEpoch] = useState(0);
  const recoveryBusyRef = useRef(false);
  const operationRef = useRef(0);
  const refreshRef = useRef(null);
  const viewerRef = useRef(null);
  viewerRef.current = viewerPlayerId;
  // Ουρά αλλαγών που δεν στάλθηκαν (έπεσε το WiFi / επανεκκίνηση server). Στέλνονται με τη σειρά μόλις γίνει δυνατό.
  const queueRef = useRef(readJson(QUEUE_KEY, []));
  const persistQueue = () => writeJson(QUEUE_KEY, queueRef.current);
  const flushingRef = useRef(false);
  const retryTimerRef = useRef(null);

  const applyServer = useCallback((updated, targetSessionId) => {
    if (updated?.state && sessionRef.current?.id === targetSessionId) {
      if (olderSnapshot(sessionRef.current, updated)) return;
      rememberSession(updated);
      sessionRef.current = updated;
      stateRef.current = updated.state;
      setSession(updated);
      setState(updated.state);
    }
  }, []);

  const flushQueue = useCallback(async () => {
    if (flushingRef.current) return;
    flushingRef.current = true;
    if (retryTimerRef.current) { clearTimeout(retryTimerRef.current); retryTimerRef.current = null; }
    try {
      while (queueRef.current.length) {
        const item = queueRef.current[0];
        try {
          const updated = await appApi.entities.GameSession.update(item.targetSessionId, item.payload);
          queueRef.current.shift();
          persistQueue();
          setPendingWrites(queueRef.current.length);
          if (!queueRef.current.length) applyServer(updated, item.targetSessionId);
        } catch (e) {
          if (isRetryableError(e)) {
            retryTimerRef.current = setTimeout(() => { retryTimerRef.current = null; flushQueue(); }, retryDelayFor(e, 3000));
            return;
          }
          // Η αλλαγή απορρίφθηκε οριστικά (π.χ. δεν ισχύει πια): πετιέται, συνεχίζουμε με τις επόμενες.
          queueRef.current.shift();
          persistQueue();
          setPendingWrites(queueRef.current.length);
          console.error('Queued update rejected', e);
        }
      }
    } finally {
      flushingRef.current = false;
    }
  }, [applyServer]);

  useEffect(() => {
    // Αλλαγές που είχαν μείνει από προηγούμενο άνοιγμα (π.χ. ανανέωση χωρίς internet): στέλνονται τώρα.
    if (queueRef.current.length) { setPendingWrites(queueRef.current.length); flushQueue(); }
    const retry = () => { if (queueRef.current.length) flushQueue(); };
    window.addEventListener('online', retry);
    document.addEventListener('visibilitychange', retry);
    return () => {
      window.removeEventListener('online', retry);
      document.removeEventListener('visibilitychange', retry);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [flushQueue]);

  useEffect(() => {
    if (!autoLoad) { setLoading(false); return; }
    const operation = ++operationRef.current;
    let alive = true;
    (async () => {
      try {
        const { items } = await appApi.entities.GameSession.filter({}, { sort: '-created_date', limit: 1 });
        if (!alive || operation !== operationRef.current) return;
        if (items && items.length > 0) {
          rememberSession(items[0]);
          sessionRef.current = items[0];
          stateRef.current = items[0].state || {};
          setSession(items[0]);
          setState(items[0].state || {});
        }
      } catch (e) {
        // Χωρίς internet: η τελευταία γνωστή κατάσταση της βραδιάς.
        const cached = isRetryableError(e) ? cachedSession() : null;
        if (cached && alive && operation === operationRef.current && !sessionRef.current) {
          sessionRef.current = cached; stateRef.current = cached.state || {}; setSession(cached); setState(cached.state || {});
        }
        if (alive && operation === operationRef.current) console.error('Failed to load session', e);
      } finally {
        if (alive && operation === operationRef.current) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [autoLoad]);

  useEffect(() => {
    if (!session) return;
    const unsub = appApi.entities.GameSession.subscribe((event) => {
      if (event.type === 'resync') { refreshRef.current?.(); return; }
      if (event.id !== sessionRef.current?.id) return;
      if (event.type === 'delete') {
        try { localStorage.removeItem(LAST_KEY); } catch { /* χωρίς storage */ }
        sessionRef.current = null;
        stateRef.current = null;
        setSession(null);
        setState(null);
        return;
      }
      const updated = { ...sessionRef.current, ...event.data };
      if (olderSnapshot(sessionRef.current, updated)) return;
      rememberSession(updated);
      sessionRef.current = updated;
      stateRef.current = updated.state || {};
      setSession(updated);
      setState(updated.state || {});
    }, { sessionCode: session.sessionCode, playerId: viewerPlayerId });
    return unsub;
  }, [session?.id, session?.sessionCode, viewerPlayerId, connectionEpoch]);

  const updateState = useCallback(async (newState, { playerId } = {}) => {
    if (!sessionRef.current) return;
    const targetSessionId = sessionRef.current.id;
    const targetSessionCode = sessionRef.current.sessionCode;
    const previousState = stateRef.current;
    const merged = { ...previousState, ...newState };
    stateRef.current = merged;
    setState(merged);
    const payload = { statePatch: newState };
    if (playerId) {
      payload.sessionCode = targetSessionCode;
      payload.playerId = playerId;
    }
    // Αν υπάρχουν ήδη αλλαγές σε αναμονή, η νέα μπαίνει πίσω τους (ώστε να μείνει η σωστή σειρά).
    if (sessionRef.current) rememberSession({ ...sessionRef.current, state: merged });
    if (queueRef.current.length && !newState?.mg?.stop) {
      queueRef.current.push({ targetSessionId, payload });
      persistQueue();
      setPendingWrites(queueRef.current.length);
      flushQueue();
      return true;
    }
    try {
      const updated = await appApi.entities.GameSession.update(targetSessionId, payload);
      applyServer(updated, targetSessionId);
    } catch (e) {
      if (isRetryableError(e)) {
        // Χωρίς σύνδεση: κρατάμε την αλλαγή στην οθόνη και τη στέλνουμε μόλις επανέλθει το δίκτυο.
        queueRef.current.push({ targetSessionId, payload });
        persistQueue();
        setPendingWrites(queueRef.current.length);
        retryTimerRef.current = retryTimerRef.current || setTimeout(() => { retryTimerRef.current = null; flushQueue(); }, retryDelayFor(e, 2000));
        if (e?.data?.code !== 'action_busy') console.warn('Update queued until the connection returns', e?.message);
        return true;
      }
      if (sessionRef.current?.id === targetSessionId) {
        stateRef.current = sessionRef.current?.state || previousState || {};
        setState(stateRef.current);
      }
      console.error('Failed to update state; local state was reverted', e);
      return false;
    }
  }, [applyServer, flushQueue]);

  const createSession = useCallback(async (sessionData) => {
    const operation = ++operationRef.current;
    const created = await appApi.entities.GameSession.create(sessionData);
    if (operation !== operationRef.current) return created;
    rememberSession(created);
    sessionRef.current = created;
    stateRef.current = created.state || {};
    setSession(created);
    setState(created.state || {});
    return created;
  }, []);

  const deleteSession = useCallback(async () => {
    ++operationRef.current;
    const id = sessionRef.current?.id;
    if (id) await appApi.entities.GameSession.delete(id);
    if(sessionRef.current && sessionRef.current.id!==id)return;
    try { localStorage.removeItem(LAST_KEY); } catch { /* χωρίς storage */ }
    sessionRef.current = null;
    stateRef.current = null;
    setViewerPlayerId(null);
    setSession(null);
    setState(null);
  }, []);

  const refresh = useCallback(async () => {
    if (recoveryBusyRef.current) return;
    recoveryBusyRef.current = true;
    try {
      const operation = operationRef.current;
      const currentCode = sessionRef.current?.sessionCode;
      const currentId = sessionRef.current?.id;
      if (!currentCode) return;
      const query = currentCode ? { sessionCode: currentCode, ...(viewerRef.current ? { playerId: viewerRef.current } : {}) } : {};
      const { items } = await appApi.entities.GameSession.filter(query, { sort: '-created_date', limit: 1 });
      if (operation !== operationRef.current || currentId !== sessionRef.current?.id || olderSnapshot(sessionRef.current, items?.[0])) return;
      if (items && items.length > 0 && (!currentCode || items[0].sessionCode === currentCode)) {
        sessionRef.current = items[0];
        stateRef.current = items[0].state || {};
        setSession(items[0]);
        setState(items[0].state || {});
      } else if (!items?.length) {
        try { localStorage.removeItem(LAST_KEY); } catch { /* χωρίς αποθήκευση */ }
        sessionRef.current = null; stateRef.current = null;
        setSession(null); setState(null); setViewerPlayerId(null);
      }
    } catch (e) {
      console.error('Failed to refresh session after reconnect', e);
    } finally {
      recoveryBusyRef.current = false;
    }
  }, []);

  refreshRef.current = refresh;

  // Reconnect the live subscription and recover the latest server state after network return or app resume.
  useEffect(() => {
    const recover = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      setConnectionEpoch((value) => value + 1);
      refresh();
    };
    const onVisibility = () => { if (document.visibilityState === 'visible') recover(); };
    window.addEventListener('online', recover);
    window.addEventListener('pageshow', recover);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', recover);
      window.removeEventListener('pageshow', recover);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refresh]);

  // 28.0.0 · Εφεδρικός έλεγχος: αν η ζωντανή σύνδεση έχει κολλήσει (π.χ. επανεκκίνηση server), διαβάζουμε
  // την κατάσταση απευθείας κάθε 8″ μέχρι να ξαναζωντανέψει — έτσι καμία οθόνη δεν μένει πίσω.
  useEffect(() => {
    if (!session?.id) return undefined;
    const t = setInterval(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (queueRef.current.length) return; // πρώτα να φύγουν οι κινήσεις σε αναμονή, για να μη «γυρίσει πίσω» η οθόνη
      if (needsSafetyPoll(realtimeHealth())) refresh();
    }, SAFETY_POLL_MS);
    return () => clearInterval(t);
  }, [session?.id, refresh]);

  const joinOfflineRef = useRef(false); // 28.0.0 · η τελευταία αποτυχία ήταν «δεν απάντησε ο server» (όχι «δεν υπάρχει βραδιά»)
  const joinByCode = useCallback(async (code, playerId = null) => {
    const operation = ++operationRef.current;
    joinOfflineRef.current = false;
    const changedCode = sessionRef.current?.sessionCode !== code;
    if (!code || changedCode) {
      sessionRef.current = null; stateRef.current = null;
      setSession(null); setState(null); setViewerPlayerId(null);
    }
    if(!code){
      try { localStorage.removeItem(LAST_KEY); } catch { /* ιδιωτική περιήγηση */ }
      setLoading(false); return false;
    }
    setLoading(true);
    setViewerPlayerId(playerId || null);
    try {
      const query = { sessionCode: code, ...(playerId ? { playerId } : {}) };
      const { items } = await appApi.entities.GameSession.filter(query, { sort: '-created_date', limit: 1 });
      if (operation !== operationRef.current) return false;
      if (items && items.length > 0) {
        rememberSession(items[0]);
        sessionRef.current = items[0];
        stateRef.current = items[0].state || {};
        setSession(items[0]);
        setState(items[0].state || {});
        return true;
      }
      sessionRef.current = null;
      stateRef.current = null;
      setSession(null);
      setState(null);
      return false;
    } catch (e) {
      if (operation !== operationRef.current) return false;
      // Λάθος PIN / άγνωστη παίκτρια: η συσκευή γυρίζει σε «χωρίς παίκτρια» (δημόσια προβολή).
      if (e?.status === 403 && playerId) setViewerPlayerId(null);
      // Χωρίς internet: η τελευταία γνωστή κατάσταση αυτής της βραδιάς σε αυτή τη συσκευή.
      const cached = isRetryableError(e) ? cachedSession(code) : null;
      if (cached && operation === operationRef.current) {
        sessionRef.current = cached; stateRef.current = cached.state || {}; setSession(cached); setState(cached.state || {});
        setLoading(false);
        return true;
      }
      joinOfflineRef.current = isRetryableError(e);
      if (operation === operationRef.current) console.error('Failed to join session', e);
      return false;
    } finally {
      if (operation === operationRef.current) setLoading(false);
    }
  }, []);

  syncSelfies(state); // 17.0.0 · πρόσωπα παικτριών σε όλα τα avatar
  const lastJoinOffline = useCallback(() => joinOfflineRef.current, []);
  useEffect(() => { applyMuteAll(!!(state?.muteAll || state?.stopActive || state?.mg?.stop)); }, [state?.muteAll,state?.stopActive,state?.mg?.stop]); // 5.0 · MUTE ALL σε κάθε οθόνη
  return { session, state, loading, updateState, createSession, deleteSession, joinByCode, refresh, lastJoinOffline };
}