import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FilePlus2,
  ShieldAlert,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  Upload,
  CheckCircle2,
  Copy,
  MessageSquareLock,
  AlertTriangle,
  HeartHandshake,
  PhoneOff,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVault } from '../../context/VaultContext';
import { api } from '../../services/api';

const VIOLENCE_TYPES = [
  { id: 'sexual_violence', en: 'Sexual Violence / Assault', am: 'ጾታዊ ጥቃት / አስገድዶ መድፈር' },
  { id: 'physical_violence', en: 'Physical Assault / Domestic Violence', am: 'አካላዊ ጥቃት / የቤት ውስጥ ጥቃት' },
  { id: 'emotional_psychological', en: 'Emotional / Psychological Abuse', am: 'ስነ-ልቦናዊ / የቃል ጥቃት' },
  { id: 'economic_abuse', en: 'Economic / Financial Coercion', am: 'ኢኮኖሚያዊ ጫና / ቁጥጥር' },
  { id: 'harmful_practices_fgm_child_marriage', en: 'Harmful Traditional Practice (FGM / Child Marriage)', am: 'ጎጂ ልማዳዊ ድርጊት (ግርዛት / ያለዕድሜ ጋብቻ)' },
  { id: 'digital_violence_tfgbv', en: 'Digital / Online Harassment', am: 'የዲጂታል / የመስመር ላይ ትንኮሳ' },
  { id: 'trafficking', en: 'Human Trafficking / Exploitation', am: 'የሰዎች ዝውውር / ብዝበዛ' },
  { id: 'other', en: 'Other GBV Incident', am: 'ሌላ ጾታዊ ጥቃት' },
];

const SITES_OF_VIOLENCE = [
  { id: 'private_space', en: 'Private Space / Home', am: 'የግል ቦታ / ቤት' },
  { id: 'public_community', en: 'Public / Community Space', am: 'የህዝብ / የማህበረሰብ ቦታ' },
  { id: 'digital_space', en: 'Digital / Online Space', am: 'ዲጂታል / የመስመር ላይ' },
];

const CONSENT_SCOPES = [
  {
    id: 'full_referral',
    values: ['medical_only', 'psychosocial', 'legal_aid', 'safe_shelter'],
    en: 'Full Support (Medical, Counseling, Shelter & Legal)',
    am: 'ሙሉ ድጋፍ (ህክምና፣ ምክር፣ መጠለያ እና ህግ)',
  },
  {
    id: 'medical_only',
    values: ['medical_only'],
    en: 'Medical Care Only (e.g., 72h PEP)',
    am: 'ህክምና ብቻ (ለምሳሌ የ72 ሰዓት ፒኢፒ)',
  },
  {
    id: 'counseling_only',
    values: ['psychosocial'],
    en: 'Confidential Counseling Only',
    am: 'ሚስጥራዊ የምክር አገልግሎት ብቻ',
  },
  {
    id: 'legal_and_police',
    values: ['legal_aid', 'police_protection'],
    en: 'Legal Aid & Police Protection',
    am: 'የህግ ድጋፍ እና የፖሊስ ጥበቃ',
  },
];

const ETHIOPIAN_REGIONS_CITIES = [
  { value: 'Addis Ababa', en: 'Addis Ababa', am: 'አዲስ አበባ' },
  { value: 'Adama', en: 'Adama (Oromia)', am: 'አዳማ (ኦሮሚያ)' },
  { value: 'Gondar', en: 'Gondar (Amhara)', am: 'ጎንደር (አማራ)' },
  { value: 'Bahir Dar', en: 'Bahir Dar (Amhara)', am: 'ባህር ዳር (አማራ)' },
  { value: 'Hawassa', en: 'Hawassa (Sidama)', am: 'ሀዋሳ (ሲዳማ)' },
  { value: 'Mekelle', en: 'Mekelle (Tigray)', am: 'መቀሌ (ትግራይ)' },
  { value: 'Dire Dawa', en: 'Dire Dawa', am: 'ድሬዳዋ' },
  { value: 'Jigjiga', en: 'Jigjiga (Somali)', am: 'ጅግጅጋ (ሶማሌ)' },
  { value: 'Dessie', en: 'Dessie (Amhara)', am: 'ደሴ (አማራ)' },
  { value: 'Jimma', en: 'Jimma (Oromia)', am: 'ጅማ (ኦሮሚያ)' },
  { value: 'Harar', en: 'Harar (Harari)', am: 'ሐረር (ሐረሪ)' },
  { value: 'Assosa', en: 'Assosa (Benishangul-Gumuz)', am: 'አሶሳ (ቤኒሻንጉል ጉሙዝ)' },
  { value: 'Gambella', en: 'Gambella', am: 'ጋምቤላ' },
  { value: 'Semera', en: 'Semera (Afar)', am: 'ሰመራ (አፋር)' },
  { value: 'Other', en: 'Other Region / Rural Area', am: 'ሌላ ክልል / ገጠር አካባቢ' },
];

