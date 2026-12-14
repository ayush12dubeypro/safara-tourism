import React from 'react';
import { Link } from 'react-router-dom';
import { Home, LayoutDashboard, ShieldCheck, Users } from 'lucide-react';

export const APP_URLS = {
  landing: (import.meta.env.VITE_LANDING_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  dashboard: `${(import.meta.env.VITE_DASHBOARD_URL || 'http://localhost:5178').replace(/\/+$/, '')}/dashboard`,
  safetyCenter: (import.meta.env.VITE_SAFETY_CENTER_URL || 'http://localhost:5175').replace(/\/+$/, ''),
  community: `${(import.meta.env.VITE_TRAVEL_COMMUNITY_URL || 'http://localhost:5177').replace(/\/+$/, '')}/community`,
};

export function CrossAppNav({ light = false }) {
  const pillClass = light
    ? 'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 transition-colors'
    : 'inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors';

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="SAFARA platform navigation">
      <a href={APP_URLS.landing} className={pillClass}>
        <Home size={14} />
        <span>Landing</span>
      </a>
      <a href={APP_URLS.dashboard} className={pillClass}>
        <LayoutDashboard size={14} />
        <span>Dashboard</span>
      </a>
      <a href={APP_URLS.safetyCenter} className={pillClass}>
        <ShieldCheck size={14} />
        <span>Safety</span>
      </a>
      <a href={APP_URLS.community} className={pillClass}>
        <Users size={14} />
        <span>Community</span>
      </a>
    </div>
  );
}

const Header = () => {
  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 px-4 md:px-6 py-3 flex flex-wrap justify-between items-center gap-3 bg-slate-950/80 backdrop-blur-md border-b border-white/15 text-white shadow-sm">
      <div className="flex items-center gap-4">
        <a href={APP_URLS.landing} className="text-xl md:text-2xl font-black tracking-wide hover:opacity-90">
          SAFARA
        </a>
        <CrossAppNav />
      </div>

      <div className="flex items-center gap-4 md:gap-6 text-xs md:text-sm font-medium">
        <Link to="/my-trips" className="flex items-center gap-2 border border-white/30 rounded-full px-4 py-1.5 backdrop-blur-sm hover:bg-white/10 transition-colors">
          <span>MY SAFARA</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-5">
          <Link to="/travel-planning" className="hover:text-white/80 transition-colors uppercase">Plan</Link>
          <Link to="/nearby" className="hover:text-white/80 transition-colors uppercase">Nearby</Link>
          <Link to="/booking/review" className="hover:text-white/80 transition-colors uppercase">Compare</Link>
          <Link to="/help" className="hover:text-white/80 transition-colors uppercase">Support</Link>
          <Link to="/pnr-status" className="hover:text-white/80 transition-colors uppercase">PNR</Link>
          <Link to="/train-status" className="hover:text-white/80 transition-colors uppercase">Status</Link>
          <Link to="/seat-availability" className="hover:text-white/80 transition-colors uppercase">Seats</Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
