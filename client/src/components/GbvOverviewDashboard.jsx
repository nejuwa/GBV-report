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
  const { tr, pick } = useAccessibility();
  const { setActiveTab } = useVault();
  const [expandedForm, setExpandedForm] = useState('ipv');

  const comparisonRows = [
    {
      label: tr('FGM/C Prevalence (2016 vs. 2024–25)', 'የሴት ልጅ ግርዛት (2016 vs 2024–25)', 'Dhaqna Qabaa (2016 vs 2024–25)'),
      value: tr('Declined from 65% to 48.5% (EDHS)', 'ከ65% ወደ 48.5% ቀንሷል', '65% irraa gara 48.5%tti gadi bu\u2019eera (EDHS)'),
    },
    {
      label: tr('Women Personal Mobile Ownership', 'የሴቶች የግል ስልክ ባለቤትነት', 'Abbummaa Bilbila Dhuunfaa Dubartootaa'),
      value: '44.4% – 53.8% (EDHS / UN Women)',
    },
    {
      label: tr('Women Internet Usage', 'የሴቶች የበይነመረብ ተጠቃሚነት', 'Fayyadama Interneetii Dubartootaa'),
      value: '15% – 21.8% (Shared-Phone Risk)',
    },
    {
      label: tr('Referral Escalation SLA', 'የቅብብሎሽ SLA ገደብ', 'Daangaa SLA Riferaalaa'),
      value: tr('30 minutes', '30 ደቂቃ', 'Daqiiqaa 30'),
    },
    {
      label: tr('HIV PEP Medical Window', 'የHIV PEP መድኃኒት ጊዜ', 'Yeroo Qoricha HIV PEP'),
      value: tr('72 hours (Free at OSCs)', '72 ሰዓታት (ነፃ)', 'Sa\u2019aatii 72 (Bilisaan)'),
    },
    {
      label: tr('Emergency Contraception Window', 'ድንገተኛ እርግዝና መከላከያ', 'Ittisa Ulfaa Ariifachiisaa'),
      value: tr('120 hours', '120 ሰዓታት', 'Sa\u2019aatii 120'),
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
              {tr(
                'You Are Not Alone — Violence Is Never Your Fault',
                'እርስዎ ብቻዎን አይደሉም — ጥቃት በፍፁም የእርስዎ ጥፋት አይደለም',
                'Kophaa Kee Miti — Miidhaan Gonkumaa Dogoggora Kee Miti'
              )}
            </h2>
            <p
              style={{ color: 'var(--text-secondary)' }}
              className="mt-1.5 text-[15px] leading-relaxed"
            >
              {tr(
                'Gasha silently connects survivors and bystanders across Ethiopia to free One-Stop Centers, 72-hour HIV PEP medical care, EWLA legal aid, and safe shelters—with zero account required and instant Quick-Exit protection.',
                'ጋሻ (Gasha) በኢትዮጵያ ውስጥ በፆታ ላይ የተመሰረተ ጥቃት (GBV) ተጎጂዎችን በሚስጥር፣ ያለምንም መለያ (Zero-Login) ከነፃ የሕክምና፣ የስነ-ልቦና፣ የመጠለያ እና የሕግ ድጋፍ ተቋማት ጋር ያገናኛል።',
                'Gaashaan miidhamtoota miidhaa saalaa irratti hundaa\u2019e (GBV) Itoophiyaa keessaa icciitiin, akkaawuntii tokko malee, Giddugaloota Tokkoo bilisaa, yaala HIV PEP sa\u2019aatii 72, gargaarsa seeraa EWLA fi iddoowwan baqannaa nagaa waliin wal qunnamsiisa.'
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Strict 2-Column KPI Stat Grid */}
      <section aria-label={tr('Ethiopia National Indicators', 'የኢትዮጵያ ብሔራዊ መረጃዎች', 'Agarsiistota Biyyaalessaa Itoophiyaa')}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {ETHIOPIA_GBV_KPIS.map((kpi) => {
            const copy = pick(kpi);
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
            {tr(
              'Ethiopia Key Indicators & Critical Response Windows',
              'የኢትዮጵያ ቁልፍ አመልካቾች እና የምላሽ ጊዜያት',
              'Agarsiistota Ijoo Itoophiyaa fi Yeroo Deebii Murteessoo'
            )}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-soft)' }}>
                <th className="px-5 py-3 font-semibold">
                  {tr('Indicator / Window', 'አመልካች / መስፈርት', 'Agarsiisaa / Yeroo')}
                </th>
                <th className="px-5 py-3 font-semibold">
                  {tr('Ethiopian Data / Standard', 'የኢትዮጵያ መረጃ / እሴት', 'Ragaa Itoophiyaa / Sadarkaa')}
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
          {tr(
            'Forms of GBV & Your Ethiopian Legal Protections',
            'የGBV ዓይነቶች እና የኢትዮጵያ የሕግ ጥበቃዎች',
            'Gosoota GBV fi Eegumsa Seeraa Itoophiyaa Kee'
          )}
        </h3>
        <div className="mt-4 space-y-2.5">
          {GBV_FORMS_AND_LAWS.map((item) => {
            const copy = pick(item);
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
                        {tr('Get Help / Report Safely', 'በደህንነት እርዳታ ያግኙ', 'Gargaarsa Argadhu / Nagaan Gabaasi')}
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
            {tr(
              'Inside an Ethiopian One-Stop Center: 4 Pillars Under One Roof',
              'በኢትዮጵያ አንድ-ማዕከላት (One-Stop Centers) የሚሰጡ የተቀናጁ አገልግሎቶች',
              'Giddugala Tokkoo (One-Stop Center) Itoophiyaa Keessatti: Utubaalee 4 Bakka Tokkotti'
            )}
          </h3>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {OSC_PILLARS.map((pillar) => {
            const copy = pick(pillar);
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
                  {tr('STEP', 'ደረጃ', 'TARKAANFII')} {pillar.step}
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
