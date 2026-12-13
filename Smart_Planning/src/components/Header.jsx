import React from 'react';
import { Link } from 'react-router-dom';

const Header = () => {
  return (
    <header className="absolute top-0 w-full z-50 px-6 py-6 flex justify-between items-center text-white">
      <div className="flex-1">
        <Link to="/" className="text-2xl font-black tracking-wide">SAFARA</Link>
      </div>
      
      <div className="flex items-center gap-8 text-sm font-medium">
        <Link to="/my-trips" className="flex items-center gap-2 border border-white/30 rounded-full px-5 py-2 backdrop-blur-sm hover:bg-white/10 transition-colors">
          <span>MY SAFARA</span>
        </Link>
        
        <nav className="hidden md:flex items-center gap-6">
          <Link to="/travel-planning" className="hover:text-white/80 transition-colors uppercase">Plan</Link>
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
