import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CreditCard, Filter, Hotel, Plane, SlidersHorizontal, Sparkles, Train, Bus } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createCheckout, searchService } from '../../api/client';
import HandoffModal from '../../components/booking/HandoffModal';
import PartnerLogo from '../../components/booking/PartnerLogo';
import ModeBanner from '../../components/feedback/ModeBanner';
import { addDaysISO, formatDateShort } from '../../utils/date';
import { formatCurrency, formatDuration, getLowestFare } from '../../utils/format';
import { parseSearchParams, encodeSearchParams } from '../../utils/search';
import { CrossAppNav } from '../../components/Header';

const iconByType = { trains: Train, flights: Plane, buses: Bus, hotels: Hotel };
const labels = { trains: 'Trains', flights: 'Flights', buses: 'Buses', hotels: 'Hotels' };

function selectionFor(type, item, price) {
  if (type === 'hotels') {
    return { type, id: item.id, price, title: item.name, summary: `${item.location.name} · ${item.location.area}`, dateLabel: `Room from ${formatCurrency(price)}` };
  }
  const title = item.trainName || (item.airline ? `${item.airline} ${item.flightNumber || ''}`.trim() : '') || item.operator || item.name;
  return { type, id: item.id, price, title, summary: `${item.origin?.name || item.origin?.code} -> ${item.destination?.name || item.destination?.code}`, dateLabel: `${formatDateShort(item.departure.date)} · ${item.departure.time}` };
}

