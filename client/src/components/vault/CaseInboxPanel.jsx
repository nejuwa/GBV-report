import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquareLock,
  Search,
  Send,
  ShieldCheck,
  ShieldAlert,
  Lock,
  AlertTriangle,
  Eye,
  EyeOff,
  RefreshCw,
  PhoneCall,
  Clock,
  Sparkles,
  CheckCheck,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVault } from '../../context/VaultContext';
import { api } from '../../services/api';

function formatCaseCode(raw) {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const withoutPrefix = cleaned.startsWith('GSH') ? cleaned.slice(3) : cleaned;
  const part1 = withoutPrefix.slice(0, 4);
  const part2 = withoutPrefix.slice(4, 8);
  if (!cleaned) return '';
  if (cleaned.length <= 3 && 'GSH'.startsWith(cleaned)) return cleaned;
  if (!part2) return `GSH-${part1}`;
  return `GSH-${part1}-${part2}`;
}

function formatSlaRemaining(createdAt) {
  if (!createdAt) return null;
  const target = new Date(createdAt).getTime() + 30 * 60 * 1000;
  const diff = target - Date.now();
  if (diff <= 0) return 'SLA Elapsed';
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

const ROLE_BADGE_STYLES = {
  medical_staff: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  legal_officer: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  police_officer: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  shelter_coordinator: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  psychosocial_counselor: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  super_admin: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
};

const AGENCY_TAGS = [
  { id: '', en: 'All Consented Agencies', am: 'ለሁሉም የተፈቀደላቸው' },
  { id: 'Medical', en: 'Medical', am: 'ህክምና' },
  { id: 'Legal', en: 'EWLA Legal', am: 'የህግ ድጋፍ' },
  { id: 'Shelter', en: 'Shelter', am: 'መጠለያ' },
  { id: 'Police', en: 'Police Desk', am: 'ፖሊስ' },
];

export default function CaseInboxPanel() {
  const { language } = useAccessibility();
  const { unlockedCase, setUnlockedCase } = useVault();
  const isAm = language === 'am';

  const [caseCode, setCaseCode] = useState(unlockedCase?.case_code || '');
  const [pin, setPin] = useState(unlockedCase?.pin || '');
  const [showPin, setShowPin] = useState(false);

  const [caseData, setCaseData] = useState(null);
  const [isDuress, setIsDuress] = useState(false);
  const [referrals, setReferrals] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [targetAgency, setTargetAgency] = useState('');

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [, setTick] = useState(0);

  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!referrals.length) return undefined;
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [referrals.length]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const applyLookupResponse = (res, normalizedCode, cleanPin) => {
    if (res?.duress_mode === true || res?.decoy === true) {
      setIsDuress(true);
      setCaseData({ case_code: normalizedCode, status: 'archived' });
      setReferrals([]);
      setMessages([]);
      return;
    }

    setIsDuress(false);
    const report = res?.report || res;
    setCaseData(report);
    setReferrals(res?.referrals || report?.referrals || []);
    setMessages(res?.messages || report?.messages || []);
    setUnlockedCase({ case_code: normalizedCode, pin: cleanPin, report });
  };

  const handleLookup = async (e, overrideCode, overridePin) => {
    if (e) e.preventDefault();
    setError('');
    const targetCode = (overrideCode ?? caseCode).trim().toUpperCase();
    const targetPin = (overridePin ?? pin).trim();

    if (!/^GSH-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(targetCode) || !/^\d{4}$/.test(targetPin)) {
      setError(
        isAm
          ? 'እባክዎ ትክክለኛ የGSH-XXXX-XXXX ኮድ እና 4-አሃዝ ፒን ያስገቡ።'
          : 'Enter a valid GSH-XXXX-XXXX code and 4-digit PIN.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await api.lookupCase(targetCode, targetPin);
      applyLookupResponse(res, targetCode, targetPin);
    } catch (err) {
      setError(err.message || (isAm ? 'ጉዳዩን ማግኘት አልተቻለም።' : 'Case not found or invalid PIN.'));
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!caseData?.case_code || !pin) return;
    setRefreshing(true);
    try {
      const res = await api.lookupCase(caseData.case_code, pin);
      applyLookupResponse(res, caseData.case_code, pin);
    } catch {
      // Keep current state on transient error
    } finally {
      setRefreshing(false);
    }
  };

  const handleLockAndWipe = () => {
    setCaseData(null);
    setIsDuress(false);
    setReferrals([]);
    setMessages([]);
    setNewMessage('');
    setCaseCode('');
    setPin('');
    setError('');
    setUnlockedCase(null);
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || !caseData?.case_code || isDuress) return;
    setSending(true);
    setError('');
    try {
      const prefix = targetAgency ? `[To: ${targetAgency}] ` : '';
      await api.sendCaseMessage(caseData.case_code, pin, `${prefix}${newMessage.trim()}`);
      setNewMessage('');
      setTargetAgency('');
      await handleRefresh();
    } catch (err) {
      setError(err.message || (isAm ? 'መልእክት መላክ አልተቻለም።' : 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  // 1. Duress / Decoy View
  if (caseData && isDuress) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 text-center space-y-4"
      >
        <div className="mx-auto w-12 h-12 rounded-2xl bg-[var(--bg-soft)] flex items-center justify-center text-[var(--text-secondary)]">
          <MessageSquareLock className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-[var(--text-primary)]">
          {isAm ? 'ምንም አዲስ መልእክት የለም' : 'No Active Updates / Archive Empty'}
        </h3>
        <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
          {isAm
            ? 'በዚህ መዝገብ ውስጥ ምንም ንቁ መልእክቶች ወይም ማሳወቂያዎች የሉም።'
            : 'There are currently no active messages or pending items in this archive.'}
        </p>
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={handleLockAndWipe}
          className="px-5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] text-xs font-semibold text-[var(--text-primary)]"
        >
          {isAm ? 'ዝጋ እና አጽዳ' : 'Close & Clear'}
        </motion.button>
      </motion.div>
    );
  }

  // 2. Pre-Unlock View
  if (!caseData) {
    return (
      <div className="space-y-5">
        {/* Illustrated 3-Step Visual Safety Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1 */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2.5">
            <svg viewBox="0 0 48 48" className="w-10 h-10 text-[var(--accent-primary)]" fill="none">
              <rect x="8" y="10" width="32" height="28" rx="8" stroke="currentColor" strokeWidth="2.5" />
              <path d="M18 24l4 4 8-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {isAm ? '1. ያለ ዱካ መክፈቻ' : '1. Zero-Trace Unlock'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {isAm
                ? 'የGSH-XXXX-XXXX ኮድዎን እና 4-አሃዝ ፒንዎን ያስገቡ። በስልክዎ ላይ ምንም አይቀመጥም።'
                : 'Enter your GSH-XXXX-XXXX code and 4-digit PIN. Nothing is saved on your phone.'}
            </p>
          </div>

          {/* Card 2 */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2.5">
            <svg viewBox="0 0 48 48" className="w-10 h-10 text-[var(--accent-primary)]" fill="none">
              <path d="M10 14h28a4 4 0 014 4v12a4 4 0 01-4 4H20l-8 6v-6h-2a4 4 0 01-4-4V18a4 4 0 014-4z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
              <circle cx="18" cy="24" r="1.5" fill="currentColor" />
              <circle cx="24" cy="24" r="1.5" fill="currentColor" />
              <circle cx="30" cy="24" r="1.5" fill="currentColor" />
            </svg>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {isAm ? '2. ጸጥታዊ የሁለትዮሽ ውይይት' : '2. Silent Two-Way Chat'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {isAm
                ? 'ያለ የስልክ ጥሪ ምዝገባ ወይም ኤስኤምኤስ ከተረጋገጡ ባለሙያዎች ጋር ይነጋገሩ።'
                : 'Message verified One-Stop Center & EWLA responders without call logs or SMS alerts.'}
            </p>
          </div>

          {/* Card 3 */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2.5">
            <svg viewBox="0 0 48 48" className="w-10 h-10 text-[var(--accent-primary)]" fill="none">
              <path d="M24 6l14 6v10c0 9.5-5.9 17.5-14 20-8.1-2.5-14-10.5-14-20V12l14-6z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M19 24h10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {isAm ? '3. የማታለያ ፒን ጥበቃ' : '3. Duress PIN Protection'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {isAm
                ? 'ሁለተኛውን የማታለያ ፒን ማስገባት ዋናውን ጉዳይ በባዶ ማያ ገጽ ይደብቃል።'
                : 'Entering your secondary Duress PIN hides your real case behind a harmless empty screen.'}
            </p>
          </div>
        </div>

        {/* Clean Case Lookup Form */}
        <form
          onSubmit={(e) => handleLookup(e)}
          className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <MessageSquareLock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  {isAm ? 'ሚስጥራዊ የጉዳይ መልእክት ሳጥን' : 'Encrypted Case Inbox'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {isAm
                    ? 'የጉዳይዎን ሁኔታ ለማየት ኮድዎን እና ፒንዎን ያስገቡ።'
                    : 'Unlock your anonymous case in memory only.'}
                </p>
              </div>
            </div>

            {unlockedCase?.case_code && (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => {
                  setCaseCode(unlockedCase.case_code);
                  setPin(unlockedCase.pin || '');
                  if (unlockedCase.pin) {
                    handleLookup(null, unlockedCase.case_code, unlockedCase.pin);
                  }
                }}
                className="px-3.5 py-1.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-semibold flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isAm ? `ክፈት ${unlockedCase.case_code}` : `Quick-Fill ${unlockedCase.case_code}`}
              </motion.button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={caseCode}
              onChange={(e) => setCaseCode(formatCaseCode(e.target.value))}
              placeholder="GSH-XXXX-XXXX"
              maxLength={13}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm font-mono text-[var(--text-primary)]"
            />

            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder={isAm ? '4-አሃዝ ፒን' : '4-Digit PIN'}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 pr-10 text-sm font-mono tracking-widest text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={() => setShowPin((s) => !s)}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-[var(--accent-primary)] text-[#042F32] font-bold text-sm py-2.5 px-4 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Search className="w-4 h-4" />
              {loading ? (isAm ? 'በመፈለግ ላይ...' : 'Unlocking...') : isAm ? 'ጉዳይ ክፈት' : 'Unlock Case'}
            </motion.button>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </div>
    );
  }

  // 3. Unlocked Real-World Survivor Case Workspace
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      {/* Header & Instant Lock Bar */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-base font-mono font-bold text-[var(--accent-primary)]">
              {caseData.case_code}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              {caseData.status || 'SUBMITTED'}
            </span>
            {(caseData.requires_pep_72h || caseData.pep_alert) && (
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-300 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                {isAm ? '72 ሰዓት HIV PEP' : '72h HIV PEP Priority'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {isAm ? 'አድስ' : 'Refresh Updates'}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleLockAndWipe}
              className="px-3.5 py-2 rounded-2xl bg-rose-500/15 text-rose-300 border border-rose-500/30 text-xs font-bold flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              {isAm ? 'ቆልፍ እና አጽዳ' : 'Lock & Wipe Screen'}
            </motion.button>
          </div>
        </div>

        {caseData.is_phone_monitored && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              {isAm
                ? 'የስልክ ክትትል መቆለፊያ ገባሪ ነው — ባለሙያዎች በዚህ መተግበሪያ ብቻ ይጽፉልዎታል (ጥሪ ወይም ኤስኤምኤስ የለም)።'
                : 'Monitored-Phone Safety Lock: Responders will only message you here — never via phone call or SMS.'}
            </span>
          </div>
        )}
      </div>

      {/* 30-Minute SLA Active Referrals Strip */}
      {referrals.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {referrals.map((ref, idx) => (
            <div
              key={ref.id || idx}
              className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  {ref.organization_name || ref.organizations?.name || 'Verified Support Center'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  {ref.status || 'Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  30m SLA: {formatSlaRemaining(ref.created_at) || 'Active'}
                </span>
                {(ref.contact_phone || ref.organizations?.contact_phone) && (
                  <a
                    href={`tel:${ref.contact_phone || ref.organizations?.contact_phone}`}
                    className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-semibold hover:underline"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    {ref.contact_phone || ref.organizations?.contact_phone}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Silent Two-Way Encrypted Message Thread */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
        <div className="max-h-80 overflow-y-auto space-y-3 pr-1">
          <AnimatePresence initial={false}>
            {messages.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] text-center py-8">
                {isAm
                  ? 'እስካሁን ምንም መልእክት የለም። ከታች ሚስጥራዊ መልእክት ይጻፉ።'
                  : 'No messages yet. Send a silent encrypted message below.'}
              </p>
            ) : (
              messages.map((msg, idx) => {
                const isSurvivor = msg.sender_type === 'survivor';
                return (
                  <motion.div
                    key={msg.id || idx}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex flex-col ${isSurvivor ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                        isSurvivor
                          ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'bg-[var(--bg-soft)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        {isSurvivor ? (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                            {isAm ? 'እርስዎ (ተጎጂ)' : 'You (Survivor)'}
                          </span>
                        ) : (
                          <>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                ROLE_BADGE_STYLES[msg.sender_role] ||
                                'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--border-subtle)]'
                              }`}
                            >
                              {msg.sender_role_label || 'Verified Responder'}
                            </span>
                            {msg.organization_name && (
                              <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                                • {msg.organization_name}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap">{msg.message_body || msg.message_text}</p>
                      <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-[var(--text-secondary)]">
                        <CheckCheck className="w-3 h-3 text-[var(--accent-primary)]" />
                        <span>
                          {msg.created_at
                            ? new Date(msg.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Encrypted'}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
          <div ref={chatEndRef} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {AGENCY_TAGS.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => setTargetAgency(tag.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                targetAgency === tag.id
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                  : 'bg-[var(--bg-soft)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {isAm ? tag.am : tag.en}
            </button>
          ))}
        </div>

        <form onSubmit={handleSendMessage} className="flex items-end gap-2">
          <textarea
            rows={2}
            maxLength={2000}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={
              isAm
                ? 'ሚስጥራዊ መልእክት ይጻፉ... (Enter ለመላክ)'
                : 'Write a silent message... (Enter to send, Shift+Enter for new line)'
            }
            className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-xs text-[var(--text-primary)] resize-none"
          />
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="submit"
            disabled={sending || !newMessage.trim()}
            className="p-3 rounded-2xl bg-[var(--accent-primary)] text-[#042F32] disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </form>
      </div>
    </motion.div>
  );
}
