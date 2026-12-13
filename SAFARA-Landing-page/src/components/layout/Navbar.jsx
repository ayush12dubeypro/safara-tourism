import React from 'react';
import { ShieldAlert, Menu } from 'lucide-react';
import { appLinks } from '../../config/appLinks';

export default function Navbar({ onOpenAuth, user, onSignOut }) {
  const openAuth = (event, mode) => {
    event.preventDefault();
    onOpenAuth(mode);
  };
  const firstName = user?.name ? user.name.split(/\s+/)[0] : '';

  return (
    <nav className="navbar">
      <div className="container">
        <a href="/" className="nav-brand">
          <ShieldAlert size={28} />
          SAFARA
        </a>
        
        {/* Desktop Links */}
        <div className="nav-links" style={{ display: 'none' }} id="desktop-nav">
          <a href={appLinks.smartPlanning} aria-label="Smart Planning">Plan Trip</a>
          <a href={appLinks.safetyCenter} aria-label="Safety Center">Safety</a>
          <a href={appLinks.travelCommunity} aria-label="Community">Community</a>
          {user ? (
            <>
              <a href={appLinks.dashboard} className="btn-primary" aria-label="Open Dashboard">
                Dashboard ({firstName})
              </a>
              <a
                href="#signout"
                onClick={(event) => {
                  event.preventDefault();
                  onSignOut?.();
                }}
                aria-label="Sign out"
              >
                Sign Out
              </a>
            </>
          ) : (
            <>
              <a href="#login" onClick={(event) => openAuth(event, 'login')} aria-label="Sign in">Sign In</a>
              <a href="#register" onClick={(event) => openAuth(event, 'register')} className="btn-primary" aria-label="Register">Register</a>
            </>
          )}
        </div>
        
        {user ? (
          <a href={appLinks.dashboard} className="mobile-menu-btn" aria-label="Open Dashboard" style={{ color: 'white', display: 'flex', fontSize: 13, fontWeight: 700, textDecoration: 'none' }} id="mobile-nav">
            Dashboard
          </a>
        ) : (
          <a href="#login" onClick={(event) => openAuth(event, 'login')} className="mobile-menu-btn" aria-label="Sign in" style={{ color: 'white', display: 'flex' }} id="mobile-nav">
            <Menu size={28} />
          </a>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @media (min-width: 768px) {
          #desktop-nav { display: flex !important; }
          #mobile-nav { display: none !important; }
        }
      `}} />
    </nav>
  );
}
