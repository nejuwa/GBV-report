import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const TRANSLATIONS = {
  en: {
    appName: 'Smart Calc',
    vaultTitle: 'Gasha Safe Space',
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
      const next = prev === 'en' ? 'am' : 'en';
      announce(next === 'am' ? 'Language switched to Amharic' : 'Language switched to English');
      return next;
    });
  }, [announce]);

  const toggleDiscreetAudio = useCallback(() => {
    setDiscreetAudioMode((prev) => !prev);
  }, []);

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
