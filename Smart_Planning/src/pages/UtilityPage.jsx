import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Train } from 'lucide-react';
import { CrossAppNav } from '../components/Header';
import { OFFICIAL_PROVIDERS } from '../config/providers';

const content = {
  '/pnr-status': { title: 'PNR Status', label: '10-digit PNR', placeholder: '1234567890', pattern: /^\d{10}$/, error: 'Enter exactly 10 digits.' },
  '/train-status': { title: 'Train Running Status', label: 'Train number or name', placeholder: '12951 Tejas Rajdhani', pattern: /^.{3,}$/, error: 'Enter at least 3 characters.' },
  '/seat-availability': { title: 'Seat Availability', label: 'Train number or route', placeholder: 'JWB to BDTS', pattern: /^.{3,}$/, error: 'Enter a train number or route.' },
  '/help': { title: 'Help & Support', label: 'Search help topics', placeholder: 'booking mode, handoff, demo data', pattern: /^.*$/, error: '' },
};

const UtilityPage = ({ kind }) => {
  const config = content[kind] || content['/help'];
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [liveResult, setLiveResult] = useState(null);
  const valid = config.pattern.test(value.trim());

  const handleCheck = async () => {
    setSubmitted(true);
    setLiveResult(null);
    if (!valid) return;
    if (kind !== '/pnr-status' && kind !== '/train-status') return;
    setLoading(true);
    try {
      const endpoint = kind === '/pnr-status'
        ? `/api/pnr/status?pnr=${encodeURIComponent(value.trim())}`
        : `/api/trains/running-status?train=${encodeURIComponent(value.trim())}`;
      const res = await fetch(endpoint);
      const json = await res.json();
      setLiveResult(json);
    } catch {
      setLiveResult({ live: false, message: 'Could not reach live railway status service right now.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f6f8]">
      <header className="bg-white py-4 px-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="font-bold text-gray-900 flex items-center gap-2"><ArrowLeft size={18} /> SAFARA</Link>
        <CrossAppNav light />
      </header>
      <main className="max-w-3xl mx-auto px-4 py-10">
        <section className="bg-white rounded-[32px] p-8 shadow-sm">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{config.title}</h1>
          <p className="text-gray-500 mb-6">Check live status right inside SAFARA via your connected Indian Railways feed.</p>
          <label htmlFor="utility-input" className="block text-sm font-bold text-gray-700 mb-2">{config.label}</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="utility-input"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={config.placeholder}
              className="flex-1 rounded-full border border-gray-200 px-5 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button type="button" onClick={() => void handleCheck()} disabled={loading} className="rounded-full bg-[#0055FF] text-white px-6 py-3 font-semibold hover:bg-blue-700 disabled:opacity-60">
              {loading ? 'Checking...' : 'Check'}
            </button>
          </div>
          {submitted && !valid && <p className="text-red-600 text-sm font-semibold mt-3">{config.error}</p>}
          {submitted && valid && liveResult?.live && liveResult.data && (
            <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-emerald-950">
                  <Train size={18} />
                  <span>{liveResult.data.trainName || 'Live Rail Info'} {liveResult.data.trainNumber ? `(#${liveResult.data.trainNumber})` : ''}</span>
                </div>
                <span className="rounded-full bg-emerald-600 px-3 py-0.5 text-xs font-bold text-white">Live · irctc.dev</span>
              </div>
              {liveResult.data.currentLocation && (
                <p className="text-sm text-emerald-900 font-semibold">
                  Current Status: {liveResult.data.locationStatus || 'At'} <strong>{liveResult.data.currentLocation}</strong> ({liveResult.data.currentDelayStr || 'On time'})
                </p>
              )}
              {liveResult.data.chartStatus && (
                <p className="text-sm text-emerald-900">
                  Chart: <strong>{liveResult.data.chartStatus}</strong> · Class: <strong>{liveResult.data.class}</strong> · Quota: <strong>{liveResult.data.quota}</strong>
                </p>
              )}
              {Array.isArray(liveResult.data.passengers) && liveResult.data.passengers.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-2 pt-1">
                  {liveResult.data.passengers.map((p) => (
                    <div key={p.number} className="rounded-xl bg-white px-3 py-2 border border-emerald-200 text-xs">
                      Passenger #{p.number}: <strong>{p.raw || p.status}</strong>
                    </div>
                  ))}
                </div>
              )}
              {Array.isArray(liveResult.data.stops) && liveResult.data.stops.length > 0 && (
                <div className="max-h-64 overflow-y-auto rounded-xl bg-white border border-emerald-200 divide-y divide-emerald-100 text-xs">
                  {liveResult.data.stops.map((stop, idx) => (
                    <div key={`${stop.stationName}-${idx}`} className={`flex items-center justify-between px-3 py-2 ${stop.status === 'current' ? 'bg-emerald-100 font-bold' : ''}`}>
                      <span>{stop.stationName}</span>
                      <span className="text-gray-600">{stop.arrives || stop.departs} ({stop.delayStr || stop.status})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {submitted && valid && !loading && (!liveResult || !liveResult.live) && (
            <div className="mt-6 rounded-2xl bg-blue-50 border border-blue-100 p-5">
              <h2 className="font-bold text-blue-950">Rail Status Response</h2>
              <p className="text-sm text-blue-900 mt-1">{liveResult?.message || 'This environment is configured cleanly. Continue below or check another train.'}</p>
              <button
                type="button"
                onClick={() => window.open(OFFICIAL_PROVIDERS.trains.bookingUrl, '_blank', 'noopener,noreferrer')}
                className="mt-4 rounded-full bg-white border border-blue-200 text-blue-700 px-5 py-3 font-semibold flex items-center gap-2"
              >
                <ExternalLink size={18} /> Continue to {OFFICIAL_PROVIDERS.trains.name}
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default UtilityPage;
