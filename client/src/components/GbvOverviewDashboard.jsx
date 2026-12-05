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
      {/* Calm 2-Zone Hero Banner */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        className="relative overflow-hidden rounded-2xl border p-5 sm:p-7 lg:p-8"
      >
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle at top right, var(--accent-soft), transparent 65%)',
          }}
          className="pointer-events-none absolute inset-0 opacity-80"
        />

        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-border)',
                color: 'var(--accent-text)',
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                {isAm
                  ? 'ደህንነቱ የተጠበቀ · ሚስጥራዊ · ያለ መለያ'
                  : 'Safe · Encrypted · Zero-Login Required'}
              </span>
            </div>

            <h2 className="mt-3.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {isAm
                ? 'እርስዎ ብቻዎን አይደሉም — ጥቃት በፍፁም የእርስዎ ጥፋት አይደለም'
                : 'You Are Not Alone — Violence Is Never Your Fault'}
            </h2>

            <p
              style={{ color: 'var(--text-secondary)' }}
              className="mt-2.5 max-w-2xl text-sm leading-relaxed sm:text-[15px]"
            >
              {isAm
                ? 'ጋሻ (Gasha) በኢትዮጵያ ውስጥ በፆታ ላይ የተመሰረተ ጥቃት (GBV) ተጎጂዎችን በሚስጥር፣ ያለምንም መለያ (Zero-Login) ከነፃ የሕክምና፣ የስነ-ልቦና፣ የመጠለያ እና የሕግ ድጋፍ ተቋማት ጋር ያገናኛል።'
                : 'Gasha silently connects survivors and bystanders across Ethiopia to free One-Stop Centers, 72-hour HIV PEP medical care, EWLA legal aid, and safe shelters—with zero account required and instant Quick-Exit protection.'}
            </p>

            {/* Primary Actions */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('report')}
                style={{ backgroundColor: 'var(--accent-primary)' }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] sm:text-sm"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>{isAm ? 'ስም-አልባ ሪፖርት አቅርብ' : 'Submit Anonymous Report'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('sos')}
                style={{
                  backgroundColor: 'var(--urgent-soft)',
                  borderColor: 'var(--urgent-border)',
                  color: 'var(--urgent-text)',
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition hover:opacity-90 active:scale-[0.99] sm:text-sm"
              >
                <AlertTriangle className="h-4 w-4" />
                <span>{isAm ? 'አስቸኳይ SOS' : 'Quick SOS'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('support')}
                style={{
                  backgroundColor: 'var(--bg-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition hover:opacity-90 active:scale-[0.99] sm:text-sm"
              >
                <MapPin className="h-4 w-4" />
                <span>{isAm ? 'ድጋፍ ፈልግ' : 'Find Support'}</span>
              </button>
            </div>
          </div>

          {/* Right Urgent Clinical Reminder Card */}
          <div className="lg:col-span-4">
            <div
              style={{
                backgroundColor: 'var(--urgent-soft)',
                borderColor: 'var(--urgent-border)',
              }}
              className="rounded-xl border p-4 sm:p-5"
            >
              <div className="flex items-center gap-2">
                <span
                  style={{ color: 'var(--urgent-text)' }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                >
                  <Clock className="h-3.5 w-3.5" />
                  {isAm ? 'የ72 ሰዓት አስቸኳይ ጊዜ' : '72-Hour Critical Window'}
                </span>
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
                className="mt-3 inline-flex cursor-pointer items-center gap-1 text-xs font-bold hover:underline"
              >
                <span>{isAm ? 'አስቸኳይ እርዳታ ክፈት' : 'Access Emergency Care'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* National Indicators Grid */}
      <section aria-label={isAm ? 'የኢትዮጵያ ብሔራዊ መረጃዎች' : 'Ethiopia National Indicators'}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold tracking-tight sm:text-lg">
              {isAm ? 'የኢትዮጵያ ብሔራዊ አመልካቾች' : 'National Context & Key Indicators'}
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="text-xs sm:text-sm">
              {isAm
                ? 'በኢትዮጵያ የተረጋገጡ የGBV መረጃዎች እና የምላሽ መስፈርቶች'
                : 'Verified Ethiopian prevalence figures and emergency response standards'}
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
                className="flex flex-col justify-between rounded-2xl border p-5 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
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
                  <div
                    style={{
                      width: `${kpi.progress}%`,
                      backgroundColor: isUrgent ? 'var(--urgent-text)' : 'var(--accent-primary)',
                    }}
                    className="h-full rounded-full transition-all duration-500"
                  />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Split Content: Forms & Legal Rights (Left) + Critical Windows (Right) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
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
            <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs sm:text-sm">
              {isAm
                ? 'ተገቢውን የሕግ ጥበቃ እና የድጋፍ አማራጭ ለማየት አንዱን ይምረጡ'
                : 'Select a category to view legal protections and safe reporting options'}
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
                  className="overflow-hidden rounded-xl border transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedForm(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold"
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
                        transition={{ duration: 0.2 }}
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
                          }}
                          className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
                        >
                          <span>{isAm ? 'በደህንነት እርዳታ ያግኙ' : 'Get Help / Report Safely'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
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
            <p style={{ color: 'var(--text-secondary)' }} className="mt-0.5 text-xs">
              {isAm
                ? 'ብሔራዊ መስፈርቶች እና አስቸኳይ የሕክምና ጊዜያት'
                : 'National standards and time-sensitive medical care windows'}
            </p>
          </div>

          <dl className="divide-y divide-[var(--border-subtle)]">
            {comparisonRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col justify-between gap-1.5 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-4 sm:px-6"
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
      </div>

      {/* One-Stop Center 4 Pillars */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        className="rounded-2xl border p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            >
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold tracking-tight sm:text-lg">
                {isAm
                  ? 'በኢትዮጵያ አንድ-ማዕከላት (One-Stop Centers) የሚሰጡ የተቀናጁ አገልግሎቶች'
                  : 'Inside an Ethiopian One-Stop Center: 4 Pillars Under One Roof'}
              </h3>
              <p style={{ color: 'var(--text-secondary)' }} className="text-xs sm:text-sm">
                {isAm
                  ? 'ሁሉም አገልግሎቶች በአንድ ቦታ እና በነፃ ይሰጣሉ'
                  : 'Coordinated, confidential, and free survivor care in a single safe location'}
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
                  backgroundColor: 'var(--bg-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="flex flex-col justify-between rounded-xl border p-4 transition-colors hover:border-[var(--accent-border)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--accent-text)',
                        borderColor: 'var(--border-subtle)',
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border"
                    >
                      <PillarIcon className="h-4 w-4" />
                    </span>
                    <span
                      style={{ color: 'var(--text-muted)' }}
                      className="font-mono-tabular text-[11px] font-bold tracking-wider"
                    >
                      STEP {pillar.step}
                    </span>
                  </div>
                  <h4 className="mt-3 text-sm font-semibold">{copy.title}</h4>
                  <p
                    style={{ color: 'var(--text-secondary)' }}
                    className="mt-1 text-xs leading-relaxed"
                  >
                    {copy.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
