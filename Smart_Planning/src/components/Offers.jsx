import React from 'react';
import { offers } from '../data/mockData';

const Offers = () => {
  return (
    <div className="w-full mt-24 mb-16">
      <div className="flex justify-between items-end mb-8">
        <div>
          <p className="text-gray-500 font-medium mb-1">Offers for you</p>
          <h2 className="text-3xl font-bold text-gray-900">Best offers for you</h2>
        </div>
        <button className="px-6 py-2 rounded-full border border-gray-300 font-medium hover:bg-gray-50 transition-colors bg-white shadow-sm">
          View All
        </button>
      </div>

      <div className="flex gap-6 overflow-x-auto pb-6 snap-x hide-scrollbar">
        {offers.map((offer) => (
          <div key={offer.id} className={`min-w-[320px] md:min-w-[400px] h-[200px] rounded-3xl p-8 flex flex-col justify-center relative overflow-hidden snap-start cursor-pointer transition-transform hover:-translate-y-1 shadow-sm ${offer.bg}`}>
            <div className="relative z-10 w-2/3">
              {offer.bank && (
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-red-600 text-white font-bold flex items-center justify-center rounded text-[10px]">H</div>
                  <span className="font-bold text-gray-800 text-sm">{offer.bank}</span>
                </div>
              )}
              <h3 className="text-3xl font-bold text-gray-900 mb-2 leading-tight">{offer.title}</h3>
              <p className="text-gray-700 text-sm font-medium leading-snug mb-4">{offer.subtitle}</p>
              
              {offer.code && (
                <div className="bg-red-50 text-red-600 px-3 py-1 rounded-md text-xs font-bold w-max">
                  Code {offer.code}
                </div>
              )}
            </div>
            
            {/* Decorative background shape */}
            <div className="absolute right-0 bottom-0 w-32 h-32 bg-white/20 rounded-tl-full"></div>
            {offer.image && (
                <img src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=200&h=200" alt="offer" className="absolute right-0 bottom-0 h-full object-cover w-32 rounded-l-3xl shadow-lg mix-blend-multiply opacity-80" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Offers;
