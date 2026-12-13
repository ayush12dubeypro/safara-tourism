import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { getProviderForType, isAllowedBookingUrl } from '../../config/providers';

const HandoffModal = ({ selection, onClose }) => {
  const [continuing, setContinuing] = useState(false);
  const closeRef = useRef(null);
  const provider = selection ? getProviderForType(selection.type) : null;

  useEffect(() => {
    if (!selection) return undefined;
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selection, onClose]);

  if (!selection || !provider) return null;

  const continueBooking = () => {
    if (!isAllowedBookingUrl(provider.bookingUrl)) return;
    sessionStorage.setItem('safara:lastSelection', JSON.stringify(selection));
    setContinuing(true);
    window.open(provider.bookingUrl, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => setContinuing(false), 700);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="handoff-title"
        className="bg-white rounded-[28px] shadow-2xl w-full max-w-lg p-6"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 id="handoff-title" className="text-2xl font-bold text-gray-900">Continue securely with {provider.name}</h2>
            <p className="text-sm text-gray-500 mt-1">Your SAFARA search has been preserved in this browser session.</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="rounded-full p-2 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" aria-label="Close handoff dialog">
            <X size={20} />
          </button>
        </div>

        <div className="rounded-2xl bg-gray-50 p-4 space-y-2 text-sm">
          <div className="font-bold text-gray-900">{selection.title}</div>
          <div className="text-gray-600">{selection.summary}</div>
          <div className="text-gray-600">{selection.dateLabel}</div>
        </div>

        <p className="text-sm text-gray-600 mt-4">
          Final booking, payment, cancellation, and provider confirmations happen on {provider.name}. SAFARA will not show an external booking as confirmed unless an authorized integration verifies it.
        </p>

        <div className="flex justify-end gap-3 mt-6">
          <button type="button" onClick={onClose} className="px-5 py-3 rounded-full border border-gray-200 font-semibold hover:bg-gray-50">Cancel</button>
          <button
            type="button"
            disabled={continuing}
            onClick={continueBooking}
            className="px-5 py-3 rounded-full bg-[#0055FF] text-white font-semibold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
          >
            <ExternalLink size={18} />
            {continuing ? 'Opening...' : `Continue to ${provider.name}`}
          </button>
        </div>
      </section>
    </div>
  );
};

export default HandoffModal;
