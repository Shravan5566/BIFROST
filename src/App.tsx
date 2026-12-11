import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { DemoDirector } from './components/DemoDirector';
import { MetricsModal } from './components/MetricsModal';
import { Overview } from './pages/Overview';
import { Dashboard } from './pages/Dashboard';
import { ClaimWorkbench } from './pages/ClaimWorkbench';
import { VolunteerIntake } from './pages/VolunteerIntake';
import { AttestPage } from './pages/AttestPage';
import { VerifyPage } from './pages/VerifyPage';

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
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        {renderPage()}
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
      <DemoDirector />
      <MetricsModal />
    </AppProvider>
  );
}

export default App;
