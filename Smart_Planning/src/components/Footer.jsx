import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-[#f7f9fc] pt-16 pb-8 border-t border-gray-200 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-12 md:gap-24 mb-16">
        <div className="flex-1">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-2xl bg-[#0055FF] text-white flex items-center justify-center font-black text-xl">S</div>
            <div>
              <h3 className="font-bold text-gray-900 text-lg leading-tight">SAFARA<br/>Unified Travel</h3>
            </div>
          </div>
          
          <div className="mt-8 flex bg-white rounded-full border border-gray-200 overflow-hidden w-full max-w-sm focus-within:border-blue-500 transition-colors">
            <input type="email" placeholder="Your Email" className="px-6 py-3 w-full outline-none" />
            <button className="bg-blue-600 text-white px-6 flex items-center justify-center hover:bg-blue-700 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
            </button>
          </div>
          
          <div className="flex gap-4 mt-8">
            <img src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" alt="App Store" className="h-10 cursor-pointer opacity-80 hover:opacity-100 transition-opacity" />
            <img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Google Play" className="h-10 cursor-pointer opacity-80 hover:opacity-100 transition-opacity" />
          </div>
        </div>
        
        <div className="flex-2 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h4 className="font-bold text-gray-900 mb-6">Popular Cities</h4>
            <ul className="space-y-4 text-gray-500 text-sm">
              {['Delhi', 'Mumbai', 'Chennai', 'Kolkata', 'Bangalore', 'Amritsar', 'Agra', 'Goa'].map((city) => <li key={city}><Link to={`/hotels/results?city=${city.toUpperCase()}&cityName=${city}`} className="hover:text-blue-600">{city}</Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-gray-900 mb-6">Services</h4>
            <ul className="space-y-4 text-gray-500 text-sm">
              <li><Link to="/hotels/results" className="hover:text-blue-600">Hotels</Link></li>
              <li><Link to="/flights/results" className="hover:text-blue-600">Flights</Link></li>
              <li><Link to="/trains/results" className="hover:text-blue-600">Trains</Link></li>
              <li><Link to="/buses/results" className="hover:text-blue-600">Buses</Link></li>
              <li><Link to="/help" className="hover:text-blue-600">Provider Handoff</Link></li>
              <li><Link to="/pnr-status" className="hover:text-blue-600">PNR Status</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-gray-900 mb-6">Partners</h4>
            <ul className="space-y-4 text-gray-500 text-sm">
              <li><Link to="/help" className="hover:text-blue-600">Rail providers</Link></li>
              <li><Link to="/help" className="hover:text-blue-600">Flight providers</Link></li>
              <li><Link to="/help" className="hover:text-blue-600">Bus providers</Link></li>
              <li><Link to="/help" className="hover:text-blue-600">Hotel providers</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-gray-900 mb-6">About Us</h4>
            <ul className="space-y-4 text-gray-500 text-sm">
              <li><Link to="/help" className="hover:text-blue-600">About SAFARA</Link></li>
              <li><Link to="/help" className="hover:text-blue-600">FAQs</Link></li>
              <li><Link to="/help" className="hover:text-blue-600">Privacy</Link></li>
              <li><Link to="/help" className="hover:text-blue-600">Terms</Link></li>
            </ul>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center text-sm text-gray-400 pt-8 border-t border-gray-200">
        <p>© 2026 SAFARA. Independent travel interface prototype.</p>
        <p>Bookings may be fulfilled through external providers.</p>
      </div>
    </footer>
  );
};

export default Footer;
