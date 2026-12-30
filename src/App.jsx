import { lazy, Suspense, useEffect } from 'react';
const VillaPass = lazy(() => import('@/villa/Pass'));
const Join23 = lazy(() => import('@/site23/Join')); // 23.0.0
const Me23 = lazy(() => import('@/site23/Me')); // 23.0.0
import SuiteBackdrop from '@/components/shared/SuiteBackdrop'; // 20.0.4
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation, useParams } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { trackVisit } from '@/lib/track';
import GlobalDesignProvider from '@/components/GlobalDesignProvider';
import UpdateBanner from '@/components/UpdateBanner';
const Tablet = lazy(() => import('@/pages/Tablet'));
import Ambient3D from '@/components/three/Ambient3D';
const TVScreen = lazy(() => import('@/pages/TV'));
const Play = lazy(() => import('@/pages/Play'));
const PickPage = lazy(() => import('@/pick/PickPage')); // 27.3.0 · 🔐 Κρυφή Στάση
const Host = lazy(() => import('@/pages/Host')); // 28.0.0 · Κονσόλα στο κινητό
const Control = lazy(() => import('@/pages/Control')); // 31.1.0 · Control Panel
const TV2 = lazy(() => import('@/pages/TV2')); // 32.5.0 · Δεύτερη TV (4 οθόνες)
const TV3 = lazy(() => import('@/pages/TV3')); // 10.0.0 · Τρίτη TV (κάμερες & στιγμές)
const ScreenTest = lazy(() => import('@/pages/ScreenTest')); // 32.9.0 · δοκιμαστική εικόνα οθόνης
import ScreenFrame from '@/components/shared/ScreenFrame'; // 32.9.0 · ρυθμίσεις & σήμα κάθε οθόνης
const TabletScreensaver = lazy(() => import('@/components/tablet/TabletScreensaver')); // 27.1.1 · lazy (όχι περιεχόμενο παιχνιδιού στο Site)
const Admin = lazy(() => import('@/pages/Admin'));
const SceneScreen = lazy(()=>import('@/components/admin2/ScenePicker').then(m=>({default:m.SceneScreen})));
const PlayPreview = lazy(() => import('@/pages/PlayPreview'));
const LivePage = lazy(() => import('@/pages/LivePage')); // 19.0.0 · δημόσιο LIVE λινκ
const RsvpPage = lazy(() => import('@/pages/RsvpPage')); // 11.0.0 · επιβεβαίωση συμμετοχής
const VIPInvitationPage = lazy(() => import('@/pages/VIPInvitationPage'));
const GiftUnlock = lazy(() => import('@/pages/GiftUnlock'));
const Site = lazy(() => import('@/pages/Site'));
const AvSetup = lazy(() => import('@/pages/AvSetup')); // 32.9.0 · lazy
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const PublicForms = lazy(() => import('@/pages/PublicForms'));
const ScanPage = lazy(() => import('@/pages/ScanPage')); // 5.0 · 👣 Scanner πριν τη βραδιά
const EventPortal = lazy(() => import('@/pages/EventPortal'));
const Legal = lazy(() => import('@/pages/Legal'));
const BacheloretteForm = lazy(() => import('@/components/bachelorette/BacheloretteForm')); // 24.0.0 · Bachelorette Edition
import AgeGate from '@/components/AgeGate';

// Game-master screens (tablet + admin) need an admin account.
const RequireAdmin = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  if (user?.role !== 'admin') return <UserNotRegisteredError />;
  return children;
};

// 14.0.0 · 3D «brand» (χρυσό δαχτυλίδι & σκόνη) σε όλες τις δημόσιες σελίδες, ως διάφανη λάμψη που δεν εμποδίζει κλικ.
// Χωρίς WebGL / «λιγότερη κίνηση» / αργή συσκευή: τίποτα (το Scene3D γυρίζει μόνο του σε 2D).
// 16.1.1 · ΟΧΙ σε σελίδες με φόρμες (το χρυσό δαχτυλίδι περνούσε πάνω από τα πεδία)
const BRAND_3D_PATHS = ['/promo'];
const Brand3DLayer = () => {
  const { pathname } = useLocation();
  const on = BRAND_3D_PATHS.includes(pathname) || pathname.startsWith('/vip/');
  if (!on) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1]" style={{ mixBlendMode: 'screen' }}>
      <Ambient3D kind="brand" opacity={0.4} inline />
    </div>
  );
};

