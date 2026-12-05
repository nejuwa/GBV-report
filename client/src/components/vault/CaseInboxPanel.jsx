import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  MessageSquareLock,
  Search,
  Send,
  ShieldCheck,
  ShieldAlert,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVault } from '../../context/VaultContext';
import { api } from '../../services/api';

export default function CaseInboxPanel() {
  const { lang } = useAccessibility();
  const { unlockedCase, setUnlockedCase } = useVault();
  const isAm = lang === 'am';

  const [caseCode, setCaseCode] = useState(unlockedCase?.case_code || '');
  const [pin, setPin] = useState(unlockedCase?.pin || '');
  const [caseData, setCaseData] = useState(unlockedCase?.report || null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadMessages = async (code, codePin) => {
    try {
      const res = await api.getCaseMessages(code, codePin);
      setMessages(res.messages || []);
    } catch {
      // Decoy or empty inbox
    }
  };

  useEffect(() => {
    if (unlockedCase?.case_code && unlockedCase?.pin) {
      loadMessages(unlockedCase.case_code, unlockedCase.pin);
    }
  }, [unlockedCase?.case_code, unlockedCase?.pin]);

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    if (!caseCode.trim() || !/^\d{4}$/.test(pin)) {
      setError(isAm ? 'እባክዎ ትክክለኛ የጉዳይ ኮድ እና 4-አሃዝ ፒን ያስገቡ።' : 'Enter a valid Case Code and 4-digit PIN.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.lookupCase(caseCode.trim().toUpperCase(), pin);
      const report = res.report || res;
      setCaseData(report);
      setUnlockedCase({ case_code: caseCode.trim().toUpperCase(), pin, report });
      await loadMessages(caseCode.trim().toUpperCase(), pin);
    } catch (err) {
      setError(err.message || (isAm ? 'ጉዳዩን ማግኘት አልተቻለም።' : 'Case not found or invalid PIN.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !caseData) return;
    setSending(true);
    try {
      const code = unlockedCase?.case_code || caseCode.trim().toUpperCase();
      const codePin = unlockedCase?.pin || pin;
      await api.sendCaseMessage(code, codePin, newMessage.trim());
      setNewMessage('');
      await loadMessages(code, codePin);
    } catch (err) {
      setError(err.message || (isAm ? 'መልእክት መላክ አልተቻለም።' : 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Lookup Card */}
      <form
        onSubmit={handleLookup}
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4"
      >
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
                ? 'የጉዳይዎን ሁኔታ ለማየት እና ከባለሙያ ጋር በሚስጥር ለመነጋገር ኮድዎን ያስገቡ።'
                : 'Enter your Case Code and 4-digit PIN to check status or message a responder.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={caseCode}
            onChange={(e) => setCaseCode(e.target.value.toUpperCase())}
            placeholder="GSH-XXXX-XXXX"
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm font-mono text-[var(--text-primary)]"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder={isAm ? '4-አሃዝ ፒን' : '4-Digit PIN'}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm font-mono tracking-widest text-[var(--text-primary)]"
          />
          <motion.button
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="rounded-2xl bg-[var(--accent-primary)] text-[#042F32] font-bold text-sm py-2.5 px-4 flex items-center justify-center gap-2"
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

      {/* Unlocked Case Details & Messages */}
      {caseData && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
        >
          {/* Status Card */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-[var(--accent-primary)]">
                {caseData.case_code || unlockedCase?.case_code}
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                {caseData.status || 'OPEN'}
              </span>
            </div>

            <div className="space-y-2 text-xs text-[var(--text-secondary)]">
              <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
                <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>{caseData.violence_type || 'Confidential Case'}</span>
              </div>
              {caseData.is_phone_monitored && (
                <div className="flex items-center gap-2 text-amber-300">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    {isAm ? 'የስልክ ክትትል መቆለፊያ ገባሪ ነው (ውጫዊ ጥሪ የለም)' : 'Monitored-Phone Lock Active (Silent in-app only)'}
                  </span>
                </div>
              )}
              {caseData.pep_alert && (
                <div className="flex items-center gap-2 text-rose-300">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{isAm ? 'የ72 ሰዓት ፒኢፒ ማስጠንቀቂያ' : '72-Hour HIV PEP Priority'}</span>
                </div>
              )}
            </div>
          </div>

          {/* Silent In-App Messaging Card */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {messages.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] text-center py-6">
                  {isAm ? 'እስካሁን ምንም መልእክት የለም። ከታች መልእክት ይጻፉ።' : 'No messages yet. Send a silent message below.'}
                </p>
              ) : (
                messages.map((msg, idx) => (
                  <div
                    key={msg.id || idx}
                    className={`p-3 rounded-2xl text-xs ${
                      msg.sender_type === 'survivor'
                        ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] ml-6'
                        : 'bg-[var(--bg-soft)] text-[var(--text-primary)] mr-6'
                    }`}
                  >
                    <p>{msg.message_text}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={isAm ? 'ሚስጥራዊ መልእክት ይጻፉ...' : 'Write a silent message...'}
                className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 py-2 text-xs text-[var(--text-primary)]"
              />
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="submit"
                disabled={sending || !newMessage.trim()}
                className="p-2.5 rounded-2xl bg-[var(--accent-primary)] text-[#042F32] disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </motion.button>
            </form>
          </div>
        </motion.div>
      )}
    </div>
  );
}
