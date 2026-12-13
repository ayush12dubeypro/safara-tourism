import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import PartnerLogo from './PartnerLogo';
import SafaraDirectCheckout from './SafaraDirectCheckout';

const HandoffModal = ({ selection, onClose }) => {
  const [comparisons, setComparisons] = useState([]);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!selection) return undefined;
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);

    const serviceType = selection.type || 'hotels';
    const cityGuess = String(selection.summary || selection.title || 'India').split('->').pop().trim();
    fetch(`/api/compare/${encodeURIComponent(serviceType)}?city=${encodeURIComponent(cityGuess)}`)
      .then((res) => res.json())
      .then((json) => {
        if (json?.ok && Array.isArray(json.comparisons)) setComparisons(json.comparisons);
      })
      .catch(() => setComparisons([]));

    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selection, onClose]);

  if (!selection) return null;

  const amountMatch = String(selection.dateLabel || '').replace(/[^\d]/g, '');
  const itemPrice = Number(selection.price || amountMatch) || comparisons[0]?.estimatedInr || 1499;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="handoff-title"
        className="bg-white rounded-[28px] shadow-2xl w-full max-w-xl p-6 max-h-[90vh] overflow-y-auto space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="handoff-title" className="text-2xl font-bold text-gray-900">Compare &amp; Book Directly on SAFARA</h2>
            <p className="text-sm text-gray-500 mt-1">All payments and confirmations stay inside SAFARA — no redirect to external sites.</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="rounded-full p-2 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" aria-label="Close booking dialog">
            <X size={20} />
          </button>
        </div>

        <div className="rounded-2xl bg-gray-50 p-4 space-y-1 text-sm">
          <div className="font-bold text-gray-900">{selection.title}</div>
          <div className="text-gray-600">{selection.summary}</div>
          <div className="text-gray-600">{selection.dateLabel}</div>
        </div>

        {comparisons.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Market Price Comparison</div>
            <div className="grid grid-cols-2 gap-2">
              {comparisons.map((partner) => (
                <div key={partner.id} className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs">
                  <span className="flex items-center gap-2 font-semibold text-gray-800">
                    <PartnerLogo partner={partner} size={22} />
                    <span>{partner.name}</span>
                  </span>
                  <span className="font-bold text-gray-900">₹{partner.estimatedInr.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <SafaraDirectCheckout
          item={{
            title: selection.title,
            destination: selection.summary,
            service: selection.type,
            amountInr: itemPrice,
            partner: comparisons[0] || null,
            partnerName: comparisons[0]?.name || 'SAFARA Direct',
          }}
        />
      </section>
    </div>
  );
};

export default HandoffModal;
