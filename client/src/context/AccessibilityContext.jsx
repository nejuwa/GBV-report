import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const TRANSLATIONS = {
  en: {
    appName: 'Smart Calc',
    vaultTitle: 'ጋሻ Safe Space',
    panicExit: 'AC / Exit (ESC)',
    headphonesOn: 'Private Audio: ON',
    headphonesOff: 'Discreet Audio: ON',
    tabs: {
      overview: 'Overview & Ethiopia Data',
      sos: 'Quick SOS',
      support: 'Find Support',
      legal: 'Legal Rights',
      report: 'Anonymous Report',
      inbox: 'Case Inbox',
      safety: 'Safety Plan',
    },
    hotlines: {
      police: 'Police & Child Desk',
      ambulance: 'Red Cross Ambulance',
      ewla: 'EWLA Legal Aid',
      wegen: 'Wegen PEP & Health',
    },
    calculatorResetAnnouncement: 'Calculator reset',
    pinMaskedLabel: 'Four digit PIN entered',
    caseCodeMaskedLabel: 'Protected case code',
  },
  am: {
    appName: 'Smart Calc',
    vaultTitle: 'ጋሻ ደህንነቱ የተጠበቀ ቦታ',
    panicExit: 'AC / ውጣ (ESC)',
    headphonesOn: 'የጆሮ ማዳመጫ: በርቷል',
    headphonesOff: 'ሚስጥራዊ ድምጽ: በርቷል',
    tabs: {
      overview: 'አጠቃላይ እይታ እና የኢትዮጵያ መረጃ',
      sos: 'አስቸኳይ SOS',
      support: 'ድጋፍ ፈልግ',
      legal: 'የሕግ መብቶች',
      report: 'ስም-አልባ ሪፖርት',
      inbox: 'የጉዳይ መልዕክት ሳጥን',
      safety: 'የደህንነት እቅድ',
    },
    hotlines: {
      police: 'ፖሊስ እና የሴቶች/ሕፃናት ክፍል',
      ambulance: 'ቀይ መስቀል አምቡላንስ',
      ewla: 'EWLA ነፃ የሕግ ድጋፍ',
      wegen: 'ወገን የHIV PEP እና ጤና',
    },
    calculatorResetAnnouncement: 'Calculator reset',
    pinMaskedLabel: 'አራት አሃዝ PIN ገብቷል',
    caseCodeMaskedLabel: 'የተጠበቀ የጉዳይ ኮድ',
  },
  om: {
    appName: 'Smart Calc',
    vaultTitle: 'Gasha — Deeggarsa Iccitii',
    panicExit: 'Bahiinsa / Ariifachiisa (ESC)',
    quickExit: 'Bahiinsa Ariifachiisaa',
    langLabel: 'EN / አማ / OM',
    discreetOn: 'Sagalee Iccitii: Cufaa',
    discreetOff: 'Sagalee Iccitii: Banaa',
    headphonesOn: 'Sagalee Iccitii: Banaa',
    headphonesOff: 'Sagalee Iccitii: Cufaa',
    tabs: {
      overview: 'Ibsa Waliigalaa',
      sos: 'SOS Ariifachiisaa',
      support: 'Deeggarsa Barbaadi',
      legal: 'Mirga Seeraa',
      report: 'Gabaasa Iccitii',
      inbox: 'Sanduuqa Dhimmaa',
      safety: 'Karoora Nageenyaa',
    },
    hotlines: {
      police: 'Poolisii',
      ambulance: 'Ambulaansii',
      ewla: 'Deeggarsa Seeraa EWLA',
      wegen: 'Wegen HIV PEP fi Fayyaa',
    },
    calculatorResetAnnouncement: 'Herregaan haqune',
    pinMaskedLabel: 'Lakkoofsa iccitii afur galfameera',
    caseCodeMaskedLabel: 'Koodii dhimmaa eegame',
  },
};

const AccessibilityContext = createContext(null);

export function AccessibilityProvider({ children }) {
  const [language, setLanguage] = useState('en');
  const [discreetAudioMode, setDiscreetAudioMode] = useState(true);
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');

  const announce = useCallback((message, priority = 'polite') => {
    if (!message) return;
    if (priority === 'assertive') {
      setAssertiveMessage('');
      requestAnimationFrame(() => setAssertiveMessage(message));
    } else {
      setPoliteMessage('');
      requestAnimationFrame(() => setPoliteMessage(message));
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => {
      const next = prev === 'en' ? 'am' : prev === 'am' ? 'om' : 'en';
      const label =
        next === 'am'
          ? 'Language switched to Amharic'
          : next === 'om'
            ? 'Afaan Oromoo selected'
            : 'Language switched to English';
      announce(label);
      return next;
    });
  }, [announce]);

  const speakText = useCallback((text) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 3500));
    window.speechSynthesis.speak(utterance);
  }, []);

  const readVisibleScreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    const target = document.querySelector('main') || document.body;
    const text = (target?.innerText || '').replace(/\s+/g, ' ').trim();
    if (text) {
      speakText(text);
    }
  }, [speakText]);

  useEffect(() => {
    if (discreetAudioMode || typeof document === 'undefined') return undefined;
    const handleFocus = (e) => {
      const el = e.target;
      const label =
        el?.getAttribute?.('aria-label') ||
        el?.innerText ||
        el?.placeholder ||
        '';
      const clean = String(label).replace(/\s+/g, ' ').trim();
      if (clean && clean.length < 180) {
        speakText(clean);
      }
    };
    document.addEventListener('focusin', handleFocus);
    return () => document.removeEventListener('focusin', handleFocus);
  }, [discreetAudioMode, speakText]);

  const toggleDiscreetAudio = useCallback(() => {
    setDiscreetAudioMode((prev) => {
      const nextSilent = !prev;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (nextSilent) {
          window.speechSynthesis.cancel();
        } else {
          setTimeout(() => readVisibleScreen(), 80);
        }
      }
      return nextSilent;
    });
  }, [readVisibleScreen]);

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      discreetAudioMode,
      toggleDiscreetAudio,
      announce,
      t,
    }),
    [language, toggleLanguage, discreetAudioMode, toggleDiscreetAudio, announce, t]
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {politeMessage}
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {assertiveMessage}
      </div>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used inside AccessibilityProvider');
  }
  return ctx;
}
