import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Train, Utensils } from 'lucide-react';
import { CrossAppNav } from '../components/Header';
import { OFFICIAL_PROVIDERS } from '../config/providers';
import SafaraDirectCheckout from '../components/booking/SafaraDirectCheckout';

const content = {
  '/pnr-status': { title: 'PNR Status', label: '10-digit PNR', placeholder: '1234567890', pattern: /^\d{10}$/, error: 'Enter exactly 10 digits.' },
  '/train-status': { title: 'Train Running Status', label: 'Train number or name', placeholder: '12951 Tejas Rajdhani', pattern: /^.{3,}$/, error: 'Enter at least 3 characters.' },
  '/seat-availability': { title: 'Seat Availability & Tatkal', label: 'Route (e.g. MMCT to NDLS) or train no.', placeholder: 'MMCT to NDLS', pattern: /^.{3,}$/, error: 'Enter a route like MMCT to NDLS.' },
  '/order-food': { title: 'Order Food On Train', label: '10-digit PNR or Train Number', placeholder: '12951', pattern: /^.{3,}$/, error: 'Enter your PNR or train number.' },
  '/metro-ticket': { title: 'City Metro Ticket', label: 'Destination station', placeholder: 'Bandra Kurla / Rajiv Chowk', pattern: /^.{2,}$/, error: 'Enter destination station.' },
  '/help': { title: 'Help & Support', label: 'Search help topics', placeholder: 'booking mode, handoff, demo data', pattern: /^.*$/, error: '' },
};

const TRAIN_MEALS = [
  { id: 'meal-thali', name: 'Special Veg Maharaja Thali', vendor: 'Comesum / IRCTC eCatering', price: 240 },
  { id: 'meal-biryani', name: 'Hyderabadi Dum Biryani Box + Raita', vendor: 'IRCTC Pantry Partner', price: 210 },
  { id: 'meal-jain', name: 'Pure Jain No-Onion Garlic Thali', vendor: 'Satvik Rail Kitchen', price: 220 },
  { id: 'meal-combo', name: 'South Indian Masala Dosa + Filter Coffee', vendor: 'Station Express Kitchen', price: 150 },
];

const METRO_CITIES = [
  { id: 'mumbai', city: 'Mumbai Metro (Aqua/Blue Line)', baseFare: 20, stations: ['Versova', 'Andheri', 'Ghatkopar', 'Bandra Kurla (BKC)', 'Cuffe Parade'] },
  { id: 'delhi', city: 'Delhi Metro (DMRC)', baseFare: 20, stations: ['New Delhi', 'Rajiv Chowk', 'Kashmere Gate', 'Hauz Khas', 'IGI Airport T3'] },
  { id: 'bengaluru', city: 'Bengaluru Namma Metro', baseFare: 15, stations: ['Majestic', 'MG Road', 'Indiranagar', 'Whitefield', 'Yeshwanthpur'] },
  { id: 'jaipur', city: 'Jaipur Metro', baseFare: 15, stations: ['Mansarovar', 'Sindhi Camp', 'Chandpole', 'Badi Chaupar'] },
  { id: 'kolkata', city: 'Kolkata Metro', baseFare: 15, stations: ['Esplanade', 'Park Street', 'Howrah Maidan', 'Dakshineswar'] },
];

