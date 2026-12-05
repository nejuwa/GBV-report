import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Scale,
  HeartPulse,
  Lock,
  PhoneCall,
  MapPin,
  Volume2,
  Square,
  Loader2,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';
import { useVault } from '../../context/VaultContext.jsx';

const TOPIC_FILTERS = [
  { id: 'all', en: 'All Rights', am: 'ሁሉም መብቶች', om: 'Mirgoota Hunda' },
  { id: 'constitutional_equality', en: 'Constitutional & Equality', am: 'ሕገ መንግሥት እና እኩልነት', om: 'Heera fi Walqixxummaa' },
  { id: 'criminal_protections', en: 'Criminal Protection & Assault', am: 'የወንጀል ጥበቃ', om: 'Eegumsa Yakkaa' },
  { id: 'survivor_centered_policy', en: '72h Medical & Policy', am: '72 ሰዓት ሕክምና እና ፖሊሲ', om: "Yaala Sa'aatii 72 fi Imaammata" },
  { id: 'family_protection', en: 'Marriage & Family Rights', am: 'የጋብቻ እና የቤተሰብ መብት', om: "Mirga Gaa'elaa fi Maatii" },
  { id: 'workplace_harassment', en: 'Workplace Harassment', am: 'የሥራ ቦታ ትንኮሳ', om: 'Dararaa Bakka Hojii' },
  { id: 'digital_violence_tfgbv', en: 'Digital & Data Privacy', am: 'የዲጂታል እና የመረጃ ጥበቃ', om: 'Eegumsa Dijitaalaa fi Odeeffannoo' },
];

