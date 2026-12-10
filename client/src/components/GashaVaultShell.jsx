import React, { useEffect, useRef, useState } from 'react';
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
  LayoutGrid,
  Check,
  X,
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

function EmergencyDial({ hotlines }) {
  const [open, setOpen] = useState(false);
  const dialRef = useRef(null);
  const radius = 66;
  const startAngle = 20;
  const sweep = 140;

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (event) => {
      if (dialRef.current && !dialRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={dialRef} className="relative flex h-11 w-11 items-center justify-center">
      <AnimatePresence>
        {open &&
          hotlines.map((h, i) => {
            const angle = ((startAngle + (sweep / (hotlines.length - 1)) * i) * Math.PI) / 180;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            return (
              <motion.a
                key={h.phone}
                href={`tel:${h.phone}`}
                aria-label={`${h.label}: ${h.phone}`}
                title={h.label}
                initial={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
                animate={{ opacity: 1, scale: 1, x, y }}
                exit={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18, delay: i * 0.05 }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
                className="absolute flex h-11 w-11 items-center justify-center rounded-full border font-mono-tabular text-[11px] font-bold"
              >
                {h.phone}
              </motion.a>
            );
          })}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Emergency hotlines"
        whileTap={{ scale: 0.88 }}
        animate={open ? { rotate: 45 } : { rotate: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        style={{ boxShadow: '0 4px 14px rgba(225, 29, 72, 0.35)' }}
        className="absolute z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white"
      >
        {open ? <X className="h-5 w-5" /> : <PhoneCall className="h-5 w-5" />}
      </motion.button>
    </div>
  );
}

export default function GashaVaultShell() {
  const { activeTab, setActiveTab, triggerPanicExit, unlockedCase } = useVault();
  const {
    language,
    setLanguage,
    discreetAudioMode,
    toggleDiscreetAudio,
    t,
  } = useAccessibility();
  const { themeMode, setThemeMode } = useTheme();

  const isAm = language === 'am';

  const servicesLabel = isAm ? 'አገልግሎቶች' : language === 'om' ? 'Tajaajiloota' : 'Services';

  const [servicesOpen, setServicesOpen] = useState(false);
  const servicesRef = useRef(null);

  useEffect(() => {
    if (!servicesOpen) return undefined;
    const handleClickOutside = (event) => {
      if (servicesRef.current && !servicesRef.current.contains(event.target)) {
        setServicesOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setServicesOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [servicesOpen]);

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
            {/* Emergency Hotlines — circular fan-out */}
            <EmergencyDial hotlines={hotlines} />

            {/* Services Menu — all modules live here */}
            <div ref={servicesRef} className="relative">
              <button
                type="button"
                onClick={() => setServicesOpen((open) => !open)}
                aria-expanded={servicesOpen}
                aria-haspopup="menu"
                style={{
                  backgroundColor: servicesOpen ? 'var(--accent-primary)' : 'var(--bg-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: servicesOpen ? 'var(--accent-fg)' : 'var(--text-primary)',
                }}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-all duration-150 hover:border-[var(--border-strong)]"
                title={servicesLabel}
                aria-label={servicesLabel}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>

              {servicesOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.12 }}
                  role="menu"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border p-1.5"
                >
                  {TAB_CONFIG.map(({ id, icon: Icon }) => {
                    const isActive = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setActiveTab(id);
                          setServicesOpen(false);
                        }}
                        style={{
                          color: isActive ? 'var(--accent-text)' : 'var(--text-primary)',
                          backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-soft)]"
                      >
                        <Icon
                          className="h-4 w-4 shrink-0"
                          style={{ color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                        />
                        <span className="min-w-0 flex-1 truncate">{t.tabs[id]}</span>
                        {isActive && <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </div>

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
                    className="inline-flex cursor-pointer items-center rounded-full px-2 py-1 font-medium transition"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            {/* EN | አማ | OM Trilingual Pill */}
            <div
              role="group"
              aria-label="Select language"
              style={{
                backgroundColor: 'var(--bg-soft)',
                borderColor: 'var(--border-subtle)',
              }}
              className="flex items-center rounded-full border p-0.5 text-xs font-semibold"
            >
              {[
                { code: 'en', label: 'EN' },
                { code: 'am', label: 'አማ' },
                { code: 'om', label: 'OM' },
              ].map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  style={
                    language === item.code
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-fg)',
                        }
                      : { color: 'var(--text-secondary)' }
                  }
                  className="cursor-pointer rounded-full px-2 py-1 transition-colors duration-150 sm:px-2.5"
                >
                  {item.label}
                </button>
              ))}
            </div>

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
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle-hover)]"
            >
              {discreetAudioMode ? (
                <VolumeX className="h-4 w-4 text-rose-500" />
              ) : (
                <Headphones className="h-4 w-4 text-emerald-500" />
              )}
            </button>

            {/* One-Tap Panic Quick-Exit */}
            <button
              type="button"
              onClick={triggerPanicExit}
              aria-label={t.panicExit}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-rose-500 hover:shadow-md active:translate-y-0 active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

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
          >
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
