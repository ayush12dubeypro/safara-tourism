import React from 'react';
import { BOOKING_MODE } from '../../config/providers';

const ModeBanner = () => {
  const isDemo = BOOKING_MODE === 'demo';
  return (
    <div className={`rounded-2xl px-4 py-3 text-sm font-semibold ${isDemo ? 'bg-amber-50 text-amber-900 border border-amber-200' : 'bg-blue-50 text-blue-900 border border-blue-200'}`}>
      {isDemo
        ? 'DEMO MODE - results are sample data and are not live.'
        : 'Independent SAFARA interface. Booking may continue through configured external providers.'}
    </div>
  );
};

export default ModeBanner;