const ResultsPage = ({ type }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => parseSearchParams(location.search), [location.search]);
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [sort, setSort] = useState('recommended');
  const [availabilityOnly, setAvailabilityOnly] = useState(false);
  const [selectedClass, setSelectedClass] = useState(params.travelClass || 'all');
  const [handoffSelection, setHandoffSelection] = useState(null);
  const [providerMeta, setProviderMeta] = useState({ mode: 'demo', live: false, message: '' });
  const [checkoutError, setCheckoutError] = useState('');
  const [comparisons, setComparisons] = useState([]);
  const compareMode = new URLSearchParams(location.search).get('compare') === '1';
  const adults = type === 'hotels'
    ? Math.max(1, Math.min(6, Number(params.rooms || 1)))
    : Math.max(1, Math.min(9, Number(params.adults || params.travellers || 1)));
  const children = type === 'hotels'
    ? 0
    : Math.max(0, Math.min(6, Number(params.children || 0)));
  const travellers = adults + children;
  const fareMultiplier = type === 'hotels' ? adults : adults + children;
  const paxSummary = type === 'hotels'
    ? `${adults} room${adults > 1 ? 's' : ''}`
    : `${adults} Adult${adults > 1 ? 's' : ''}${children > 0 ? ` + ${children} Child (Official Berth Fare)` : ''}`;
  const scaleFare = (fareObj) => {
    if (!fareObj || typeof fareObj.amount !== 'number') return fareObj;
    return { ...fareObj, amount: Math.round(fareObj.amount * fareMultiplier) };
  };
  const Icon = iconByType[type];

  useEffect(() => {
    const controller = new AbortController();
    searchService(type, params, controller.signal)
      .then((payload) => {
        setItems(payload.results || []);
        setProviderMeta({ mode: payload.mode, live: payload.live, demo: payload.demo, message: payload.message });
        setStatus('success');
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'We could not load results right now.');
          setStatus('error');
        }
      });

    const targetCity = params.toName || params.to || params.cityName || params.city || 'India';
    const fromCity = params.fromName || params.from || '';
    fetch(`/api/compare/${encodeURIComponent(type)}?city=${encodeURIComponent(targetCity)}&from=${encodeURIComponent(fromCity)}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((json) => {
        if (json?.ok && Array.isArray(json.comparisons)) setComparisons(json.comparisons);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [type, params]);

  const visibleItems = useMemo(() => {
    let filtered = [...items];
    if (availabilityOnly) {
      filtered = filtered.filter((item) => (item.classes || []).some((entry) => entry.availability?.status === 'AVAILABLE') || item.availableSeats > 0 || item.rooms?.length);
    }
    if (selectedClass !== 'all') {
      filtered = filtered.filter((item) => (item.classes || item.fares || []).some((entry) => entry.code === selectedClass || entry.cabin === selectedClass));
    }
    filtered.sort((a, b) => {
      if (sort === 'departure') return (a.departure?.time || '').localeCompare(b.departure?.time || '');
      if (sort === 'duration') return (a.durationMinutes || 0) - (b.durationMinutes || 0);
      if (sort === 'fare') return (getLowestFare(a)?.amount || a.fare?.amount || 0) - (getLowestFare(b)?.amount || b.fare?.amount || 0);
      return 0;
    });
    return filtered;
  }, [items, availabilityOnly, selectedClass, sort]);

  const changeDate = (days) => {
    const key = type === 'hotels' ? 'checkIn' : 'date';
    const current = params[key] || params.departureDate;
    const next = addDaysISO(current, days);
    const nextParams = { ...params, [key]: next };
    if (type === 'flights') nextParams.departureDate = next;
    if (type === 'hotels') nextParams.checkOut = addDaysISO(next, 1);
    navigate(`${location.pathname}?${encodeSearchParams(nextParams)}`);
  };

  const routeSummary = type === 'hotels'
    ? `${params.cityName || params.city || 'Destination'} · ${params.checkIn || 'Flexible'} to ${params.checkOut || 'Checkout'} · ${paxSummary}`
    : `${params.fromName || params.from || 'Origin'} -> ${params.toName || params.to || 'Destination'} · ${params.date || params.departureDate || 'Upcoming Journey'} · ${paxSummary}`;

  const renderTiming = (item) => item.departure && (
    <div className="flex items-center justify-between mb-5 min-w-0">
      <div className="min-w-[90px]">
        <div className="text-2xl font-bold text-gray-900">{item.departure.time}</div>
        <div className="text-xs text-gray-500">{formatDateShort(item.departure.date)}</div>
        <div className="text-sm font-semibold text-gray-800 truncate">{item.origin?.name}</div>
      </div>
      <div className="flex-1 flex items-center px-4 min-w-[120px]">
        <div className="flex-1 border-t-2 border-dashed border-gray-200" />
        <span className="text-xs font-bold text-gray-500 mx-3 whitespace-nowrap">{formatDuration(item.durationMinutes)}</span>
        <div className="flex-1 border-t-2 border-dashed border-gray-200" />
      </div>
      <div className="text-right min-w-[90px]">
        <div className="text-2xl font-bold text-gray-900">{item.arrival.time}</div>
        <div className="text-xs text-gray-500">{formatDateShort(item.arrival.date)}</div>
        <div className="text-sm font-semibold text-gray-800 truncate">{item.destination?.name}</div>
      </div>
    </div>
  );

  const handleSelect = async (selection) => {
    setCheckoutError('');
    setHandoffSelection(selection);
  };

  const renderCard = (item) => {
    const rawPrice = getLowestFare(item) || item.fare;
    const price = scaleFare(rawPrice);
    const title = item.trainName || (item.airline ? `${item.airline} ${item.flightNumber || ''}`.trim() : '') || item.operator || item.name;
    const isTrain = type === 'trains';
    const runsDaysList = Array.isArray(item.runningDays) && item.runningDays.length
      ? item.runningDays.map((d) => String(d).slice(0, 3))
      : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const amenityList = isTrain
      ? [
          ...(item.distanceKm ? [`${item.distanceKm} km`] : []),
          ...(typeof item.halts === 'number' ? [`${item.halts} halts`] : []),
          'Pantry / E-Catering',
          'Charging Ports',
          'LHB Coaches',
        ]
      : item.facilities || (item.boardingPoints ? [`Pickup: ${item.boardingPoints.join(', ')}`] : ['Verified Carrier', 'Instant SAFARA Pass']);
    return (
      <article key={item.id} className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100 hover:border-blue-200 transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-start gap-5">
          {item.image && <img src={item.image} alt="" loading="lazy" className="w-full lg:w-52 h-40 object-cover rounded-2xl" />}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-lg text-gray-900">{title}</h3>
                  {item.trainNumber && (
                    <>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">#{item.trainNumber}</span>
                      <Link
                        to={`/train-status?train=${encodeURIComponent(item.trainNumber)}`}
                        className="rounded-md bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                      >
                        Live Running Status →
                      </Link>
                    </>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-0.5">
                  {[item.trainType, item.busType, item.location?.area, item.stops === 0 ? 'Non-stop' : item.stops ? `${item.stops} stop` : null].filter(Boolean).join(' · ')}
                </p>
              </div>
              {isTrain && (
                <div className="flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-800">
                  <span>{item.live ? 'Live · Runs:' : 'Runs:'}</span>
                  {runsDaysList.map((d, idx) => (
                    <span key={idx} className="px-1.5 h-4 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center text-[9px]">{d}</span>
                  ))}
                </div>
              )}
            </div>
            {renderTiming(item)}
            {item.route?.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                <span className="font-bold text-slate-800 mr-1">Route Stops:</span>
                {item.route.map((stop, idx) => (
                  <span key={`${stop}-${idx}`} className="inline-flex items-center gap-1.5">
                    <span className="font-semibold text-slate-700">{stop}</span>
                    {idx < item.route.length - 1 && <span className="text-slate-400">→</span>}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {item.rating && <span className="font-bold text-xs text-gray-900 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">★ {item.rating}/5</span>}
              {amenityList.map((amenity) => (
                <span key={amenity} className="text-xs bg-gray-100 px-2.5 py-1 rounded-full text-gray-600 font-medium">{amenity}</span>
              ))}
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {(item.classes || item.fares || item.rooms || [{ fare: item.fare, code: item.busType }]).map((option) => {
                const optionPrice = scaleFare(option.fare || option.total || option.rate);
                const availStatus = option.availability?.status;
                const isAvail = availStatus === 'AVAILABLE' || !availStatus;
                return (
                  <button type="button" key={option.id || option.code || option.cabin} onClick={() => handleSelect(selectionFor(type, item, optionPrice))} className={`min-w-[148px] rounded-xl border p-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${isAvail ? 'border-emerald-200 bg-emerald-50/70 hover:border-emerald-500' : 'border-amber-200 bg-amber-50/60 hover:border-amber-500'}`}>
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-gray-800">{option.code || option.cabin || option.name}</span>
                      <span className="font-extrabold text-gray-900 text-sm">{formatCurrency(optionPrice)}</span>
                    </div>
                    <div className={`font-bold text-xs mt-2 ${isAvail ? 'text-emerald-700' : 'text-amber-700'}`}>{availStatus || (item.availableSeats ? `${item.availableSeats} seats left` : 'Instant Select')}</div>
                    {option.availability?.count && (
                      <div className="text-[10px] font-semibold text-gray-500">
                        {availStatus === 'AVAILABLE'
                          ? `${option.availability.count} ${isTrain ? 'berths' : type === 'hotels' ? 'rooms' : 'seats'} open`
                          : `Position #${option.availability.count}`}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0 lg:min-w-[155px]">
            <div className="text-left lg:text-right">
              <div className="text-[11px] font-semibold text-gray-500 uppercase">
                {travellers > 1 ? `Total (${paxSummary})` : 'Starting from'}
              </div>
              <div className="text-2xl font-black text-gray-900">{formatCurrency(price)}</div>
              {rawPrice?.amount > 0 && children > 0 && type !== 'hotels' && (
                <div className="text-[10px] font-semibold text-slate-600">
                  IRCTC Full Berth Fare: ₹{Math.round(rawPrice.amount)}/pax (no platform discount)
                </div>
              )}
            </div>
            <button type="button" onClick={() => handleSelect(selectionFor(type, item, price))} className="bg-[#0055FF] text-white rounded-full px-6 py-3 text-sm font-bold hover:bg-blue-700 h-max focus:outline-none focus:ring-2 focus:ring-blue-500 whitespace-nowrap">
              {providerMeta.live ? 'Continue to payment' : type === 'hotels' ? 'Book on SAFARA' : 'Book & Pay'}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-[#f5f6f8] pb-20">
      <header className="bg-white py-4 px-6 md:px-8 flex flex-wrap gap-4 justify-between items-center shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-gray-900"><ArrowLeft size={18} /> SAFARA</Link>
          <CrossAppNav light />
        </div>
        <nav className="flex bg-gray-100 rounded-full p-1 overflow-x-auto">
          {Object.entries(labels).map(([key, label]) => {
            const TabIcon = iconByType[key];
            return <Link key={key} to={`/${key}/results`} className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm ${type === key ? 'bg-black text-white' : 'text-gray-600'}`}><TabIcon size={16} /> {label}</Link>;
          })}
        </nav>
      </header>
      <main className="max-w-[1400px] mx-auto px-4 md:px-6 mt-6">
        {status === 'success' && !providerMeta.live && <div className="mb-4"><ModeBanner /></div>}
        {providerMeta.live && providerMeta.message && (
          <div className="mb-4 rounded-2xl px-4 py-3 text-sm font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200">
            {providerMeta.message}
          </div>
        )}
        {checkoutError && (
          <div className="mb-4 rounded-2xl px-4 py-3 text-sm font-semibold bg-red-50 text-red-700 border border-red-200">
            {checkoutError}
          </div>
        )}
        <section className="bg-white rounded-[32px] p-5 shadow-sm mb-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center"><Icon size={22} /></div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{labels[type]} results</h1>
                <p className="text-sm text-gray-500">{routeSummary}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => changeDate(-1)} className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50" type="button">Previous day</button>
              <button onClick={() => changeDate(1)} className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50" type="button">Next day</button>
            </div>
          </div>
        </section>
        {(() => {
          const comparisonPanel = comparisons.length > 0 && (
            <section aria-label="Partner price comparison" className="bg-white rounded-[28px] p-5 shadow-sm border border-gray-100 mb-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Partner Price Comparison ({labels[type]})</h2>
                  <p className="text-xs text-gray-500">Estimated market benchmarks (partner B2B APIs require commercial credentials) — pay directly on SAFARA at official tariff without platform discounts.</p>
                </div>
                <Link to="/booking/review" className="text-xs font-bold text-blue-600 hover:underline">Full comparison view</Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {comparisons.map((partner) => {
                  const totalPartnerInr = Math.round(partner.estimatedInr * fareMultiplier);
                  return (
                  <div
                    key={partner.id}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 ${
                      partner.isCheapest ? 'border-emerald-500 bg-emerald-50/40' : 'border-gray-200 bg-gray-50/50'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-bold text-sm text-gray-900">
                          <PartnerLogo partner={partner} size={24} />
                          <span className="truncate">{partner.name}</span>
                        </span>
                        {partner.isCheapest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                            <Sparkles size={10} /> Cheapest
                          </span>
                        )}
                      </div>
                      <div className="text-xl font-black text-gray-900">
                        ₹{totalPartnerInr.toLocaleString('en-IN')}
                        {travellers > 1 && <span className="ml-1.5 text-[11px] font-semibold text-gray-500">for {travellers}</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect({
                          type,
                          id: partner.id,
                          price: totalPartnerInr,
                          title: `${labels[type]} — ${partner.name} Rate Match (${travellers} pax)`,
                          summary: routeSummary,
                          dateLabel: `Total ₹${totalPartnerInr.toLocaleString('en-IN')} (${travellers} ${travellers === 1 ? 'person' : 'people'})`,
                        })
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <CreditCard size={13} />
                      <span>Pay on SAFARA</span>
                    </button>
                  </div>
                );
                })}
              </div>
            </section>
          );

          return (
            <>
              {compareMode && comparisonPanel}
              <div className="flex flex-col lg:flex-row gap-6">
                <aside className="lg:w-[280px] shrink-0">
                  <div className="bg-white rounded-[24px] p-5 shadow-sm sticky top-4">
                    <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Filter size={18} /> Filter results</h2>
                    <label className="flex items-center gap-2 text-sm font-semibold mb-4"><input type="checkbox" checked={availabilityOnly} onChange={(event) => setAvailabilityOnly(event.target.checked)} />Available options</label>
                    <label className="block text-xs font-bold uppercase text-gray-500 mb-2">Class / cabin</label>
                    <select value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)} className="w-full rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold mb-4">
                      <option value="all">All</option>
                      {['SL', '3A', '2A', '1A', 'CC', 'EC', 'Economy', 'Business'].map((item) => <option key={item}>{item}</option>)}
                    </select>
                    <label className="block text-xs font-bold uppercase text-gray-500 mb-2">Sort</label>
                    <select value={sort} onChange={(event) => setSort(event.target.value)} className="w-full rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold">
                      <option value="recommended">Recommended</option>
                      <option value="departure">Departure</option>
                      <option value="duration">Duration</option>
                      <option value="fare">Fare</option>
                    </select>
                  </div>
                </aside>
                <section className="flex-1 space-y-4">
                  {status === 'loading' && <div className="bg-white rounded-[24px] p-8 text-gray-600 font-semibold flex items-center gap-2"><SlidersHorizontal size={18} /> Searching {labels[type].toLowerCase()}...</div>}
                  {status === 'error' && <div className="bg-white rounded-[24px] p-8"><h2 className="font-bold text-lg text-gray-900">We couldn't load {labels[type].toLowerCase()} right now.</h2><p className="text-gray-500 mt-2">{error}</p><button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-full bg-[#0055FF] text-white px-5 py-3 font-semibold">Try again</button></div>}
                  {status === 'success' && visibleItems.length === 0 && <div className="bg-white rounded-[24px] p-8"><h2 className="font-bold text-lg text-gray-900">No results match these filters.</h2><p className="text-gray-500 mt-2">Your search is preserved. Try changing the date or filters.</p></div>}
                  {status === 'success' && visibleItems.map(renderCard)}
                  {!compareMode && comparisonPanel}
                </section>
              </div>
            </>
          );
        })()}
      </main>
      <HandoffModal selection={handoffSelection} onClose={() => setHandoffSelection(null)} />
    </div>
  );
};

export default ResultsPage;
