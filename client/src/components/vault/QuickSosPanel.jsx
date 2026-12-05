import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  PhoneCall,
  Share2,
  Trash2,
  Clock,
  Check,
  AlertTriangle,
  ChevronDown,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';

const DURATION_OPTIONS = [30, 60, 120];

const QUICK_DIAL_CITIES = [
  'Addis Ababa',
  'Adama',
  'Gondar',
  'Bahir Dar',
  'Hawassa',
  'Mekelle',
  'Dire Dawa',
  'Jigjiga',
];

function formatCountdown(expiresAtIso) {
  if (!expiresAtIso) return '00:00';
  const diffSec = Math.max(
    0,
    Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000)
  );
  const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function QuickSosPanel({ isPhoneMonitored = false }) {
  const { announce, tr } = useAccessibility();

  // Pre-activation state
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [note, setNote] = useState('');
  const [attachCase, setAttachCase] = useState(false);
  const [caseCode, setCaseCode] = useState('');
  const [casePin, setCasePin] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');

  // Active beacon state
  const [activeBeacon, setActiveBeacon] = useState(null);
  const [countdown, setCountdown] = useState('00:00');
  const [copiedToast, setCopiedToast] = useState(false);
  const [wiping, setWiping] = useState(false);

  // Quick-dial state
  const [selectedCity, setSelectedCity] = useState('Addis Ababa');
  const [hotlines, setHotlines] = useState([]);
  const [localOscs, setLocalOscs] = useState([]);

  useEffect(() => {
    let active = true;
    const query = selectedCity ? `?city=${encodeURIComponent(selectedCity)}` : '';
    api
      .getQuickDial(query)
      .then((data) => {
        if (!active) return;
        setHotlines(data.emergency_hotlines || []);
        setLocalOscs(data.one_stop_centers || []);
      })
      .catch(() => {
        if (!active) return;
        setHotlines([
          { phone: '991', tel_uri: 'tel:991', name: 'Police & Child Desk', is_24_7: true },
          { phone: '907', tel_uri: 'tel:907', name: 'Red Cross Ambulance', is_24_7: true },
          { phone: '7711', tel_uri: 'tel:7711', name: 'EWLA Legal Aid', is_24_7: false },
          { phone: '952', tel_uri: 'tel:952', name: 'Wegen Health & PEP', is_24_7: true },
        ]);
      });
    return () => {
      active = false;
    };
  }, [selectedCity]);

  // Live countdown timer for active beacon
  useEffect(() => {
    if (!activeBeacon?.expires_at) return undefined;
    setCountdown(formatCountdown(activeBeacon.expires_at));
    const timer = setInterval(() => {
      const next = formatCountdown(activeBeacon.expires_at);
      setCountdown(next);
      if (next === '00:00') {
        setActiveBeacon(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeBeacon]);

  const handleActivateBeacon = () => {
    if (!navigator.geolocation) {
      setGpsError(
        tr(
          'GPS is unavailable on this device. Use the city selector below for immediate hotlines.',
          'በዚህ መሣሪያ ላይ GPS አይገኝም። ከታች ከተማ ይምረጡ።',
          'Meeshaa kana irratti GPS hin jiru. Lakkoofsota ariifachiisaaf magaalaa gadii filadhu.'
        )
      );
      return;
    }

    setGpsLoading(true);
    setGpsError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude, accuracy } = pos.coords;
          const payload = {
            latitude,
            longitude,
            accuracy_meters: typeof accuracy === 'number' ? Math.round(accuracy) : null,
            note: note.trim() || null,
            expires_in_minutes: durationMinutes,
          };
          if (attachCase && caseCode.trim() && casePin.trim()) {
            payload.case_code = caseCode.trim().toUpperCase();
            payload.pin = casePin.trim();
          }

          const res = await api.createSosBeacon(payload);
          setActiveBeacon({
            ...res,
            latitude,
            longitude,
            accuracy_meters: payload.accuracy_meters,
            note: payload.note,
          });
          announce(
            tr('Live SOS location beacon activated', 'የአስቸኳይ ጊዜ SOS ቦታ ተፈጥሯል', 'Mallattoon bakka SOS kallattii ka\'eera'),
            'assertive'
          );
        } catch (err) {
          setGpsError(err.message || 'Could not create SOS beacon.');
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        setGpsError(
          tr(
            'Location permission declined. Select your Ethiopian city below to call 991 or a local One-Stop Center.',
            'የGPS ፈቃድ አልተሰጠም። ከታች ከተማዎን በመምረጥ 991 ወይም አንድ-ማዕከል ይደውሉ።',
            'Hayyamni bakkaa hin kennamne. 991 ykn Giddugala Tokkoo naannoo bilbiluuf magaalaa kee gadii filadhu.'
          )
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleShareBeacon = async () => {
    if (!activeBeacon) return;
    // Include the deploy sub-path (e.g. /GBV-report on GitHub Pages).
    const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
    const shareUrl = `${window.location.origin}${basePath}${activeBeacon.share_path}`;
    const shareText = tr(
      'Emergency Location — please open this temporary link:',
      'አስቸኳይ የደህንነት ቦታ መልዕክት — እባክዎ ይህን ሊንክ ይክፈቱ፦',
      'Bakka Ariifachiisaa — maaloo liinkii yeroo kana bani:'
    );

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile && navigator.share) {
      try {
        await navigator.share({
          title: 'Emergency Location',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to clipboard copy
      }
    }

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 3000);
    }
  };

  const handleWipeBeacon = async () => {
    if (!activeBeacon?.beacon_token) return;
    const beaconToWipe = activeBeacon;
    setActiveBeacon(null);
    setWiping(true);
    try {
      await api.revokeSosBeacon(beaconToWipe.beacon_token);
      setNote('');
      announce('Location beacon wiped', 'assertive');
    } catch {
      setActiveBeacon(beaconToWipe);
      setGpsError(
        tr(
          'Could not confirm the location wipe. The link may remain active until it expires; try again when connected.',
          'ማጋራቱን ማጥፋት አልተቻለም። እባክዎ እንደገና ይሞክሩ።',
          'Haquun bakkaa mirkanaa\'uu hin dandeenye. Liinkiin hanga yeroon isaa dhumutti hojii irra ooluu danda\'a; yeroo walqunnamtu irra deebi\'ii yaali.'
        )
      );
      announce('Location beacon wipe could not be confirmed', 'assertive');
    } finally {
      setWiping(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Illustrated 3-Step Visual Safety Guide (Inline SVGs) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-5"
        >
          <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
            <path
              d="M32 6L12 14v16c0 13.5 8.5 25.5 20 28 11.5-2.5 20-14.5 20-28V14L32 6z"
              fill="var(--accent-soft)"
              stroke="var(--accent-primary)"
              strokeWidth="2.5"
            />
            <circle cx="32" cy="28" r="5" fill="var(--accent-primary)" />
          </svg>
          <h3 className="mt-3 text-sm font-bold">
            {tr('1. Private GPS Capture', '1. ሚስጥራዊ የGPS መያዣ', '1. Qabannaa GPS Dhuunfaa')}
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed">
            <span lang="en">Location is captured only when you tap. Never tracked automatically.</span>
            <span lang="am" className="mt-1 block">ቦታዎ የሚያዘው እርስዎ ሲነኩ ብቻ ነው። በራሱ አይከታተልም።</span>
            <span lang="om" className="mt-1 block">Bakki kee kan qabamu yeroo ati tuqxu qofa. Ofumaan hin hordofamu.</span>
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-5"
        >
          <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r="22"
              fill="var(--accent-soft)"
              stroke="var(--accent-primary)"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <path
              d="M24 32h16M34 24l8 8-8 8"
              stroke="var(--accent-primary)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
          <h3 className="mt-3 text-sm font-bold">
            {tr('2. Trusted Bystander Link', '2. ለታመነ ሰው ሊንክ መላክ', '2. Liinkii Nama Amanamaaf')}
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed">
            <span lang="en">Send a temporary link via WhatsApp, Telegram, or SMS, or attach to your case.</span>
            <span lang="am" className="mt-1 block">ጊዜያዊ ሊንክ በWhatsApp፣ Telegram ወይም SMS ይላኩ፣ ወይም ከጉዳይዎ ጋር ያያይዙ።</span>
            <span lang="om" className="mt-1 block">Liinkii yeroo WhatsApp, Telegram ykn SMS dhaan ergi, ykn dhimma kee waliin walitti qabsiisi.</span>
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-5"
        >
          <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
            <circle
              cx="32"
              cy="34"
              r="20"
              fill="var(--accent-soft)"
              stroke="var(--accent-primary)"
              strokeWidth="2.5"
            />
            <path
              d="M32 22v12l8 4"
              stroke="var(--accent-primary)"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <h3 className="mt-3 text-sm font-bold">
            {tr('3. Self-Destructing Wipe', '3. በራሱ የሚጠፋ ጥበቃ', '3. Ofumaan Haqamuu')}
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed">
            <span lang="en">Auto-deletes when time expires, or wipe instantly with one tap.</span>
            <span lang="am" className="mt-1 block">ሰዓቱ ሲያልቅ በራሱ ይጠፋል፣ ወይም በአንድ ንኪ ወዲያውኑ ያጥፉት።</span>
            <span lang="om" className="mt-1 block">Yeroon yommuu dhumu ofumaan haqama, ykn tuqaa tokkoon battaluma haqi.</span>
          </p>
        </div>
      </section>

      {/* Live SOS Beacon Card (Pre-Activation vs Active) */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-3xl border p-6"
      >
        <AnimatePresence mode="wait">
          {!activeBeacon ? (
            <motion.div
              key="pre-active"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold">
                    {tr('Live SOS Location Beacon', 'የቀጥታ SOS ቦታ ማጋሪያ', 'Mallattoo Bakka SOS Kallattii')}
                  </h2>
                  <p style={{ color: 'var(--text-secondary)' }} className="text-sm">
                    {tr(
                      'Create a self-destructing GPS link for a trusted contact or responder.',
                      'ለታመነ ወዳጅ ወይም ምላሽ ሰጪ ጊዜያዊ GPS ሊንክ ይፍጠሩ።',
                      'Nama amanamaa ykn deebii kennaaf liinkii GPS ofumaan haqamu uumi.'
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {DURATION_OPTIONS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDurationMinutes(mins)}
                      style={
                        durationMinutes === mins
                          ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                          : {
                              backgroundColor: 'var(--bg-soft)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }
                      }
                      className="rounded-full border px-3 py-1.5 font-mono-tabular text-xs font-bold"
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                maxLength={280}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  tr(
                    'Optional short status note (e.g., Near Bole Medhanialem, need safe pickup)',
                    'አጭር ማስታወሻ (ለምሳሌ፡ ቦሌ መድኃኔዓለም አካባቢ ነኝ...)',
                    'Yaadannoo gabaabaa (fkn. Boolee Medhaaniyaalem bira jira...)'
                  )
                }
                style={{
                  backgroundColor: 'var(--bg-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none"
              />

              {/* Collapsible Case Attachment */}
              <div>
                <button
                  type="button"
                  onClick={() => setAttachCase((v) => !v)}
                  style={{ color: 'var(--text-secondary)' }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold"
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      attachCase ? 'rotate-180' : ''
                    }`}
                  />
                  <span>
                    {tr(
                      'Also attach to my Gasha Case (GSH-XXXX-XXXX + PIN)',
                      'ከጋሻ ጉዳይ (GSH-XXXX-XXXX + PIN) ጋር አያይዝ',
                      'Dhimma Gaashaa koo (GSH-XXXX-XXXX + PIN) waliinis walitti qabsiisi'
                    )}
                  </span>
                </button>

                {attachCase && (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={caseCode}
                      onChange={(e) => setCaseCode(e.target.value)}
                      placeholder="GSH-XXXX-XXXX"
                      style={{
                        backgroundColor: 'var(--bg-soft)',
                        borderColor: 'var(--border-subtle)',
                      }}
                      className="rounded-xl border px-3 py-2 font-mono-tabular text-sm"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={casePin}
                      onChange={(e) => setCasePin(e.target.value)}
                      placeholder={tr('4-digit PIN', 'ባለ 4 አሃዝ PIN', 'PIN lakkoofsa 4')}
                      style={{
                        backgroundColor: 'var(--bg-soft)',
                        borderColor: 'var(--border-subtle)',
                      }}
                      className="rounded-xl border px-3 py-2 font-mono-tabular text-sm"
                    />
                  </div>
                )}
              </div>

              {gpsError && (
                <p className="rounded-xl bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-500">
                  {gpsError}
                </p>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleActivateBeacon}
                disabled={gpsLoading || wiping}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 px-6 py-4 text-sm font-bold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {gpsLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <AlertTriangle className="h-5 w-5" />
                )}
                <span>
                  {tr('Share Live SOS Location Now', 'የቀጥታ SOS ቦታዬን አሁን አጋራ', 'Bakka SOS Kallattii Amma Qoodi')}
                </span>
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="active-beacon"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-5"
            >
              {/* Concentric Radar Pulse + Countdown */}
              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div className="flex items-center gap-4">
                  <div className="relative flex h-14 w-14 items-center justify-center">
                    {[0, 1, 2].map((pulse) => (
                      <motion.span
                        key={pulse}
                        animate={{ scale: [0.65, 1.9], opacity: [0.45, 0] }}
                        transition={{ duration: 2.4, repeat: Infinity, delay: pulse * 0.75 }}
                        className="absolute inset-0 rounded-full border-2 border-rose-500"
                      />
                    ))}
                    <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-white">
                      <MapPin className="h-4 w-4" />
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-rose-500">
                      {tr('Live SOS Beacon Active', 'የቀጥታ SOS ቦታ በርቷል', 'Mallattoon SOS Kallattii Hojii Irra Jira')}
                    </p>
                    <p className="font-mono-tabular text-2xl font-extrabold">
                      {countdown}
                    </p>
                    {activeBeacon.accuracy_meters && (
                      <p style={{ color: 'var(--text-secondary)' }} className="text-xs">
                        GPS ±{activeBeacon.accuracy_meters}m
                      </p>
                    )}
                    {activeBeacon.note && (
                      <p style={{ backgroundColor: 'var(--bg-soft)' }} className="mt-2 max-w-md rounded-xl p-3 text-sm">
                        {activeBeacon.note}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={handleShareBeacon}
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#ffffff',
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold"
                  >
                    {copiedToast ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>{tr('Link Copied!', 'ሊንኩ ተቀድቷል!', 'Liinkiin Garagalfameera!')}</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4" />
                        <span>
                          {tr('Send to Trusted Contact', 'ለታመነ ሰው ላክ', 'Nama Amanamaaf Ergi')}
                        </span>
                      </>
                    )}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={handleWipeBeacon}
                    disabled={wiping}
                    className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-4 py-3 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>
                      {tr(
                        'Stop Sharing & Wipe Location Now',
                        'ማጋራት አቁም እና አጥፋ',
                        'Qooduu Dhaabi fi Bakka Amma Haqi'
                      )}
                    </span>
                  </motion.button>
                </div>
              </div>

              {gpsError && (
                <p role="alert" className="rounded-xl bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-200">
                  {gpsError}
                </p>
              )}

              {activeBeacon.nearest_one_stop_center && (
                <div
                  style={{
                    backgroundColor: 'var(--bg-soft)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-xs font-bold text-emerald-700">
                      {tr('Nearest One-Stop Center', 'በአቅራቢያ ያለ አንድ-ማዕከል', 'Giddugala Tokkoo Dhihoo')}
                    </p>
                    <p className="text-sm font-bold">
                      {activeBeacon.nearest_one_stop_center.name}
                    </p>
                    <p style={{ color: 'var(--text-secondary)' }} className="text-xs">
                      {activeBeacon.nearest_one_stop_center.city}
                    </p>
                  </div>
                  <a
                    href={`tel:${activeBeacon.nearest_one_stop_center.contact_phone}`}
                    aria-label={`Call nearest One-Stop Center ${activeBeacon.nearest_one_stop_center.name} at ${activeBeacon.nearest_one_stop_center.contact_phone}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <PhoneCall className="h-4 w-4" />
                    {activeBeacon.nearest_one_stop_center.contact_phone}
                  </a>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 1-Tap National & Local Emergency Speed-Dial Cards */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-3xl border p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold">
              {tr('1-Tap Ethiopian Emergency Speed-Dial', 'ፈጣን የአደጋ ጊዜ ጥሪዎች', 'Bilbila Ariifachiisaa Tuqaa Tokkoon')}
            </h3>
            <p
              style={{ color: 'var(--text-secondary)' }}
              className="mt-0.5 flex items-center gap-1.5 text-xs"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
              <span>
                {isPhoneMonitored
                  ? tr(
                      'Monitored phone: consider a safer contact method. Remember to clear recent calls if your phone is checked.',
                      'ስልክዎ እየተከታተለ ሊሆን ይችላል፤ መደወል ደህንነት እንዳለው ያስቡ።',
                      'Bilbilli kee hordofamaa ta\'uu danda\'a: karaa qunnamtii nagaa qabu yaadi. Yoo bilbilli kee sakatta\'ame, seenaa bilbilaa haquu hin dagatin.'
                    )
                  : tr(
                      'Remember to clear recent calls if your phone is checked.',
                      'ስልክዎ የሚፈተሽ ከሆነ ከጥሪ በኋላ የጥሪ ታሪክዎን ማጥፋትዎን አይርሱ።',
                      'Yoo bilbilli kee sakatta\'ame, seenaa bilbilaa haquu hin dagatin.'
                    )}
              </span>
            </p>
          </div>

          <select
            aria-label={tr(
              'Filter One-Stop Centers by Ethiopian city',
              'አንድ-ማዕከላትን በከተማ ይምረጡ',
              'Giddugaloota Tokkoo magaalaadhaan calali'
            )}
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            style={{
              backgroundColor: 'var(--bg-soft)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            className="rounded-xl border px-3 py-2 text-xs font-semibold"
          >
            {QUICK_DIAL_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {hotlines.map((h) => (
            <motion.a
              key={h.phone}
              whileTap={{ scale: 0.98 }}
              href={h.tel_uri || `tel:${h.phone}`}
              aria-label={`${h.screen_reader_announcement_en || `Call ${h.name} at ${h.phone}`}. ${h.screen_reader_announcement_am || ''}`}
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
              }}
              className="flex items-center justify-between rounded-2xl border p-4 transition hover:opacity-90"
            >
              <div className="pr-3">
                <p className="text-sm font-bold">{h.name}</p>
                <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs">
                  {h.is_24_7 ? tr('24/7 Free', '24/7 ነፃ', '24/7 Bilisaa') : tr('Free Service', 'ነፃ አገልግሎት', 'Tajaajila Bilisaa')}
                </p>
              </div>
              <span
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#ffffff',
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2.5 font-mono-tabular text-sm font-bold"
              >
                <PhoneCall className="h-4 w-4" />
                {h.phone}
              </span>
            </motion.a>
          ))}

          {localOscs.map((osc) => (
            <motion.a
              key={osc.id}
              whileTap={{ scale: 0.98 }}
              href={osc.tel_uri || `tel:${osc.phone_primary}`}
              aria-label={`${osc.screen_reader_announcement_en || `Call ${osc.name} in ${osc.city || ''} at ${osc.phone_primary}`}. ${osc.screen_reader_announcement_am || `${osc.city || ''} ውስጥ ${osc.name} ለመደወል ${osc.phone_primary}`}`}
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
              }}
              className="flex items-center justify-between rounded-2xl border p-4 transition hover:opacity-90"
            >
              <div className="pr-3">
                <p className="text-sm font-bold">{osc.name}</p>
                <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs">
                  {osc.city} · {tr('One-Stop Center', 'አንድ-ማዕከል', 'Giddugala Tokkoo')}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 font-mono-tabular text-xs font-bold text-white">
                <PhoneCall className="h-3.5 w-3.5" />
                {osc.phone_primary}
              </span>
            </motion.a>
          ))}
        </div>
      </section>
    </div>
  );
}
