import { lazy, Suspense } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Lock } from 'lucide-react';
import {
  AppProvider,
  useApp,
  type AppRoute,
  type UserRole,
} from './context/AppContext';
import { Layout } from './components/Layout';
import { Overview } from './pages/Overview';

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((m) => ({ default: m.Dashboard }))
);
const ClaimWorkbench = lazy(() =>
  import('./pages/ClaimWorkbench').then((m) => ({ default: m.ClaimWorkbench }))
);
const FarmerPortal = lazy(() =>
  import('./pages/FarmerPortal').then((m) => ({ default: m.FarmerPortal }))
);
const VolunteerIntake = lazy(() =>
  import('./pages/VolunteerIntake').then((m) => ({ default: m.VolunteerIntake }))
);
const AttestPage = lazy(() =>
  import('./pages/AttestPage').then((m) => ({ default: m.AttestPage }))
);
const VerifyPage = lazy(() =>
  import('./pages/VerifyPage').then((m) => ({ default: m.VerifyPage }))
);

function RouteFallback() {
  return (
    <div className="min-h-[320px] flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]">
      <div className="w-8 h-8 rounded-full border-2 border-[#E2E8F0] border-t-[#0284C7] animate-spin" />
      <span className="font-mono text-xs text-[#475569]">Loading module...</span>
    </div>
  );
}

function canAccessRoute(
  route: AppRoute,
  role: UserRole | null,
  hasDirectInviteToken: boolean
): boolean {
  if (route === 'overview' || route === 'login') return true;
  if (route === 'attest' && hasDirectInviteToken) return true;
  if (!role) return false;
  if (route === 'verify') return true;
  if (route === 'admin') return role === 'admin';
  if (route === 'queues' || route === 'workbench') {
    return role === 'officer' || role === 'admin';
  }
  if (route === 'farmer' || route === 'intake' || route === 'attest') {
    return role === 'farmer' || role === 'admin';
  }
  return false;
}

function getAllowedRolesCopy(route: AppRoute): string {
  if (route === 'admin') return 'District Admin';
  if (route === 'queues' || route === 'workbench') return 'Authorised Officer or District Admin';
  if (route === 'verify') return 'Signed-in District Admin, Officer, or Farmer / Volunteer';
  if (route === 'farmer' || route === 'intake' || route === 'attest') {
    return 'Farmer / Field Volunteer or District Admin (or use a direct /attest/:token link)';
  }
  return 'Authorised personnel';
}

function AccessRestrictedCard({ route }: { route: AppRoute }) {
  const { currentUser, setActiveRoute } = useApp();

  return (
    <div className="max-w-lg mx-auto py-8">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 text-center space-y-4 shadow-xs">
        <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-[#D97706] flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5" />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-bold text-[#0F172A]">Access Restricted</h1>
          <p className="text-xs text-[#475569] leading-relaxed">
            This portal requires <strong>{getAllowedRolesCopy(route)}</strong> privileges.
            {currentUser
              ? ` You are currently signed in as ${currentUser.designation} (${currentUser.role}).`
              : ' Please sign in to continue.'}
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setActiveRoute('login')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            <span>Sign In / Switch Role</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setActiveRoute('overview')}
            className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
          >
            Back to Overview
          </button>
        </div>
      </div>
    </div>
  );
}

function RouteView() {
  const { activeRoute, currentUser, hasDirectInviteToken } = useApp();

  const allowed = canAccessRoute(
    activeRoute,
    currentUser?.role ?? null,
    hasDirectInviteToken
  );

  const renderPage = () => {
    if (!allowed) {
      return <AccessRestrictedCard route={activeRoute} />;
    }

    switch (activeRoute) {
      case 'overview':
        return <Overview />;
      case 'login':
        return <LoginPage />;
      case 'admin':
        return <AdminDashboard />;
      case 'queues':
        return <Dashboard />;
      case 'workbench':
        return <ClaimWorkbench />;
      case 'farmer':
        return <FarmerPortal />;
      case 'intake':
        return <VolunteerIntake />;
      case 'attest':
        return <AttestPage />;
      case 'verify':
        return <VerifyPage />;
      default:
        return <Overview />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${activeRoute}-${currentUser?.role ?? 'guest'}-${allowed ? 'ok' : 'locked'}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
      >
        <Suspense fallback={<RouteFallback />}>{renderPage()}</Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <AppProvider>
      <Layout>
        <RouteView />
      </Layout>
    </AppProvider>
  );
}

export default App;
