import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  hasEthiopic,
  prepareSpeechText,
  transliterateEthiopic,
} from '../utils/speechText.js';

const TRANSLATIONS = {
  en: {
    appName: 'Smart Calc',
    vaultTitle: 'Gasha Safe Space',
    panicExit: 'AC / Exit (ESC)',
    headphonesOn: 'Read Aloud: ON',
    headphonesOff: 'Read Aloud: OFF',
    readAloudStarted: 'Read aloud is on. Hover over or tab to anything to hear it.',
    languageSelected: 'English selected',
    languageNames: { en: 'English', am: 'Amharic', om: 'Afaan Oromo' },
    languageGroup: 'Language',
    theme: { group: 'Theme mode', system: 'System', light: 'Light', dark: 'Dark', suffix: 'theme' },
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
    headphonesOn: 'ድምጽ ማንበብ: በርቷል',
    headphonesOff: 'ድምጽ ማንበብ: ጠፍቷል',
    readAloudStarted: 'ድምጽ ማንበብ በርቷል። ለመስማት ማንኛውንም ነገር ላይ ያመልክቱ።',
    languageSelected: 'አማርኛ ተመርጧል',
    languageNames: { en: 'እንግሊዝኛ', am: 'አማርኛ', om: 'አፋን ኦሮሞ' },
    languageGroup: 'ቋንቋ',
    theme: { group: 'የገጽታ ሁነታ', system: 'ሲስተም', light: 'ብሩህ', dark: 'ጨለማ', suffix: 'ገጽታ' },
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
    vaultTitle: 'Iddoo Nageenyaa Gaashaa',
    panicExit: 'AC / Ba\'i (ESC)',
    headphonesOn: 'Sagaleen Dubbisuu: Banaa',
    headphonesOff: 'Sagaleen Dubbisuu: Cufaa',
    readAloudStarted: 'Sagaleen dubbisuu banameera. Dhaggeeffachuuf waan kamiyyuu irra qabadhu.',
    languageSelected: 'Afaan Oromoo filatameera',
    languageNames: { en: 'Afaan Ingiliffaa', am: 'Afaan Amaaraa', om: 'Afaan Oromoo' },
    languageGroup: 'Afaan',
    theme: { group: 'Haala Bifaa', system: 'Sirna', light: 'Ifaa', dark: 'Dukkana', suffix: 'bifa' },
    tabs: {
      overview: 'Waliigala fi Ragaa Itoophiyaa',
      sos: 'SOS Ariifachiisaa',
      support: 'Deeggarsa Barbaadi',
      legal: 'Mirgoota Seeraa',
      report: 'Gabaasa Maqaa Malee',
      inbox: 'Saanduqa Ergaa Dhimmaa',
      safety: 'Karoora Nageenyaa',
    },
    hotlines: {
      police: 'Poolisii fi Kutaa Daa\'immanii',
      ambulance: 'Ambulaansii Fannoo Diimaa',
      ewla: 'Gargaarsa Seeraa EWLA',
      wegen: 'Wegen PEP fi Fayyaa',
    },
    calculatorResetAnnouncement: 'Calculator reset',
    pinMaskedLabel: 'PIN lakkoofsa afurii galfameera',
    caseCodeMaskedLabel: 'Koodii dhimmaa eegame',
  },
};

export const LANGUAGES = [
  { id: 'en', short: 'EN', name: 'English', speechLang: 'en-US' },
  { id: 'am', short: 'አማ', name: 'Amharic', speechLang: 'am-ET' },
  { id: 'om', short: 'OR', name: 'Afaan Oromoo', speechLang: 'om-ET' },
];

const READABLE_SELECTOR = [
  'button',
  'a',
  'input',
  'select',
  'textarea',
  'label',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'li',
  'td',
  'th',
  '[role="button"]',
].join(',');

function findReadableElement(target) {
  if (!(target instanceof Element)) return null;
  if (target.closest('.sr-only')) return null;
  return target.closest(READABLE_SELECTOR);
}

