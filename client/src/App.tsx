import { AnimatePresence, motion } from 'framer-motion';
import { AccessibilityProvider } from './context/AccessibilityContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { VaultProvider, useVault } from './context/VaultContext.jsx';
import SmartCalculator from './components/SmartCalculator.jsx';
import GashaVaultShell from './components/GashaVaultShell.jsx';
import SosBeaconViewer from './components/SosBeaconViewer.jsx';

function AppRouter() {
  const { isUnlocked } = useVault();
  // Strip the deploy sub-path (e.g. /GBV-report on GitHub Pages) before matching routes.
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const fullPath = typeof window !== 'undefined' ? window.location.pathname : '/';
  const pathname =
    base && fullPath.startsWith(base) ? fullPath.slice(base.length) || '/' : fullPath;

  if (pathname.startsWith('/sos/')) {
    const token = pathname.slice(5).split('/')[0];
    return <SosBeaconViewer token={token} />;
  }

  if (pathname.startsWith('/responder')) {
    return (
      <main
        role="main"
        className="min-h-screen bg-[#090d16] p-8 text-slate-100 flex items-center justify-center"
      >
        <div className="max-w-md rounded-2xl border border-cyan-500/25 bg-slate-900/90 p-6 text-center">
          <h1 className="text-lg font-bold text-white">Gasha Responder Portal</h1>
          <p className="mt-2 text-sm text-slate-400">
            Side B 2FA Responder Portal will be wired in Phase 8.
          </p>
        </div>
      </main>
    );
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
