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
import { appLinks } from './config/appLinks';

function App() {
  const [authMode, setAuthMode] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const closeAuth = useCallback(() => setAuthMode(null), []);

  useEffect(() => {
    let active = true;
    fetch(`${appLinks.authApi}/api/auth/session`, { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (active && payload?.user) {
          setCurrentUser(payload.user);
        } else if (active) {
          const requestedMode = new URLSearchParams(window.location.search).get('auth');
          if (requestedMode === 'login' || requestedMode === 'register') {
            setAuthMode(requestedMode);
          }
        }
        if (window.location.search.includes('auth=')) {
          window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`);
        }
      })
      .catch(() => {});
    try {
      let vid = window.localStorage.getItem('safara_visitor_id');
      if (!vid) {
        vid = `v-${Math.random().toString(36).slice(2, 10)}`;
        window.localStorage.setItem('safara_visitor_id', vid);
      }
      fetch(`${appLinks.authApi}/api/metrics/visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: window.location.pathname || '/', visitorId: vid }),
      }).catch(() => {});
    } catch { /* ignore storage restrictions */ }
    return () => { active = false; };
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await fetch(`${appLinks.authApi}/api/auth/logout`, { method: 'POST', credentials: 'include' });
    } finally {
      setCurrentUser(null);
    }
  }, []);

  return (
    <DestinationProvider>
      <div className="app-container">
        <Navbar onOpenAuth={setAuthMode} user={currentUser} onSignOut={handleSignOut} />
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
