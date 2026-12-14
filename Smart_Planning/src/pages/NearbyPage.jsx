import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CrossAppNav } from '../components/Header';
import NearbyDeviceSection from '../components/NearbyDeviceSection';

export default function NearbyPage() {
  return (
    <div className="min-h-screen bg-[#f5f6f8] pb-16">
      <header className="bg-white py-4 px-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="font-bold text-gray-900 flex items-center gap-2">
          <ArrowLeft size={18} /> SAFARA
        </Link>
        <CrossAppNav light />
      </header>
      <main className="max-w-6xl mx-auto px-4 md:px-6 pt-8">
        <NearbyDeviceSection />
      </main>
    </div>
  );
}
