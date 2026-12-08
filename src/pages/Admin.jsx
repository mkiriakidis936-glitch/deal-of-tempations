import React, { lazy, Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { ART } from '@/data/brandArt';
import SectionErrorBoundary from '@/components/shared/SectionErrorBoundary';
import './admin-theme.css';
import './admin-game.css';
import './admin-v2.css';
import { useSearchParams } from 'react-router-dom';
import { appApi, request } from '@/api/apiClient';
import { getActiveSessionCode, setActiveSessionCode, subscribeActiveSession } from '@/lib/activeSession';
import { Moon, Users, Clapperboard, Settings, Search, RefreshCw } from 'lucide-react';
import { createInitialState } from '@/lib/gameLogic';
const TonightPage = lazy(() => import('@/components/admin2/TonightPage')); // 22.0.0
const PlayersTonight = lazy(() => import('@/components/admin2/PlayersTonight')); // 22.0.0
const GameCatalog = lazy(() => import('@/components/admin2/GameCatalog')); // 22.0.0
const PhotoBoard = lazy(() => import('@/components/admin2/PhotoBoard')); // 22.0.0
const AdminAppBranding = lazy(() => import('@/components/admin/AdminAppBranding')); // εικόνα εφαρμογής: μόνο στις Φωτογραφίες
const AdminContentHub = lazy(() => import('@/components/admin/AdminContentHub'));
const AdminDashboard = lazy(() => import('@/components/admin/AdminDashboard'));
const AdminInbox = lazy(() => import('@/components/admin/AdminInbox'));
const AdminEventManager = lazy(() => import('@/components/admin/AdminEventManager'));
const AdminInterestParticipation = lazy(() => import('@/components/admin/AdminInterestParticipation'));
const AdminSettings = lazy(() => import('@/components/admin/AdminSettings'));
const AdminSocialCard = lazy(() => import('@/components/admin/AdminSocialCard'));
const AdminPlayerHistory = lazy(() => import('@/components/admin/AdminPlayerHistory'));
const AdminMemories = lazy(() => import('@/components/admin/AdminMemories'));
const AdminRehearsal = lazy(() => import('@/components/admin/AdminRehearsal'));
const AdminGuide = lazy(() => import('@/components/admin/AdminGuide'));
const AdminBackup = lazy(() => import('@/components/admin/AdminBackup'));
const AdminSessions = lazy(() => import('@/components/admin/AdminSessions'));
const AdminPlayers = lazy(() => import('@/components/admin/AdminPlayers'));
const AdminLinks = lazy(() => import('@/components/admin/AdminLinks'));
const AdminMedia = lazy(() => import('@/components/admin/AdminMedia'));
const AdminSite = lazy(() => import('@/components/admin/AdminSite'));
const AdminFormsBuilder = lazy(() => import('@/components/admin/AdminFormsBuilder'));
const AdminNotifications = lazy(() => import('@/components/admin/AdminNotifications'));
const AdminVisits = lazy(() => import('@/components/admin/AdminVisits'));
const AdminDigitalInvitations = lazy(() => import('@/components/admin/AdminDigitalInvitations'));
const AutoInvitation = lazy(() => import('@/components/admin/AutoInvitation')); // 19.0.0
const GiftWardrobe = lazy(() => import('@/components/admin/GiftWardrobe')); // 20.0.0
const AdminProduction = lazy(() => import('@/components/admin/AdminProduction'));
const AdminAVControlRoom = lazy(() => import('@/components/admin/AdminAVControlRoom'));
const AdminLights = lazy(() => import('@/components/admin/AdminLights'));
const AdminLiveShow = lazy(() => import('@/components/admin/AdminLiveShow'));
const AdminStudio = lazy(() => import('@/components/admin/AdminStudio'));
const AdminHealth = lazy(() => import('@/components/admin/AdminHealth'));
const AdminChangeHistory = lazy(() => import('@/components/admin/AdminChangeHistory'));
const AdminBachelorette = lazy(() => import('@/components/bachelorette/AdminBachelorette')); // 24.0.0 · Bachelorette Edition

// 22.0.0 · ΝΕΟ ADMIN από την αρχή: 6 ενότητες — Απόψε · Παίκτριες · Παιχνίδι · Φωτογραφίες · Site & Φόρμες · Σύστημα.
// Κάθε ενότητα έχει λίγες καρτέλες (parts). Όσα εργαλεία δεν χωράνε στις 4 ενότητες είναι στο Σύστημα → «Προχωρημένα».
// Τα παλιά ?tab=… συνεχίζουν να ανοίγουν το σωστό σημείο.
const NAV_GROUPS = [
  {
    id: 'tonight',
    label: 'Απόψε',
    tabs: [
      { id: 'dashboard', label: 'Απόψε', icon: Moon, hint: 'Κωδικός, ποιες μπήκαν, QR, έναρξη', parts: [{ id: 'dashboard', label: 'Η βραδιά' }, { id: 'rehearsal', label: 'Πρόβα' }, { id: 'guide', label: 'Οδηγός' }] },
    ],
  },
  {
    id: 'people',
    label: 'Παίκτριες',
    tabs: [
      { id: 'roster', label: 'Παίκτριες', icon: Users, hint: 'Αιτήσεις, φόρμες, ιστορικό', parts: [{ id: 'roster', label: 'Απόψε' }, { id: 'inbox', label: 'Αιτήσεις' }, { id: 'bachelorette', label: '👰 Bachelorette' }, { id: 'history', label: 'Κάρτες παικτριών' }, { id: 'invitations', label: 'Προσκλήσεις' }, { id: 'interest', label: 'Ενδιαφέρον' }, { id: 'events', label: 'Διοργανώσεις' }] },
    ],
  },
  // Premium: 4 ενότητες. Παιχνίδι, Φωτογραφίες και Site & Φόρμες έγιναν μία: «Περιεχόμενο» (ίδιες σελίδες, ίδια ?tab=).
  {
    id: 'content',
    label: 'Περιεχόμενο',
    tabs: [
      { id: 'catalog', label: 'Περιεχόμενο', icon: Clapperboard, hint: 'Παιχνίδι, φωτογραφίες, Site & φόρμες', parts: [{ id: 'catalog', label: 'Όλο το παιχνίδι' }, { id: 'modes', label: 'Κείμενα' }, { id: 'photos', label: 'Φωτογραφίες' }, { id: 'media', label: 'Όλες οι θέσεις' }, { id: 'website', label: 'Site' }, { id: 'forms', label: 'Φόρμες' }] },
    ],
  },
  {
    id: 'sys',
    label: 'Σύστημα',
    tabs: [
      { id: 'settings', label: 'Σύστημα', icon: Settings, hint: 'Αντίγραφα, εκδόσεις, ρυθμίσεις', parts: [{ id: 'settings', label: 'Ρυθμίσεις' }, { id: 'backup', label: 'Αντίγραφα' }, { id: 'versions', label: 'Εκδόσεις & αναίρεση' }, { id: 'sessions', label: 'Παρτίδες' }, { id: 'health', label: 'Υγεία' }, { id: 'tools', label: 'Προχωρημένα' }] },
    ],
  },
];
// Τα εργαλεία που δεν χωράνε στις 4 ενότητες: ανοίγουν από Σύστημα → Προχωρημένα.
const TOOLS = [
  { id: 'studio', label: 'Στούντιο', text: 'Κάμερες, σκηνές και προβολή στην TV.' },
  { id: 'show', label: 'Ζωντανό σόου', text: 'Ζωντανή μετάδοση και συμμετοχή κοινού.' },
  { id: 'players', label: 'Παίκτριες & ρόλοι', text: 'Ρόλοι και διαχείριση παικτριών μέσα στην παρτίδα.' },
  { id: 'av', label: 'Ήχος & εικόνα', text: 'Ήχος, κάμερα και μικρόφωνα.' },
  { id: 'lights', label: 'Φώτα & Samsung TV', text: 'Έξυπνα φώτα και η τηλεόραση.' },
  { id: 'links', label: 'Σύνδεσμοι & QR', text: 'Όλοι οι σύνδεσμοι της εφαρμογής.' },
  { id: 'production', label: 'Παραγωγή & ροή', text: 'Ροή της βραδιάς και παραγωγή.' },
  { id: 'gifts', label: 'Ντουλάπα Δώρων', text: 'Τα δώρα της βραδιάς.' },
  { id: 'autoinvite', label: 'Αυτόματη πρόσκληση', text: 'Προσκλήσεις που φεύγουν μόνες τους.' },
  { id: 'notifications', label: 'Ειδοποιήσεις', text: 'Ειδοποιήσεις στα κινητά.' },
  { id: 'statistics', label: 'Στατιστικά', text: 'Παρτίδες και επισκέψεις.' },
  { id: 'social', label: 'Κάρτα για social', text: 'Η εικόνα που βγαίνει όταν μοιράζεσαι σύνδεσμο.' },
];
const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.tabs.map((item) => ({ ...item, group })));
const sectionOf = (tabId) => NAV_ITEMS.find((item) => item.id === tabId || item.parts?.some((part) => part.id === tabId))
  || (TOOLS.some((t) => t.id === tabId) ? NAV_ITEMS.find((item) => item.id === 'settings') : null)
  || NAV_ITEMS[0];
