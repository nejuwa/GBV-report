import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_SECRET_CODE } from '../utils/calcEngine.js';
import { api } from '../services/api.js';
import { useAccessibility } from './AccessibilityContext.jsx';

const VaultContext = createContext(null);

export function VaultProvider({ children }) {
  const { announce, t } = useAccessibility();

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [secretCode, setSecretCode] = useState(DEFAULT_SECRET_CODE);
  const [calcResetNonce, setCalcResetNonce] = useState(0);
  const [unlockedCase, setUnlockedCase] = useState(null);
  const [trustedContacts, setTrustedContacts] = useState([]);

  const tapTimestampsRef = useRef([]);

  const unlockVault = useCallback(
    (initialTab = 'overview') => {
      setActiveTab(initialTab);
      setIsUnlocked(true);
      announce('Workspace opened', 'polite');
    },
    [announce]
  );

  const triggerPanicExit = useCallback(() => {
    setIsUnlocked(false);
    setUnlockedCase(null);
    setTrustedContacts([]);
    setActiveTab('overview');
    setCalcResetNonce((n) => n + 1);
    announce(t.calculatorResetAnnouncement, 'assertive');
  }, [announce, t.calculatorResetAnnouncement]);

  const lookupCaseWithPin = useCallback(async (caseCode, pin) => {
    const result = await api.lookupCase(caseCode, pin);
    setUnlockedCase(result);
    setIsUnlocked(true);
    setActiveTab('inbox');
    return result;
  }, []);

  // Global Escape key, rapid triple-tap (<=600ms), visibilitychange, and window.blur panic exit
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && isUnlocked) {
        event.preventDefault();
        triggerPanicExit();
      }
    };

    const handlePointerDown = () => {
      if (!isUnlocked) return;
      const now = Date.now();
      const recent = tapTimestampsRef.current.filter((ts) => now - ts <= 600);
      recent.push(now);
      tapTimestampsRef.current = recent;
      if (recent.length >= 3) {
        tapTimestampsRef.current = [];
        triggerPanicExit();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && isUnlocked) {
        triggerPanicExit();
      }
    };

    const handleWindowBlur = () => {
      if (isUnlocked) {
        triggerPanicExit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [isUnlocked, triggerPanicExit]);

  const value = useMemo(
    () => ({
      isUnlocked,
      activeTab,
      setActiveTab,
      secretCode,
      setSecretCode,
      calcResetNonce,
      unlockedCase,
      setUnlockedCase,
      trustedContacts,
      setTrustedContacts,
      unlockVault,
      triggerPanicExit,
      lookupCaseWithPin,
    }),
    [
      isUnlocked,
      activeTab,
      secretCode,
      calcResetNonce,
      unlockedCase,
      trustedContacts,
      unlockVault,
      triggerPanicExit,
      lookupCaseWithPin,
    ]
  );

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

export function useVault() {
  const ctx = useContext(VaultContext);
  if (!ctx) {
    throw new Error('useVault must be used inside VaultProvider');
  }
  return ctx;
}
