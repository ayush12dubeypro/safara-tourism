import React, { useCallback, useEffect, useState } from 'react';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ParallaxExperience from './components/parallax/ParallaxExperience';
import DestinationRegions from './components/destinations/DestinationRegions';
import IslandsSection from './components/islands/IslandsSection';
import SmartFeatures from './components/features/SmartFeatures';
import Contributors from './components/contributors/Contributors';
import HowSafaraWorks from './components/video/HowSafaraWorks';
import { DestinationProvider } from './components/destinations/DestinationContext';
import DestinationVideoModal from './components/destinations/DestinationVideoModal';
import AuthDialog from './components/auth/AuthDialog';

function App() {
  const [authMode, setAuthMode] = useState(null);
  const closeAuth = useCallback(() => setAuthMode(null), []);

  useEffect(() => {
    const requestedMode = new URLSearchParams(window.location.search).get('auth');
    if (requestedMode === 'login' || requestedMode === 'register') {
      setAuthMode(requestedMode);
      window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`);
    }
  }, []);

  return (
    <DestinationProvider>
      <div className="app-container">
        <Navbar onOpenAuth={setAuthMode} />
        <ParallaxExperience />
        <main id="main-content">
          <DestinationRegions />
          <IslandsSection />
          <SmartFeatures />
          <Contributors />
          <HowSafaraWorks />
        </main>
        <Footer />
        <DestinationVideoModal />
        <AuthDialog mode={authMode} onClose={closeAuth} onModeChange={setAuthMode} />
      </div>
    </DestinationProvider>
  );
}

export default App;
