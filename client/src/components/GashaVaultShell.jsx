import React from 'react';
import { motion } from 'framer-motion';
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
} from 'lucide-react';
import { useVault } from '../context/VaultContext.jsx';
import { useAccessibility, LANGUAGES } from '../context/AccessibilityContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import GbvOverviewDashboard from './GbvOverviewDashboard.jsx';
import SupportDirectoryPanel from './vault/SupportDirectoryPanel.jsx';
import QuickSosPanel from './vault/QuickSosPanel.jsx';
import LegalRightsPanel from './vault/LegalRightsPanel.jsx';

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
    setLanguage,
    discreetAudioMode,
    toggleDiscreetAudio,
    t,
    tr,
  } = useAccessibility();
  const { themeMode, setThemeMode } = useTheme();

  const hotlines = [
    { phone: '991', label: t.hotlines.police },
    { phone: '907', label: t.hotlines.ambulance },
    { phone: '7711', label: t.hotlines.ewla },
    { phone: '952', label: t.hotlines.wegen },
  ];

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
      }}
      className="min-h-screen transition-colors duration-200"
    >
      {/* Calm Persistent Safety Header */}
      <header
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="sticky top-0 z-40 border-b"
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span
              style={{ backgroundColor: 'var(--accent-primary)' }}
              className="h-2.5 w-2.5 rounded-full"
            />
            <h1 className="text-base font-bold tracking-tight">
              {t.vaultTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 3-Mode Theme Switcher (System | Light | Dark) */}
            <div
              role="group"
              aria-label={t.theme.group}
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
              }}
              className="inline-flex items-center rounded-full border p-0.5 text-xs"
            >
              {THEME_OPTIONS.map(({ id, icon: Icon }) => {
                const isActive = themeMode === id;
                const label = t.theme[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setThemeMode(id)}
                    aria-pressed={isActive}
                    aria-label={`${label} ${t.theme.suffix}`}
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: '#ffffff',
                          }
                        : { color: 'var(--text-secondary)' }
                    }
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* EN | አማ | OR Language Pill */}
            <div
              role="group"
              aria-label={t.languageGroup}
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
              }}
              className="relative flex items-center rounded-full border p-0.5 text-xs font-semibold"
            >
              {LANGUAGES.map(({ id, short }) => {
                const isActive = language === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setLanguage(id)}
                    aria-pressed={isActive}
                    aria-label={t.languageNames[id]}
                    style={{
                      color: isActive ? '#ffffff' : 'var(--text-secondary)',
                    }}
                    className="relative z-10 rounded-full px-2.5 py-1 transition"
                  >
                    {isActive && (
                      <motion.span
                        layoutId="lang-pill"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                        className="absolute inset-0 -z-10 rounded-full"
                      />
                    )}
                    {short}
                  </button>
                );
              })}
            </div>

            {/* Discreet Screen-Reader Audio Toggle */}
            <button
              type="button"
              onClick={toggleDiscreetAudio}
              aria-pressed={!discreetAudioMode}
              aria-label={discreetAudioMode ? t.headphonesOff : t.headphonesOn}
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium"
            >
              {discreetAudioMode ? (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-rose-500" />
                  <span className="hidden md:inline">{t.headphonesOff}</span>
                </>
              ) : (
                <>
                  <Headphones className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="hidden md:inline">{t.headphonesOn}</span>
                </>
              )}
            </button>

            {/* One-Tap Panic Quick-Exit */}
            <button
              type="button"
              onClick={triggerPanicExit}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t.panicExit}</span>
            </button>
          </div>
        </div>

        {/* 1-Tap Emergency Hotline Bar */}
        <div
          style={{
            backgroundColor: 'var(--bg-soft)',
            borderColor: 'var(--border-subtle)',
          }}
          className="border-t"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-2">
            {hotlines.map((h) => (
              <a
                key={h.phone}
                href={`tel:${h.phone}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition hover:opacity-90"
              >
                <PhoneCall
                  style={{ color: 'var(--accent-primary)' }}
                  className="h-3 w-3"
                />
                <span className="font-mono-tabular">{h.phone}</span>
                <span
                  style={{ color: 'var(--text-secondary)' }}
                  className="hidden sm:inline"
                >
                  · {h.label}
                </span>
              </a>
            ))}
          </div>
        </div>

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
        ) : (
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
            className="rounded-2xl border p-8 text-center"
          >
            <h2 className="text-lg font-bold">{t.tabs[activeTab]}</h2>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-2 text-sm">
              {tr(
                'Module ready for Phase 8 interactive workflow integration.',
                'ይህ ክፍል በቀጣዩ ደረጃ (Phase 8) ይሞላል።',
                'Kutaan kun sadarkaa itti aanu (Phase 8) keessatti guutama.'
              )}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
