import React from 'react';
import { popularDestinations } from '../data/mockData';
import { ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DestinationCards = ({ activeMode }) => {
  const modeKey = activeMode.toLowerCase();
  const destinations = popularDestinations[modeKey] || popularDestinations.trains;

  return (
    <div className="w-full pt-8">
      <div className="flex justify-between items-end mb-8">
        <div>
          <p className="text-gray-500 font-medium mb-1">Popular {activeMode} Routes in India</p>
          <h2 className="text-[32px] font-bold text-gray-900 tracking-tight">Popular Destinations</h2>
        </div>
        <button className="px-6 py-2 rounded-full border border-gray-200 text-sm font-semibold hover:bg-gray-50 transition-colors bg-white shadow-sm">
          View All
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div 
          key={activeMode}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4 }}
          className="flex gap-4 overflow-x-auto pb-6 snap-x hide-scrollbar"
        >
          {destinations.map((dest) => (
            <div key={dest.id} className="min-w-[220px] md:min-w-[240px] rounded-[32px] overflow-hidden flex flex-col group snap-start cursor-pointer shadow-sm hover:shadow-xl transition-all duration-300 bg-white border border-gray-100">
              
              {/* Image Section - No HTML text because it's baked into the cropped images! */}
              <div className="h-[280px] relative overflow-hidden">
                <img src={dest.image} alt={dest.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>

              {/* Bottom White Section */}
              <div className="h-[60px] bg-white flex items-center justify-center font-bold text-sm text-gray-900 gap-2">
                <span>{dest.count} {dest.type}</span>
                <ArrowRight size={16} />
              </div>

            </div>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default DestinationCards;