export default function LegalRightsPanel() {
  const { language, discreetAudioMode, announce, tr, pick, speak, stopSpeaking } =
    useAccessibility();
  const { setActiveTab } = useVault();
  // Guide content in the database exists only in English and Amharic; Oromo falls back to English.
  const isAm = language === 'am';
  const guideLang = isAm ? 'am' : 'en';

  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [speakingId, setSpeakingId] = useState(null);
  const [audioWarningId, setAudioWarningId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getGuides(guideLang)
      .then((data) => {
        if (active) {
          setGuides(data.guides || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setGuides([]);
          setLoading(false);
        }
      });

    return () => {
      active = false;
      stopSpeaking();
    };
  }, [guideLang, stopSpeaking]);

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return guides.filter((g) => {
      if (selectedTopic !== 'all' && g.category !== selectedTopic) {
        return false;
      }
      if (!q) return true;
      const title = (isAm ? g.title_am : g.title_en) || '';
      const summary = (isAm ? g.summary_am : g.summary_en) || '';
      const ref = g.law_reference || '';
      return (
        title.toLowerCase().includes(q) ||
        summary.toLowerCase().includes(q) ||
        ref.toLowerCase().includes(q)
      );
    });
  }, [guides, selectedTopic, searchQuery, isAm]);

  const handleListenSafely = (guide, forceSpeak = false) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      announce(guide.accessible_readout || '', 'polite');
      return;
    }

    if (speakingId === guide.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }

    if (discreetAudioMode && !forceSpeak) {
      setAudioWarningId(guide.id);
      return;
    }

    setAudioWarningId(null);
    const text =
      guide.accessible_readout ||
      `${isAm ? guide.title_am : guide.title_en}. ${
        isAm ? guide.summary_am : guide.summary_en
      }`;
    setSpeakingId(guide.id);
    // Shared speech engine: picks an installed voice (or a fallback) so it never goes silent.
    speak(text, { onEnd: () => setSpeakingId(null) });
  };

  return (
    <div className="space-y-6">
      {/* Quick "Know Your Emergency Rights" Highlight Strip */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-5"
        >
          <HeartPulse style={{ color: 'var(--accent-primary)' }} className="h-6 w-6" />
          <h3 className="mt-2.5 text-sm font-bold">
            {tr('1. Free Medical Care First', '1. ነፃ ሕክምና በቅድሚያ', '1. Dursa Yaala Fayyaa Bilisaa')}
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed">
            {tr(
              'You do not need a police paper before receiving free emergency care and 72-hour HIV PEP at an Ethiopian One-Stop Center.',
              'በኢትዮጵያ አንድ-ማዕከል ነፃ ድንገተኛ ሕክምና እና የ72 ሰዓት HIV PEP ለማግኘት የፖሊስ ወረቀት አያስፈልግም።',
              "Giddugala Tokkoo Itoophiyaa keessatti yaala ariifachiisaa bilisaa fi HIV PEP sa'aatii 72 argachuuf waraqaan poolisii si hin barbaachisu."
            )}
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-5"
        >
          <Scale style={{ color: 'var(--accent-primary)' }} className="h-6 w-6" />
          <h3 className="mt-2.5 text-sm font-bold">
            {tr('2. Free Legal Representation', '2. ነፃ የሕግ ውክልና (7711)', "2. Bakka Bu'iinsa Seeraa Bilisaa (7711)")}
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed">
            {tr(
              'The Ethiopian Women Lawyers Association (7711) provides free legal counseling and court representation.',
              'የኢትዮጵያ የሕግ ባለሙያ ሴቶች ማኅበር (7711) ነፃ የሕግ ምክር እና የፍርድ ቤት ውክልና ይሰጣል።',
              "Waldaan Dubartoota Ogeeyyii Seeraa Itoophiyaa (7711) gorsa seeraa fi bakka bu'iinsa mana murtii bilisaan kenna."
            )}
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-5"
        >
          <Lock style={{ color: 'var(--accent-primary)' }} className="h-6 w-6" />
          <h3 className="mt-2.5 text-sm font-bold">
            {tr('3. Strict Confidentiality', '3. ጥብቅ ሚስጥራዊነት', '3. Icciitii Cimaa')}
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs leading-relaxed">
            {tr(
              'Under Proclamation No. 1321/2024 and the Sept 2025 Guideline, your records cannot be shared without explicit consent.',
              'በአዋጅ ቁጥር 1321/2016 እና በመስከረም 2018 መመሪያ መሠረት የሕክምናና የጉዳይ መረጃዎ ያለፈቃድዎ አይጋራም።',
              'Labsii Lak. 1321/2024 fi Qajeelfama Fulbaana 2025 irratti hundaa\'uun, galmeen kee hayyama kee malee hin qoodamu.'
            )}
          </p>
        </div>
      </section>

      {/* Search & Topic Filter Bar */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-3xl border p-5"
      >
        <div className="relative">
          <Search
            style={{ color: 'var(--text-secondary)' }}
            className="absolute left-3.5 top-3.5 h-4 w-4"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              tr(
                'Search Ethiopian laws, articles, or topics...',
                'ሕግ፣ አንቀጽ ወይም ርዕስ ይፈልጉ...',
                'Seerota, keewwattoota ykn mata dureewwan barbaadi...'
              )
            }
            style={{
              backgroundColor: 'var(--bg-soft)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            className="w-full rounded-2xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {TOPIC_FILTERS.map((topic) => {
            const isSelected = selectedTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopic(topic.id)}
                style={
                  isSelected
                    ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                    : {
                        backgroundColor: 'var(--bg-soft)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }
                }
                className="rounded-full border px-3 py-1.5 text-xs font-semibold transition"
              >
                {pick(topic)}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2-Column Legal Cards (Zero Tables) */}
      {loading ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-8 text-center text-sm"
        >
          <Loader2 className="mx-auto h-6 w-6 animate-spin" />
          <p className="mt-2">{tr('Loading Ethiopian legal guides...', 'በመጫን ላይ...', 'Fe\'aa jira...')}</p>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <AnimatePresence>
            {filteredGuides.map((guide, idx) => {
              const title = isAm ? guide.title_am : guide.title_en;
              const summary = isAm ? guide.summary_am : guide.summary_en;
              const steps = (isAm ? guide.action_steps_am : guide.action_steps_en) || [];
              const isSpeaking = speakingId === guide.id;

              return (
                <motion.article
                  key={guide.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="flex flex-col justify-between rounded-3xl border p-6"
                >
                  <div>
                    <span
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-primary)',
                      }}
                      className="inline-block rounded-full px-3 py-1 text-xs font-bold"
                    >
                      {guide.law_reference}
                    </span>

                    <h3 className="mt-3 text-base font-bold leading-snug">{title}</h3>

                    <p
                      style={{ color: 'var(--text-secondary)' }}
                      className="mt-2 text-sm leading-relaxed"
                    >
                      {summary}
                    </p>

                    {steps.length > 0 && (
                      <div
                        style={{ backgroundColor: 'var(--bg-soft)' }}
                        className="mt-4 rounded-2xl p-4"
                      >
                        <p className="text-xs font-bold uppercase tracking-wide">
                          {tr('What You Can Do Safely', 'በደህንነት ማድረግ የሚችሉት', 'Waan Nagaan Gochuu Dandeessu')}
                        </p>
                        <ol className="mt-2 space-y-1.5 text-xs leading-relaxed">
                          {steps.map((step, sIdx) => (
                            <li key={`${guide.id}-step-${sIdx}`} className="flex gap-2">
                              <span
                                style={{ color: 'var(--accent-primary)' }}
                                className="font-mono-tabular font-bold"
                              >
                                {sIdx + 1}.
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Discreet Audio Readout */}
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => handleListenSafely(guide, false)}
                        style={{
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                      >
                        {isSpeaking ? (
                          <>
                            <Square className="h-3.5 w-3.5 text-rose-500" />
                            <span>{tr('Stop Audio', 'ማንበብ አቁም', 'Sagalee Dhaabi')}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>{tr('Listen Safely', 'በጥንቃቄ ያዳምጡ', 'Of Eeggachuun Dhaggeeffadhu')}</span>
                          </>
                        )}
                      </button>

                      {audioWarningId === guide.id && (
                        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-amber-500/15 px-3 py-2 text-xs text-amber-800">
                          <span>
                            {tr(
                              'Discreet Audio Mode is on. Confirm headphones are connected.',
                              'የጆሮ ማዳመጫ መገናኘቱን ያረጋግጡ።',
                              'Haalli Sagalee Icciitii banaadha. Gurra-dhageeffataan walqabachuu isaa mirkaneessi.'
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleListenSafely(guide, true)}
                            className="rounded-lg bg-amber-600 px-2.5 py-1 font-bold text-white"
                          >
                            {tr('Play', 'አጫውት', 'Taphachiisi')}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Direct Action Footer */}
                  <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <motion.a
                      whileTap={{ scale: 0.98 }}
                      href="tel:7711"
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: '#ffffff',
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold"
                    >
                      <PhoneCall className="h-4 w-4" />
                      <span>
                        {tr('Call EWLA Free Legal Aid (7711)', 'EWLA ነፃ የሕግ ድጋፍ (7711)', 'Gargaarsa Seeraa Bilisaa EWLA Bilbili (7711)')}
                      </span>
                    </motion.a>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab('support')}
                      style={{
                        backgroundColor: 'var(--bg-soft)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold"
                    >
                      <MapPin className="h-4 w-4" />
                      <span>
                        {tr('Find Legal Aid / OSC', 'የሕግ ድጋፍ / አንድ-ማዕከል ፈልግ', 'Gargaarsa Seeraa / Giddugala Tokkoo Barbaadi')}
                      </span>
                    </motion.button>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
