import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, CheckCircle2, Plus, Trash2, Save } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVault } from '../../context/VaultContext';
import { api } from '../../services/api';

const DEFAULT_CHECKLIST = [
  { id: 'id_docs', en: 'National ID / Kebele ID & Birth Certificates', am: 'መታወቂያ / የቀበሌ መታወቂያ እና የልደት ሰርተፊኬት', om: 'IDIFY National / Kebele ID & certificate', done: false },
  { id: 'cash', en: 'Emergency Cash & Mobile Money Access', am: 'የድንገተኛ ጊዜ ገንዘብ', om: 'Maallaqa emergencies & Mobile Money Labsii', done: false },
  { id: 'meds', en: 'Essential Medications & Prescriptions', am: 'አስፈላጊ መድሃኒቶች', om: 'Malammoo barbaachisaa & prescription', done: false },
  { id: 'keys', en: 'Spare House Keys & Charged Power Bank', am: 'ተጨማሪ ቁልፎች እና ቻርጅ የተደረገ ፓወር ባንክ', om: 'Kileebii spare & Power Bank charged', done: false },
];

export default function SafetyPlanPanel() {
  const { language } = useAccessibility();
  const { unlockedCase, trustedContacts, setTrustedContacts } = useVault();
  const isAm = language === 'am';
  const isOm = language === 'om';
  const L = (en, am, om) => (isAm ? am : isOm && om ? om : en);

  const [safeContacts, setSafeContacts] = useState(trustedContacts || []);
  const [contactInput, setContactInput] = useState('');
  const [exitRoute, setExitRoute] = useState('');
  const [checklist, setChecklist] = useState(DEFAULT_CHECKLIST);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (unlockedCase?.case_code && unlockedCase?.pin) {
      api
        .getSafetyPlan(unlockedCase.case_code, unlockedCase.pin)
        .then((res) => {
          const plan = res.safety_plan || res;
          if (plan?.safe_contacts) {
            setSafeContacts(plan.safe_contacts);
            setTrustedContacts(plan.safe_contacts);
          }
          if (plan?.exit_route) setExitRoute(plan.exit_route);
          if (plan?.checklist?.length) setChecklist(plan.checklist);
        })
        .catch(() => {});
    }
  }, [unlockedCase?.case_code, unlockedCase?.pin]);

  const handleAddContact = () => {
    if (!contactInput.trim()) return;
    setSafeContacts((prev) => [...prev, contactInput.trim()]);
    setContactInput('');
  };

  const handleToggleItem = (id) => {
    setChecklist((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      setTrustedContacts(safeContacts);
      if (unlockedCase?.case_code && unlockedCase?.pin) {
        await api.saveSafetyPlan(unlockedCase.case_code, unlockedCase.pin, {
          safe_contacts: safeContacts,
          exit_route: exitRoute,
          checklist,
        });
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {L('Personal Safety Plan', 'የግል የደህንነት እቅድ', 'Karoora Nageenyaa')}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {unlockedCase?.case_code
                ? L(
                    `Synced with encrypted case ${unlockedCase.case_code}`,
                    `ከጉዳይ ${unlockedCase.case_code} ጋር የተያያዘ`,
                    `Dhimmoota ${unlockedCase.case_code} waliin walqabate`
                  )
                : L(
                    'Stored in memory only (wipes on Quick Exit)',
                    'በጊዜያዊ ማህደረ ትውስታ ውስጥ ብቻ የተቀመጠ (ከመውጣትዎ በፊት ይጠፋል)',
                    'Karaa memory qofa (bahiinsa ariifachiisaa instantly erase)'
                  )}
            </p>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 rounded-2xl bg-[var(--accent-primary)] text-[#042F32] font-bold text-xs flex items-center gap-1.5 shrink-0"
        >
          {savedNotice ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {savedNotice ? L('Saved', 'ተቀምጧል', 'Olkaa’eera') : L('Save Plan', 'አስቀምጥ', 'Karoora olkaa')}
        </motion.button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Emergency Bag Checklist */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {L('Emergency Bag Checklist', 'የድንገተኛ ጊዜ ቦርሳ ዝርዝር', 'Checklist boorsaa emergencies')}
          </h3>
          <div className="space-y-2">
            {checklist.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--bg-soft)] border border-[var(--border-subtle)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => handleToggleItem(item.id)}
                  className="w-4 h-4 accent-emerald-400"
                />
                <span className={`text-xs ${item.done ? 'line-through text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'}`}>
                  {L(item.en, item.am, item.om)}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Safe Contacts & Exit Route */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {L('Trusted Contacts & Safe Exit', 'የታመኑ ሰዎች እና የመውጫ መንገድ', 'Contacts fudhatamaa & ba’iinsa ammanaa')}
          </h3>

          <div className="flex gap-2">
            <input
              type="text"
              value={contactInput}
              onChange={(e) => setContactInput(e.target.value)}
              placeholder={L('Trusted person name / note', 'የታመነ ሰው ስም / ስልክ', 'Maqaa nama fudhatamaa / note')}
              className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={handleAddContact}
              className="p-2.5 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            {safeContacts.map((c, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-[var(--bg-soft)] text-xs text-[var(--text-primary)]"
              >
                <span>{c}</span>
                <button
                  type="button"
                  onClick={() => setSafeContacts((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              {L('Safe Exit Route / Meeting Spot', 'አስተማማኝ የመውጫ መንገድ / መጠለያ', 'Daandii ba’iinsa ammanaa / iddoo walitti dabarsuu')}
            </label>
            <textarea
              rows={3}
              value={exitRoute}
              onChange={(e) => setExitRoute(e.target.value)}
              placeholder={L('Where to go if you need to leave quickly...', 'በድንገተኛ ጊዜ የሚሄዱበት ቦታ...', 'Iddoo deemu si barbaachise gubbii...')}
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
