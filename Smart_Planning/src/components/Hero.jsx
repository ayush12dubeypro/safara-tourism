import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Train, Plane, Bus, Hotel } from 'lucide-react';
import SearchWidget from './SearchWidget';

const tabs = [
  { id: 'Trains', label: 'Trains', icon: Train },
  { id: 'Flights', label: 'Flights', icon: Plane },
  { id: 'Bus', label: 'Bus', icon: Bus },
  { id: 'Hotels', label: 'Hotels', icon: Hotel },
];

const backgrounds = {
  Trains: "/assets/videos/trains.mp4",
  Flights: "/assets/videos/flights.mp4",
  Bus: "/assets/videos/bus.mp4",
  Hotels: "/assets/videos/hotels.mp4",
};

const Hero = ({ activeMode, setActiveMode }) => {
  return (
    <div className="relative w-full min-h-[620px] md:min-h-[700px] flex flex-col items-center justify-center pt-24 pb-10">
      <div className="absolute inset-0 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.video
            key={activeMode}
            src={backgrounds[activeMode]}
            autoPlay
            loop
            muted
            playsInline
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-black/40"></div>
      </div>

      <div className="relative z-10 text-center text-white mt-10 mb-8 px-4">
        <h1 className="text-5xl md:text-7xl font-bold mb-4 tracking-tight">Your journey,<br/>Just a Tap Away</h1>
        <p className="text-lg md:text-xl text-white/90">Search great deals on train, flights, hotels and more on your fingertips</p>
      </div>

      <div className="relative z-[60] w-full max-w-5xl px-4 flex flex-col items-center">
        <div className="flex bg-white rounded-full p-1.5 mb-6 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeMode === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveMode(tab.id)}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-bold text-sm transition-all duration-300 ${
                  isActive ? 'bg-black text-white' : 'text-gray-500 hover:text-black'
                }`}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <SearchWidget activeMode={activeMode} />
      </div>
    </div>
  );
};

export default Hero;