function readableText(el, lang) {
  const aria = el.getAttribute('aria-label')?.trim();
  if (el.matches('input, textarea')) {
    return aria || el.value || el.getAttribute('placeholder') || '';
  }
  if (el.matches('select')) {
    return [aria, el.selectedOptions?.[0]?.text].filter(Boolean).join('. ');
  }
  // Blocks that show the same text in several languages: read only the chosen one.
  const sameLang = el.querySelector(`:scope > [lang="${lang}"]`);
  if (sameLang) return sameLang.innerText.trim();
  const visible = (el.innerText || '').trim();
  // Very short visible text (icons, "OR", "EN") is better described by its aria-label.
  if (aria && visible.length < 4) return aria;
  return visible || aria || '';
}

// Choose the voice for a language. If none is installed, fall back to a voice that
// exists (closest-sounding first for Oromo: Somali, then Swahili), then English,
// then the device default.
function pickVoice(voices, langId) {
  const byPrefix = (prefix) =>
    voices.find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(prefix));
  const native = byPrefix(langId);
  if (native) return { voice: native, native: true };
  const fallbacks = langId === 'om' ? ['so', 'sw', 'en'] : ['en'];
  for (const prefix of fallbacks) {
    const v = byPrefix(prefix);
    if (v) return { voice: v, native: false };
  }
  return { voice: voices.find((v) => v.default) || voices[0] || null, native: false };
}

const AccessibilityContext = createContext(null);

