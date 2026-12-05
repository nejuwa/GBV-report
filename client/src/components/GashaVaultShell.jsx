import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  PhoneCall,
  LogOut,
  Headphones,
  VolumeX,
  BarChart3,
  AlertTriangle,
  MapPin,
  Scale,
  FilePlus2,
  MessageSquareLock,
  Shield,
  Monitor,
  Sun,
  Moon,
  ArrowLeft,
} from 'lucide-react';
import { useVault } from '../context/VaultContext.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import GbvOverviewDashboard from './GbvOverviewDashboard.jsx';
import SupportDirectoryPanel from './vault/SupportDirectoryPanel.jsx';
import QuickSosPanel from './vault/QuickSosPanel.jsx';
import LegalRightsPanel from './vault/LegalRightsPanel.jsx';
import AnonymousReportPanel from './vault/AnonymousReportPanel.jsx';
import CaseInboxPanel from './vault/CaseInboxPanel.jsx';
import SafetyPlanPanel from './vault/SafetyPlanPanel.jsx';

const TAB_CONFIG = [
  { id: 'overview', icon: BarChart3 },
  { id: 'sos', icon: AlertTriangle },
  { id: 'support', icon: MapPin },
  { id: 'legal', icon: Scale },
  { id: 'report', icon: FilePlus2 },
  { id: 'inbox', icon: MessageSquareLock },
  { id: 'safety', icon: Shield },
];

const THEME_OPTIONS = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

