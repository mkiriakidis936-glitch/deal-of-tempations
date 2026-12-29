import TowerAdmin from '@/tower/Admin';
import Studio13 from '@/villa/Studio';
import DeviceSetup from '@/components/admin2/DeviceSetup'; // 11.0.0 · 🔌
import ControlRoom from '@/components/admin2/ControlRoom'; // 10.0.0 · 🎛️
import AdminCams from '@/components/admin2/AdminCams'; // 8.1.0 · 🎥
import AdminActMap from '@/components/admin2/AdminActMap'; // 8.1.0 · 🗺️
import AdminPalette from '@/components/admin2/AdminPalette'; // 7.1.0 · 🎨
import { openPhotos, shuffled } from '@/lib/openPhotos'; // 27.1.1
import { movieArt } from '@/lib/movieArt'; // 7.1.0 · φόντο Admin
import { seasonNow } from '@/lib/season'; // 26.0.0 · ☀️ φωτεινό Admin
import React, { lazy, Suspense, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { ART } from '@/data/brandArt';
import SectionErrorBoundary from '@/components/shared/SectionErrorBoundary';
import './admin-theme.css';
import './admin-game.css';
import './admin-v2.css';
import './admin-ios.css'; // 26.0.0 · Admin στο κινητό σε στυλ iOS
import './admin-v5.css';
import './admin163.css'; // 5.1.4 · νέα εμφάνιση (τελευταίο)
import './admin-summer.css'; // 26.0.0 · ☀️ φωτεινό θέμα (μετά από όλα)
import { useSearchParams } from 'react-router-dom';
import { appApi, request } from '@/api/apiClient';
import { getActiveSessionCode, setActiveSessionCode, subscribeActiveSession } from '@/lib/activeSession';
import { Eye, SlidersHorizontal, Crown, Map as MapIcon, Footprints, Plug, Video, Palette } from 'lucide-react';
import { Moon, Clapperboard, Settings, Search, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { createInitialState } from '@/lib/gameLogic';
// 33.3.0 · 🔍 Αναζήτηση και σε φωτογραφίες, δοκιμασίες, κάρτες, Τροχούς και Lockdown
import { TRIALS, MOVIE_CARDS } from '@/data/modes/campaignContent';
import { WHEELS } from '@/data/modes/movieGames';
import { MOVIE_MEGA_SECTIONS } from '@/data/modes/movieMedia';
import { LK_DECK, LK_SLOT } from '@/data/modes/lockdown';
const CONTENT_SEARCH = [
  ...MOVIE_MEGA_SECTIONS.map((x) => ({ type: 'media', id: x.filename, label: `🖼️ ${x.label}`, detail: `Φωτογραφίες · ${x.filename}` })),
  ...TRIALS.map((t) => ({ type: 'tab', id: 'modes', label: `${t.icon || '⛓️'} ${t.title}`, detail: 'Δοκιμασία · Κείμενα' })),
  ...MOVIE_CARDS.map((c) => ({ type: 'tab', id: 'modes', label: `🎴 ${c.title}`, detail: 'Κάρτα · Κείμενα' })),
  ...WHEELS.flatMap((w) => (w.items || []).map((i) => ({ type: 'tab', id: 'modes', label: `🎡 ${i.title}`, detail: `${w.name} · Κείμενα` }))),
  ...LK_DECK.map((c) => ({ type: 'media', id: `${LK_SLOT(`card-${c.id}`)}.jpg`, label: `🔒 ${c.t}`, detail: 'Lockdown & Heels · κάρτα' })),
];
const AudioStudio=lazy(()=>import('@/components/admin2/AudioStudio'));
const AppChecks=lazy(()=>import('@/components/admin2/AppChecks')); // 25.1.0
const DeepClean=lazy(()=>import('@/components/admin2/DeepClean'));
const UniversalPreview=lazy(()=>import('@/components/admin2/UniversalPreview'));
const TonightPage = lazy(() => import('@/components/admin2/TonightPage')); // 22.0.0
const PlayersTonight = lazy(() => import('@/components/admin2/PlayersTonight')); // 22.0.0
const AdminStudio = lazy(() => import('@/components/admin2/AdminStudio'));
const AdminContentHub = lazy(() => import('@/components/admin/AdminContentHub'));
const AdminDashboard = lazy(() => import('@/components/admin/AdminDashboard'));
const AdminInbox = lazy(() => import('@/components/admin/AdminInbox'));
const AdminSettings = lazy(() => import('@/components/admin/AdminSettings'));
const AdminPlayerHistory = lazy(() => import('@/components/admin/AdminPlayerHistory'));
const GameLibrary=lazy(()=>import('@/library/GameLibrary'));
const DirectorsDesk=lazy(()=>import('@/desk/DirectorsDesk')); // 19.0.0
const CinemaAdmin=lazy(()=>import('@/cinema/CinemaAdmin')); // 20.0.0
const WorldDesigner=lazy(()=>import('@/world/WorldDesigner')); // 21.0.0
const EscapeDesigner=lazy(()=>import('@/escape/Designer')); // 22.0.0
const NightAdmin=lazy(()=>import('@/night/NightAdmin')); // 23.1.0
const Builder365=lazy(()=>import('@/experience365/Builder'));
const V24Admin=lazy(()=>import('@/v24/Admin')); // 24.0.0
const ScreensPhotos=lazy(()=>import('@/components/admin/ScreensPhotos')); // 23.2.0
const SiteManager23=lazy(()=>import('@/site23/admin/SiteManager')); // 23.0.0
const Bookings23=lazy(()=>import('@/site23/admin/Bookings'));
const InviteDesigner23=lazy(()=>import('@/site23/admin/InviteDesigner'));
const CheckIn23=lazy(()=>import('@/site23/admin/CheckIn'));
const Factory=lazy(()=>import('@/factory/Admin'));
const AdminRehearsal = lazy(() => import('@/simulator/Simulator'));
const AdminScanner = lazy(() => import('@/components/admin2/AdminScanner')); // 5.0 · 👣 Scanner
const AdminSessions = lazy(() => import('@/components/admin/AdminSessions'));
const AdminLinks = lazy(() => import('@/components/admin/AdminLinks'));
const AdminScreens = lazy(() => import('@/components/admin/AdminScreens')); // 32.9.0 · 🖥️ Εξωτερικές οθόνες
const PhotoDesk = lazy(() => import('@/components/admin/PhotoStudio'));
const AdminMedia = lazy(() => import('@/components/admin/AdminMedia'));
const AdminSite = lazy(() => import('@/components/admin/AdminSite'));
const AdminFormsBuilder = lazy(() => import('@/components/admin/AdminFormsBuilder'));
const AdminNotifications = lazy(() => import('@/components/admin/AdminNotifications'));
const AdminVisits = lazy(() => import('@/components/admin/AdminVisits'));
const AdminDigitalInvitations = lazy(() => import('@/components/admin/AdminDigitalInvitations'));
const GiftWardrobe = lazy(() => import('@/components/admin/GiftWardrobe')); // 20.0.0
const AdminAVControlRoom = lazy(() => import('@/components/admin/AdminAVControlRoom'));
const AdminStorage = lazy(()=>import('@/components/admin/AdminStorage'));
const AdminHealth = lazy(() => import('@/components/admin/AdminHealth'));
const AdminChangeHistory = lazy(() => import('@/components/admin/AdminChangeHistory'));
const AdminBachelorette = lazy(() => import('@/components/bachelorette/AdminBachelorette')); // 24.0.0 · Bachelorette Edition

// 22.0.0 · (25.0.0: τώρα 4 ενότητες) ΝΕΟ ADMIN από την αρχή: 6 ενότητες — Απόψε · Παίκτριες · Παιχνίδι · Φωτογραφίες · Site & Φόρμες · Σύστημα.
// Κάθε ενότητα έχει λίγες καρτέλες (parts). Όσα εργαλεία δεν χωράνε στις 4 ενότητες είναι στο Σύστημα → «Προχωρημένα».
// Τα παλιά ?tab=… συνεχίζουν να ανοίγουν το σωστό σημείο.
const NAV_GROUPS = [
  // 25.0.0 · ΝΕΟ ADMIN με 4 ενότητες: Απόψε · Περιεχόμενο · Φωτογραφίες · Επιχείρηση. Ίδιες σελίδες, ίδια ?tab= (τίποτα δεν χάνεται).
  {
    id: 'tonight',
    label: 'Απόψε',
    tabs: [
      { id: 'dashboard', label: 'Απόψε', icon: Moon, hint: 'Η βραδιά, παίκτριες, οθόνες και συσκευές', parts: [{ id: 'dashboard', label: 'Η βραδιά' }, { id: 'desk', label: "🖥 Director's Desk" }, { id: 'control', label: '🎛️ Control Room' }, { id: 'rehearsal', label: 'Simulator Pro' }, { id: 'roster', label: 'Παίκτριες' }, { id: 'history', label: 'Κάρτες παικτριών', in: 'roster' }, { id: 'bachelorette', label: '👰 Bachelorette' }, { id: 'devices', label: '🔌 Συσκευές & QR' }, { id: 'screens', label: 'Οθόνες', in: 'devices' }, { id: 'links', label: 'Σύνδεσμοι & QR', in: 'devices' }, { id: 'av', label: '🎚️ Ήχος & κάμερες' }, { id: 'cams', label: '🎥 Πολυκάμερα', in: 'av' }, { id: 'mix', label: 'Audio Studio', in: 'av' }, { id: 'villa', label: 'Live Studio · Βίλα', more: true }] },
    ],
  },
  {
    id: 'content',
    label: 'Περιεχόμενο',
    tabs: [
      { id: 'modes', label: 'Περιεχόμενο', icon: Clapperboard, hint: 'Όλα τα κείμενα, κάρτες, δοκιμασίες, εμπειρίες, Site και φόρμες σε ένα σημείο', parts: [{ id: 'modes', label: 'Κείμενα & κάρτες' }, { id: 'library', label: 'THE GAME LIBRARY' }, { id:'experience365', label:'365 · Experience Builder' }, { id: 'night', label: '🕒 Ροή βραδιάς' }, { id: 'v24', label: 'Δικαστής · Τροχός · Θέσεις · Σχολιαστής', in: 'night' }, { id: 'actmap', label: '🗺️ Χάρτης πράξεων', in: 'night' }, { id: 'site23', label: '🌐 Site & Φόρμες' }, { id: 'invite23', label: '✉ Προσκλήσεις', in: 'site23' }, { id: 'cinema', label: '🎬 Cinematic', more: true }, { id: 'world', label: '🌍 World Designer', more: true }, { id: 'escape', label: '🔐 Escape Designer', more: true }, { id: 'tower', label: 'Black Tower', more: true }, { id: 'factory', label: 'Game Factory · VAR', more: true }, { id: 'scanner', label: '👣 Scanner', more: true }, { id: 'gifts', label: 'Ντουλάπα Δώρων', more: true }, { id: 'website', label: 'Παλιό Site (αρχείο)', more: true }, { id: 'forms', label: 'Παλιές Φόρμες (αρχείο)', more: true }, { id: 'invitations', label: 'Παλιές Προσκλήσεις (αρχείο)', more: true }] },
    ],
  },
  {
    id: 'photos',
    label: 'Φωτογραφίες',
    tabs: [
      { id: 'media', label: 'Φωτογραφίες', icon: ImageIcon, hint: 'Όλες οι θέσεις φωτογραφιών, βίντεο και στούντιο', parts: [{ id: 'media', label: 'Φωτογραφίες' }, { id: 'screens232', label: '📸 Οθόνες χωρίς φωτογραφία' }, { id: 'photostudio', label: 'Photo Studio', more: true }, { id: 'nightstudio', label: 'Στούντιο', more: true }] },
    ],
  },
  {
    id: 'business',
    label: 'Επιχείρηση',
    tabs: [
      { id: 'settings', label: 'Επιχείρηση', icon: Settings, hint: 'Κρατήσεις, check-in, παρτίδες, ρυθμίσεις, εκδόσεις, προχωρημένα', parts: [{ id: 'bookings23', label: '📅 Κρατήσεις' }, { id: 'checkin23', label: '✅ Check-in', in: 'bookings23' }, { id: 'inbox', label: 'Αιτήσεις', in: 'bookings23' }, { id: 'sessions', label: 'Παρτίδες & Στατιστικά' }, { id: 'statistics', label: '📊 Στατιστικά', in: 'sessions' }, { id: 'settings', label: 'Ρυθμίσεις' }, { id: 'palette', label: '🎨 Παλέτα', in: 'settings' }, { id: 'notifications', label: 'Ειδοποιήσεις', in: 'settings' }, { id: 'versions', label: '↩ Εκδόσεις & αναίρεση' }, { id: 'storage', label: 'Χώρος & Καθαρισμός' }, { id: 'deepclean', label: 'Deep Clean', in: 'storage' }, { id: 'checks', label: '🩺 Έλεγχοι' }, { id: 'expansions', label: 'Expansion Manager', more: true }, { id: 'tools', label: 'Προχωρημένα', more: true }] },
    ],
  },
];
// Τα εργαλεία που δεν χωράνε στις 4 ενότητες: ανοίγουν από Σύστημα → Προχωρημένα.
export const TOOLS = [
  { id: 'links', label: 'Σύνδεσμοι & QR', text: 'Όλοι οι σύνδεσμοι της εφαρμογής.' },
  { id: 'av', label: 'Ήχος & εικόνα', text: 'Ήχος, κάμερα και μικρόφωνα.' },
  { id: 'gifts', label: 'Ντουλάπα Δώρων', text: 'Τα δώρα της βραδιάς.' },
  { id: 'statistics', label: 'Στατιστικά', text: 'Παρτίδες και επισκέψεις.' },
  { id: 'invitations', label: 'Προσκλήσεις', text: 'Ψηφιακές προσκλήσεις VIP.' },
  { id: 'versions', label: 'Εκδόσεις & αναίρεση', text: 'Ιστορικό αλλαγών και επαναφορά.' },
  { id: 'sessions', label: 'Παρτίδες', text: 'Παλιές και τρέχουσες παρτίδες.' },
  { id: 'health', label: 'Υγεία', text: 'Κατάσταση server, χώρος, realtime.' },
];
export const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.tabs.map((item) => ({ ...item, group })));
// 25.0.0 · η κύρια καρτέλα (για τις ενωμένες: «in»)
const primaryOf = (section, tabId) => { const p = section?.parts?.find((x) => x.id === tabId); return p?.in || tabId; };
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
  events:'inbox',eventinfo:'inbox',
  archive: 'sessions',
  recovery: 'sessions',
  visits: 'statistics',
  blitz: 'roster',
  leaderboard: 'modes',
  live: 'dashboard',
  casting: 'dashboard',
  show: 'dashboard',
  studio: 'dashboard',
  production: 'dashboard',
  players: 'roster',
  autoinvite: 'invitations',
  social: 'settings',
  interest: 'inbox',
  promo: 'links',
  movie: 'modes',
  catalog: 'modes', // 28.0.0 · «Όλο το παιχνίδι» έφυγε
  photos: 'media', // 28.0.0 · «Φωτογραφίες (ανά θέμα)» έφυγε → Όλες οι θέσεις
  lights:'screens',djlights:'screens',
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
  const [liveCode,setLiveCode] = useState('');
  const loadRevision=useRef(0);
  const [loading, setLoading] = useState(true);

  const [preview,previewPage]=useState(null);
  useEffect(()=>{const open=e=>previewPage(e.detail);window.addEventListener('dot-preview',open);return ()=>window.removeEventListener('dot-preview',open);},[]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const section = sectionOf(tab);
  // 26.0.0 · ένα εργαλείο που είναι και καρτέλα ενότητας (π.χ. «🧭 Όλες οι θέσεις» στο Περιεχόμενο) ανοίγει ως καρτέλα, όχι ως Προχωρημένο.
  const tool = section.parts?.some((p) => p.id === tab) ? null : TOOLS.find((t) => t.id === tab);

  const loadSessions = useCallback(async () => {
    const n=++loadRevision.current;
    try {
      const {items}=await appApi.entities.GameSession.filter({}, {sort:'-created_date',limit:100});
      if(n===loadRevision.current)setSessions(items.filter(i=>!i.state?.rehearsal));
    } catch (e) { console.error('Admin sessions',e); }
    finally { setLoading(false); }
  }, []);
  useEffect(()=>{
    let alive=true,seen=false;
    const off=subscribeActiveSession(code=>{
      seen=true;
      setLiveCode(code);
    },{real:true});
    getActiveSessionCode({real:true}).then(code=>{if(alive&&!seen)setLiveCode(code);});
    const unsub=appApi.entities.GameSession.subscribe(event=>{
      if(!alive || event?.data?.state?.rehearsal)return;
      if(event.type==='resync'){loadSessions();return;}
      if(!event.id)return;
      if(event.type==='delete'){setSessions(list=>list.filter(s=>s.id!==event.id));return;}
      if(event.data)setSessions(list=>[...list.filter(s=>s.id!==event.id),event.data].sort((a,b)=>new Date(b.created_date)-new Date(a.created_date)));
    });
    loadSessions();
    return ()=>{alive=false;off();unsub();};
  },[loadSessions]);
  useEffect(()=>{
    if(!liveCode||loading||sessions.some(s=>s.sessionCode===liveCode))return;
    let valid=true;
    appApi.entities.GameSession.filter({sessionCode:liveCode},{limit:1}).then(({items})=>{
      const session=items?.[0];
      if(valid&&session&&!session.state?.rehearsal)setSessions(old=>old.some(s=>s.id===session.id)?old:[session,...old]);
    }).catch(()=>{});
    return ()=>{valid=false;};
  },[liveCode, loading, sessions]);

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
  const [moreOpen, setMoreOpen] = useState(false); // 25.0.0
  // 26.0.0 · ☀️ Summer: φωτεινό θέμα και καλοκαιρινό φόντο (bg_admin_summer… από «☀️ Καλοκαιρινές»)
  const [season, setSeasonState] = useState(seasonNow());
  useEffect(() => { const f = (e) => setSeasonState(e.detail); window.addEventListener('dot:season', f); return () => window.removeEventListener('dot:season', f); }, []);
  // 25.1.1 · δική της φωτογραφία πίσω από ΟΛΕΣ τις σελίδες του Admin: «Φόντο Admin» (υπολογιστής 16:9 / κινητό 9:16)
  const baseBg = (typeof window !== 'undefined' && window.innerWidth > 760 ? movieArt('bg_admin_tv') || movieArt('bg_admin') : movieArt('bg_admin') || movieArt('bg_admin_tv')) || '';
  // 27.1.1 · κάθε ενότητα (Απόψε · Περιεχόμενο · Φωτογραφίες · Επιχείρηση) με δική της φωτογραφία, άλλη σε κάθε άνοιγμα:
  // από τις «Άνοιγμα εφαρμογής 1–20» μαζί με το «Φόντο Admin». Χωρίς αυτές, όπως πριν (Φόντο Admin παντού).
  const bgPool = useMemo(() => shuffled([...new Set([baseBg, ...openPhotos()].filter(Boolean))]), [season, baseBg]); // ☀️ αλλάζει μαζί με την εποχή
  const groupAt = ['tonight', 'content', 'photos', 'business'].indexOf(section?.group?.id);
  const adminBg = (groupAt >= 0 && bgPool.length > 1 ? bgPool[groupAt % bgPool.length] : baseBg) || '';
  // 25.1.0 · Καρτέλες εργασίας (όπως στον Chrome): πολλές ενότητες ανοιχτές μαζί, κρατούν ό,τι έκανες σε καθεμία.
  const [wt, setWt] = useState(() => { try { if (window.self !== window.top) return { list: [tab], keys: [0], act: 0 }; const v = JSON.parse(localStorage.getItem('dot.admin.tabs')); if (Array.isArray(v?.list) && v.list.length) return { list: v.list.slice(0, 8), keys: v.list.slice(0, 8).map((_, i) => i), /* σταθερό κλειδί: κλείσιμο μιας δεν ξεκινά από την αρχή τις άλλες */ act: Math.min(v.act || 0, v.list.length - 1) }; } catch { /* */ } return { list: [tab], keys: [0], act: 0 }; });
  useEffect(() => { setWt((w) => (w.list[w.act] === tab ? w : { ...w, list: w.list.map((x, i) => (i === w.act ? tab : x)) })); }, [tab]);
  useEffect(() => { if (window.self !== window.top) return; try { localStorage.setItem('dot.admin.tabs', JSON.stringify(wt)); } catch { /* */ } }, [wt]); // μέσα σε έλεγχο (iframe) δεν πειράζει τις καρτέλες σου
  // 26.1.0 · πιο γρήγορο Admin: ζωντανές μένουν μόνο οι 3 πιο πρόσφατες καρτέλες· οι άλλες ξαναφορτώνουν όταν τις ανοίξεις
  const [alive, setAlive] = useState([]);
  const curKey = `${wt.keys[wt.act]}:${wt.list[wt.act]}`;
  useEffect(() => { setAlive((a) => [curKey, ...a.filter((k) => k !== curKey)].slice(0, 3)); }, [curKey]);
  const openWork = (i) => { setWt((w) => ({ ...w, act: i })); setTab(wt.list[i]); };
  const newWork = () => { if (wt.list.length >= 8) return; setWt((w) => ({ list: [...w.list, 'dashboard'], keys: [...w.keys, Math.max(...w.keys) + 1], act: w.list.length })); setTab('dashboard'); };
  const closeWork = (i) => { if (wt.list.length < 2) return; const list = wt.list.filter((_, j) => j !== i); const act = i < wt.act ? wt.act - 1 : Math.min(i === wt.act ? i : wt.act, list.length - 1); setWt({ list, keys: wt.keys.filter((_, j) => j !== i), act }); setTab(list[act]); };
  const workLabel = (id) => { const s = sectionOf(id); const p = s.parts?.find((x) => x.id === id); return (p?.label || TOOLS.find((t) => t.id === id)?.label || s.label || id); };
  useEffect(() => {
    const seg = segRef.current;
    const on = seg?.querySelector('[aria-selected="true"]');
    if (on) seg.scrollLeft = on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2;
    if (window.matchMedia('(max-width: 760px)').matches) window.scrollTo(0, 0);
  }, [tab]);

  const activeSession = sessions.find(s=>s.sessionCode===liveCode)||null;
  const selectSession = useCallback(async s=>{
    if(!s?.sessionCode || s.state?.rehearsal || s.sessionCode===liveCode)return;
    if(!window.confirm('Να μεταδοθεί η '+s.sessionCode+' στις κοινόχρηστες οθόνες; Οι σύνδεσμοι με συγκεκριμένο κωδικό παραμένουν στην παρτίδα τους.'))return;
    try{await setActiveSessionCode(s.sessionCode,liveCode);setLiveCode(s.sessionCode);}
    catch(err){window.alert(err.message);}
  },[liveCode]);

  async function handleDeleteSession(id) {
    try {
      const target = sessions.find((session) => session.id === id);
      if (!target?.sessionCode) throw new Error('Δεν βρέθηκε ο κωδικός Event της παρτίδας.');
      await request('DELETE', `/api/entities/game-events/${encodeURIComponent(target.sessionCode)}`);
      setSessions((prev) => prev.filter((s) => s.id !== id));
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
        label: 'Αυτόματο στιγμιότυπο πριν από restart',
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
        ...(state.eventFormat?{eventFormat:state.eventFormat}:{}),
        ...(state.booking?{booking:state.booking}:{}),
        ...(state.customScenario ? { customScenario: state.customScenario } : {}),
      };
      await appApi.entities.GameSession.update(session.id, { state: newState });
      setSessions((prev) => prev.map((s) => s.id === session.id ? { ...s, state: newState } : s));
    } catch (e) {
      console.error('Restart error', e);
      window.alert('Το restart δεν ολοκληρώθηκε. Η προηγούμενη κατάσταση της συνεδρίας διατηρήθηκε.');
    }
  }

  function renderTab(tab) { // 25.1.0 · για κάθε καρτέλα εργασίας
    switch (tab) {
      case 'roster':
        return <PlayersTonight activeSession={activeSession} onNavigate={setTab} />;
      case 'tools':
        return <ToolsPage onNavigate={setTab} />;
      case 'bachelorette': // 24.0.0
        return <AdminBachelorette />;
      case 'inbox':
        return <AdminInbox sessions={sessions} />;
      case 'nightstudio':
        return <AdminStudio activeSession={activeSession} onNavigate={setTab} />;
      case 'modes':
        return <AdminContentHub />;
      case 'scanner':
        return <AdminScanner activeSession={activeSession} />;
      case 'mix':return <AudioStudio key={activeSession?.id||'local'} session={activeSession}/>;
      case 'deepclean':return <DeepClean/>;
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
      case 'website':
        return <AdminSite />;
      case 'site23': return <SiteManager23 />; // 23.0.0
      case 'bookings23': return <Bookings23 />;
      case 'invite23': return <InviteDesigner23 />;
      case 'checkin23': return <CheckIn23 activeSession={activeSession} />;
      case 'media':
        return <AdminMedia />;
      case 'photostudio': return <PhotoDesk sessions={sessions}/>;
      case 'gifts':
        return <GiftWardrobe />;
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
      case 'history':
        return <AdminPlayerHistory />;
      case 'rehearsal':
        return <AdminRehearsal />;
      case 'sessions':
        return (
          <div className="space-y-6">
            <AdminSessions activeSession={activeSession}
              sessions={sessions}
              loading={loading}
              onSelect={selectSession}
              onDelete={handleDeleteSession}
              onRestart={handleRestartSession}
              onRefresh={loadSessions}
            />
          </div>
        );
      case 'actmap':
        return <AdminActMap activeSession={activeSession} />; // 8.1.0
      case 'devices':
        return <DeviceSetup />; // 11.0.0
      case 'expansions':return <Factory session={activeSession} expansions/>;
      case 'library': return <GameLibrary sessions={sessions}/>;
      case 'cinema': return <CinemaAdmin/>; // 20.0.0
      case 'world': return <WorldDesigner/>; // 21.0.0
      case 'escape': return <EscapeDesigner/>; // 22.0.0
      case 'night': return <NightAdmin/>; // 23.1.0
      case 'experience365': return <Builder365/>;
      case 'v24': return <V24Admin/>; // 24.0.0
      case 'screens232': return <ScreensPhotos/>; // 23.2.0
      case 'factory': return <Factory session={activeSession}/>;
      case 'tower': return <TowerAdmin />;
      case 'villa': return <Studio13 />;
      case 'desk':
        return <DirectorsDesk activeSession={activeSession} />; // 19.0.0
      case 'control':
        return <ControlRoom activeSession={activeSession} />; // 10.0.0
      case 'cams':
        return <AdminCams />; // 8.1.0
      case 'palette':
        return <AdminPalette />; // 7.1.0
      case 'screens':
        return <AdminScreens sessionCode={activeSession?.sessionCode || ''} />;
      case 'links':
        return <AdminLinks sessions={sessions} selectedSession={activeSession} />;
      case 'visits':
        return <AdminVisits />;
      case 'storage': return <AdminStorage />;
      case 'health':
        return <AdminHealth sessions={sessions} activeCode={activeSession?.sessionCode} />;
      case 'checks': return <AppChecks />; // 25.1.0 · ορθογραφία, κείμενα, εικόνες, κουμπιά
      case 'versions':
        return <AdminChangeHistory />;
      default:
          return <TonightPage key={liveCode} sessions={sessions} activeSession={activeSession} onSelect={selectSession} onNavigate={setTab} />;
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
  const searchResults = [...searchItems, ...(needle.length >= 2 ? CONTENT_SEARCH : [])].filter((item) => !needle || `${item.label} ${item.detail}`.toLocaleLowerCase('el-GR').includes(needle)).slice(0, 40);
  const pickResult = (item) => {
    if (!item) return;
    if (item.type === 'tab') setTab(item.id);
    else if (item.type === 'media') { try { sessionStorage.setItem('a2_media_q', item.id); } catch { /* χωρίς storage */ } setTab('media'); }
    else { selectSession(sessions.find((session) => session.id === item.id) || null); setTab('dashboard'); }
    setSearchOpen(false);
  };
  const playersNow = (activeSession?.state?.players || []).length;

  return (
    <div id="admin-root" className={`admin-root a2${adminBg ? ' has-bg' : ''}${season === 'summer' ? ' is-summer' : ''}`} style={adminBg ? { '--a2-bgimg': `url("${adminBg}")` } : undefined}>{/* 7.1.0 · Admin → Φωτογραφίες → «Admin — φόντο» */}
      {preview&&<Suspense fallback={<span>Φόρτωση…</span>}><UniversalPreview session={activeSession} initial={preview} close={()=>previewPage(null)}/></Suspense>}
      {searchOpen && (
        <div className="a2-overlay" role="dialog" aria-modal="true" aria-label="Αναζήτηση" onMouseDown={(e) => { if (e.target === e.currentTarget) setSearchOpen(false); }}>
          <div className="a2-sheet">
            <input
              autoFocus
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') pickResult(searchResults[0]); }}
              placeholder="Αναζήτηση: ενότητες, παίκτριες, φωτογραφίες, δοκιμασίες, κάρτες, Τροχοί…"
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
            <button type="button" className="a2-btn" aria-label="Προεπισκόπηση" onClick={()=>previewPage({tab:({website:'site',forms:'forms',invitations:'vip',media:'photos',modes:'library',control:'live',screens:'live',dashboard:'site',sessions:'results'})[tab]||'show'})}><Eye size={16} aria-hidden="true" /> <span className="hidden md:inline">Προεπισκόπηση</span></button>
            <button type="button" className="a2-btn" onClick={() => { setGlobalSearch(''); setSearchOpen(true); }} aria-label="Αναζήτηση"><Search size={16} /> <span className="a2-hide-sm">Αναζήτηση</span></button>
            <button type="button" className="a2-btn" onClick={loadSessions} disabled={loading} aria-label="Ανανέωση"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> <span className="a2-hide-sm">{loading ? 'Φόρτωση…' : 'Ανανέωση'}</span></button>
          </div>
        </header>

        {!tool && section.parts && (
          <>{/* 25.0.0 · λιγότερες καρτέλες: ενωμένες (δεύτερη σειρά) και «⋯ Περισσότερα» για όσα χρησιμοποιούνται σπάνια */}
          <div ref={segRef} className="a2-seg" role="tablist" aria-label={section.label}>
            {section.parts.filter((part) => !part.in && !part.more).map((part) => (
              <button key={part.id} type="button" role="tab" aria-selected={primaryOf(section, tab) === part.id} onClick={() => setTab(part.id)} className="a2-seg__i"><AdminTabLabel part={part} /></button>
            ))}
            {section.parts.some((part) => part.more) && <button type="button" role="tab" aria-selected={!!section.parts.find((part) => part.id === tab)?.more || moreOpen} onClick={() => setMoreOpen(!moreOpen)} className="a2-seg__i">⋯ Περισσότερα</button>}
          </div>
          {(() => { const sub = section.parts.filter((part) => part.in === primaryOf(section, tab)); return sub.length ? <div className="a2-seg" role="tablist" aria-label="Μέσα στην καρτέλα" style={{ marginTop: 8 }}>{[section.parts.find((part) => part.id === primaryOf(section, tab)), ...sub].map((part) => <button key={part.id} type="button" role="tab" aria-selected={tab === part.id} onClick={() => setTab(part.id)} className="a2-seg__i"><AdminTabLabel part={part} /></button>)}</div> : null; })()}
          {(moreOpen || section.parts.find((part) => part.id === tab)?.more) && section.parts.some((part) => part.more) && <div className="a2-seg" role="tablist" aria-label="Περισσότερα" style={{ marginTop: 8 }}>{section.parts.filter((part) => part.more).map((part) => <button key={part.id} type="button" role="tab" aria-selected={tab === part.id} onClick={() => setTab(part.id)} className="a2-seg__i"><AdminTabLabel part={part} /></button>)}</div>}
          </>
        )}

        <div className="a2-work" role="tablist" aria-label="Καρτέλες εργασίας">{/* 25.1.0 */}
          {wt.list.map((id, i) => <span key={wt.keys[i]} className={`a2-work__t${i === wt.act ? ' is-on' : ''}`}>
            <button type="button" role="tab" aria-selected={i === wt.act} onClick={() => openWork(i)}>{workLabel(id)}</button>
            {wt.list.length > 1 && <button type="button" aria-label={`Κλείσιμο ${workLabel(id)}`} className="a2-work__x" onClick={() => closeWork(i)}>×</button>}
          </span>)}
          {wt.list.length < 8 && <button type="button" className="a2-work__n" aria-label="Νέα καρτέλα" onClick={newWork}>＋</button>}
        </div>

        <main className="a2-content">
          {wt.list.map((id, i) => (i === wt.act || alive.includes(`${wt.keys[i]}:${id}`)) && <div key={`${wt.keys[i]}:${id}`} hidden={i !== wt.act}>
            <SectionErrorBoundary name={`admin:${id}`} resetKey={id}>
              <Suspense fallback={<div className="a2-muted">Φόρτωση…</div>}>
                {renderTab(id)}
              </Suspense>
            </SectionErrorBoundary>
          </div>)}
        </main>
      </div>

      <nav className="a2-bottom" aria-label="Ενότητες" style={{gridTemplateColumns:`repeat(${NAV_ITEMS.length},minmax(0,1fr))`}}>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" aria-label={item.label} aria-current={section.id === item.id ? 'page' : undefined} onClick={() => setTab(item.id)}>
              <Icon size={21} strokeWidth={1.7} />
              <span>{({website:'Site',screens:'Οθόνες'}[item.id]||item.label)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

const adminTabIcons = { control: SlidersHorizontal, bachelorette: Crown, actmap: MapIcon, scanner: Footprints, devices: Plug, cams: Video, palette: Palette };
function AdminTabLabel({part}) {
  const Icon = adminTabIcons[part.id];
  return Icon ? <><Icon size={16} aria-hidden="true" />{part.label.replace(/^\S+\s+/, '')}</> : part.label;
}
