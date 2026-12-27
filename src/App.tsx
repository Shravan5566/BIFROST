import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { OfficerQueues } from './pages/OfficerQueues';
import { ClaimDetail } from './pages/ClaimDetail';
import { NewClaimIntake } from './pages/NewClaimIntake';
import { MobileAttest } from './pages/MobileAttest';
import { VerifyPacket } from './pages/VerifyPacket';

function ActiveScreen() {
  const { view } = useApp();

  switch (view) {
    case 'queues':
      return <OfficerQueues />;
    case 'claim':
      return <ClaimDetail />;
    case 'intake':
      return <NewClaimIntake />;
    case 'attest':
      return <MobileAttest />;
    case 'verify':
      return <VerifyPacket />;
    default:
      return <OfficerQueues />;
  }
}

export function App() {
  return (
    <AppProvider>
      <Layout>
        <ActiveScreen />
      </Layout>
    </AppProvider>
  );
}

export default App;
