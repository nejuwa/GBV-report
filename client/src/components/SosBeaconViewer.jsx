import React, { useEffect, useState } from 'react';
import { MapPin, PhoneCall, AlertCircle } from 'lucide-react';
import { api } from '../services/api.js';

export default function SosBeaconViewer({ token }) {
  const [beacon, setBeacon] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getSosBeacon(token)
      .then((data) => {
        if (active) {
          setBeacon(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'This SOS location link has expired or been deactivated.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main
      role="main"
      className="min-h-screen bg-[#090d16] p-4 text-slate-100 flex items-center justify-center"
    >
      <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-slate-900/90 p-6 shadow-2xl">
        <div className="flex items-center gap-2 text-rose-400">
          <AlertCircle className="h-6 w-6" />
          <h1 className="text-lg font-bold text-white">Emergency SOS Location Beacon</h1>
        </div>

        {loading && <p className="mt-4 text-sm text-slate-400">Loading beacon...</p>}

        {error && (
          <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">
            {error}
          </p>
        )}

        {beacon && (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-white/10 bg-slate-950/70 p-4 text-sm">
              <div className="flex items-center gap-2 font-semibold text-cyan-300">
                <MapPin className="h-4 w-4" />
                <span className="font-mono-tabular">
                  {beacon.latitude.toFixed(5)}, {beacon.longitude.toFixed(5)}
                </span>
              </div>
              {beacon.note && <p className="mt-2 text-slate-200">{beacon.note}</p>}
              {beacon.nearest_one_stop_center && (
                <p className="mt-2 text-xs text-emerald-300">
                  Nearest One-Stop Center: {beacon.nearest_one_stop_center.name} (
                  {beacon.nearest_one_stop_center.distance_km} km)
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="tel:991"
                className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white hover:bg-rose-500"
              >
                <PhoneCall className="h-4 w-4" />
                Call 991 (Police)
              </a>
              <a
                href="tel:907"
                className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-3 text-sm font-bold text-white hover:bg-cyan-500"
              >
                <PhoneCall className="h-4 w-4" />
                Call 907 (Ambulance)
              </a>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