async function encryptDescriptionClientSide(plainText) {
  const text = (plainText || '').trim() || 'No additional details provided.';
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const encoded = new TextEncoder().encode(text);
  const cipherBuffer = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  const toBase64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  return {
    description_encrypted: toBase64(cipherBuffer),
    description_iv: toBase64(iv),
  };
}

export default function AnonymousReportPanel() {
  const { language } = useAccessibility();
  const { setUnlockedCase, setActiveTab } = useVault();
  const isAm = language === 'am';

  const [reporterRole, setReporterRole] = useState('survivor');
  const [violenceType, setViolenceType] = useState('physical_violence');
  const [siteOfViolence, setSiteOfViolence] = useState('private_space');
  const [within72Hours, setWithin72Hours] = useState(false);
  const [isMinor, setIsMinor] = useState(false);
  const [isPhoneMonitored, setIsPhoneMonitored] = useState(false);
  const [consentScope, setConsentScope] = useState('full_referral');
  const [region, setRegion] = useState('Addis Ababa');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState('');
  const [duressPin, setDuressPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [coords, setCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittedResult, setSubmittedResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const pinInputRef = React.useRef(null);
  const duressPinInputRef = React.useRef(null);

  const locateMissedField = (fieldName, ref, message) => {
    setFieldErrors({ [fieldName]: message });
    setError(message);
    if (ref?.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      ref.current.focus();
    }
  };

  const showPepAlert = violenceType === 'sexual_violence' && within72Hours;

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus(isAm ? 'ጂፒኤስ በዚህ መሳሪያ ላይ አይሰራም።' : 'Geolocation is not supported on this device.');
      return;
    }
    setGpsStatus(isAm ? 'ቦታ በመፈለግ ላይ...' : 'Capturing location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsStatus(isAm ? 'ቦታው ተያይዟል (በምስጢር የተጠበቀ)።' : 'Location attached securely.');
      },
      () => {
        setGpsStatus(isAm ? 'ቦታውን ማግኘት አልተቻለም።' : 'Unable to capture location.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    if (!/^\d{4}$/.test(pin)) {
      locateMissedField(
        'pin',
        pinInputRef,
        isAm ? 'እባክዎ 4-አሃዝ የመከታተያ ፒን ያስገቡ።' : 'Please enter a valid 4-digit tracking PIN.'
      );
      return;
    }
    if (duressPin && !/^\d{4}$/.test(duressPin)) {
      locateMissedField(
        'duressPin',
        duressPinInputRef,
        isAm ? 'የማታለያ ፒን 4 አሃዝ መሆን አለበት።' : 'Duress PIN must be 4 digits.'
      );
      return;
    }
    if (duressPin && duressPin === pin) {
      locateMissedField(
        'duressPin',
        duressPinInputRef,
        isAm ? 'የማታለያ ፒን ከዋናው ፒን የተለየ መሆን አለበት።' : 'Duress PIN must differ from your primary PIN.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const { description_encrypted, description_iv } = await encryptDescriptionClientSide(description);
      const payload = {
        reporter_type: reporterRole,
        incident_type: violenceType,
        site_of_violence: siteOfViolence,
        incident_timestamp: within72Hours
          ? new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
          : undefined,
        is_minor: isMinor,
        is_phone_monitored: isPhoneMonitored,
        consent_scope:
          CONSENT_SCOPES.find((cs) => cs.id === consentScope)?.values || ['medical_only', 'psychosocial'],
        region,
        description_encrypted,
        description_iv,
        pin,
        duress_pin: duressPin || undefined,
        latitude: coords?.lat,
        longitude: coords?.lng,
      };
      const res = await api.submitReport(payload);
      const caseCode = res.case_code || res.report?.case_code;

      if (evidenceFile && caseCode) {
        try {
          await api.uploadEvidence(caseCode, pin, evidenceFile);
        } catch {
          // Non-blocking: report is already saved
        }
      }

      setSubmittedResult({
        case_code: caseCode,
        pin,
        pep_alert: showPepAlert || res.pep_alert,
        triage_level: res.triage_level || (showPepAlert ? 'CRITICAL_72H_PEP' : 'STANDARD'),
      });
      setUnlockedCase({ case_code: caseCode, pin, report: res.report || res });
    } catch (err) {
      setError(err.message || (isAm ? 'ሪፖርቱን መላክ አልተቻለም።' : 'Failed to submit report.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (!submittedResult?.case_code) return;
    navigator.clipboard?.writeText(submittedResult.case_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (submittedResult) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5"
      >
        <div className="flex items-center gap-3 text-[var(--accent-primary)]">
          <CheckCircle2 className="w-7 h-7 shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {isAm ? 'ሪፖርትዎ በሚስጥር ተመዝግቧል' : 'Report Safely Submitted'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {isAm
                ? 'ይህን የጉዳይ ኮድ እና 4-አሃዝ ፒን በአስተማማኝ ቦታ ይያዙ።'
                : 'Save this Case Code and your 4-digit PIN. No account or email is required.'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--bg-soft)] border border-[var(--border-subtle)] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              {isAm ? 'የጉዳይ ኮድ' : 'Case Code'}
            </p>
            <p className="text-2xl font-mono font-bold tracking-wider text-[var(--text-primary)]">
              {submittedResult.case_code}
            </p>
          </div>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={handleCopyCode}
            className="px-4 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold text-xs flex items-center gap-2"
          >
            <Copy className="w-4 h-4" />
            {copied ? (isAm ? 'ተቀድቷል' : 'Copied') : isAm ? 'ቅዳ' : 'Copy'}
          </motion.button>
        </div>

        {submittedResult.pep_alert && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-rose-300">
                {isAm ? 'አስቸኳይ የ72 ሰዓት የኤችአይቪ ፒኢፒ ማስጠንቀቂያ' : '72-Hour HIV PEP Critical Alert'}
              </p>
              <p className="text-[var(--text-secondary)]">
                {isAm
                  ? 'ጥቃቱ በ72 ሰዓታት ውስጥ ስለተፈጸመ በአቅራቢያዎ ወደሚገኝ የአንድ ማዕከል (One-Stop Center) በፍጥነት በመሄድ ነጻ የመከላከያ መድሃኒት ይውሰዱ።'
                  : 'Because the incident occurred within 72 hours, please visit the nearest One-Stop Center immediately for free emergency PEP medication.'}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <motion.button
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setActiveTab('inbox')}
            className="w-full py-3 px-4 rounded-2xl bg-[var(--accent-primary)] text-[#042F32] font-bold text-sm flex items-center justify-center gap-2"
          >
            <MessageSquareLock className="w-4 h-4" />
            {isAm ? 'የጉዳይ መልእክት ሳጥን ክፈት' : 'Open Case Inbox'}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setSubmittedResult(null)}
            className="w-full py-3 px-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] text-[var(--text-primary)] font-semibold text-sm"
          >
            {isAm ? 'ሌላ ሪፖርት ላክ' : 'Submit Another Report'}
          </motion.button>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header Card */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <FilePlus2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {isAm ? 'ሚስጥራዊ የጥቃት ሪፖርት' : 'Anonymous Incident Report'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {isAm
                ? 'መለያ ወይም ስልክ ቁጥር አያስፈልግም። ሁሉም መረጃ በምስጢር የተጠበቀ ነው።'
                : 'Zero login required. Your IP and device details are never logged.'}
            </p>
          </div>
        </div>
      </div>

      {/* 72-Hour HIV PEP Dynamic Banner */}
      <AnimatePresence>
        {showPepAlert && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-3xl border border-rose-500/40 bg-rose-500/10 p-5 flex items-start gap-3"
          >
            <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-rose-300 text-sm">
                {isAm ? 'አስቸኳይ የ72 ሰዓት የህክምና ማስጠንቀቂያ (HIV PEP)' : 'Urgent 72-Hour Medical Window (HIV PEP)'}
              </p>
              <p className="text-[var(--text-secondary)]">
                {isAm
                  ? 'ነጻ የኤችአይቪ መከላከያ (PEP) እና የድንገተኛ እርግዝና መከላከያ በ72 ሰዓታት ውስጥ መወሰድ አለበት።'
                  : 'Free HIV Post-Exposure Prophylaxis (PEP) and emergency care are most effective within 72 hours. Your report will be flagged for priority clinical triage.'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Form Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Incident Details */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {isAm ? '1. የጥቃቱ ሁኔታ' : '1. Incident Details'}
          </h3>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'survivor', en: 'I am a Survivor', am: 'ተጎጂው እኔ ነኝ' },
              { id: 'bystander', en: 'Reporting for Someone', am: 'ለሌላ ሰው ሪፖርት አደርጋለሁ' },
            ].map((role) => (
              <button
                key={role.id}
                type="button"
                onClick={() => setReporterRole(role.id)}
                className={`py-2.5 px-3 rounded-2xl text-xs font-semibold border transition ${
                  reporterRole === role.id
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-soft)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {isAm ? role.am : role.en}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              {isAm ? 'የጥቃት አይነት' : 'Type of Violence'}
            </label>
            <select
              value={violenceType}
              onChange={(e) => setViolenceType(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            >
              {VIOLENCE_TYPES.map((vt) => (
                <option key={vt.id} value={vt.id}>
                  {isAm ? vt.am : vt.en}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              {isAm ? 'ጥቃቱ የተፈጸመበት ቦታ' : 'Where Did It Happen?'}
            </label>
            <select
              value={siteOfViolence}
              onChange={(e) => setSiteOfViolence(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            >
              {SITES_OF_VIOLENCE.map((site) => (
                <option key={site.id} value={site.id}>
                  {isAm ? site.am : site.en}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--bg-soft)] border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="checkbox"
                checked={within72Hours}
                onChange={(e) => setWithin72Hours(e.target.checked)}
                className="w-4 h-4 accent-emerald-400"
              />
              <span className="text-xs text-[var(--text-primary)]">
                {isAm ? 'ጥቃቱ የተፈጸመው ባለፉት 72 ሰዓታት ውስጥ ነው' : 'Incident occurred within the last 72 hours'}
              </span>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--bg-soft)] border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="checkbox"
                checked={isMinor}
                onChange={(e) => setIsMinor(e.target.checked)}
                className="w-4 h-4 accent-emerald-400"
              />
              <span className="text-xs text-[var(--text-primary)]">
                {isAm ? 'ተጎጂው ከ18 ዓመት በታች ነው/ናት (የህጻናት ጥበቃ)' : 'Survivor is under 18 (Child Protection priority)'}
              </span>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--bg-soft)] border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="checkbox"
                checked={isPhoneMonitored}
                onChange={(e) => setIsPhoneMonitored(e.target.checked)}
                className="w-4 h-4 accent-emerald-400"
              />
              <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                <PhoneOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  {isAm ? 'ስልኬ ክትትል ይደረግበታል (የድምጽ/ጥሪ መቆለፊያ)' : 'My phone is monitored (Silent in-app replies only)'}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Card 2: Consent, Location & Security PIN */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {isAm ? '2. ፈቃድ፣ አካባቢ እና የደህንነት ፒን' : '2. Consent, Location & Security PIN'}
          </h3>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
              <HeartHandshake className="w-3.5 h-3.5" />
              {isAm ? 'የድጋፍ እና የሪፈራል ፈቃድ' : 'Support & Referral Consent'}
            </label>
            <select
              value={consentScope}
              onChange={(e) => setConsentScope(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            >
              {CONSENT_SCOPES.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {isAm ? cs.am : cs.en}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                {isAm ? 'ክልል / ከተማ' : 'Region / City'}
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              >
                {ETHIOPIAN_REGIONS_CITIES.map((loc) => (
                  <option key={loc.value} value={loc.value}>
                    {isAm ? loc.am : loc.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                {isAm ? 'አማራጭ ጂፒኤስ' : 'Optional GPS'}
              </label>
              <button
                type="button"
                onClick={handleCaptureGps}
                className="w-full py-2 px-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] text-xs font-semibold text-[var(--accent-primary)] flex items-center justify-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5" />
                {coords ? (isAm ? 'ቦታው ተያይዟል' : 'GPS Attached') : isAm ? 'ቦታ አያይዝ' : 'Attach GPS'}
              </button>
              {gpsStatus && <p className="text-[11px] text-[var(--text-secondary)]">{gpsStatus}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              {isAm ? 'አጭር መግለጫ (አማራጭ)' : 'Brief Description (Optional)'}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isAm ? 'የተፈጠረውን ነገር በአጭሩ ይግለጹ...' : 'Share only what you feel safe sharing...'}
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          {/* 4-Digit Primary & Duress PINs */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                <Lock className="w-3 h-3" />
                {isAm ? 'ዋና 4-አሃዝ ፒን *' : '4-Digit PIN *'}
              </label>
              <input
                ref={pinInputRef}
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (fieldErrors.pin) setFieldErrors({});
                }}
                placeholder="••••"
                className={`w-full rounded-2xl border bg-[var(--bg-soft)] px-3.5 py-2 text-sm font-mono tracking-widest text-[var(--text-primary)] ${
                  fieldErrors.pin ? 'border-rose-500 ring-2 ring-rose-500/40' : 'border-[var(--border-subtle)]'
                }`}
              />
              {fieldErrors.pin && (
                <p className="text-[11px] font-semibold text-rose-400 mt-1">{fieldErrors.pin}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                {isAm ? 'የማታለያ ፒን (አማራጭ)' : 'Duress PIN (Optional)'}
              </label>
              <input
                ref={duressPinInputRef}
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                value={duressPin}
                onChange={(e) => {
                  setDuressPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (fieldErrors.duressPin) setFieldErrors({});
                }}
                placeholder="••••"
                className={`w-full rounded-2xl border bg-[var(--bg-soft)] px-3.5 py-2 text-sm font-mono tracking-widest text-[var(--text-primary)] ${
                  fieldErrors.duressPin ? 'border-rose-500 ring-2 ring-rose-500/40' : 'border-[var(--border-subtle)]'
                }`}
              />
              {fieldErrors.duressPin && (
                <p className="text-[11px] font-semibold text-rose-400 mt-1">{fieldErrors.duressPin}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setShowPins((s) => !s)}
              className="text-[var(--text-secondary)] flex items-center gap-1.5 hover:text-[var(--text-primary)]"
            >
              {showPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPins ? (isAm ? 'ፒን ደብቅ' : 'Hide PINs') : isAm ? 'ፒን አሳይ' : 'Show PINs'}
            </button>

            <label className="flex items-center gap-1.5 text-[var(--accent-primary)] cursor-pointer font-semibold">
              <Upload className="w-3.5 h-3.5" />
              <span>{evidenceFile ? evidenceFile.name : isAm ? 'ማስረጃ አያይዝ' : 'Attach Evidence'}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <motion.button
        whileTap={{ scale: 0.98 }}
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 px-6 rounded-2xl bg-[var(--accent-primary)] text-[#042F32] font-bold text-sm shadow-lg disabled:opacity-60"
      >
        {submitting
          ? isAm
            ? 'በመላክ ላይ...'
            : 'Submitting Safely...'
          : isAm
            ? 'ሚስጥራዊ ሪፖርት ላክ'
            : 'Submit Anonymous Report'}
      </motion.button>
    </form>
  );
}
