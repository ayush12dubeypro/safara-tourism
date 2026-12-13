import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, ShieldCheck, Sparkles } from 'lucide-react';

const SERVICE_TABS = ['hotels', 'flights', 'buses', 'trains'];

const BookingPage = ({ title = 'Partner Price Comparison & Booking Redirect' }) => {
  const [service, setService] = useState('hotels');
  const [city, setCity] = useState('Goa');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadComparison = async (targetService = service, targetCity = city) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/compare/${targetService}?city=${encodeURIComponent(targetCity)}`);
      const json = await res.json();
      if (json.ok) setData(json);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadComparison(service, city);
  }, [service]);

  return (
    <div className="min-h-screen bg-[#f5f6f8]">
      <header className="bg-white py-4 px-6 shadow-sm flex items-center justify-between">
        <Link to="/" className="font-bold text-gray-900 flex items-center gap-2"><ArrowLeft size={18} /> SAFARA</Link>
        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full flex items-center gap-1.5">
          <ShieldCheck size={14} /> Zero-Liability Partner Redirect
        </span>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <section className="bg-white rounded-[32px] p-8 shadow-sm space-y-5">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{title}</h1>
            <p className="text-sm text-gray-600">
              Compare estimated prices across MakeMyTrip, Booking.com, Goibibo, redBus, and IRCTC. SAFARA does not process payments or hold booking liability — you complete your booking directly on the trusted partner site.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {SERVICE_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setService(tab)}
                className={`px-4 py-2 rounded-xl text-sm font-bold capitalize ${
                  service === tab ? 'bg-slate-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadComparison(service, city);
            }}
            className="flex gap-3"
          >
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Destination city (e.g. Goa, Mumbai, Jaipur)"
              className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm"
            />
            <button type="submit" disabled={loading} className="rounded-xl bg-[#fb792b] px-5 py-2.5 text-sm font-bold text-white">
              {loading ? 'Comparing...' : 'Compare Prices'}
            </button>
          </form>

          {data?.fareDisclaimer && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              {data.fareDisclaimer}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            {(data?.comparisons || []).map((partner) => (
              <div
                key={partner.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                  partner.isCheapest ? 'border-emerald-500 bg-emerald-50/40' : 'border-gray-200 bg-white'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold text-gray-900 text-lg">{partner.name}</h2>
                    {partner.isCheapest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        <Sparkles size={12} /> Cheapest Pick
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600">{partner.specialty}</p>
                  <div className="text-2xl font-extrabold text-gray-900 pt-1">
                    ₹{partner.estimatedInr.toLocaleString('en-IN')}
                    <span className="text-xs font-normal text-gray-500 ml-1">est.</span>
                  </div>
                </div>
                <a
                  href={partner.redirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
                >
                  <span>Book on {partner.name}</span>
                  <ExternalLink size={15} />
                </a>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default BookingPage;