export function AccessibilityProvider({ children }) {
  const [language, setLanguage] = useState('en');
  const [discreetAudioMode, setDiscreetAudioMode] = useState(true);
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');

  // Refs let the stable callbacks below see the latest audio/language state.
  const audioOnRef = useRef(false);
  const languageRef = useRef(language);
  languageRef.current = language;

  // Installed voices load asynchronously; keep an up-to-date list.
  const voicesRef = useRef([]);
  // Pending speech timer, and live utterances (Chrome can garbage-collect
  // utterances mid-speech if nothing references them, cutting them off).
  const speakTimerRef = useRef(null);
  const utterancesRef = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    const synth = window.speechSynthesis;
    const load = () => {
      voicesRef.current = synth.getVoices();
    };
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => synth.removeEventListener?.('voiceschanged', load);
  }, []);

  const stopSpeaking = useCallback(() => {
    clearTimeout(speakTimerRef.current);
    utterancesRef.current = [];
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Speak text aloud in the selected language.
  // - Numbers and units become words in that language (utils/speechText.js).
  // - If the device has no voice for the language, a fallback voice is used instead of
  //   asking for a missing one (which makes Chrome silently say nothing). Amharic is
  //   then spelled in Latin letters, since a fallback voice cannot read Ge'ez script.
  // - Long text is split into short chunks: Chrome stops long utterances after ~15s.
  const speak = useCallback((text, options = {}) => {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) return false;
    const synth = window.speechSynthesis;
    stopSpeaking();

    const langId = languageRef.current;
    const voices = voicesRef.current.length ? voicesRef.current : synth.getVoices();
    const { voice, native } = pickVoice(voices, langId);

    let prepared = prepareSpeechText(text, langId, options);
    const voiceReadsGeez = voice?.lang?.toLowerCase().startsWith('am');
    if (!voiceReadsGeez && hasEthiopic(prepared)) {
      prepared = transliterateEthiopic(prepared);
    }

    const speechLang = native
      ? LANGUAGES.find((l) => l.id === langId)?.speechLang
      : voice?.lang || 'en-US';

    const chunks = prepared
      .split(/\n+|(?<=[.!?።])\s+/)
      .map((c) => c.trim())
      .filter(Boolean);

    // Chrome drops speech queued in the same instant as cancel(); wait a moment.
    speakTimerRef.current = setTimeout(() => {
      utterancesRef.current = chunks.map((chunk, idx) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = speechLang;
        if (voice) utterance.voice = voice;
        if (options.onEnd && idx === chunks.length - 1) {
          utterance.onend = options.onEnd;
          utterance.onerror = options.onEnd;
        }
        synth.speak(utterance);
        return utterance;
      });
      // Chrome can get stuck "paused" after a cancel; nudge it.
      if (synth.paused) synth.resume();
    }, 80);
    return true;
  }, [stopSpeaking]);

  const announce = useCallback((message, priority = 'polite') => {
    if (!message) return;
    if (audioOnRef.current) {
      speak(message);
    }
    if (priority === 'assertive') {
      setAssertiveMessage('');
      requestAnimationFrame(() => setAssertiveMessage(message));
    } else {
      setPoliteMessage('');
      requestAnimationFrame(() => setPoliteMessage(message));
    }
  }, [speak]);

  const changeLanguage = useCallback(
    (next) => {
      const meta = LANGUAGES.find((l) => l.id === next);
      if (!meta) return;
      languageRef.current = next;
      setLanguage(next);
      // Confirm in the newly chosen language, with that language's voice.
      announce(TRANSLATIONS[next]?.languageSelected || `Language switched to ${meta.name}`);
    },
    [announce]
  );

  const toggleLanguage = useCallback(() => {
    const idx = LANGUAGES.findIndex((l) => l.id === language);
    changeLanguage(LANGUAGES[(idx + 1) % LANGUAGES.length].id);
  }, [language, changeLanguage]);

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  // discreetAudioMode === true means silent (the safe default).
  // Turning it off switches read-aloud on: anything hovered or focused is then spoken.
  const toggleDiscreetAudio = useCallback(() => {
    const turningAudioOn = discreetAudioMode;
    audioOnRef.current = turningAudioOn;
    setDiscreetAudioMode(!turningAudioOn);
    if (turningAudioOn) {
      speak(t.readAloudStarted);
    } else {
      stopSpeaking();
    }
  }, [discreetAudioMode, speak, stopSpeaking, t.readAloudStarted]);

  // Keep <html lang> in step with the chosen language (helps screen readers too).
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  // Hover / focus to read: while read-aloud is on, speak whatever the pointer
  // rests on or keyboard focus moves to, in the chosen language.
  useEffect(() => {
    if (discreetAudioMode || typeof document === 'undefined') return undefined;

    let timer = null;
    let lastEl = null;

    const handle = (event) => {
      const el = findReadableElement(event.target);
      // Moving over empty space resets, so returning to an item reads it again.
      if (!el) {
        clearTimeout(timer);
        lastEl = null;
        return;
      }
      // Ignore moves between child parts of the item already being read (keyboard focus always reads).
      if (el === lastEl && event.type !== 'focusin') return;
      clearTimeout(timer);
      // Short delay so sweeping the mouse across the page doesn't read everything.
      timer = setTimeout(
        () => {
          const lang = languageRef.current;
          const text = readableText(el, lang);
          if (!text) return;
          lastEl = el;
          // Phone links are read digit by digit (991 -> "nine nine one").
          speak(text, { phone: Boolean(el.closest('a[href^="tel:"]')) });
        },
        event.type === 'focusin' ? 0 : 250
      );
    };

    document.addEventListener('mouseover', handle);
    document.addEventListener('focusin', handle);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mouseover', handle);
      document.removeEventListener('focusin', handle);
    };
  }, [discreetAudioMode, speak]);

  // Immediately silence and switch read-aloud off (used by panic exit).
  const silenceAudio = useCallback(() => {
    audioOnRef.current = false;
    setDiscreetAudioMode(true);
    stopSpeaking();
  }, [stopSpeaking]);

  // Pick the string for the active language. Oromo falls back to English when missing.
  const tr = useCallback(
    (en, am, om) => {
      if (language === 'am') return am ?? en;
      if (language === 'om') return om ?? en;
      return en;
    },
    [language]
  );

  // Pick a localized block from an object shaped like { en, am, om }.
  const pick = useCallback((obj) => (obj && (obj[language] || obj.en)) || obj, [language]);

  const value = useMemo(
    () => ({
      language,
      setLanguage: changeLanguage,
      toggleLanguage,
      discreetAudioMode,
      toggleDiscreetAudio,
      silenceAudio,
      speak,
      stopSpeaking,
      announce,
      t,
      tr,
      pick,
    }),
    [
      language,
      changeLanguage,
      toggleLanguage,
      discreetAudioMode,
      toggleDiscreetAudio,
      silenceAudio,
      speak,
      stopSpeaking,
      announce,
      t,
      tr,
      pick,
    ]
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
