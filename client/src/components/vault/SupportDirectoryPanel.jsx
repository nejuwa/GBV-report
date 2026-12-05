import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Navigation,
  PhoneCall,
  ExternalLink,
  Clock,
  HeartPulse,
  Shield,
  Scale,
  HeartHandshake,
  Accessibility,
  MapPin,
  Loader2,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';

const ETHIOPIAN_CITIES = [
  'All Ethiopia',
  'Addis Ababa',
  'Adama',
  'Gondar',
  'Bahir Dar',
  'Hawassa',
  'Mekelle',
  'Dire Dawa',
  'Jigjiga',
  'Dessie',
  'Jimma',
  'Harar',
  'Assosa',
  'Gambella',
  'Semera',
];

const SERVICE_FILTERS = [
  { id: 'is_24_7', labelEn: '24/7 Open', labelAm: '24/7 ክፍት', icon: Clock },
  { id: 'pep', labelEn: '72h HIV PEP Medical', labelAm: '72 ሰዓት HIV PEP', icon: HeartPulse },
  { id: 'shelter', labelEn: 'Safe Shelter', labelAm: 'ደህንነቱ የተጠበቀ መጠለያ', icon: Shield },
  { id: 'legal_aid', labelEn: 'Free Legal Aid (EWLA)', labelAm: 'ነፃ የሕግ ድጋፍ', icon: Scale },
  { id: 'psychosocial', labelEn: 'Psychosocial Counseling', labelAm: 'የስነ-ልቦና ምክር', icon: HeartHandshake },
  { id: 'accessible', labelEn: 'Disability Accessible', labelAm: 'ለአካል ጉዳተኞች ተደራሽ', icon: Accessibility },
];

const FALLBACK_NATIONAL_HOTLINES = [
  {
    id: 'nat-991',
    name: 'Ethiopian Federal Police Emergency & Women/Child Desk',
    category: 'justice_policing',
    phone_primary: '991',
    is_24_7: true,
    is_free: true,
    city: 'Nationwide',
    region: 'Ethiopia',
  },
  {
    id: 'nat-907',
    name: 'Ethiopian Red Cross Society (ERCS) Emergency Ambulance',
    category: 'psychosocial',
    phone_primary: '907',
    is_24_7: true,
    is_free: true,
    city: 'Nationwide',
    region: 'Ethiopia',
  },
  {
    id: 'nat-7711',
    name: 'EWLA Free Legal Aid Hotline',
    category: 'legal_aid',
    phone_primary: '7711',
    is_24_7: false,
    is_free: true,
    city: 'Nationwide',
    region: 'Ethiopia',
  },
  {
    id: 'nat-952',
    name: 'Wegen Talk Line — Confidential Health & HIV/PEP Counseling',
    category: 'hotline',
    phone_primary: '952',
    is_24_7: true,
    is_free: true,
    city: 'Nationwide',
    region: 'Ethiopia',
  },
];

function formatCategoryBadge(category, isAm) {
  const map = {
    one_stop_center: isAm ? 'አንድ-ማዕከል' : 'One-Stop Center',
    shelter: isAm ? 'መጠለያ' : 'Safe Shelter',
    legal_aid: isAm ? 'የሕግ ድጋፍ' : 'Legal Aid Clinic',
    hotline: isAm ? 'ብሔራዊ መስመር' : 'National Hotline',
    psychosocial: isAm ? 'የስነ-ልቦና ድጋፍ' : 'Psychosocial Support',
    justice_policing: isAm ? 'ፖሊስ እና ፍትሕ' : 'Police & Protection',
  };
  return map[category] || category || 'Support Center';
}