const LEGACY_TABS = {
  intakes: 'inbox',
  rsvp: 'inbox',
  content: 'modes',
  editor: 'modes',
  pajama: 'modes',
  board: 'modes',
  cards: 'modes',
  classic: 'modes',
  marathon: 'modes',
  arrest_heist: 'modes',
  special: 'modes',
  site: 'website',
  meta: 'modes',
  achievements: 'modes',
  scenarios: 'modes',
  eventinfo: 'events',
  archive: 'sessions',
  recovery: 'sessions',
  visits: 'statistics',
  blitz: 'players',
  leaderboard: 'modes',
  live: 'show',
  casting: 'show',
  promo: 'links',
  movie: 'catalog',
};

function ToolsPage({ onNavigate }) {
  return (
    <div className="a2-page">
      <div className="a2-intro"><p>Εργαλεία που δεν ανήκουν στις 4 βασικές ενότητες. Δουλεύουν όπως πριν.</p></div>
      <div className="a2-tools">
        {TOOLS.map((t) => (
          <button key={t.id} type="button" className="a2-tool" onClick={() => onNavigate(t.id)}>
            <span className="a2-tool__t">{t.label}</span>
            <span className="a2-tool__d">{t.text}</span>
            <span className="a2-tool__go" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Admin() {
  const [params, setParams] = useSearchParams();
  const tab = LEGACY_TABS[params.get('tab')] || params.get('tab') || 'dashboard';
  const setTab = (id) => setParams({ tab: id }, { replace: true });

  const [sessions, setSessions] = useState([]);
  const sessionsRef = useRef([]);
  const [loading, setLoading] = useState(true);
  const [pickedSession, setPickedSession] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const section = sectionOf(tab);
  const tool = TOOLS.find((t) => t.id === tab);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const { items } = await appApi.entities.GameSession.filter({}, { sort: '-created_date', limit: 50 });
      const next = items || [];
      sessionsRef.current = next;
      setSessions(next);
      setPickedSession((current) => current ? (next.find((item) => item.id === current.id) || null) : null);
      return next;
    } catch (e) {
      console.error('Admin load error', e);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = appApi.entities.GameSession.subscribe((event) => {
      if (!mounted || !event?.id) return;
      if (event.type === 'delete') {
        setSessions((current) => {
          const next = current.filter((item) => item.id !== event.id);
          sessionsRef.current = next;
          if (current[0]?.id === event.id) {
            const replacement = next[0];
            if (replacement?.sessionCode) setActiveSessionCode(replacement.sessionCode);
          }
          return next;
        });
        setPickedSession((current) => current?.id === event.id ? null : current);
        return;
      }

      if (!event.data) return;
      setSessions((current) => {
        const exists = current.some((item) => item.id === event.id);
        const merged = exists
          ? current.map((item) => item.id === event.id ? { ...item, ...event.data } : item)
          : [...current, event.data];
        const next = merged.sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0)).slice(0, 50);
        sessionsRef.current = next;
        return next;
      });
      setPickedSession((current) => current?.id === event.id ? { ...current, ...event.data } : current);
      if (event.type === 'create' && event.data.sessionCode) setActiveSessionCode(event.data.sessionCode);
    });

    loadSessions().then(async (items) => {
      if (!mounted || !items?.length) return;
      const currentCode = await getActiveSessionCode();
      if (!mounted) return;
      const saved = currentCode ? sessionsRef.current.find((item) => item.sessionCode === currentCode) : null;
      const active = saved || sessionsRef.current[0] || items[0];
      if (active?.sessionCode) {
        setPickedSession(active);
        setActiveSessionCode(active.sessionCode);
      }
    });

    return () => { mounted = false; unsubscribe(); };
  }, [loadSessions]);

  useEffect(() => subscribeActiveSession((code) => {
    if (!code) return;
    const match = sessionsRef.current.find((item) => item.sessionCode === code);
    if (match) setPickedSession(match);
    else loadSessions();
  }), [loadSessions]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true); }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Κινητό: οι καρτέλες είναι σε μία σειρά που κυλά — η ανοιχτή φαίνεται πάντα και κάθε σελίδα ανοίγει από την αρχή της.
  const segRef = useRef(null);
  useEffect(() => {
    const seg = segRef.current;
    const on = seg?.querySelector('[aria-selected="true"]');
    if (on) seg.scrollLeft = on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2;
    if (window.matchMedia('(max-width: 760px)').matches) window.scrollTo(0, 0);
  }, [tab]);

  const activeSession = pickedSession || sessions[0] || null;

  const selectSession = useCallback((s) => {
    setPickedSession(s);
    if (s?.sessionCode) setActiveSessionCode(s.sessionCode);
  }, []);

  async function handleUpdateSession(id, statePatch) {
    try {
      const updated = await request('PATCH', `/api/entities/GameSession/${encodeURIComponent(id)}`, { statePatch });
      if (updated?.state) {
        setSessions((prev) => prev.map((session) => session.id === id ? updated : session));
        setPickedSession((prev) => (prev?.id === id ? updated : prev));
        return updated;
      }
      return null;
    } catch (e) {
      console.error('Update error', e);
      window.alert('Η αποθήκευση της συνεδρίας απέτυχε. Οι αλλαγές δεν καταχωρήθηκαν.');
      return null;
    }
  }

  async function handleDeleteSession(id) {
    try {
      const target = sessions.find((session) => session.id === id);
      if (!target?.sessionCode) throw new Error('Δεν βρέθηκε ο κωδικός Event της παρτίδας.');
      await request('DELETE', `/api/entities/game-events/${encodeURIComponent(target.sessionCode)}`);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      setPickedSession((prev) => (prev?.id === id ? null : prev));
    } catch (e) {
      console.error('Delete error', e);
      throw e;
    }
  }

  async function handleRestartSession(session) {
    try {
      const state = session.state || {};
      await appApi.entities.GameSessionSnapshot.create({
        sessionId: session.id,
        sessionCode: session.sessionCode,
        mode: state.mode || session.mode || '',
        stage: Number(state.stage ?? 0),
        playerCount: Array.isArray(state.players) ? state.players.length : 0,
        label: 'Αυτόματο αντίγραφο πριν από restart',
        state: JSON.parse(JSON.stringify(state)),
        sourceUpdatedAt: session.updated_date || session.created_date || null,
      });
      const roster = Array.isArray(state.players) ? state.players : [];
      const fresh = createInitialState(
        state.mode || session.mode,
        state.intensity || session.intensity || 'standard',
        roster.map((player) => ({ ...player, footwearLevel: player.footwearLevel ?? 2 })),
      );
      const newState = {
        ...fresh,
        gameDurationMinutes: state.gameDurationMinutes ?? 300,
        gameStartedAt: Date.now(),
        gamePausedMs: 0,
        gamePausedAt: null,
        safetyProfile: state.safetyProfile || null,
        ...(state.customScenario ? { customScenario: state.customScenario } : {}),
      };
      await appApi.entities.GameSession.update(session.id, { state: newState });
      setSessions((prev) => prev.map((s) => s.id === session.id ? { ...s, state: newState } : s));
      setPickedSession((prev) => (prev?.id === session.id ? { ...prev, state: newState } : prev));
    } catch (e) {
      console.error('Restart error', e);
      window.alert('Το restart δεν ολοκληρώθηκε. Η προηγούμενη κατάσταση της συνεδρίας διατηρήθηκε.');
    }
  }

  function renderTab() {
    switch (tab) {
      case 'roster':
        return <PlayersTonight activeSession={activeSession} onNavigate={setTab} />;
      case 'catalog':
        return <GameCatalog />;
      case 'photos':
        return <div className="space-y-3"><AdminAppBranding /><PhotoBoard /></div>;
      case 'tools':
        return <ToolsPage onNavigate={setTab} />;
      case 'bachelorette': // 24.0.0
        return <AdminBachelorette />;
      case 'inbox':
        return <AdminInbox sessions={sessions} />;
      case 'events':
        return <AdminEventManager />;
      case 'interest':
        return <AdminInterestParticipation />;
      case 'modes':
        return <AdminContentHub />;
      case 'production':
        return <AdminProduction sessions={sessions} selectedSession={activeSession} onSelect={selectSession} />;
      case 'av':
        return (
          <div className="space-y-4">
            <a href="/av-setup" target="_blank" rel="noreferrer" className="a2-tool">
              <span className="a2-tool__t">🎛️ Συσκευές ήχου & κάμερας</span>
              <span className="a2-tool__d">Άνοιξε το /av-setup στη συσκευή της TV ή του Tablet: κάμερα, μικρόφωνο USB-C, κάρτα ήχου USB-C, ασύρματα ακουστικά.</span>
              <span className="a2-tool__go" aria-hidden="true">→</span>
            </a>
            <AdminAVControlRoom />
          </div>
        );
      case 'lights':
        return <AdminLights />;
      case 'website':
        return <AdminSite />;
      case 'media':
        return <AdminMedia />;
      case 'gifts':
        return <GiftWardrobe />;
      case 'autoinvite':
        return <AutoInvitation />;
      case 'invitations':
        return <AdminDigitalInvitations />;
      case 'notifications':
        return <AdminNotifications />;
      case 'forms':
        return (
          <div className="space-y-4">
            <p className="a2-muted">Εδώ προσθέτεις δικές σου ερωτήσεις στις φόρμες. Οι αιτήσεις που στέλνουν οι καλεσμένες είναι στις Παίκτριες → Αιτήσεις.</p>
            <AdminFormsBuilder />
          </div>
        );
      case 'statistics':
        return (
          <div className="space-y-6">
            <AdminDashboard sessions={sessions} loading={loading} />
            <AdminVisits />
          </div>
        );
      case 'settings':
        return <AdminSettings />;
      case 'social':
        return <AdminSocialCard />;
      case 'history':
        return <AdminPlayerHistory />;
      case 'rehearsal':
        return <AdminRehearsal />;
      case 'guide':
        return <AdminGuide />;
      case 'backup':
        return <AdminBackup />;
      case 'sessions':
        return (
          <div className="space-y-6">
            <AdminMemories />
            <AdminSessions
              sessions={sessions}
              loading={loading}
              onSelect={selectSession}
              onDelete={handleDeleteSession}
              onRestart={handleRestartSession}
              onRefresh={loadSessions}
            />
          </div>
        );
      case 'players':
        return (
          <AdminPlayers
            sessions={sessions}
            selectedSession={activeSession}
            onSelect={selectSession}
            onUpdate={handleUpdateSession}
          />
        );
      case 'studio':
        return <AdminStudio sessions={sessions} selectedSession={activeSession} onSelect={selectSession} onUpdate={handleUpdateSession} />;
      case 'show':
        return (
          <AdminLiveShow
            sessions={sessions}
            selectedSession={activeSession}
            onSelect={selectSession}
            onUpdate={handleUpdateSession}
          />
        );
      case 'links':
        return <AdminLinks sessions={sessions} selectedSession={activeSession} />;
      case 'visits':
        return <AdminVisits />;
      case 'health':
        return <AdminHealth sessions={sessions} activeCode={activeSession?.sessionCode} />;
      case 'versions':
        return <AdminChangeHistory />;
      default:
        return <TonightPage sessions={sessions} activeSession={activeSession} onSelect={selectSession} onNavigate={setTab} />;
    }
  }

  const searchItems = [
    ...NAV_ITEMS.flatMap((item) => (item.parts || [item]).map((part) => ({ type: 'tab', id: part.id, label: part.label, detail: item.label }))),
    ...TOOLS.map((t) => ({ type: 'tab', id: t.id, label: t.label, detail: 'Σύστημα · Προχωρημένα' })),
    ...sessions.map((session) => ({ type: 'session', id: session.id, label: session.sessionCode || 'Παρτίδα', detail: (session.state?.players || []).map((player) => player.name).join(', ') })),
    ...[...new Map(sessions.flatMap((session) => (session.state?.players || []).map((player) => [String(player.name || '').trim().toLocaleLowerCase('el-GR'), player.name]))).values()]
      .filter(Boolean).map((name) => ({ type: 'tab', id: 'history', label: `👤 ${name}`, detail: 'Κάρτα παίκτριας' })),
  ];
  const needle = globalSearch.toLocaleLowerCase('el-GR');
  const searchResults = searchItems.filter((item) => !needle || `${item.label} ${item.detail}`.toLocaleLowerCase('el-GR').includes(needle)).slice(0, 30);
  const pickResult = (item) => {
    if (!item) return;
    if (item.type === 'tab') setTab(item.id);
    else { selectSession(sessions.find((session) => session.id === item.id) || null); setTab('dashboard'); }
    setSearchOpen(false);
  };
  const playersNow = (activeSession?.state?.players || []).length;

  return (
    <div id="admin-root" className="admin-root a2">
      {searchOpen && (
        <div className="a2-overlay" role="dialog" aria-modal="true" aria-label="Αναζήτηση" onMouseDown={(e) => { if (e.target === e.currentTarget) setSearchOpen(false); }}>
          <div className="a2-sheet">
            <input
              autoFocus
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') pickResult(searchResults[0]); }}
              placeholder="Αναζήτηση σε ενότητες, παρτίδες, παίκτριες…"
              className="a2-search a2-search--big"
            />
            <button type="button" className="a2-btn a2-sheet__close" onClick={() => setSearchOpen(false)}>Κλείσιμο</button>
            <div className="a2-sheet__list">
              {searchResults.length === 0 && <div className="a2-muted">Δεν βρέθηκε τίποτα.</div>}
              {searchResults.map((item) => (
                <button type="button" key={item.type + item.id + item.label} className="a2-result" onClick={() => pickResult(item)}>
                  <b>{item.label}</b>
                  <small>{item.detail}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <aside className="a2-rail" aria-label="Ενότητες">
        <div className="a2-brand">
          <img src={ART.emblem || '/icons/icon-192.png'} alt="" aria-hidden="true" />
          <div><div className="a2-brand__t">DEAL OF TEMPATIONS</div><div className="a2-brand__s">Διαχείριση</div></div>
        </div>
        <nav className="a2-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} type="button" className="a2-nav__i" aria-current={section.id === item.id ? 'page' : undefined} onClick={() => setTab(item.id)}>
                <Icon size={22} strokeWidth={1.6} />
                <span><b>{item.label}</b><small>{item.hint}</small></span>
              </button>
            );
          })}
        </nav>
        <div className="a2-rail__foot">
          {activeSession ? <><span className="a2-dot is-on" /> Παρτίδα <b>{activeSession.sessionCode}</b> · {playersNow} παίκτριες</> : <><span className="a2-dot" /> Καμία παρτίδα</>}
        </div>
      </aside>

      <div className="a2-main">
        <header className="a2-top">
          <div className="a2-top__titles">
            <div className="a2-top__k">{tool ? 'Σύστημα · Προχωρημένα' : 'DEAL OF TEMPATIONS'}</div>
            <h1 className="a2-top__t">{tool ? tool.label : section.label}</h1>
          </div>
          <div className="a2-top__actions">
            {tool && <button type="button" className="a2-btn" onClick={() => setTab('tools')}>‹ Προχωρημένα</button>}
            <button type="button" className="a2-btn" onClick={() => { setGlobalSearch(''); setSearchOpen(true); }} aria-label="Αναζήτηση"><Search size={16} /> <span className="a2-hide-sm">Αναζήτηση</span></button>
            <button type="button" className="a2-btn" onClick={loadSessions} disabled={loading} aria-label="Ανανέωση"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> <span className="a2-hide-sm">{loading ? 'Φόρτωση…' : 'Ανανέωση'}</span></button>
          </div>
        </header>

        {!tool && section.parts && (
          <div ref={segRef} className="a2-seg" role="tablist" aria-label={section.label}>
            {section.parts.map((part) => (
              <button key={part.id} type="button" role="tab" aria-selected={tab === part.id} onClick={() => setTab(part.id)} className="a2-seg__i">{part.label}</button>
            ))}
          </div>
        )}

        <main className="a2-content">
          <SectionErrorBoundary name={`admin:${tab}`} resetKey={tab}>
            <Suspense fallback={<div className="a2-muted">Φόρτωση…</div>}>
              {renderTab()}
            </Suspense>
          </SectionErrorBoundary>
        </main>
      </div>

      <nav className="a2-bottom" aria-label="Ενότητες">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" aria-current={section.id === item.id ? 'page' : undefined} onClick={() => setTab(item.id)}>
              <Icon size={21} strokeWidth={1.7} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