const UtilityPage = ({ kind }) => {
  const location = useLocation();
  const config = content[kind] || content['/help'];
  const initialTrain = kind === '/train-status' ? (new URLSearchParams(location.search).get('train') || '') : '';
  const [value, setValue] = useState(initialTrain || (kind === '/seat-availability' ? 'MMCT to NDLS' : ''));
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [liveResult, setLiveResult] = useState(null);
  const [availTrains, setAvailTrains] = useState([]);
  const [foodCounts, setFoodCounts] = useState({ 'meal-thali': 1 });
  const [metroCity, setMetroCity] = useState(METRO_CITIES[0].id);
  const [metroFromIdx, setMetroFromIdx] = useState(0);
  const [metroToIdx, setMetroToIdx] = useState(2);
  const [metroPax, setMetroPax] = useState(1);
  const [checkoutItem, setCheckoutItem] = useState(null);
  const valid = config.pattern.test(value.trim());

  const runCheck = useCallback(async (overrideVal) => {
    const queryText = (overrideVal ?? value).trim();
    const isOk = config.pattern.test(queryText);
    setSubmitted(true);
    setLiveResult(null);
    setAvailTrains([]);
    if (!isOk) return;
    if (kind === '/seat-availability') {
      setLoading(true);
      try {
        const parts = queryText.toUpperCase().split(/\s+TO\s+|\s*->\s*|\s+/);
        const from = (parts[0] && parts[0].length <= 5 ? parts[0] : 'MMCT');
        const to = (parts[1] && parts[1].length <= 5 ? parts[1] : 'NDLS');
        const res = await fetch(`/api/trains/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
        const json = await res.json();
        setAvailTrains(Array.isArray(json.results) ? json.results : []);
        setLiveResult({ live: true, message: json.message || '' });
      } catch {
        setLiveResult({ live: false, message: 'Could not load train availability right now.' });
      } finally {
        setLoading(false);
      }
      return;
    }
    if (kind !== '/pnr-status' && kind !== '/train-status') return;
    setLoading(true);
    try {
      const endpoint = kind === '/pnr-status'
        ? `/api/pnr/status?pnr=${encodeURIComponent(queryText)}`
        : `/api/trains/running-status?train=${encodeURIComponent(queryText)}`;
      const res = await fetch(endpoint);
      const json = await res.json();
      setLiveResult(json);
    } catch {
      setLiveResult({ live: false, message: 'Could not reach live railway status service right now.' });
    } finally {
      setLoading(false);
    }
  }, [config.pattern, kind, value]);

  const handleCheck = () => void runCheck();

  useEffect(() => {
    if (kind === '/train-status' && initialTrain) {
      void runCheck(initialTrain);
    }
  }, [kind, initialTrain, runCheck]);

  const mealTotalInr = TRAIN_MEALS.reduce((sum, m) => sum + (foodCounts[m.id] || 0) * m.price, 0);
  const activeMetro = METRO_CITIES.find((c) => c.id === metroCity) || METRO_CITIES[0];
  const stationHops = Math.max(1, Math.abs(metroToIdx - metroFromIdx));
  const perPaxMetroFare = activeMetro.baseFare + stationHops * 10;
  const metroTotalInr = perPaxMetroFare * Math.max(1, Number(metroPax || 1));

  return (
    <div className="min-h-screen bg-[#f5f6f8] pb-16">
      <header className="bg-white py-4 px-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="font-bold text-gray-900 flex items-center gap-2"><ArrowLeft size={18} /> SAFARA</Link>
        <CrossAppNav light />
      </header>
      <main className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <section className="bg-white rounded-[32px] p-8 shadow-sm">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{config.title}</h1>
          <p className="text-gray-500 mb-6">
            {kind === '/order-food'
              ? 'Order hygienic hot meals delivered straight to your train berth and pay securely via SAFARA UPI / Razorpay.'
              : kind === '/metro-ticket'
                ? 'Generate city metro QR tickets with passenger count pricing and instant UPI checkout.'
                : 'Check live status right inside SAFARA via your connected Indian Railways feed.'}
          </p>

          {kind === '/metro-ticket' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Metro Network</label>
                <select
                  value={metroCity}
                  onChange={(e) => {
                    setMetroCity(e.target.value);
                    setMetroFromIdx(0);
                    setMetroToIdx(2);
                  }}
                  className="w-full rounded-full border border-gray-200 px-4 py-2.5 text-sm font-semibold"
                >
                  {METRO_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.city}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">From Station</label>
                <select
                  value={metroFromIdx}
                  onChange={(e) => setMetroFromIdx(Number(e.target.value))}
                  className="w-full rounded-full border border-gray-200 px-4 py-2.5 text-sm font-semibold"
                >
                  {activeMetro.stations.map((st, idx) => (
                    <option key={st} value={idx}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">To Station</label>
                <select
                  value={metroToIdx}
                  onChange={(e) => setMetroToIdx(Number(e.target.value))}
                  className="w-full rounded-full border border-gray-200 px-4 py-2.5 text-sm font-semibold"
                >
                  {activeMetro.stations.map((st, idx) => (
                    <option key={st} value={idx}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Passengers</label>
                <select
                  value={metroPax}
                  onChange={(e) => setMetroPax(Number(e.target.value))}
                  className="w-full rounded-full border border-gray-200 px-4 py-2.5 text-sm font-semibold"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n} Pax (₹{perPaxMetroFare}/ea)</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <label htmlFor="utility-input" className="block text-sm font-bold text-gray-700 mb-2">{config.label}</label>
          <form
            className="flex flex-col sm:flex-row gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (kind !== '/metro-ticket') handleCheck();
            }}
          >
            <input
              id="utility-input"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={config.placeholder}
              className="flex-1 rounded-full border border-gray-200 px-5 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
            {kind === '/metro-ticket' ? (
              <button
                type="button"
                onClick={() => {
                  setSubmitted(true);
                  if (!valid) return;
                  setCheckoutItem({
                    service: 'metro',
                    title: `${activeMetro.city}: ${activeMetro.stations[metroFromIdx]} -> ${activeMetro.stations[metroToIdx] || value.trim()} (${metroPax} pax)`,
                    destination: activeMetro.stations[metroToIdx] || value.trim(),
                    amountInr: metroTotalInr,
                    partnerName: 'SAFARA Metro Pass',
                  });
                }}
                className="rounded-full bg-[#0055FF] text-white px-6 py-3 font-semibold hover:bg-blue-700"
              >
                Book Metro (₹{metroTotalInr})
              </button>
            ) : (
              <button type="submit" disabled={loading} className="rounded-full bg-[#0055FF] text-white px-6 py-3 font-semibold hover:bg-blue-700 disabled:opacity-60">
                {loading ? 'Checking...' : kind === '/order-food' ? 'Browse Meals' : 'Check'}
              </button>
            )}
          </form>
          {submitted && !valid && <p className="text-red-600 text-sm font-semibold mt-3">{config.error}</p>}

          {['/train-status', '/seat-availability', '/order-food', '/metro-ticket'].includes(kind) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-gray-500">Quick suggestions:</span>
              {(kind === '/train-status'
                ? ['12951 Tejas Raj', '12953 August Kranti', '12904 Golden Temple', '12979 Jaipur SF']
                : kind === '/seat-availability'
                  ? ['MMCT to NDLS', 'BDTS to JWB', 'CSMT to PUNE']
                  : kind === '/order-food'
                    ? ['12951', '12953', '12124']
                    : ['Marine Lines', 'Kanjurmarg', 'Bhandup', 'Bandra Kurla']
              ).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setValue(chip);
                    if (kind === '/train-status' || kind === '/seat-availability') {
                      void runCheck(chip);
                    }
                  }}
                  className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 font-semibold text-gray-700 hover:bg-blue-50 hover:border-blue-300"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {kind === '/order-food' && (
            <div className="mt-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase text-gray-700 flex items-center gap-2"><Utensils size={16} /> In-Train Meal Menu</h2>
                <a
                  href="https://www.ecatering.irctc.co.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  IRCTC eCatering <ExternalLink size={12} />
                </a>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {TRAIN_MEALS.map((meal) => {
                  const qty = foodCounts[meal.id] || 0;
                  return (
                    <div key={meal.id} className="rounded-2xl border border-gray-200 p-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-sm text-gray-900">{meal.name}</div>
                        <div className="text-xs text-gray-500">{meal.vendor}</div>
                        <div className="text-sm font-extrabold text-emerald-700 mt-1">₹{meal.price}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setFoodCounts((prev) => ({ ...prev, [meal.id]: Math.max(0, (prev[meal.id] || 0) - 1) }))}
                          className="w-7 h-7 rounded-full border border-gray-300 font-bold"
                        >
                          -
                        </button>
                        <span className="w-5 text-center text-sm font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => setFoodCounts((prev) => ({ ...prev, [meal.id]: (prev[meal.id] || 0) + 1 }))}
                          className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {mealTotalInr > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setCheckoutItem({
                      service: 'rail-food',
                      title: `Train Meal Order (${value.trim() || 'Train eCatering'})`,
                      destination: 'On-Seat Train Delivery',
                      amountInr: mealTotalInr,
                      partnerName: 'SAFARA Train eCatering',
                    })
                  }
                  className="w-full rounded-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 font-bold text-sm"
                >
                  Order Meals &amp; Pay on SAFARA (₹{mealTotalInr})
                </button>
              )}
            </div>
          )}

          {availTrains.length > 0 && (
            <div className="mt-6 space-y-3">
              <div className="text-xs font-bold uppercase text-emerald-700">Live Seat &amp; Coach Availability</div>
              {availTrains.map((t) => (
                <div key={t.id} className="rounded-2xl border border-gray-200 p-4 space-y-2">
                  <div className="flex justify-between items-center font-bold text-sm text-gray-900">
                    <span>#{t.trainNumber} {t.trainName}</span>
                    <Link to={`/trains/results?from=${t.origin?.code || 'MMCT'}&to=${t.destination?.code || 'NDLS'}`} className="text-blue-600 text-xs hover:underline">
                      Book / Compare Fares →
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(t.classes || []).map((c) => (
                      <span key={c.code} className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                        {c.code}: ₹{c.fare?.amount} · {c.availability?.status} ({c.availability?.count})
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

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
          {submitted && valid && !loading && kind !== '/order-food' && kind !== '/metro-ticket' && (!liveResult || !liveResult.live) && (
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

        {checkoutItem && (
          <section className="bg-white rounded-[32px] p-6 shadow-sm">
            <SafaraDirectCheckout item={checkoutItem} onConfirmed={() => {}} />
          </section>
        )}
      </main>
    </div>
  );
};

export default UtilityPage;
