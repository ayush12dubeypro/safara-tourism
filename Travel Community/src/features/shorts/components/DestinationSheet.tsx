'use client';

import { X, Map, Calendar, Clock, Banknote } from 'lucide-react';
import { Destination } from '../types/shorts.types';

export default function DestinationSheet({ destination, onClose }: { destination: Destination, onClose: () => void }) {
  return (
    <div className="absolute inset-x-0 bottom-0 top-[40%] bg-gray-900 rounded-t-2xl z-40 flex flex-col pointer-events-auto border-t border-gray-700 shadow-2xl transition-transform">
      <div className="flex justify-between items-start p-4 border-b border-gray-800">
        <div>
          <h3 className="text-xl text-white font-bold">{destination.name}</h3>
          <p className="text-sm text-gray-400">{destination.state ? `${destination.state}, ` : ''}{destination.country}</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-white bg-black/40 rounded-full p-2">
          <X className="w-5 h-5" />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col bg-gray-800 p-3 rounded-xl">
            <span className="text-gray-400 text-xs flex items-center gap-1 mb-1"><Calendar className="w-3 h-3"/> Best Season</span>
            <span className="text-white text-sm font-semibold">{destination.bestSeason || 'Year round'}</span>
          </div>
          <div className="flex flex-col bg-gray-800 p-3 rounded-xl">
            <span className="text-gray-400 text-xs flex items-center gap-1 mb-1"><Clock className="w-3 h-3"/> Duration</span>
            <span className="text-white text-sm font-semibold">{destination.recommendedDuration || '2-3 days'}</span>
          </div>
          <div className="flex flex-col bg-gray-800 p-3 rounded-xl col-span-2">
            <span className="text-gray-400 text-xs flex items-center gap-1 mb-1"><Banknote className="w-3 h-3"/> Avg Cost</span>
            <span className="text-white text-sm font-semibold">{destination.averageCost || 'Varies'}</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 mt-auto">
          <button className="w-full bg-white text-black font-semibold rounded-xl py-3 flex items-center justify-center gap-2">
            Explore Destination
          </button>
          <div className="flex gap-3">
            <button className="flex-1 bg-gray-800 text-white font-semibold rounded-xl py-3 flex items-center justify-center gap-2 hover:bg-gray-700">
              <Map className="w-4 h-4"/> View Map
            </button>
            <button className="flex-1 bg-gray-800 text-white font-semibold rounded-xl py-3 flex items-center justify-center gap-2 hover:bg-gray-700">
              Add to Trip
            </button>
          </div>
          <button className="w-full bg-blue-600/20 text-blue-400 font-semibold rounded-xl py-3 flex items-center justify-center gap-2 hover:bg-blue-600/30">
            Ask SAFARA AI
          </button>
        </div>
      </div>
    </div>
  );
}
