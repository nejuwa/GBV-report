// Prepares text for read-aloud in the selected language.
// Numbers, percentages, units (72h, 30m, 5.8M, km) and ranges are written out as
// words in Amharic or Afaan Oromoo, so they are heard in the chosen language even
// when the device has no voice for it. English numbers are left to the voice.

const AM_UNITS = ['ዜሮ', 'አንድ', 'ሁለት', 'ሶስት', 'አራት', 'አምስት', 'ስድስት', 'ሰባት', 'ስምንት', 'ዘጠኝ'];
const AM_TENS = ['', 'አስራ', 'ሃያ', 'ሰላሳ', 'አርባ', 'ሃምሳ', 'ስልሳ', 'ሰባ', 'ሰማንያ', 'ዘጠና'];

const OM_UNITS = ['zeeroo', 'tokko', 'lama', 'sadii', 'afur', 'shan', 'jaha', 'torba', 'saddeet', 'sagal'];
const OM_TENS = ['', 'kudhan', 'digdama', 'soddoma', 'afurtama', 'shantama', 'jaatama', 'torbaatama', 'saddeettama', 'sagaltama'];
// Form used when a unit follows: 11 = kudha tokko, 21 = digdamii tokko
const OM_TENS_JOIN = ['', 'kudha', 'digdamii', 'soddomii', 'afurtamii', 'shantamii', 'jaatamii', 'torbaatamii', 'saddeettamii', 'sagaltamii'];

function amBelow100(n) {
  if (n < 10) return AM_UNITS[n];
  if (n === 10) return 'አስር';
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u ? `${AM_TENS[t]} ${AM_UNITS[u]}` : AM_TENS[t];
}

function amBelow1000(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts = [];
  if (h) parts.push(h === 1 ? 'መቶ' : `${AM_UNITS[h]} መቶ`);
  if (r) parts.push(amBelow100(r));
  return parts.join(' ');
}

function amCardinal(n) {
  if (n === 0) return AM_UNITS[0];
  const m = Math.floor(n / 1e6);
  const k = Math.floor((n % 1e6) / 1000);
  const r = n % 1000;
  const parts = [];
  if (m) parts.push(`${amBelow1000(m)} ሚሊዮን`);
  if (k) parts.push(`${amBelow1000(k)} ሺህ`);
  if (r) parts.push(amBelow1000(r));
  return parts.join(' ');
}

function omBelow100(n) {
  if (n < 10) return OM_UNITS[n];
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u ? `${OM_TENS_JOIN[t]} ${OM_UNITS[u]}` : OM_TENS[t];
}

function omBelow1000(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts = [];
  if (h) parts.push(h === 1 ? 'dhibba tokko' : `dhibba ${OM_UNITS[h]}`);
  if (r) parts.push(omBelow100(r));
  return parts.join(' fi ');
}

function omCardinal(n) {
  if (n === 0) return OM_UNITS[0];
  const m = Math.floor(n / 1e6);
  const k = Math.floor((n % 1e6) / 1000);
  const r = n % 1000;
  const parts = [];
  if (m) parts.push(`miliyoona ${omBelow1000(m)}`);
  if (k) parts.push(`kuma ${omBelow1000(k)}`);
  if (r) parts.push(omBelow1000(r));
  return parts.join(' fi ');
}

const WORDS = {
  en: {
    point: 'point',
    percent: (n) => `${n} percent`,
    hours: (n) => `${n} hours`,
    minutes: (n) => `${n} minutes`,
    meters: (n) => `${n} meters`,
    km: (n) => `${n} kilometers`,
    million: (n) => `${n} million`,
    range: 'to',
    allDay: '24 hours a day, 7 days a week',
  },
  am: {
    point: 'ነጥብ',
    percent: (n) => `${n} በመቶ`,
    hours: (n) => `${n} ሰዓት`,
    minutes: (n) => `${n} ደቂቃ`,
    meters: (n) => `${n} ሜትር`,
    km: (n) => `${n} ኪሎ ሜትር`,
    million: (n) => `${n} ሚሊዮን`,
    range: 'እስከ',
    allDay: 'ሃያ አራት ሰዓት፣ ሰባት ቀን',
  },
  om: {
    point: 'tuqaa',
    percent: (n) => `dhibbeentaa ${n}`,
    hours: (n) => `sa'aatii ${n}`,
    minutes: (n) => `daqiiqaa ${n}`,
    meters: (n) => `meetira ${n}`,
    km: (n) => `kiilomeetira ${n}`,
    million: (n) => `miliyoona ${n}`,
    range: 'hanga',
    allDay: "sa'aatii digdamii afur, guyyaa torba",
  },
};

const UNIT_WORDS = { am: AM_UNITS, om: OM_UNITS };
const CARDINAL = { am: amCardinal, om: omCardinal };

// "48.5" -> words. English is returned unchanged (the voice reads it).
function numberWords(raw, lang) {
  const clean = String(raw).replace(/,/g, '');
  if (lang === 'en' || !CARDINAL[lang]) return clean;
  const [intPart, decPart] = clean.split('.');
  const n = Number(intPart);
  if (!Number.isFinite(n) || n > 999999999) return digitWords(clean, lang);
  let out = CARDINAL[lang](n);
  if (decPart) {
    out += ` ${WORDS[lang].point} ${digitWords(decPart, lang)}`;
  }
  return out;
}

