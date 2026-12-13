import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const BookingPage = ({ title = 'Booking Review' }) => (
  <div className="min-h-screen bg-[#f5f6f8]">
    <header className="bg-white py-4 px-6 shadow-sm">
      <Link to="/" className="font-bold text-gray-900 flex items-center gap-2"><ArrowLeft size={18} /> SAFARA</Link>
    </header>
    <main className="max-w-4xl mx-auto px-4 py-10">
      <section className="bg-white rounded-[32px] p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-gray-900 mb-3">{title}</h1>
        <p className="text-gray-600">The booking flow is ready for provider revalidation and hosted payment integration. In demo/handoff mode, SAFARA does not collect card data or fabricate confirmations.</p>
        <div className="mt-6 grid sm:grid-cols-3 gap-3 text-sm font-semibold">
          {['Review selection', 'Traveller details', 'Provider revalidation'].map((step) => <div key={step} className="rounded-2xl bg-gray-50 p-4">{step}</div>)}
        </div>
      </section>
    </main>
  </div>
);

export default BookingPage;
