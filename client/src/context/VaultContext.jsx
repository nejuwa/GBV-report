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
  const { announce, silenceAudio, t } = useAccessibility();

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [secretCode, setSecretCode] = useState(DEFAULT_SECRET_CODE);
  const [calcResetNonce, setCalcResetNonce] = useState(0);
  const [unlockedCase, setUnlockedCase] = useState(null);
  const [vaultSession, setVaultSession] = useState(null);

  const tapTimestampsRef = useRef([]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Smart Calc';
    }
  }, [isUnlocked, unlockedCase]);

  const unlockVault = useCallback(
    (initialTab = 'overview') => {
      setActiveTab(initialTab);
      setIsUnlocked(true);
      announce('Workspace opened', 'polite');
    },
    [announce]
  );

  const clearCaseSession = useCallback(() => {
    setUnlockedCase(null);
    setVaultSession(null);
  }, []);

  const triggerPanicExit = useCallback(() => {
    // Stop any speech instantly and switch read-aloud off so nothing is heard after exit.
    silenceAudio();
    setIsUnlocked(false);
    setUnlockedCase(null);
    setVaultSession(null);
    setActiveTab('overview');
    setCalcResetNonce((n) => n + 1);
    announce(t.calculatorResetAnnouncement, 'assertive');
  }, [announce, silenceAudio, t.calculatorResetAnnouncement]);

  const lockVault = useCallback(() => {
    setUnlockedCase(null);
    setVaultSession(null);
    setActiveTab('inbox');
    announce(t.lockVaultAnnouncement || 'Workspace locked', 'assertive');
  }, [announce, t.lockVaultAnnouncement]);

  const lookupCaseWithPin = useCallback(async (caseCode, pin) => {
    const normalizedCode = String(caseCode || '').trim().toUpperCase();
    const normalizedPin = String(pin || '').trim();
    const result = await api.lookupCase(normalizedCode, normalizedPin);
    setVaultSession({ caseCode: normalizedCode, pin: normalizedPin });
    setUnlockedCase(result);
    setIsUnlocked(true);
    setActiveTab('inbox');
    return result;
  }, []);

  const refreshUnlockedCase = useCallback(async () => {
    if (!vaultSession?.caseCode || !vaultSession?.pin) return null;
    const result = await api.lookupCase(vaultSession.caseCode, vaultSession.pin);
    setUnlockedCase(result);
    return result;
  }, [vaultSession]);

  const sendCaseMessage = useCallback(
    async (messageBody) => {
      if (!vaultSession?.caseCode || !vaultSession?.pin) {
        throw new Error('Case session is locked');
      }
      const data = await api.sendCaseMessage(
        vaultSession.caseCode,
        vaultSession.pin,
        messageBody
      );
      return data.message;
    },
    [vaultSession]
  );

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
      vaultSession,
      unlockVault,
      triggerPanicExit,
      lockVault,
      clearCaseSession,
      lookupCaseWithPin,
      refreshUnlockedCase,
      sendCaseMessage,
    }),
    [
      isUnlocked,
      activeTab,
      secretCode,
      calcResetNonce,
      unlockedCase,
      vaultSession,
      unlockVault,
      triggerPanicExit,
      lockVault,
      clearCaseSession,
      lookupCaseWithPin,
      refreshUnlockedCase,
      sendCaseMessage,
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