// "991" -> "nine nine one", in the chosen language (used for phone numbers).
function digitWords(digits, lang) {
  const units = UNIT_WORDS[lang];
  return String(digits)
    .replace(/\D/g, '')
    .split('')
    .map((d) => (units ? units[Number(d)] : d))
    .join(' ');
}

const NUM = '(\\d[\\d,]*(?:\\.\\d+)?)';

// ---------------------------------------------------------------------------
// Ge'ez (Ethiopic) -> Latin transliteration.
// Used when the device has no Amharic voice: a fallback voice cannot pronounce
// Ge'ez letters and stays silent, but it can read a Latin spelling.
// The Ethiopic block is laid out in rows of 8: one consonant, 7 vowel orders + wa.
// ---------------------------------------------------------------------------
const ETHIOPIC_ROWS = [
  'h', 'l', 'h', 'm', 's', 'r', 's', 'sh', 'k', 'kw', 'k', 'kw', 'b', 'v', 't', 'ch',
  'h', 'hw', 'n', 'ny', '', 'k', 'kw', 'h', 'hw', 'w', '', 'z', 'zh', 'y', 'd', 'd',
  'j', 'g', 'gw', 'g', 't', 'ch', 'p', 'ts', 'ts', 'f', 'p',
];
const LABIALIZED_ROWS = new Set([9, 11, 17, 22, 24, 34]);
const GLOTTAL_ROWS = new Set([20, 26]);
// 6th order is a short/silent vowel: \u0001 marks it, resolved below.
const VOWELS = ['e', 'u', 'i', 'a', 'e', '\u0001', 'o', 'wa'];
const GLOTTAL_VOWELS = ['a', 'u', 'i', 'a', 'e', 'i', 'o', 'wa'];
const LABIAL_VOWELS = ['e', '', 'i', 'a', 'e', '\u0001', '', ''];
const ETHIOPIC_PUNCT = {
  '፡': ' ', // ፡ word space
  '።': '.', // ።
  '፣': ',', // ፣
  '፤': ';', // ፤
  '፥': ',', // ፥
  '፦': ':', // ፦
  '፧': '?', // ፧
  '፨': '.', // ፨
};

export function hasEthiopic(text) {
  return /[ሀ-፿]/.test(text);
}

export function transliterateEthiopic(text) {
  let out = '';
  for (const ch of String(text)) {
    const code = ch.codePointAt(0);
    if (ETHIOPIC_PUNCT[ch] !== undefined) {
      out += ETHIOPIC_PUNCT[ch];
      continue;
    }
    if (code < 0x1200 || code > 0x135f) {
      out += ch;
      continue;
    }
    const row = Math.floor((code - 0x1200) / 8);
    const order = (code - 0x1200) % 8;
    const consonant = ETHIOPIC_ROWS[row] ?? '';
    let vowels = VOWELS;
    if (GLOTTAL_ROWS.has(row)) vowels = GLOTTAL_VOWELS;
    else if (LABIALIZED_ROWS.has(row)) vowels = LABIAL_VOWELS;
    out += consonant + vowels[order];
  }
  // Short vowel: silent at the end of a word, a light "i" inside a word.
  return out.replace(/\u0001(?=[^a-zA-Z]|$)/g, '').replace(/\u0001/g, 'i');
}

/**
 * @param {string} text
 * @param {'en'|'am'|'om'} lang
 * @param {{ phone?: boolean }} [options] phone: read digit groups one digit at a time
 */
export function prepareSpeechText(text, lang = 'en', options = {}) {
  if (!text) return '';
  const w = WORDS[lang] || WORDS.en;
  const num = (raw) => numberWords(raw, lang);
  let s = String(text);

  s = s.replace(/\b24\s*\/\s*7\b/g, w.allDay);

  if (options.phone) {
    // Phone numbers: 991 -> "9 9 1", 0911 234 567 -> each digit
    s = s.replace(/\+?\d[\d\s-]{1,}\d|\d/g, (m) => digitWords(m, lang));
  }

  s = s
    .replace(new RegExp(`${NUM}\\s*%`, 'g'), (_, n) => w.percent(num(n)))
    .replace(new RegExp(`±\\s*${NUM}\\s*m\\b`, 'g'), (_, n) => w.meters(num(n)))
    .replace(new RegExp(`${NUM}\\s*km\\b`, 'g'), (_, n) => w.km(num(n)))
    .replace(new RegExp(`${NUM}\\s*M\\b`, 'g'), (_, n) => w.million(num(n)))
    .replace(new RegExp(`${NUM}\\s*h\\b`, 'g'), (_, n) => w.hours(num(n)))
    .replace(new RegExp(`${NUM}\\s*m\\b`, 'g'), (_, n) => w.minutes(num(n)))
    // Ranges such as 15–49 or 2024–25
    .replace(/(\d)\s*[–—-]\s*(?=\d)/g, `$1 ${w.range} `);

  if (lang !== 'en') {
    s = s.replace(new RegExp(NUM, 'g'), (n) => num(n));
  }

  // Stray symbols that voices tend to read out literally
  return s.replace(/\s*[·•]\s*/g, ', ').replace(/\s*\/\s*/g, ' ');
}
