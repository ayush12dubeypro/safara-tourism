import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { popularDestinations } from '../data/mockData';
import { ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function destinationHref(activeMode, dest) {
  const modeKey = activeMode.toLowerCase();
  if (modeKey === 'flights') {
    return `/flights/results?from=BOM&fromName=Mumbai&to=${encodeURIComponent(dest.code || 'DEL')}&toName=${encodeURIComponent(dest.name)}`;
  }
  if (modeKey === 'hotels') {
    return `/hotels/results?cityName=${encodeURIComponent(dest.city || dest.name)}&city=${encodeURIComponent((dest.city || dest.name).toUpperCase())}`;
  }
  if (modeKey === 'bus') {
    return `/buses/results?from=MUMBAI&fromName=Mumbai&to=${encodeURIComponent(dest.code || dest.name)}&toName=${encodeURIComponent(dest.name)}`;
  }
  return `/trains/results?from=MMCT&fromName=Mumbai%20Central&to=${encodeURIComponent(dest.code || 'NDLS')}&toName=${encodeURIComponent(dest.name)}`;
}

const DestinationCards = ({ activeMode }) => {
  const [expanded, setExpanded] = useState(false);
  const modeKey = activeMode.toLowerCase();
  const destinations = popularDestinations[modeKey] || popularDestinations.trains;
  const displayed = expanded ? destinations : destinations.slice(0, 5);

  return (
    <div className="w-full pt-8">
      <div className="flex justify-between items-end mb-8">
        <div>
          <p className="text-gray-500 font-medium mb-1">Popular {activeMode} Routes</p>
          <h2 className="text-[32px] font-bold text-gray-900 tracking-tight">Popular Destinations</h2>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="px-6 py-2 rounded-full border border-gray-200 text-sm font-semibold hover:bg-gray-50 transition-colors bg-white shadow-sm"
        >
          {expanded ? 'Show Less' : `View All (${destinations.length})`}
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeMode}-${expanded ? 'all' : 'row'}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.35 }}
          className={expanded ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 pb-6' : 'flex gap-4 overflow-x-auto pb-6 snap-x hide-scrollbar'}
        >
          {displayed.map((dest) => (
            <Link
              key={dest.id}
              to={destinationHref(activeMode, dest)}
              className="min-w-[220px] md:min-w-[240px] rounded-[32px] overflow-hidden flex flex-col group snap-start cursor-pointer shadow-sm hover:shadow-xl transition-all duration-300 bg-white border border-gray-100"
            >
              <div className="h-[280px] relative overflow-hidden bg-slate-200">
                <img
                  src={dest.image}
                  alt={`${dest.name}, ${dest.state}`}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {!dest.bakedText && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 text-white">
                    <div className="text-lg font-extrabold leading-tight">{dest.name}</div>
                    <div className="text-xs font-medium text-white/85">{dest.state}</div>
                  </div>
                )}
              </div>

              <div className="h-[60px] bg-white flex items-center justify-center font-bold text-sm text-gray-900 gap-2">
                <span>{dest.count} {dest.type}</span>
                <ArrowRight size={16} />
              </div>
            </Link>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default DestinationCards;
