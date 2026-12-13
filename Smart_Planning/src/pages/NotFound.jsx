import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center p-4">
    <section className="bg-white rounded-[32px] p-8 shadow-sm max-w-md text-center">
      <h1 className="text-3xl font-bold text-gray-900">Page not found</h1>
      <p className="text-gray-500 mt-2">That SAFARA route does not exist yet.</p>
      <Link to="/" className="inline-flex mt-6 rounded-full bg-[#0055FF] text-white px-6 py-3 font-semibold">Back to home</Link>
    </section>
  </div>
);

export default NotFound;
