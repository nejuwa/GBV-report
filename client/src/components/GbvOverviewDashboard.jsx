import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ChevronDown, ArrowRight, HeartHandshake } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import { useVault } from '../context/VaultContext.jsx';
import {
  ETHIOPIA_GBV_KPIS,
  GBV_FORMS_AND_LAWS,
  OSC_PILLARS,
} from '../data/ethiopiaGbvStats.js';

export default function GbvOverviewDashboard() {
  const { language } = useAccessibility();
  const { setActiveTab } = useVault();
  const [expandedForm, setExpandedForm] = useState('ipv');
  const isAm = language === 'am';

  const comparisonRows = [
    {
      label: isAm ? 'የሴት ልጅ ግርዛት (2016 vs 2024–25)' : 'FGM/C Prevalence (2016 vs. 2024–25)',
      value: isAm ? 'ከ65% ወደ 48.5% ቀንሷል' : 'Declined from 65% to 48.5% (EDHS)',
    },
    {
      label: isAm ? 'የሴቶች የግል ስልክ ባለቤትነት' : 'Women Personal Mobile Ownership',
      value: '44.4% – 53.8% (EDHS / UN Women)',
    },
    {
      label: isAm ? 'የሴቶች የበይነመረብ ተጠቃሚነት' : 'Women Internet Usage',
      value: '15% – 21.8% (Shared-Phone Risk)',
    },
    {
      label: isAm ? 'የቅብብሎሽ SLA ገደብ' : 'Referral Escalation SLA',
      value: isAm ? '30 ደቂቃ' : '30 minutes',
    },
    {
      label: isAm ? 'የHIV PEP መድኃኒት ጊዜ' : 'HIV PEP Medical Window',
      value: isAm ? '72 ሰዓታት (ነፃ)' : '72 hours (Free at OSCs)',
    },
    {
      label: isAm ? 'ድንገተኛ እርግዝና መከላከያ' : 'Emergency Contraception Window',
      value: isAm ? '120 ሰዓታት' : '120 hours',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Calm Hero Banner */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-2xl border p-6"
      >
        <div className="flex items-start gap-3.5">
          <div
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
            }}
            className="rounded-xl p-2.5"
          >
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold">
              {isAm
                ? 'እርስዎ ብቻዎን አይደሉም — ጥቃት በፍፁም የእርስዎ ጥፋት አይደለም'
                : 'You Are Not Alone — Violence Is Never Your Fault'}
            </h2>
            <p
              style={{ color: 'var(--text-secondary)' }}
              className="mt-1.5 text-[15px] leading-relaxed"
            >
              {isAm
                ? 'ጋሻ (Gasha) በኢትዮጵያ ውስጥ በፆታ ላይ የተመሰረተ ጥቃት (GBV) ተጎጂዎችን በሚስጥር፣ ያለምንም መለያ (Zero-Login) ከነፃ የሕክምና፣ የስነ-ልቦና፣ የመጠለያ እና የሕግ ድጋፍ ተቋማት ጋር ያገናኛል።'
                : 'Gasha silently connects survivors and bystanders across Ethiopia to free One-Stop Centers, 72-hour HIV PEP medical care, EWLA legal aid, and safe shelters—with zero account required and instant Quick-Exit protection.'}
            </p>
          </div>
        </div>
      </section>

      {/* Strict 2-Column KPI Stat Grid */}
      <section aria-label={isAm ? 'የኢትዮጵያ ብሔራዊ መረጃዎች' : 'Ethiopia National Indicators'}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {ETHIOPIA_GBV_KPIS.map((kpi) => {
            const copy = isAm ? kpi.am : kpi.en;
            return (
              <div
                key={kpi.id}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="rounded-2xl border p-5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-tabular text-3xl font-extrabold">
                    {kpi.value}
                  </span>
                  <span
                    style={{ color: 'var(--accent-primary)' }}
                    className="text-xs font-medium"
                  >
                    {kpi.source}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-semibold">{copy.label}</h3>
                <p
                  style={{ color: 'var(--text-secondary)' }}
                  className="mt-1 text-sm leading-relaxed"
                >
                  {copy.detail}
                </p>
                <div
                  style={{ backgroundColor: 'var(--bg-soft)' }}
                  className="mt-3 h-1.5 w-full overflow-hidden rounded-full"
                >
                  <div
                    style={{
                      width: `${kpi.progress}%`,
                      backgroundColor: 'var(--accent-primary)',
                    }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean 2-Column National Data & Response Windows Table */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="overflow-hidden rounded-2xl border"
      >
        <div
          style={{ borderColor: 'var(--border-subtle)' }}
          className="border-b px-5 py-4"
        >
          <h3 className="text-base font-bold">
            {isAm
              ? 'የኢትዮጵያ ቁልፍ አመልካቾች እና የምላሽ ጊዜያት'
              : 'Ethiopia Key Indicators & Critical Response Windows'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-soft)' }}>
                <th className="px-5 py-3 font-semibold">
                  {isAm ? 'አመልካች / መስፈርት' : 'Indicator / Window'}
                </th>
                <th className="px-5 py-3 font-semibold">
                  {isAm ? 'የኢትዮጵያ መረጃ / እሴት' : 'Ethiopian Data / Standard'}
                </th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row, idx) => (
                <tr
                  key={row.label}
                  style={{
                    backgroundColor: idx % 2 === 1 ? 'var(--bg-soft)' : 'transparent',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="border-t"
                >
                  <td className="px-5 py-3.5 font-medium">{row.label}</td>
                  <td
                    style={{ color: 'var(--text-secondary)' }}
                    className="px-5 py-3.5 font-mono-tabular"
                  >
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Forms of GBV & Ethiopian Legal Rights */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-2xl border p-5"
      >
        <h3 className="text-base font-bold">
          {isAm
            ? 'የGBV ዓይነቶች እና የኢትዮጵያ የሕግ ጥበቃዎች'
            : 'Forms of GBV & Your Ethiopian Legal Protections'}
        </h3>
        <div className="mt-4 space-y-2.5">
          {GBV_FORMS_AND_LAWS.map((item) => {
            const copy = isAm ? item.am : item.en;
            const isOpen = expandedForm === item.id;
            return (
              <div
                key={item.id}
                style={{
                  backgroundColor: 'var(--bg-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="overflow-hidden rounded-xl border"
              >
                <button
                  type="button"
                  onClick={() => setExpandedForm(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold"
                >
                  <span>{copy.title}</span>
                  <ChevronDown
                    style={{ color: 'var(--accent-primary)' }}
                    className={`h-4 w-4 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{ borderColor: 'var(--border-subtle)' }}
                      className="border-t px-4 py-3 text-sm"
                    >
                      <p
                        style={{ color: 'var(--accent-primary)' }}
                        className="font-semibold"
                      >
                        {copy.law}
                      </p>
                      <p className="mt-1">{copy.summary}</p>
                      <p
                        style={{ color: 'var(--text-secondary)' }}
                        className="mt-1 text-xs"
                      >
                        {copy.examples}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.targetTab)}
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-primary)',
                        }}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        {isAm ? 'በደህንነት እርዳታ ያግኙ' : 'Get Help / Report Safely'}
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

      {/* Strict 2-Column One-Stop Center Pillars */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-2xl border p-5"
      >
        <div className="flex items-center gap-2">
          <HeartHandshake
            style={{ color: 'var(--accent-primary)' }}
            className="h-5 w-5"
          />
          <h3 className="text-base font-bold">
            {isAm
              ? 'በኢትዮጵያ አንድ-ማዕከላት (One-Stop Centers) የሚሰጡ የተቀናጁ አገልግሎቶች'
              : 'Inside an Ethiopian One-Stop Center: 4 Pillars Under One Roof'}
          </h3>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {OSC_PILLARS.map((pillar) => {
            const copy = isAm ? pillar.am : pillar.en;
            return (
              <div
                key={pillar.step}
                style={{
                  backgroundColor: 'var(--bg-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="rounded-xl border p-4"
              >
                <span
                  style={{ color: 'var(--accent-primary)' }}
                  className="font-mono-tabular text-xs font-bold"
                >
                  STEP {pillar.step}
                </span>
                <h4 className="mt-1 text-sm font-semibold">{copy.title}</h4>
                <p
                  style={{ color: 'var(--text-secondary)' }}
                  className="mt-1 text-xs"
                >
                  {copy.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
