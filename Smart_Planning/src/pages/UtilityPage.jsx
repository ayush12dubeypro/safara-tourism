import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { CrossAppNav } from '../components/Header';
import { OFFICIAL_PROVIDERS } from '../config/providers';

const content = {
  '/pnr-status': { title: 'PNR Status', label: '10-digit PNR', placeholder: '1234567890', pattern: /^\d{10}$/, error: 'Enter exactly 10 digits.' },
  '/train-status': { title: 'Train Running Status', label: 'Train number or name', placeholder: '12952 Rajdhani Express', pattern: /^.{3,}$/, error: 'Enter at least 3 characters.' },
  '/seat-availability': { title: 'Seat Availability', label: 'Train number or route', placeholder: 'JWB to BDTS', pattern: /^.{3,}$/, error: 'Enter a train number or route.' },
  '/help': { title: 'Help & Support', label: 'Search help topics', placeholder: 'booking mode, handoff, demo data', pattern: /^.*$/, error: '' },
};

const UtilityPage = ({ kind }) => {
  const config = content[kind] || content['/help'];
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const valid = config.pattern.test(value.trim());

  return (
    <div className="min-h-screen bg-[#f5f6f8]">
      <header className="bg-white py-4 px-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="font-bold text-gray-900 flex items-center gap-2"><ArrowLeft size={18} /> SAFARA</Link>
        <CrossAppNav light />
      </header>
      <main className="max-w-3xl mx-auto px-4 py-10">
        <section className="bg-white rounded-[32px] p-8 shadow-sm">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{config.title}</h1>
          <p className="text-gray-500 mb-6">SAFARA can route this safely. Live provider results require authorized credentials and will not be faked.</p>
          <label htmlFor="utility-input" className="block text-sm font-bold text-gray-700 mb-2">{config.label}</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="utility-input"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={config.placeholder}
              className="flex-1 rounded-full border border-gray-200 px-5 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button type="button" onClick={() => setSubmitted(true)} className="rounded-full bg-[#0055FF] text-white px-6 py-3 font-semibold hover:bg-blue-700">Check</button>
          </div>
          {submitted && !valid && <p className="text-red-600 text-sm font-semibold mt-3">{config.error}</p>}
          {submitted && valid && (
            <div className="mt-6 rounded-2xl bg-blue-50 border border-blue-100 p-5">
              <h2 className="font-bold text-blue-950">Authorized provider required</h2>
              <p className="text-sm text-blue-900 mt-1">This environment is configured for demo/handoff behavior. Continue with the configured rail provider for live status.</p>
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