const PublicVisitTracker = () => {
  const location = useLocation();
  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith('/play/')) return;
    if (['/', '/tv', '/play', '/admin', '/av-setup', '/login', '/register', '/forgot-password', '/reset-password'].includes(path)) return;
    let trackedPath = path;
    if (path === '/site') {
      const event = new URLSearchParams(location.search).get('event');
      if (event && /^[a-z0-9_-]+$/i.test(event)) trackedPath = `/site/${event.toLowerCase()}`;
    } else if (path.startsWith('/vip/')) {
      trackedPath = '/vip';
    }
    trackVisit(trackedPath);
  }, [location.pathname, location.search]);
  return null;
};

function EventFormLink() {
  const { roomCode } = useParams();
  return <Navigate to={'/forms?roomCode=' + encodeURIComponent(roomCode.trim().toUpperCase() || 'INVALID')} replace />;
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <img src="/icons/icon-192.png" alt="" className="w-16 h-16 rounded-2xl opacity-80" />
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center bg-background"><img src="/icons/icon-192.png" alt="" className="w-16 h-16 rounded-2xl opacity-80" /></div>}>
    <SuiteBackdrop />
      <Routes>
      <Route path="/villa" element={<Suspense fallback={null}><VillaPass /></Suspense>} />
      <Route path="/" element={<RequireAdmin><ScreenFrame screen="tablet"><Tablet /><Suspense fallback={null}><TabletScreensaver /></Suspense></ScreenFrame></RequireAdmin>} />
      <Route path="/tv" element={<ScreenFrame screen="tv"><TVScreen /></ScreenFrame>} />
      <Route path="/tv2" element={<ScreenFrame screen="tv2"><TV2 /></ScreenFrame>} />
      <Route path="/tv3" element={<ScreenFrame screen="tv3"><TV3 /></ScreenFrame>} />{/* 10.0.0 */}
      <Route path="/screen-test" element={<ScreenTest />} />
      <Route path="/play" element={<ScreenFrame screen="play"><Play /></ScreenFrame>} />
      <Route path="/pick/:code/:pid" element={<PickPage />} />{/* 27.3.0 */}
      <Route path="/host" element={<RequireAdmin><ScreenFrame screen="host"><Host /></ScreenFrame></RequireAdmin>} />
      <Route path="/control" element={<RequireAdmin><ScreenFrame screen="control"><Control /></ScreenFrame></RequireAdmin>} />
      <Route path="/play/preview" element={<RequireAdmin><PlayPreview /></RequireAdmin>} />
      <Route path="/live/:token" element={<LivePage />} />
      <Route path="/rsvp/:token" element={<RsvpPage />} />{/* 11.0.0 */}
      <Route path="/admin/scene" element={<RequireAdmin><SceneScreen /></RequireAdmin>} />
      <Route path="/admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/vip/:token" element={<VIPInvitationPage />} />
      <Route path="/forms" element={<PublicForms />} />
      <Route path="/scan" element={<ScanPage />} />
      <Route path="/bachelorette" element={<BacheloretteForm />} />
      <Route path="/portal" element={<EventPortal />} />
      <Route path="/gift-unlock" element={<GiftUnlock />} />
      <Route path="/gift" element={<Navigate to="/gift-unlock" replace />} />
      <Route path="/site" element={<Site />} />
      <Route path="/join/:code" element={<Suspense fallback={null}><Join23 /></Suspense>} />{/* 23.0.0 */}
      <Route path="/me/:token" element={<Suspense fallback={null}><Me23 /></Suspense>} />{/* 23.0.0 */}
      <Route path="/av-setup" element={<AvSetup />} />
      <Route path="/terms" element={<Legal kind="terms" />} />
      <Route path="/privacy" element={<Legal kind="privacy" />} />
      {/* Παλιοί σύνδεσμοι που δεν υπάρχουν πια: πάνε στο Site αντί για «404». */}
      {['/promo', '/production-consent', '/pajama-form', '/vip', '/vip-access', '/pajama-invite', '/invitation', '/welcome', '/modes-form', '/intake', '/movie', '/film', '/cam'].map((path) => (
        <Route key={path} path={path} element={<Navigate to="/site" replace />} />
      ))}
      {/* 24.2.0 · Η «Δήλωση ενδιαφέροντος» καταργήθηκε: οι παλιοί σύνδεσμοι πάνε στη φόρμα συμμετοχής. */}
      <Route path="/deal" element={<Navigate to="/forms" replace />} />
      <Route path="/deal/:roomCode" element={<EventFormLink />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    <AgeGate />
    </Suspense>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <GlobalDesignProvider />
          <ScrollToTop />
          <PublicVisitTracker />
      <Brand3DLayer />
          <AuthenticatedApp />
          <UpdateBanner />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App