import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, PhoneCall, AlertCircle, ExternalLink, Clock } from 'lucide-react';
import { api } from '../services/api.js';

function formatRemaining(expiresAt) {
  if (!expiresAt) return '00:00';
  const diffSec = Math.max(
    0,
    Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
  );
  const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function SosBeaconViewer({ token }) {
  const [beacon, setBeacon] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState('00:00');

  useEffect(() => {
    let active = true;
    api
      .getSosBeacon(token)
      .then((data) => {
        if (active) {
          setBeacon(data);
          setCountdown(formatRemaining(data.expires_at));
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.status === 410 ? 'expired' : err.message || 'Unable to load this emergency location.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!beacon?.expires_at) return undefined;
    const timer = setInterval(() => {
      const nextCountdown = formatRemaining(beacon.expires_at);
      setCountdown(nextCountdown);
      if (nextCountdown === '00:00') {
        setBeacon(null);
        setError('expired');
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [beacon]);

  const mapsUrl = beacon
    ? `https://www.google.com/maps/search/?api=1&query=${beacon.latitude},${beacon.longitude}`
    : '#';

  return (
    <main
      role="main"
      style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}
      className="flex min-h-screen items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        className="w-full max-w-lg rounded-3xl border p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2" style={{ color: 'var(--accent-primary)' }}>
            <AlertCircle className="h-6 w-6" />
            <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Emergency SOS Beacon</h1>
          </div>
          {beacon && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-3 py-1 font-mono-tabular text-xs font-bold text-rose-300">
              <Clock className="h-3.5 w-3.5" />
              {countdown}
            </span>
          )}
        </div>

        {loading && <p className="mt-4 text-sm" style={{ color: 'var(--text-secondary)' }}>Loading beacon...</p>}

        {error && (error === 'expired' ? (
          <div role="status" className="mt-4 rounded-2xl border border-rose-400/40 bg-rose-50 p-5 text-sm text-rose-950 dark:bg-rose-950 dark:text-rose-100">
            <p className="font-bold">Link Expired or Wiped</p>
            <p className="mt-1 text-xs">This temporary location is no longer available. Call emergency services if help is still needed.</p>
          </div>
        ) : (
          <div role="alert" className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-50 p-5 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
            <p className="font-bold">Unable to load location</p>
            <p className="mt-1 text-xs">{error}</p>
          </div>
        ))}

        {beacon && (
          <div className="mt-4 space-y-4">
            <div style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }} className="rounded-2xl border p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  <MapPin className="h-4 w-4" />
                  <span className="font-mono-tabular">
                    {beacon.latitude.toFixed(5)}, {beacon.longitude.toFixed(5)}
                  </span>
                </div>
                {beacon.accuracy_meters != null && (
                  <span style={{ color: 'var(--text-secondary)' }} className="text-xs">
                    ±{beacon.accuracy_meters}m
                  </span>
                )}
              </div>
              {beacon.note && (
                <p style={{ borderColor: 'var(--border-subtle)' }} className="mt-2.5 rounded-xl border p-3">
                  {beacon.note}
                </p>
              )}
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-primary)' }}
              >
                <ExternalLink className="h-4 w-4" />
                Open in Google Maps / Navigation
              </a>
            </div>

            {beacon.nearest_one_stop_center && (
              <div style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)' }} className="flex items-center justify-between gap-3 rounded-2xl border p-4">
                <div>
                  <p style={{ color: 'var(--accent-primary)' }} className="text-xs font-bold">
                    Nearest One-Stop Center • {beacon.nearest_one_stop_center.distance_km} km
                  </p>
                  <p className="text-sm font-bold">
                    {beacon.nearest_one_stop_center.name}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{beacon.nearest_one_stop_center.city}</p>
                </div>
                <a
                  href={`tel:${beacon.nearest_one_stop_center.contact_phone}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-bold text-white"
                >
                  <PhoneCall className="h-4 w-4" />
                  Call
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href="tel:991"
                className="flex items-center justify-center gap-2 rounded-2xl bg-rose-600 px-4 py-3.5 text-sm font-bold text-white hover:bg-rose-500"
              >
                <PhoneCall className="h-4 w-4" />
                Call Police (991)
              </a>
              <a
                href="tel:907"
                className="flex items-center justify-center gap-2 rounded-2xl bg-cyan-600 px-4 py-3.5 text-sm font-bold text-white hover:bg-cyan-500"
              >
                <PhoneCall className="h-4 w-4" />
                Call Ambulance (907)
              </a>
            </div>
          </div>
        )}
      </motion.div>
    </main>
  );
}