export default function GashaVaultShell() {
  const { activeTab, setActiveTab, triggerPanicExit, unlockedCase } = useVault();
  const {
    language,
    toggleLanguage,
    discreetAudioMode,
    toggleDiscreetAudio,
    t,
  } = useAccessibility();
  const { themeMode, setThemeMode } = useTheme();

  const isAm = language === 'am';

  const hotlines = [
    { phone: '991', label: t.hotlines.police },
    { phone: '907', label: t.hotlines.ambulance },
    { phone: '7711', label: t.hotlines.ewla },
    { phone: '952', label: t.hotlines.wegen },
  ];

  const activeTabMeta = TAB_CONFIG.find((tab) => tab.id === activeTab) || TAB_CONFIG[0];
  const ActiveTabIcon = activeTabMeta.icon;

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
      }}
      className="min-h-screen transition-colors duration-200"
    >
      {/* Calm Translucent Sticky Header + Navigation */}
      <header
        style={{
          backgroundColor: 'var(--bg-header)',
          borderColor: 'var(--border-subtle)',
        }}
        className="sticky top-0 z-40 border-b backdrop-blur-md"
      >
        {/* Top Utility Row */}
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 px-3 py-2.5 sm:gap-2 sm:px-6">
          <div className="flex shrink-0 items-center gap-2 sm:min-w-0 sm:shrink sm:gap-2.5">
            <img
              src="/images/gasha-logo.svg"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 shrink-0 drop-shadow-xs sm:h-10 sm:w-10"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold tracking-tight sm:text-base">
                  {t.vaultTitle.startsWith('ጋሻ') ? (
                    <>
                      <span
                        style={{ color: 'var(--accent-hover)' }}
                        className="text-lg font-extrabold leading-none sm:text-xl"
                      >
                        ጋሻ
                      </span>
                      <span className="hidden sm:inline">{t.vaultTitle.slice(2)}</span>
                    </>
                  ) : (
                    t.vaultTitle
                  )}
                </h1>
                <span
                  style={{
                    backgroundColor: 'var(--bg-soft)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                  className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium lg:inline-flex"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  {isAm ? 'ያለ መለያ · ሚስጥራዊ' : 'Zero-Login · Private'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* 3-Mode Theme Switcher (System | Light | Dark) */}
            <div
              role="group"
              aria-label="Theme mode"
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
              }}
              className="inline-flex items-center rounded-full border p-0.5 text-xs"
            >
              {THEME_OPTIONS.map(({ id, label, icon: Icon }) => {
                const isActive = themeMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setThemeMode(id)}
                    aria-pressed={isActive}
                    aria-label={`${label} theme`}
                    title={`${label} theme`}
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-primary)',
                            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08)',
                          }
                        : { color: 'var(--text-muted)' }
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-1 font-medium transition sm:px-2.5"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden lg:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* EN | አማ Bilingual Pill */}
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Toggle English or Amharic"
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
              }}
              className="flex cursor-pointer items-center rounded-full border p-0.5 text-xs font-semibold"
            >
              <span
                style={
                  language === 'en'
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-fg)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
                className="rounded-full px-2 py-1 transition-colors duration-150 sm:px-2.5"
              >
                EN
              </span>
              <span
                style={
                  language === 'am'
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-fg)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
                className="rounded-full px-2 py-1 transition-colors duration-150 sm:px-2.5"
              >
                አማ
              </span>
            </button>

            {/* Discreet Screen-Reader Audio Toggle */}
            <button
              type="button"
              onClick={toggleDiscreetAudio}
              aria-label={discreetAudioMode ? t.headphonesOff : t.headphonesOn}
              title={discreetAudioMode ? t.headphonesOff : t.headphonesOn}
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2 py-1.5 text-xs font-medium transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle-hover)] sm:px-3"
            >
              {discreetAudioMode ? (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-rose-500" />
                  <span className="hidden xl:inline">{t.headphonesOff}</span>
                </>
              ) : (
                <>
                  <Headphones className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="hidden xl:inline">{t.headphonesOn}</span>
                </>
              )}
            </button>

            {/* One-Tap Panic Quick-Exit */}
            <button
              type="button"
              onClick={triggerPanicExit}
              aria-label={t.panicExit}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-rose-500 hover:shadow-md active:translate-y-0 active:scale-[0.98] sm:gap-1.5 sm:px-3.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="sm:hidden">ESC</span>
              <span className="hidden sm:inline">{t.panicExit}</span>
            </button>
          </div>
        </div>

        {/* Clean Scrollable Tab Navigation */}
        <div
          style={{ borderColor: 'var(--border-subtle)' }}
          className="border-t"
        >
          <nav
            aria-label="Vault navigation"
            className="no-scrollbar mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6"
          >
            {TAB_CONFIG.map(({ id, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  style={{
                    color: isActive ? 'var(--accent-fg)' : 'var(--text-secondary)',
                  }}
                  className={`group relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 sm:px-3.5 sm:py-2 ${
                    isActive
                      ? ''
                      : 'hover:bg-[var(--bg-soft)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="vault-active-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                      className="absolute inset-0 rounded-xl shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:scale-110" />
                  <span className="relative z-10">{t.tabs[id]}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 1-Tap 24/7 Emergency Hotline Strip */}
      <div
        style={{
          backgroundColor: 'var(--bg-soft)',
          borderColor: 'var(--border-subtle)',
        }}
        className="border-b"
      >
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider">
            <span
              style={{ color: 'var(--text-secondary)' }}
              className="inline-flex items-center gap-1.5"
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {isAm
                ? 'ነፃ የ24/7 አስቸኳይ የስልክ መስመሮች — ለመደወል ይንኩ'
                : '24/7 Free Confidential Hotlines — Tap to Dial'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {hotlines.map((h) => (
              <a
                key={h.phone}
                href={`tel:${h.phone}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
                className="group flex items-center gap-2.5 rounded-xl border px-2.5 py-2.5 text-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:shadow-md sm:px-3"
              >
                <span
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 group-hover:scale-105 group-hover:bg-[var(--accent-primary)] group-hover:text-[var(--accent-fg)]"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="font-mono-tabular text-xs font-bold sm:text-[13px]">
                    {h.phone}
                  </div>
                  <div
                    style={{ color: 'var(--text-secondary)' }}
                    className="text-[11px] font-medium leading-snug sm:truncate"
                  >
                    {h.label}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>

<<<<<<< HEAD
      {/* Main Content Area with Smooth Section Transitions */}
      <main
        role="main"
        className="mx-auto max-w-6xl px-4 py-6 text-[15px] leading-relaxed sm:px-6 sm:py-8"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
=======
        {/* Clean Navigation Tabs */}
        <nav
          aria-label="Vault navigation"
          className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 py-2"
        >
          {TAB_CONFIG.map(({ id, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                style={{
                  color: isActive ? '#ffffff' : 'var(--text-secondary)',
                }}
                className="relative inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition"
              >
                {isActive && (
                  <motion.span
                    layoutId="vault-active-tab"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    className="absolute inset-0 rounded-xl"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{t.tabs[id]}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main role="main" className="mx-auto max-w-5xl px-4 py-6 text-[15px] leading-relaxed">
        {activeTab === 'overview' ? (
          <GbvOverviewDashboard />
        ) : activeTab === 'sos' ? (
          <QuickSosPanel isPhoneMonitored={unlockedCase?.is_phone_monitored === true} />
        ) : activeTab === 'support' ? (
          <SupportDirectoryPanel />
        ) : activeTab === 'legal' ? (
          <LegalRightsPanel />
        ) : activeTab === 'report' ? (
          <AnonymousReportPanel />
        ) : activeTab === 'inbox' ? (
          <CaseInboxPanel />
        ) : activeTab === 'safety' ? (
          <SafetyPlanPanel />
        ) : (
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
            className="rounded-2xl border p-8 text-center"
>>>>>>> 7ffa54b (Describe your update here)
          >
            {activeTab === 'overview' ? (
              <GbvOverviewDashboard />
            ) : activeTab === 'sos' ? (
              <QuickSosPanel isPhoneMonitored={unlockedCase?.is_phone_monitored === true} />
            ) : activeTab === 'support' ? (
              <SupportDirectoryPanel />
            ) : activeTab === 'legal' ? (
              <LegalRightsPanel />
            ) : (
              <div
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
                className="mx-auto max-w-xl rounded-2xl border p-8 text-center sm:p-10"
              >
                <div
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-border)',
                    color: 'var(--accent-text)',
                  }}
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border"
                >
                  <ActiveTabIcon className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-bold tracking-tight sm:text-xl">
                  {t.tabs[activeTab]}
                </h2>
                <p
                  style={{ color: 'var(--text-secondary)' }}
                  className="mt-2 text-sm leading-relaxed"
                >
                  {isAm
                    ? 'ይህ ክፍል በቀጣዩ ደረጃ (Phase 8) ይሞላል።'
                    : 'Module ready for Phase 8 interactive workflow integration.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  style={{
                    backgroundColor: 'var(--bg-soft)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                  className="mt-6 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:shadow-sm"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {isAm ? 'ወደ አጠቃላይ እይታ ተመለስ' : 'Back to Overview'}
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
