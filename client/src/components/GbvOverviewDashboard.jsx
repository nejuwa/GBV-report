import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  ChevronDown,
  ArrowRight,
  HeartHandshake,
  FilePlus2,
  AlertTriangle,
  MapPin,
  Clock,
  ShieldAlert,
  TrendingDown,
  Users,
  Scale,
  HeartPulse,
  MessageCircleHeart,
  Shield,
  Lock,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import { useVault } from '../context/VaultContext.jsx';
import {
  ETHIOPIA_GBV_KPIS,
  GBV_FORMS_AND_LAWS,
  OSC_PILLARS,
} from '../data/ethiopiaGbvStats.js';

const KPI_ICONS = {
  partner_violence: ShieldAlert,
  fgm_decline: TrendingDown,
  response_need: Users,
  pep_window: Clock,
};

const PILLAR_ICONS = [HeartPulse, MessageCircleHeart, Scale, Shield];

export default function GbvOverviewDashboard() {
  const { language } = useAccessibility();
  const { setActiveTab } = useVault();
  const [expandedForm, setExpandedForm] = useState('ipv');
  const [ringRadius, setRingRadius] = useState(175);
  const isAm = language === 'am';
  const isOm = language === 'om';
  const loc = (entry) =>
    isAm ? entry.am : isOm && entry.om ? entry.om : entry.en;
  const L = (en, am, om) => (isAm ? am : isOm && om ? om : en);

  useEffect(() => {
    const update = () => {
      if (window.innerWidth < 640) setRingRadius(105);
      else if (window.innerWidth < 1024) setRingRadius(140);
      else setRingRadius(175);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const pathways = [
    {
      id: 'report',
      icon: FilePlus2,
      urgent: false,
      title: L('Anonymous Report', 'ስም-አልባ ሪፖርት', 'Gabaasa hidhaa'),
      desc: L(
        'Submit a private, encrypted incident report with zero personal login and receive a secure case PIN.',
        'ያለ ስም ወይም መለያ ክስተቶችን በምስጢር ያስገቡ እና የክትትል ኮድ ያግኙ።',
        'Gabaasa hidhaa galchi PIN amanaa argadhu.'
      ),
      cta: L('Start Report', 'ሪፖርት ጀምር', 'Gabaasa jalqabi'),
    },
    {
      id: 'sos',
      icon: AlertTriangle,
      urgent: true,
      title: L('Quick SOS & Beacon', 'አስቸኳይ SOS እና ቢኮን', 'SOS ariifachiisaa & Beacon'),
      desc: L(
        'Share a temporary live location beacon with a trusted contact or access 1-tap emergency dial.',
        'አስቸኳይ የአደጋ ጊዜ መገኛዎን ያጋሩ ወይም በአንድ ንክኪ የድጋፍ መስመሮችን ይደውሉ።',
        'Location ariifachiisaa namoota fudhatamaa ykn dial emergencies tap 1'
      ),
      cta: L('Open Quick SOS', 'SOS ክፈት', 'SOS ariifachiisaa banadi'),
    },
    {
      id: 'support',
      icon: MapPin,
      urgent: false,
      title: L('Find Support Centers', 'የድጋፍ ማዕከላት ፈልግ', 'Labsiiwwan deeggarsa barbaadi'),
      desc: L(
        'Locate verified Ethiopian One-Stop Centers, safe shelters, clinics, and free counseling nearby.',
        'በአቅራቢያዎ የሚገኙ ነፃ የአንድ-ማዕከላትን፣ መጠለያዎችን እና የሕግ ድጋፍ ተቋማትን ያግኙ።',
        'Labsiiwwan deeggarsa dhiheessaa nearby hidhaa marsariitii'
      ),
      cta: L('Browse Directory', 'ማዕከላትን ይመልከቱ', 'Directory ilaali'),
    },
    {
      id: 'legal',
      icon: Scale,
      urgent: false,
      title: L('Legal Rights Guide', 'የሕግ መብቶች መመሪያ', 'Malka mirga seeraa'),
      desc: L(
        'Understand Ethiopian criminal & family protections, restraining steps, and free EWLA legal aid.',
        'ስለ ኢትዮጵያ የሕግ ጥበቃዎች፣ የፍርድ ቤት ትዕዛዝ እና ነፃ የEWLA ድጋፍ ይወቁ።',
        'Malka mirga seeraa, protection steps fi deeggarsa EWLA bilisaa hubadhu.'
      ),
      cta: L('View Rights', 'መብቶችን ያንብቡ', 'Mirga ilaali'),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Calm Sanctuary Hero Banner with Ambient Background */}
      <motion.section
        initial={{ opacity: 0, y: 14, rotateX: 10 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-elevated)',
          transformPerspective: 1200,
          transformOrigin: 'top center',
        }}
        className="relative overflow-hidden rounded-3xl border p-5 sm:p-7 lg:p-9"
      >
        {/* High-Quality Calm Silk Wave Background Image + Adaptive Scrim */}
        <img
          src="/images/hero-sanctuary.jpg"
          alt=""
          aria-hidden="true"
          style={{
            opacity: 'var(--hero-img-opacity)',
            filter: 'sepia(0.45) hue-rotate(-18deg) saturate(0.85)',
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300"
        />
        <div
          aria-hidden="true"
          style={{ background: 'var(--hero-scrim)' }}
          className="pointer-events-none absolute inset-0"
        />

        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--accent-text)',
                }}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-sm"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {L(
                    'Safe · Encrypted · Zero-Login Required',
                    'ደህንነቱ የተጠበቀ · ሚስጥራዊ · ያለ መለያ',
                    'Nagaa · Labsii · Login zero hin barbaachisu'
                  )}
                </span>
              </span>

              <span
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
              >
                <Lock className="h-3 w-3" />
                <span>{L('Press ESC anytime to exit', 'በESC ወዲያውኑ ይውጡ', 'ESC yeroo hunda ba’i')}</span>
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-[34px] lg:leading-[1.18]">
              {L(
                'You Are Not Alone — Violence Is Never Your Fault',
                'እርስዎ ብቻዎን አይደሉም — ጥቃት በፍፁም የእርስዎ ጥፋት አይደለም',
                'Ati tokkotti hin jirtu — hidhannoo ati cinaaxxe.'
              )}
            </h2>

            <p
              style={{ color: 'var(--text-secondary)' }}
              className="mt-3 max-w-2xl text-sm leading-relaxed sm:text-[15px]"
            >
              {L(
                'Gasha silently connects survivors and bystanders across Ethiopia to free One-Stop Centers, 72-hour HIV PEP medical care, EWLA legal aid, and safe shelters—with zero account required and instant Quick-Exit protection.',
                'ጋሻ (Gasha) በኢትዮጵያ ውስጥ በፆታ ላይ የተመሰረተ ጥቃት (GBV) ተጎጂዎችን በሚስጥር፣ ያለምንም መለያ (Zero-Login) ከነፃ የሕክምና፣ የስነ-ልቦና፣ የመጠለያ እና የሕግ ድጋፍ ተቋማት ጋር ያገናኛል።',
                'Gasha Itoophiyaa keessatti namoota hidhaataa deeggarsa addaa PIN amanaa argatu.'
              )}
            </p>

            {/* Primary Actions with Smooth Hover Micro-Interactions */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('report')}
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-fg)',
                }}
                className="group inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.99] sm:px-5 sm:py-3 sm:text-sm"
              >
                <FilePlus2 className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                <span>{L('Submit Anonymous Report', 'ስም-አልባ ሪፖርት አቅርብ', 'Gabaasa hidhaa galchi')}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('sos')}
                style={{
                  backgroundColor: 'var(--urgent-soft)',
                  borderColor: 'var(--urgent-border)',
                  color: 'var(--urgent-text)',
                }}
                className="group inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.99] sm:px-4.5 sm:py-3 sm:text-sm"
              >
                <AlertTriangle className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                <span>{L('Quick SOS', 'አስቸኳይ SOS', 'SOS ariifachiisaa')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('support')}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="group inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:shadow-md active:translate-y-0 active:scale-[0.99] sm:px-4.5 sm:py-3 sm:text-sm"
              >
                <MapPin className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                <span>{L('Find Support', 'ድጋፍ ፈልግ', 'Deeggarsa barbaadi')}</span>
              </button>
            </div>
          </div>

          {/* Right Urgent Clinical Reminder Card + Minimal Sanctuary Illustration */}
          <div className="lg:col-span-4">
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--urgent-border)',
                boxShadow: 'var(--shadow-card)',
              }}
              className="group relative overflow-hidden rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-hover)]"
            >
              <div
                aria-hidden="true"
                style={{ backgroundColor: 'var(--urgent-soft)' }}
                className="pointer-events-none absolute inset-0 opacity-65"
              />
              <div className="relative">
                <div className="flex items-start justify-between gap-3">
                  <span
                    style={{ color: 'var(--urgent-text)' }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {L('72-Hour Critical Window', 'የ72 ሰዓት አስቸኳይ ጊዜ', 'Sa’aatii 72 dirqama')}
                  </span>

                  {/* Custom Minimal Sanctuary / Medical Shield Illustration */}
                  <svg
                    width="42"
                    height="42"
                    viewBox="0 0 48 48"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0 opacity-90 transition-transform duration-300 group-hover:scale-105"
                  >
                    <circle
                      cx="24"
                      cy="24"
                      r="22"
                      fill="var(--bg-surface)"
                      stroke="var(--urgent-border)"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M24 11L34 15.5V23.5C34 29.8 29.7 35.4 24 37C18.3 35.4 14 29.8 14 23.5V15.5L24 11Z"
                      fill="var(--urgent-soft)"
                      stroke="var(--urgent-text)"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M24 19V29M19 24H29"
                      stroke="var(--urgent-text)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <h3 className="mt-2 text-base font-bold">
                  {L('Free HIV PEP & Medical Care', 'ነፃ የHIV PEP እና አስቸኳይ ሕክምና', 'Tajaajila HIV PEP bilisaa fi fayyaa')}
                </h3>
                <p
                  style={{ color: 'var(--text-secondary)' }}
                  className="mt-1.5 text-xs leading-relaxed sm:text-[13px]"
                >
                  {L(
                    'Available free at Ethiopian One-Stop Centers within 72 hours of assault—no police report is required to receive care.',
                    'ፆታዊ ጥቃት በደረሰ በ72 ሰዓታት ውስጥ በአንድ-ማዕከላት ነፃ የHIV መከላከያ መድኃኒት ይሰጣል — የፖሊስ ወረቀት አያስፈልግም።',
                    'Sa’aatii 72 keessatti namni hidhaate tajaajila bilisaa argata — ragaa poolisii hin barbaachisu.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('sos')}
                  style={{ color: 'var(--urgent-text)' }}
                  className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold transition-all hover:underline"
                >
                  <span>{L('Access Emergency Care', 'አስቸኳይ እርዳታ ክፈት', 'Tajaajila emergencies argadhu')}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Support Pathways — Clear Feature Guide */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, delay: 0.05, ease: 'easeOut' }}
        aria-label={L('How Gasha Supports You', 'ጋሻ እንዴት እንደሚረዳዎት', 'Gasha ati akkamiin isin gargaaru')}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold tracking-tight sm:text-lg">
              {L('How Gasha Supports You', 'ጋሻ እንዴት ይረዳዎታል — ፈጣን አማራጮች', 'Gasha ati akkamiin isin gargaaru — filatamoota ariifachiisaa')}
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs sm:text-sm">
              {L(
                'Choose the support tool you need right now—each option keeps your identity protected.',
                'እያንዳንዱ አገልግሎት ግላዊነትዎን ጠብቆ ቀጣዩን ደህንነቱ የተጠበቀ እርምጃ እንዲወስዱ ይረዳዎታል።',
                'Filadhu tajaajila barbaachisoo, ofii hidhaa protected.'
              )}
            </p>
          </div>
        </div>

        {/* Circular 3D Orbit of Support Services */}
        <div
          className="relative mx-auto"
          style={{ height: ringRadius * 2 + 190, maxWidth: 620 }}
        >
          <div className="absolute inset-0" style={{ perspective: 1100 }}>
            <motion.div
              className="absolute left-1/2 top-1/2 h-0 w-0"
              animate={{ rotate: 360 }}
              transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
            >
              {pathways.map((item, index) => {
                const Icon = item.icon;
                const angle = index * 90;
                return (
                  <div
                    key={item.id}
                    className="absolute left-0 top-0"
                    style={{ transform: `rotate(${angle}deg) translateY(-${ringRadius}px)` }}
                  >
                    <motion.div
                      className="absolute"
                      style={{ marginLeft: -72, marginTop: -80 }}
                      animate={{ rotate: -360 }}
                      transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
                    >
                      <motion.button
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        whileHover={{ scale: 1.06, y: -3 }}
                        whileTap={{ scale: 0.97 }}
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.35, delay: 0.15 + index * 0.08 }}
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: item.urgent ? 'var(--urgent-border)' : 'var(--border-subtle)',
                          boxShadow: 'var(--shadow-card)',
                        }}
                        className="group flex w-36 cursor-pointer flex-col items-center rounded-2xl border p-4 text-center transition-colors duration-200 hover:border-[var(--accent-border)] hover:shadow-[var(--shadow-hover)] sm:w-40"
                      >
                        <span
                          style={{
                            backgroundColor: item.urgent ? 'var(--urgent-soft)' : 'var(--accent-soft)',
                            color: item.urgent ? 'var(--urgent-text)' : 'var(--accent-text)',
                          }}
                          className="flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-110"
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <h4 className="mt-3 text-xs font-bold tracking-tight sm:text-sm">
                          {item.title}
                        </h4>
                        <span
                          style={{
                            color: item.urgent ? 'var(--urgent-text)' : 'var(--accent-text)',
                          }}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold"
                        >
                          <span>{item.cta}</span>
                          <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </span>
                      </motion.button>
                    </motion.div>
                  </div>
                );
              })}
            </motion.div>
          </div>

          {/* Center Hub */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--accent-border)',
                boxShadow: 'var(--shadow-elevated)',
              }}
              className="flex w-40 flex-col items-center rounded-3xl border px-4 py-5 text-center sm:w-44"
            >
              <span
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                }}
                className="flex h-12 w-12 items-center justify-center rounded-full"
              >
                <ShieldCheck className="h-6 w-6" />
              </span>
              <span className="mt-3 text-sm font-extrabold tracking-tight">ጋሻ</span>
              <span
                style={{ color: 'var(--text-secondary)' }}
                className="mt-1 text-[11px] font-medium leading-snug"
              >
                {L('Pick a service', 'አገልግሎት ይምረጡ', 'Tajaajila filadhu')}
              </span>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* National Indicators Grid */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.1, ease: 'easeOut' }}
        aria-label={L('Ethiopia National Indicators', 'የኢትዮጵያ ብሔራዊ መረጃዎች', 'Malka Itoophiyaa')}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold tracking-tight sm:text-lg">
              {L('National Context & Key Indicators', 'የኢትዮጵያ ብሔራዊ አመልካቾች', 'Malka Itoophiyaa & malka')}
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs sm:text-sm">
              {L(
                'Verified Ethiopian prevalence figures and emergency response standards to guide timely care',
                'በኢትዮጵያ የተረጋገጡ የGBV መረጃዎች እና የምላሽ መስፈርቶች — ለግንዛቤ እና ለአፋጣኝ እርምጃ',
                'Statistics Itoophiyaa verified guard action time'
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ETHIOPIA_GBV_KPIS.map((kpi, index) => {
            const copy = loc(kpi);
            const KpiIcon = KPI_ICONS[kpi.id] || ShieldAlert;
            const isUrgent = kpi.id === 'pep_window';
            const faceStyle = {
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            };
            return (
              <motion.article
                key={kpi.id}
                tabIndex={0}
                aria-label={`${copy.label} — ${kpi.value}`}
                initial={{ opacity: 0, y: 24, rotateY: -35 }}
                animate={{ opacity: 1, y: 0, rotateY: 0 }}
                transition={{ duration: 0.4, delay: 0.12 + index * 0.08, ease: 'easeOut' }}
                style={{ transformPerspective: 900 }}
                className="group relative cursor-pointer rounded-2xl outline-none transition-shadow duration-300 hover:shadow-[var(--shadow-hover)] focus-visible:shadow-[var(--shadow-hover)]"
              >
                <div className="relative transition-transform duration-500 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)] group-focus-within:[transform:rotateY(180deg)]">
                  {/* Front face */}
                  <div
                    style={faceStyle}
                    className="flex flex-col justify-between rounded-2xl border p-5 [backface-visibility:hidden]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          style={{
                            backgroundColor: isUrgent ? 'var(--urgent-soft)' : 'var(--accent-soft)',
                            color: isUrgent ? 'var(--urgent-text)' : 'var(--accent-text)',
                          }}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                        >
                          <KpiIcon className="h-4 w-4" />
                        </span>
                        <span
                          style={{
                            backgroundColor: 'var(--bg-soft)',
                            color: 'var(--text-secondary)',
                          }}
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                        >
                          {kpi.source}
                        </span>
                      </div>

                      <div className="mt-4 font-mono-tabular text-3xl font-extrabold tracking-tight sm:text-[34px]">
                        {kpi.value}
                      </div>
                      <h4 className="mt-1.5 text-sm font-semibold leading-snug">{copy.label}</h4>
                    </div>

                    <div
                      style={{ backgroundColor: 'var(--bg-soft)' }}
                      className="mt-4 h-1.5 w-full overflow-hidden rounded-full"
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${kpi.progress}%` }}
                        transition={{ duration: 0.7, ease: 'easeOut' }}
                        style={{
                          backgroundColor: isUrgent ? 'var(--urgent-text)' : 'var(--accent-primary)',
                        }}
                        className="h-full rounded-full"
                      />
                    </div>
                  </div>

                  {/* Back face */}
                  <div
                    style={faceStyle}
                    className="absolute inset-0 flex flex-col justify-between rounded-2xl border p-5 [backface-visibility:hidden] [transform:rotateY(180deg)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{
                          backgroundColor: isUrgent ? 'var(--urgent-soft)' : 'var(--accent-soft)',
                          color: isUrgent ? 'var(--urgent-text)' : 'var(--accent-text)',
                        }}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      >
                        <KpiIcon className="h-4 w-4" />
                      </span>
                      <span
                        style={{
                          backgroundColor: 'var(--bg-soft)',
                          color: 'var(--text-secondary)',
                        }}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                      >
                        {kpi.source}
                      </span>
                    </div>
                    <p
                      style={{ color: 'var(--text-secondary)' }}
                      className="text-sm font-semibold leading-snug"
                    >
                      {copy.label}
                    </p>
                    <p className="text-xs leading-relaxed">{copy.detail}</p>
                    <div
                      style={{ color: 'var(--accent-text)' }}
                      className="text-[11px] font-semibold"
                    >
                      {L('Hover to flip back', 'ዝርዝሩን ለማየት ይዘርጉ', 'Flip deebi')}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </motion.section>

      {/* Split Content: Forms & Legal Rights (Left) + Critical Windows (Right) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.14, ease: 'easeOut' }}
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
      >
        {/* Interactive Forms of GBV & Ethiopian Legal Rights */}
        <section
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="rounded-2xl border p-5 sm:p-6 lg:col-span-12"
        >
          <div className="mb-4">
            <h3 className="text-base font-bold tracking-tight sm:text-lg">
              {L(
                'Forms of GBV & Your Ethiopian Legal Protections',
                'የGBV ዓይነቶች እና የኢትዮጵያ የሕግ ጥበቃዎች',
                'Hidhaa GBV & mirga seeraa Itoophiyaa'
              )}
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed sm:text-sm">
              {L(
                'Tap any category below to read applicable Ethiopian laws, real-world examples, and direct help options.',
                'ተገቢውን የሕግ ጥበቃ፣ ምሳሌዎች እና የድጋፍ አማራጭ ለማየት አንዱን ይምረጡ።',
                'Seera Itoophiyaa mirga hubadhu.'
              )}
            </p>
          </div>

          <div className="space-y-2.5">
            {GBV_FORMS_AND_LAWS.map((item, index) => {
              const copy = loc(item);
              const isOpen = expandedForm === item.id;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16, rotateX: -30 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05, ease: 'easeOut' }}
                  style={{
                    backgroundColor: isOpen ? 'var(--bg-surface)' : 'var(--bg-soft)',
                    borderColor: isOpen ? 'var(--accent-border)' : 'var(--border-subtle)',
                    transformPerspective: 600,
                    transformOrigin: 'top center',
                  }}
                  className="overflow-hidden rounded-xl border transition-colors duration-200 hover:border-[var(--accent-border)]"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedForm(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold transition-colors hover:opacity-90"
                  >
                    <span>{copy.title}</span>
                    <ChevronDown
                      style={{ color: 'var(--accent-text)' }}
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        style={{ borderColor: 'var(--border-subtle)' }}
                        className="border-t px-4 py-3.5 text-sm"
                      >
                        <div
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold"
                        >
                          <Scale className="h-3.5 w-3.5 shrink-0" />
                          <span>{copy.law}</span>
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed">{copy.summary}</p>
                        <p
                          style={{ color: 'var(--text-secondary)' }}
                          className="mt-1.5 text-xs leading-relaxed"
                        >
                          {copy.examples}
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab(item.targetTab)}
                          style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-fg)',
                          }}
                          className="group mt-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
                        >
                          <span>{L('Get Help / Report Safely', 'በደህንነት እርዳታ ያግኙ', 'Deeggarsa argadhu / gabaasa amanaa')}</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </section>
      </motion.div>

      {/* One-Stop Center 4 Pillars with Subtle Editorial Visual Backdrop */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.18, ease: 'easeOut' }}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        className="relative overflow-hidden rounded-3xl border p-5 sm:p-6 lg:p-7"
      >
        <img
          src="/images/care-pathway-bg.jpg"
          alt=""
          aria-hidden="true"
          style={{
            opacity: 'var(--pathway-img-opacity)',
            filter: 'sepia(0.45) hue-rotate(-18deg) saturate(0.85)',
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          style={{ background: 'var(--pathway-scrim)' }}
          className="pointer-events-none absolute inset-0"
        />

        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--accent-text)',
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              >
                <HeartHandshake className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold tracking-tight sm:text-lg">
                  {L(
                    'Inside an Ethiopian One-Stop Center: 4 Pillars Under One Roof',
                    'በኢትዮጵያ አንድ-ማዕከላት (One-Stop Centers) የሚሰጡ የተቀናጁ አገልግሎቶች',
                    'Keessa dhaabbata labsiiwwan Itoophiyaa tokkootti: tajaajila 4 labsii tokkotti'
                  )}
                </h3>
                <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs leading-relaxed sm:text-sm">
                  {L(
                    'Coordinated, confidential, and free survivor care delivered together in a single safe location.',
                    'ሁሉም የሕክምና፣ የስነ-ልቦና፣ የሕግ እና የጥበቃ አገልግሎቶች በአንድ ደህንነቱ የተጠበቀ ቦታ በነፃ ይሰጣሉ።',
                    'Tajaajila namoota hidhaataa walitti dhufeen bilisaa hidhaa location amanaa tokkotti'
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OSC_PILLARS.map((pillar, index) => {
              const copy = loc(pillar);
              const PillarIcon = PILLAR_ICONS[index] || HeartHandshake;
              return (
                <motion.div
                  key={pillar.step}
                  initial={{
                    opacity: 0,
                    x: index % 2 === 0 ? -40 : 40,
                    rotateY: index % 2 === 0 ? -30 : 30,
                  }}
                  animate={{ opacity: 1, x: 0, rotateY: 0 }}
                  whileHover={{ y: -5, scale: 1.02 }}
                  transition={{ duration: 0.4, delay: 0.2 + index * 0.08, ease: 'easeOut' }}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    boxShadow: 'var(--shadow-card)',
                    transformPerspective: 700,
                    transformOrigin: 'top center',
                  }}
                  className="group flex flex-col justify-between rounded-2xl border p-4.5 transition-colors duration-200 hover:border-[var(--accent-border)] hover:shadow-[var(--shadow-hover)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-text)',
                          borderColor: 'var(--accent-border)',
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105"
                      >
                        <PillarIcon className="h-4 w-4" />
                      </span>
                      <span
                        style={{
                          backgroundColor: 'var(--bg-soft)',
                          color: 'var(--text-muted)',
                        }}
                        className="rounded-full px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold tracking-wider"
                      >
                        STEP {pillar.step}
                      </span>
                    </div>
                    <h4 className="mt-3.5 text-sm font-semibold">{copy.title}</h4>
                    <p
                      style={{ color: 'var(--text-secondary)' }}
                      className="mt-1.5 text-xs leading-relaxed"
                    >
                      {copy.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
