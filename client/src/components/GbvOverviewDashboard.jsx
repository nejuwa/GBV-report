import React, { useState } from 'react';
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
  const isAm = language === 'am';

  const pathways = [
    {
      id: 'report',
      icon: FilePlus2,
      urgent: false,
      title: isAm ? 'ስም-አልባ ሪፖርት' : 'Anonymous Report',
      desc: isAm
        ? 'ያለ ስም ወይም መለያ ክስተቶችን በምስጢር ያስገቡ እና የክትትል ኮድ ያግኙ።'
        : 'Submit a private, encrypted incident report with zero personal login and receive a secure case PIN.',
      cta: isAm ? 'ሪፖርት ጀምር' : 'Start Report',
    },
    {
      id: 'sos',
      icon: AlertTriangle,
      urgent: true,
      title: isAm ? 'አስቸኳይ SOS እና ቢኮን' : 'Quick SOS & Beacon',
      desc: isAm
        ? 'አስቸኳይ የአደጋ ጊዜ መገኛዎን ያጋሩ ወይም በአንድ ንክኪ የድጋፍ መስመሮችን ይደውሉ።'
        : 'Share a temporary live location beacon with a trusted contact or access 1-tap emergency dial.',
      cta: isAm ? 'SOS ክፈት' : 'Open Quick SOS',
    },
    {
      id: 'support',
      icon: MapPin,
      urgent: false,
      title: isAm ? 'የድጋፍ ማዕከላት ፈልግ' : 'Find Support Centers',
      desc: isAm
        ? 'በአቅራቢያዎ የሚገኙ ነፃ የአንድ-ማዕከላትን፣ መጠለያዎችን እና የሕግ ድጋፍ ተቋማትን ያግኙ።'
        : 'Locate verified Ethiopian One-Stop Centers, safe shelters, clinics, and free counseling nearby.',
      cta: isAm ? 'ማዕከላትን ይመልከቱ' : 'Browse Directory',
    },
    {
      id: 'legal',
      icon: Scale,
      urgent: false,
      title: isAm ? 'የሕግ መብቶች መመሪያ' : 'Legal Rights Guide',
      desc: isAm
        ? 'ስለ ኢትዮጵያ የሕግ ጥበቃዎች፣ የፍርድ ቤት ትዕዛዝ እና ነፃ የEWLA ድጋፍ ይወቁ።'
        : 'Understand Ethiopian criminal & family protections, restraining steps, and free EWLA legal aid.',
      cta: isAm ? 'መብቶችን ያንብቡ' : 'View Rights',
    },
  ];

  const comparisonRows = [
    {
      label: isAm ? 'የሴት ልጅ ግርዛት (2016 vs 2024–25)' : 'FGM/C Prevalence (2016 vs. 2024–25)',
      value: isAm ? 'ከ65% ወደ 48.5% ቀንሷል' : 'Declined from 65% to 48.5% (EDHS)',
      urgent: false,
    },
    {
      label: isAm ? 'የሴቶች የግል ስልክ ባለቤትነት' : 'Women Personal Mobile Ownership',
      value: '44.4% – 53.8% (EDHS / UN Women)',
      urgent: false,
    },
    {
      label: isAm ? 'የሴቶች የበይነመረብ ተጠቃሚነት' : 'Women Internet Usage',
      value: '15% – 21.8% (Shared-Phone Risk)',
      urgent: false,
    },
    {
      label: isAm ? 'የቅብብሎሽ SLA ገደብ' : 'Referral Escalation SLA',
      value: isAm ? '30 ደቂቃ' : '30 minutes',
      urgent: true,
    },
    {
      label: isAm ? 'የHIV PEP መድኃኒት ጊዜ' : 'HIV PEP Medical Window',
      value: isAm ? '72 ሰዓታት (ነፃ)' : '72 hours (Free at OSCs)',
      urgent: true,
    },
    {
      label: isAm ? 'ድንገተኛ እርግዝና መከላከያ' : 'Emergency Contraception Window',
      value: isAm ? '120 ሰዓታት' : '120 hours',
      urgent: true,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Calm Sanctuary Hero Banner with Ambient Background */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-elevated)',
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
                  {isAm
                    ? 'ደህንነቱ የተጠበቀ · ሚስጥራዊ · ያለ መለያ'
                    : 'Safe · Encrypted · Zero-Login Required'}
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
                <span>{isAm ? 'በESC ወዲያውኑ ይውጡ' : 'Press ESC anytime to exit'}</span>
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-[34px] lg:leading-[1.18]">
              {isAm
                ? 'እርስዎ ብቻዎን አይደሉም — ጥቃት በፍፁም የእርስዎ ጥፋት አይደለም'
                : 'You Are Not Alone — Violence Is Never Your Fault'}
            </h2>

            <p
              style={{ color: 'var(--text-secondary)' }}
              className="mt-3 max-w-2xl text-sm leading-relaxed sm:text-[15px]"
            >
              {isAm
                ? 'ጋሻ (Gasha) በኢትዮጵያ ውስጥ በፆታ ላይ የተመሰረተ ጥቃት (GBV) ተጎጂዎችን በሚስጥር፣ ያለምንም መለያ (Zero-Login) ከነፃ የሕክምና፣ የስነ-ልቦና፣ የመጠለያ እና የሕግ ድጋፍ ተቋማት ጋር ያገናኛል።'
                : 'Gasha silently connects survivors and bystanders across Ethiopia to free One-Stop Centers, 72-hour HIV PEP medical care, EWLA legal aid, and safe shelters—with zero account required and instant Quick-Exit protection.'}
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
                <span>{isAm ? 'ስም-አልባ ሪፖርት አቅርብ' : 'Submit Anonymous Report'}</span>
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
                <span>{isAm ? 'አስቸኳይ SOS' : 'Quick SOS'}</span>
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
                <span>{isAm ? 'ድጋፍ ፈልግ' : 'Find Support'}</span>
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
                    {isAm ? 'የ72 ሰዓት አስቸኳይ ጊዜ' : '72-Hour Critical Window'}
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
                  {isAm ? 'ነፃ የHIV PEP እና አስቸኳይ ሕክምና' : 'Free HIV PEP & Medical Care'}
                </h3>
                <p
                  style={{ color: 'var(--text-secondary)' }}
                  className="mt-1.5 text-xs leading-relaxed sm:text-[13px]"
                >
                  {isAm
                    ? 'ፆታዊ ጥቃት በደረሰ በ72 ሰዓታት ውስጥ በአንድ-ማዕከላት ነፃ የHIV መከላከያ መድኃኒት ይሰጣል — የፖሊስ ወረቀት አያስፈልግም።'
                    : 'Available free at Ethiopian One-Stop Centers within 72 hours of assault—no police report is required to receive care.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('sos')}
                  style={{ color: 'var(--urgent-text)' }}
                  className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold transition-all hover:underline"
                >
                  <span>{isAm ? 'አስቸኳይ እርዳታ ክፈት' : 'Access Emergency Care'}</span>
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
        aria-label={isAm ? 'ጋሻ እንዴት እንደሚረዳዎት' : 'How Gasha Supports You'}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold tracking-tight sm:text-lg">
              {isAm ? 'ጋሻ እንዴት ይረዳዎታል — ፈጣን አማራጮች' : 'How Gasha Supports You'}
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs sm:text-sm">
              {isAm
                ? 'እያንዳንዱ አገልግሎት ግላዊነትዎን ጠብቆ ቀጣዩን ደህንነቱ የተጠበቀ እርምጃ እንዲወስዱ ይረዳዎታል።'
                : 'Choose the support tool you need right now—each option keeps your identity protected.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pathways.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[var(--accent-border)] hover:shadow-[var(--shadow-hover)] active:translate-y-0"
              >
                <div>
                  <span
                    style={{
                      backgroundColor: item.urgent ? 'var(--urgent-soft)' : 'var(--accent-soft)',
                      color: item.urgent ? 'var(--urgent-text)' : 'var(--accent-text)',
                    }}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h4 className="mt-3.5 text-sm font-bold tracking-tight sm:text-[15px]">
                    {item.title}
                  </h4>
                  <p
                    style={{ color: 'var(--text-secondary)' }}
                    className="mt-1.5 text-xs leading-relaxed"
                  >
                    {item.desc}
                  </p>
                </div>

                <div
                  style={{
                    color: item.urgent ? 'var(--urgent-text)' : 'var(--accent-text)',
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold"
                >
                  <span>{item.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* National Indicators Grid */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.1, ease: 'easeOut' }}
        aria-label={isAm ? 'የኢትዮጵያ ብሔራዊ መረጃዎች' : 'Ethiopia National Indicators'}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold tracking-tight sm:text-lg">
              {isAm ? 'የኢትዮጵያ ብሔራዊ አመልካቾች' : 'National Context & Key Indicators'}
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs sm:text-sm">
              {isAm
                ? 'በኢትዮጵያ የተረጋገጡ የGBV መረጃዎች እና የምላሽ መስፈርቶች — ለግንዛቤ እና ለአፋጣኝ እርምጃ'
                : 'Verified Ethiopian prevalence figures and emergency response standards to guide timely care'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ETHIOPIA_GBV_KPIS.map((kpi) => {
            const copy = isAm ? kpi.am : kpi.en;
            const KpiIcon = KPI_ICONS[kpi.id] || ShieldAlert;
            const isUrgent = kpi.id === 'pep_window';
            return (
              <article
                key={kpi.id}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
                className="group flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:shadow-[var(--shadow-hover)]"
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
                  <p
                    style={{ color: 'var(--text-secondary)' }}
                    className="mt-1 text-xs leading-relaxed"
                  >
                    {copy.detail}
                  </p>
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
              </article>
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
          className="rounded-2xl border p-5 sm:p-6 lg:col-span-7"
        >
          <div className="mb-4">
            <h3 className="text-base font-bold tracking-tight sm:text-lg">
              {isAm
                ? 'የGBV ዓይነቶች እና የኢትዮጵያ የሕግ ጥበቃዎች'
                : 'Forms of GBV & Your Ethiopian Legal Protections'}
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed sm:text-sm">
              {isAm
                ? 'ተገቢውን የሕግ ጥበቃ፣ ምሳሌዎች እና የድጋፍ አማራጭ ለማየት አንዱን ይምረጡ።'
                : 'Tap any category below to read applicable Ethiopian laws, real-world examples, and direct help options.'}
            </p>
          </div>

          <div className="space-y-2.5">
            {GBV_FORMS_AND_LAWS.map((item) => {
              const copy = isAm ? item.am : item.en;
              const isOpen = expandedForm === item.id;
              return (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: isOpen ? 'var(--bg-surface)' : 'var(--bg-soft)',
                    borderColor: isOpen ? 'var(--accent-border)' : 'var(--border-subtle)',
                  }}
                  className="overflow-hidden rounded-xl border transition-all duration-200 hover:border-[var(--accent-border)]"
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
                          <span>{isAm ? 'በደህንነት እርዳታ ያግኙ' : 'Get Help / Report Safely'}</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* National Data & Critical Response Windows */}
        <section
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="overflow-hidden rounded-2xl border lg:col-span-5"
        >
          <div
            style={{ borderColor: 'var(--border-subtle)' }}
            className="border-b px-5 py-4 sm:px-6"
          >
            <h3 className="text-base font-bold tracking-tight sm:text-lg">
              {isAm
                ? 'የኢትዮጵያ ቁልፍ አመልካቾች እና የምላሽ ጊዜያት'
                : 'Key Indicators & Response Windows'}
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed">
              {isAm
                ? 'ብሔራዊ መስፈርቶች እና አፋጣኝ የሕክምና እና የቅብብሎሽ የጊዜ ገደቦች'
                : 'National context and critical medical & referral time windows for immediate action'}
            </p>
          </div>

          <dl className="divide-y divide-[var(--border-subtle)]">
            {comparisonRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col justify-between gap-1.5 px-5 py-3.5 transition-colors hover:bg-[var(--bg-soft)] sm:flex-row sm:items-center sm:gap-4 sm:px-6"
              >
                <dt className="text-xs font-medium leading-snug sm:text-[13px]">
                  {row.label}
                </dt>
                <dd className="shrink-0">
                  <span
                    style={
                      row.urgent
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                            borderColor: 'var(--accent-border)',
                          }
                        : {
                            backgroundColor: 'var(--bg-soft)',
                            color: 'var(--text-secondary)',
                            borderColor: 'var(--border-subtle)',
                          }
                    }
                    className="inline-block rounded-lg border px-2.5 py-1 font-mono-tabular text-xs font-semibold"
                  >
                    {row.value}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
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
                  {isAm
                    ? 'በኢትዮጵያ አንድ-ማዕከላት (One-Stop Centers) የሚሰጡ የተቀናጁ አገልግሎቶች'
                    : 'Inside an Ethiopian One-Stop Center: 4 Pillars Under One Roof'}
                </h3>
                <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs leading-relaxed sm:text-sm">
                  {isAm
                    ? 'ሁሉም የሕክምና፣ የስነ-ልቦና፣ የሕግ እና የጥበቃ አገልግሎቶች በአንድ ደህንነቱ የተጠበቀ ቦታ በነፃ ይሰጣሉ።'
                    : 'Coordinated, confidential, and free survivor care delivered together in a single safe location.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OSC_PILLARS.map((pillar, index) => {
              const copy = isAm ? pillar.am : pillar.en;
              const PillarIcon = PILLAR_ICONS[index] || HeartHandshake;
              return (
                <div
                  key={pillar.step}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  className="group flex flex-col justify-between rounded-2xl border p-4.5 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--accent-border)] hover:shadow-[var(--shadow-hover)]"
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
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
