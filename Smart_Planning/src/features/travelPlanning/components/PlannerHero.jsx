import React from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Map, ShieldCheck } from 'lucide-react';

const PlannerHero = () => (
  <section className="relative h-[420px] md:h-[520px] overflow-hidden flex items-center">
    <video src="/assets/videos/hotels.mp4" autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" />
    <div className="absolute inset-0 bg-black/50" />
    <motion.div
      className="relative z-10 max-w-[1400px] mx-auto px-6 w-full text-white"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55 }}
    >
      <div className="max-w-3xl">
        <div className="inline-flex items-center gap-2 bg-white/15 border border-white/20 rounded-full px-4 py-2 text-sm font-bold backdrop-blur-sm mb-5">
          <Map size={16} /> SAFARA Travel Planning
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[0.95]">Plan the whole journey, not just the ticket.</h1>
        <p className="text-lg md:text-xl text-white/90 mt-5 max-w-2xl">Build a day-wise itinerary, track documents, add safety check-ins, and keep bookings connected inside SAFARA.</p>
        <div className="flex flex-wrap gap-3 mt-8 text-sm font-bold">
          <span className="bg-white text-gray-900 rounded-full px-4 py-2 flex items-center gap-2"><CalendarDays size={16} /> Itinerary builder</span>
          <span className="bg-white text-gray-900 rounded-full px-4 py-2 flex items-center gap-2"><ShieldCheck size={16} /> Safety center</span>
        </div>
      </div>
    </motion.div>
  </section>
);

export default PlannerHero;
