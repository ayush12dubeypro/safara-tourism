'use client';

import { useEffect, useState } from 'react';
import { seedDatabase } from '@/features/shorts/services/seed.service';
import CommunityTabs from '@/features/community/components/CommunityTabs';
import { Users, Sparkles, MessageCircle, MapPin } from 'lucide-react';

export default function CommunityPage() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        await seedDatabase();
        setIsReady(true);
      } catch (err) {
        console.error("Failed to seed db", err);
      }
    }
    init();
  }, []);

  if (!isReady) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-black"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col pb-24 w-full bg-gray-50">
      {/* Premium Hero Section */}
      <section className="relative w-full h-[520px] md:h-[620px] flex flex-col justify-center items-center text-center px-4 overflow-hidden bg-black shadow-[0_15px_40px_rgba(0,0,0,0.04)] z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img 
          src="/community-india-hero.png" 
          alt="Indian travel community hero" 
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        
        {/* Dark overlay for text readability only - NO bottom white fog */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-transparent z-0 pointer-events-none"></div>

        <div className="relative z-10 flex flex-col items-center max-w-3xl mx-auto text-white mt-8 md:mt-12">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-1.5 rounded-full text-sm font-medium mb-6 border border-white/20">
            <Sparkles className="w-4 h-4 text-yellow-300" /> 1.2K Travelers Online
          </div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 drop-shadow-lg">
            Where journeys <br/> become conversations.
          </h1>
          <p className="text-lg md:text-xl font-medium text-gray-100 mb-10 max-w-2xl drop-shadow-md">
            Discover real traveler experiences, share your journey, and meet people heading your way.
          </p>
          
          {/* Quick Stats Integrated in Hero - Enhanced Glassmorphism */}
          <div className="flex gap-4 md:gap-8 bg-[rgba(20,20,20,0.28)] backdrop-blur-[16px] border border-white/20 p-4 md:px-8 rounded-3xl shadow-lg">
             <HeroStat value="148" label="Discussions" icon={<MessageCircle className="w-4 h-4" />} />
             <div className="w-px bg-white/30"></div>
             <HeroStat value="83" label="Reviews" icon={<MapPin className="w-4 h-4" />} />
             <div className="w-px bg-white/30"></div>
             <HeroStat value="1.2K" label="Travelers" icon={<Users className="w-4 h-4" />} />
          </div>
        </div>
      </section>

      {/* Main Content Area - Tabs straddle the line exactly */}
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-[48px] relative z-20">
        <CommunityTabs />
      </div>
    </div>
  );
}

function HeroStat({ value, label, icon }: { value: string, label: string, icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-2">
      <div className="p-2 bg-white/20 rounded-full">
        {icon}
      </div>
      <div className="flex flex-col text-left">
        <span className="font-bold text-lg leading-tight">{value}</span>
        <span className="text-xs font-medium text-gray-300 uppercase tracking-wider">{label}</span>
      </div>
    </div>
  );
}
