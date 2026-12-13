import React, { lazy, Suspense, useState } from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import QuickLinks from '../components/QuickLinks';
import DestinationCards from '../components/DestinationCards';
import Offers from '../components/Offers';
import Footer from '../components/Footer';

const NearbyDeviceSection = lazy(() => import('../components/NearbyDeviceSection'));

const Home = () => {
  const [activeMode, setActiveMode] = useState('Trains');

  return (
    <div className="w-full relative bg-[#f5f6f8]">
      <Header />
      <Hero activeMode={activeMode} setActiveMode={setActiveMode} />
      
      <div className="max-w-[1400px] mx-auto px-6 py-12 space-y-16">
        {activeMode === 'Trains' && (
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <QuickLinks />
          </div>
        )}
        
        <DestinationCards activeMode={activeMode} />

        <Suspense fallback={null}>
          <NearbyDeviceSection />
        </Suspense>
        
        {activeMode === 'Trains' && (
          <div className="w-full my-12 cursor-pointer hover:opacity-95 transition-opacity">
            <img 
              src="/assets/images/train-banner.png" 
              alt="Train at a glance 2025" 
              className="w-full h-auto"
            />
          </div>
        )}
        
        <Offers activeMode={activeMode} />
        
        <div className="bg-gradient-to-r from-[#D95D24] to-[#F1A25B] rounded-[32px] relative h-[320px] flex items-center shadow-md mt-16 mb-8">
          <div className="pl-16 relative z-10 w-1/2">
            <h2 className="text-[40px] leading-tight font-bold text-white mb-4">Your journey,<br/>Just a Tap Away</h2>
            <p className="text-white/90 text-sm mb-8 w-4/5">Search great deals on train, flights, hotels and more with one easy search</p>
            <div className="flex gap-4">
              <img src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" alt="App Store" className="h-[42px] cursor-pointer hover:opacity-90 transition-opacity" />
              <img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Google Play" className="h-[42px] cursor-pointer hover:opacity-90 transition-opacity" />
            </div>
          </div>

          <div className="absolute right-0 bottom-0 h-[400px] w-1/2 flex justify-center items-end">
             <div className="relative w-[300px] h-[360px]">
                {/* Back phone */}
                <div className="absolute top-12 left-0 w-[180px] h-[380px] bg-white rounded-[32px] border-[6px] border-black overflow-hidden shadow-2xl">
                   <div className="bg-[#fb792b] text-white p-4 text-center text-xs font-bold">SAFARA RAIL</div>
                   <div className="grid grid-cols-3 gap-2 p-4">
                      {[...Array(9)].map((_,i) => <div key={i} className="aspect-square bg-gray-100 rounded-lg"></div>)}
                   </div>
                </div>
                {/* Front phone */}
                <div className="absolute top-0 right-0 w-[200px] h-[400px] bg-[#fb792b] rounded-[36px] border-[8px] border-black overflow-hidden shadow-2xl flex flex-col items-center justify-center">
                   <div className="absolute top-0 w-24 h-6 bg-black rounded-b-xl"></div>
                   <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg">
                     <span className="text-[#fb792b] font-black text-2xl">S</span>
                   </div>
                   <div className="mt-4 text-white font-bold text-sm text-center leading-tight">SAFARA Travel</div>
                </div>
             </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Home;
