import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, RefreshCw, ShieldAlert, Lock, Sparkles } from 'lucide-react';
import { api } from '../../services/api';

const QUICK_REPLIES = {
  medical_staff: [
    'Your 72h PEP window is active—please come directly to Gate 2 triage, no police paper needed.',
    'የ72 ሰዓት HIV PEP መድሃኒት ዝግጁ ነው—ያለ ፖሊስ ወረቀት በቀጥታ ወደ አንድ ማዕከል ይምጡ።',
  ],
  legal_officer: [
    'EWLA protection order filing prepared—confirm a safe time to review.',
    'የEWLA ነፃ የህግ ድጋፍ ባለሙያ ተመድቧል—በሚመችዎት ጊዜ በዚህ ይጻፉልን።',
  ],
  shelter_coordinator: [
    'Safe bed reserved for tonight—reply with your nearest landmark.',
    'ለዛሬ ማታ አስተማማኝ መጠለያ ተዘጋጅቷል—በአቅራቢያዎ ያለውን ቦታ ይንገሩን።',
  ],
  police_officer: [
    'Women & Child Protection Desk officer assigned. Reply here when safe.',
    'የሴቶችና ህጻናት ጥበቃ ክፍል ባለሙያ ተመድቧል። ሲመችዎት በዚህ ይጻፉ።',
  ],
  psychosocial_counselor: [
    'Confidential counselor is available here whenever you feel ready to talk.',
    'ሚስጥራዊ የምክር ባለሙያ እዚህ ዝግጁ ነው።',
  ],
};

export default function StakeholderMessagingDrawer({ token, responder, caseDetail, onRefresh }) {
  const [messageBody, setMessageBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  const messages = caseDetail?.messages || [];
  const isMonitored = Boolean(caseDetail?.report?.is_phone_monitored);
  const templates = QUICK_REPLIES[responder?.role] || QUICK_REPLIES.psychosocial_counselor;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!messageBody.trim() || !caseDetail?.report?.case_code) return;
    setSending(true);
    setError('');
    try {
      await api.responderSendMessage(token, caseDetail.report.case_code, messageBody.trim());
      setMessageBody('');
      await onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Silent Encrypted Thread • {caseDetail?.report?.case_code}
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {responder?.role} • {responder?.organization_name || 'Verified Agency'}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3 py-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] text-xs font-semibold flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Thread
        </button>
      </div>

      {isMonitored && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>
            <strong>MONITORED PHONE LOCK:</strong> Survivor&apos;s phone is monitored. Communicate ONLY
            through this silent encrypted inbox. Never send SMS, WhatsApp, or phone calls.
          </span>
        </div>
      )}

      {/* Messages */}
      <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] text-center py-6">
            No messages yet in this consented thread.
          </p>
        ) : (
          messages.map((msg, idx) => {
            const isSurvivor = msg.sender_type === 'survivor';
            return (
              <div
                key={msg.id || idx}
                className={`flex flex-col ${isSurvivor ? 'items-start' : 'items-end'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs ${
                    isSurvivor
                      ? 'bg-[var(--bg-soft)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                      : 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                    {isSurvivor
                      ? 'Survivor'
                      : `${msg.sender_role_label || 'Inter-Agency Reply'}${
                          msg.organization_name ? ` • ${msg.organization_name}` : ''
                        }`}
                  </p>
                  <p className="whitespace-pre-wrap">{msg.message_body}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Role-Specific Quick Replies */}
      <div className="flex flex-wrap gap-1.5">
        {templates.map((tpl, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setMessageBody(tpl)}
            className="px-3 py-1 rounded-full bg-[var(--bg-soft)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" />
            <span className="truncate max-w-[240px]">{tpl}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSend} className="space-y-2">
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={messageBody}
            onChange={(e) => setMessageBody(e.target.value)}
            placeholder="Write a silent encrypted reply..."
            className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-xs text-[var(--text-primary)] resize-none"
          />
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="submit"
            disabled={sending || !messageBody.trim()}
            className="p-3 rounded-2xl bg-[var(--accent-primary)] text-[#042F32] disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
          <Lock className="w-3 h-3 text-[var(--accent-primary)]" />
          <span>Silent In-App Delivery Only (AES-256-GCM Encrypted)</span>
        </div>
      </form>
    </div>
  );
}
