import { lazy, Suspense } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { DemoDirector } from './components/DemoDirector';
import { BootSplash } from './components/BootSplash';
import { Overview } from './pages/Overview';

const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((m) => ({ default: m.Dashboard }))
);
const ClaimWorkbench = lazy(() =>
  import('./pages/ClaimWorkbench').then((m) => ({ default: m.ClaimWorkbench }))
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
const MetricsModal = lazy(() =>
  import('./components/MetricsModal').then((m) => ({ default: m.MetricsModal }))
);

function RouteFallback() {
  return (
    <div className="min-h-[320px] flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]">
      <div className="w-8 h-8 rounded-full border-2 border-[#E2E8F0] border-t-[#0284C7] animate-spin" />
      <span className="font-mono text-xs text-[#475569]">Loading module...</span>
    </div>
  );
}

function RouteView() {
  const { activeRoute } = useApp();

  const renderPage = () => {
    switch (activeRoute) {
      case 'overview':
        return <Overview />;
      case 'queues':
        return <Dashboard />;
      case 'workbench':
        return <ClaimWorkbench />;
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
        key={activeRoute}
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
      <BootSplash />
      <Layout>
        <RouteView />
      </Layout>
      <DemoDirector />
      <Suspense fallback={null}>
        <MetricsModal />
      </Suspense>
    </AppProvider>
  );
}

export default App;
