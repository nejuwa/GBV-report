import { AnimatePresence, motion } from 'framer-motion';
import { AccessibilityProvider } from './context/AccessibilityContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { VaultProvider, useVault } from './context/VaultContext.jsx';
import SmartCalculator from './components/SmartCalculator.jsx';
import GashaVaultShell from './components/GashaVaultShell.jsx';
import SosBeaconViewer from './components/SosBeaconViewer.jsx';
import StakeholderPortal from './components/responder/StakeholderPortal.jsx';

function AppRouter() {
  const { isUnlocked } = useVault();
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';

  if (pathname.startsWith('/sos/')) {
    const token = pathname.slice(5).split('/')[0];
    return <SosBeaconViewer token={token} />;
  }

  if (pathname.startsWith('/responder') || pathname.startsWith('/responders')) {
    return <StakeholderPortal />;
  }

  return (
    <AnimatePresence mode="wait">
      {isUnlocked ? (
        <motion.div
          key="vault"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.22 }}
        >
          <GashaVaultShell />
        </motion.div>
      ) : (
        <motion.div
          key="calc"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <SmartCalculator />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AccessibilityProvider>
        <VaultProvider>
          <AppRouter />
        </VaultProvider>
      </AccessibilityProvider>
    </ThemeProvider>
  );
}
