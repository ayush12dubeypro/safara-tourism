import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CreditCard, ShieldCheck, Sparkles } from 'lucide-react';
import { CrossAppNav } from '../components/Header';
import PartnerLogo from '../components/booking/PartnerLogo';
import SafaraDirectCheckout from '../components/booking/SafaraDirectCheckout';

const SERVICE_TABS = ['hotels', 'flights', 'buses', 'trains'];

const BookingPage = ({ title = 'Market Price Comparison & SAFARA Direct Booking' }) => {
  const [service, setService] = useState('hotels');
  const [city, setCity] = useState('Goa');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedCheckout, setSelectedCheckout] = useState(null);

  const loadComparison = async (targetService = service, targetCity = city) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/compare/${targetService}?city=${encodeURIComponent(targetCity)}`);
      const json = await res.json();
      if (json.ok) {
        setData(json);
        if (json.cheapestPartner) {
          setSelectedCheckout({
            partner: json.cheapestPartner,
            partnerName: json.cheapestPartner.name,
            title: `${targetCity} ${targetService.slice(0, -1).toUpperCase()} — SAFARA Direct (${json.cheapestPartner.name} Rate Match)`,
            destination: targetCity,
            service: targetService,
            amountInr: json.cheapestPartner.estimatedInr,
          });
        }
      }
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
      <header className="bg-white py-4 px-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="font-bold text-gray-900 flex items-center gap-2"><ArrowLeft size={18} /> SAFARA</Link>
        <CrossAppNav light />
        <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full flex items-center gap-1.5">
          <ShieldCheck size={14} /> SAFARA Direct Checkout
        </span>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <section className="bg-white rounded-[32px] p-8 shadow-sm space-y-5">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{title}</h1>
            <p className="text-sm text-gray-600">
              Compare prices shown with partner logos (MakeMyTrip, Booking.com, Goibibo, redBus, IRCTC) side-by-side and complete booking and payment directly on SAFARA without leaving the app.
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
            <div className="text-xs text-blue-900 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5">
              Market benchmark shown for transparency — select any option below to pay and confirm directly on SAFARA.
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            {(data?.comparisons || []).map((partner) => {
              const isSelected = selectedCheckout?.partner?.id === partner.id;
              return (
                <div
                  key={partner.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-500/20'
                      : partner.isCheapest
                        ? 'border-emerald-500 bg-emerald-50/40'
                        : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <PartnerLogo partner={partner} size={28} />
                        <h2 className="font-bold text-gray-900 text-base">{partner.name}</h2>
                      </div>
                      {partner.isCheapest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                          <Sparkles size={12} /> Cheapest Pick
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600">{partner.specialty}</p>
                    <div className="text-2xl font-extrabold text-gray-900 pt-1">
                      ₹{partner.estimatedInr.toLocaleString('en-IN')}
                      <span className="text-xs font-normal text-gray-500 ml-1">market rate</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCheckout({
                        partner,
                        partnerName: partner.name,
                        title: `${city} ${service.slice(0, -1).toUpperCase()} — Book on SAFARA (${partner.name} Match)`,
                        destination: city,
                        service,
                        amountInr: partner.estimatedInr,
                      })
                    }
                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white ${
                      isSelected ? 'bg-[#0055FF] hover:bg-blue-700' : 'bg-slate-900 hover:bg-slate-800'
                    }`}
                  >
                    <CreditCard size={15} />
                    <span>{isSelected ? 'Selected — Pay Below' : 'Select & Pay on SAFARA'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          <SafaraDirectCheckout item={selectedCheckout} />
        </section>
      </main>
    </div>
  );
};

export default BookingPage;