export default function SupportDirectoryPanel() {
  const { language, announce } = useAccessibility();
  const isAm = language === 'am';

  const [selectedCity, setSelectedCity] = useState('All Ethiopia');
  const [activeFilters, setActiveFilters] = useState(new Set());
  const [resources, setResources] = useState([]);
  const [nationalHotlines, setNationalHotlines] = useState(FALLBACK_NATIONAL_HOTLINES);
  const [nearestOrigin, setNearestOrigin] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchFilteredResources = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCity !== 'All Ethiopia') {
        params.set('city', selectedCity);
      }
      if (activeFilters.has('is_24_7')) params.set('is_24_7', 'true');
      if (activeFilters.has('pep')) params.set('pep_kits_in_stock', 'true');
      if (activeFilters.has('accessible')) params.set('disability_accessible', 'true');
      if (activeFilters.has('shelter')) params.set('category', 'shelter');
      else if (activeFilters.has('legal_aid')) params.set('category', 'legal_aid');
      else if (activeFilters.has('psychosocial')) params.set('category', 'psychosocial');

      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const data = await api.getResources(queryStr);
      setResources(data.resources || []);
      if (Array.isArray(data.national_hotlines) && data.national_hotlines.length > 0) {
        setNationalHotlines(data.national_hotlines);
      }
    } catch {
      setResources([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCity, activeFilters]);

  useEffect(() => {
    if (!nearestOrigin) {
      fetchFilteredResources();
    }
  }, [fetchFilteredResources, nearestOrigin]);

  const handleFindNearestGps = () => {
    if (!navigator.geolocation) {
      setGpsError(
        isAm
          ? 'በዚህ መሣሪያ ላይ GPS አይገኝም። እባክዎ ከተማ ይምረጡ።'
          : 'GPS is unavailable on this browser. Please select a city below.'
      );
      return;
    }

    setGpsLoading(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const data = await api.getNearestResources(latitude, longitude, 10);
          setNearestOrigin({ lat: latitude, lng: longitude });
          setResources(
            (data.nearest_centers || []).map((c) => ({
              ...c,
              phone_primary: c.contact_phone,
              category: c.org_type,
              is_free: true,
            }))
          );
          announce(
            isAm ? 'በአቅራቢያዎ ያሉ ማዕከላት ተገኝተዋል' : 'Nearest support centers loaded',
            'polite'
          );
        } catch {
          setGpsError(
            isAm
              ? 'የአቅራቢያ ማዕከላትን መጫን አልተቻለም።'
              : 'Could not load nearest centers. Showing directory.'
          );
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        setGpsError(
          isAm
            ? 'የቦታ ፈቃድ አልተሰጠም። ከታች ከተማ ይምረጡ።'
            : 'Location permission declined. You can filter by city below.'
        );
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  };

  const toggleFilter = (id) => {
    setNearestOrigin(null);
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Opt-In GPS Nearest Center Radar */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-3xl border p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold">
              {isAm ? 'በአቅራቢያዎ ያሉ የድጋፍ ማዕከላትን ያግኙ' : 'Find Verified Ethiopian Support Centers'}
            </h2>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-sm">
              {isAm
                ? 'ነፃ፣ ሚስጥራዊ የሕክምና፣ የሕግ እና የስነ-ልቦና አገልግሎቶች በመላው ኢትዮጵያ።'
                : 'Free, confidential One-Stop Centers, legal aid, and 24/7 hotlines across Ethiopia.'}
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleFindNearestGps}
            disabled={gpsLoading}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition hover:opacity-90 disabled:opacity-60"
          >
            {gpsLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Navigation className="h-4 w-4" />
            )}
            <span>
              {isAm ? 'በአቅራቢያዬ ያለውን ፈልግ (GPS)' : 'Find Nearest Safe Center (GPS)'}
            </span>
          </motion.button>
        </div>

        {gpsError && (
          <p className="mt-3 text-xs font-medium text-rose-500">{gpsError}</p>
        )}

        {/* Region & City Filter Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          {ETHIOPIAN_CITIES.map((city) => {
            const isSelected = selectedCity === city && !nearestOrigin;
            return (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setNearestOrigin(null);
                  setSelectedCity(city);
                }}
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
                {city}
              </button>
            );
          })}
        </div>

        {/* Service Need Filter Chips */}
        <div className="mt-3 flex flex-wrap gap-2">
          {SERVICE_FILTERS.map(({ id, labelEn, labelAm, icon: Icon }) => {
            const isOn = activeFilters.has(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleFilter(id)}
                aria-pressed={isOn}
                style={
                  isOn
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent-primary)',
                        color: 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'transparent',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition"
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{isAm ? labelAm : labelEn}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Actionable 2-Column Facility Cards (Zero Tables) */}
      {loading ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-8 text-center text-sm"
        >
          <Loader2 className="mx-auto h-6 w-6 animate-spin" />
          <p className="mt-2">{isAm ? 'በመጫን ላይ...' : 'Loading support centers...'}</p>
        </div>
      ) : resources.length === 0 ? (
        /* Graceful Unlisted City & Offline Fallback */
        <section
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-3xl border p-6"
        >
          <h3 className="text-base font-bold">
            {isAm
              ? 'በዚህ ከተማ ቀጥታ ማዕከል አልተገኘም — ነገር ግን 24/7 ብሔራዊ መስመሮች ክፍት ናቸው'
              : `No local database center listed for "${selectedCity}" — 24/7 National Hotlines Are Ready`}
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-sm">
            {isAm
              ? 'ከታች ያሉትን ነፃ የኢትዮጵያ ብሔራዊ የአደጋ ጊዜ መስመሮች በቀጥታ መደወል ይችላሉ።'
              : 'You are never alone. Call any of Ethiopia’s free national hotlines below for immediate guidance:'}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {nationalHotlines.map((hotline) => (
              <a
                key={hotline.id || hotline.phone_primary}
                href={`tel:${hotline.phone_primary}`}
                style={{
                  backgroundColor: 'var(--bg-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="flex items-center justify-between rounded-2xl border p-4 transition hover:opacity-90"
              >
                <div>
                  <p className="text-sm font-bold">{hotline.name}</p>
                  <p style={{ color: 'var(--text-secondary)' }} className="text-xs">
                    {hotline.is_24_7 ? '24/7 Free' : 'Free Legal Aid'}
                  </p>
                </div>
                <span
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#ffffff',
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-mono-tabular text-sm font-bold"
                >
                  <PhoneCall className="h-4 w-4" />
                  {hotline.phone_primary}
                </span>
              </a>
            ))}
          </div>
        </section>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 gap-5 md:grid-cols-2"
        >
          <AnimatePresence>
            {resources.map((item, idx) => {
              const phone = item.phone_primary || item.contact_phone || '991';
              const hasDistance = typeof item.distance_km === 'number';
              const isClosest = hasDistance && idx === 0;
              const hasPep =
                item.pep_kits_in_stock || item.organizations?.pep_kits_in_stock;
              const mapsUrl =
                typeof item.latitude === 'number' && typeof item.longitude === 'number'
                  ? `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${item.name} ${item.city || ''} Ethiopia`
                    )}`;

              return (
                <motion.article
                  key={item.id || `${item.name}-${idx}`}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: isClosest
                      ? 'var(--accent-primary)'
                      : 'var(--border-subtle)',
                  }}
                  className="flex flex-col justify-between rounded-3xl border p-6"
                >
                  <div>
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-primary)',
                        }}
                        className="rounded-full px-3 py-1 text-xs font-bold"
                      >
                        {formatCategoryBadge(item.category, isAm)}
                      </span>

                      {hasDistance && (
                        <span
                          className={`rounded-full px-3 py-1 font-mono-tabular text-xs font-bold ${
                            isClosest
                              ? 'animate-pulse bg-emerald-500/20 text-emerald-600'
                              : 'bg-slate-500/15 text-slate-500'
                          }`}
                        >
                          {isClosest
                            ? `Closest to You • ${item.distance_km} km`
                            : `${item.distance_km} km away`}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-base font-bold leading-snug">
                      {item.name}
                    </h3>

                    <p
                      style={{ color: 'var(--text-secondary)' }}
                      className="mt-1 flex items-center gap-1.5 text-xs"
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {[item.subcity, item.city, item.region].filter(Boolean).join(', ')}
                      </span>
                    </p>

                    {/* Visual Service Chips */}
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      {item.is_24_7 && (
                        <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-emerald-700">
                          24/7 Emergency
                        </span>
                      )}
                      {hasPep && (
                        <span className="rounded-lg bg-rose-500/15 px-2.5 py-1 text-rose-700">
                          Free HIV PEP
                        </span>
                      )}
                      {item.category === 'legal_aid' && (
                        <span className="rounded-lg bg-indigo-500/15 px-2.5 py-1 text-indigo-700">
                          Legal Aid
                        </span>
                      )}
                      {item.disability_accessible && (
                        <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 text-cyan-700">
                          Accessible
                        </span>
                      )}
                    </div>

                    {/* What to Expect Micro-Tip */}
                    <p
                      style={{
                        backgroundColor: 'var(--bg-soft)',
                        color: 'var(--text-secondary)',
                      }}
                      className="mt-3 rounded-xl px-3 py-2 text-xs"
                    >
                      {isAm
                        ? 'ነፃ፣ ሚስጥራዊ እና ያለ ቀጠሮ በቀጥታ መቅረብ የሚችሉበት አገልግሎት።'
                        : 'Free, strictly confidential, and walk-in friendly — no police report required for care.'}
                    </p>
                  </div>

                  {/* Two-Button Action Footer */}
                  <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <motion.a
                      whileTap={{ scale: 0.98 }}
                      href={`tel:${phone}`}
                      aria-label={
                        isAm
                          ? `${item.name}፣ ${phone} ይደውሉ`
                          : `Call ${item.name} now at ${phone}`
                      }
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: '#ffffff',
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold transition hover:opacity-90"
                    >
                      <PhoneCall className="h-4 w-4" />
                      <span>
                        {isAm ? `አሁን ይደውሉ (${phone})` : `Call Center (${phone})`}
                      </span>
                    </motion.a>

                    <motion.a
                      whileTap={{ scale: 0.98 }}
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        backgroundColor: 'var(--bg-soft)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold transition hover:opacity-90"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>{isAm ? 'አቅጣጫ ክፈት' : 'Open Directions'}</span>
                    </motion.a>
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
