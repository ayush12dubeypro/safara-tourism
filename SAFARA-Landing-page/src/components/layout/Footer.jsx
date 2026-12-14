import React from 'react';
import { ShieldAlert, Play, Camera, MessageCircle, Briefcase } from 'lucide-react';
import { appLinks } from '../../config/appLinks';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div>
          <div className="footer-brand">
            <ShieldAlert size={24} /> SAFARA
          </div>
          <p className="footer-desc">
            AI-Powered Smart Tourism & Safety Platform for secure & memorable journeys across India.
          </p>
        </div>
        
        <div>
          <h3 className="footer-heading">Platform</h3>
          <div className="footer-links">
            <a href="#explore-india">Explore India</a>
            <a href="#safety-features">Safety Features</a>
            <a href={appLinks.profile}>Digital Tourist ID</a>
            <a href={appLinks.travelCommunity}>Community</a>
          </div>
        </div>

        <div>
          <h3 className="footer-heading">Support</h3>
          <div className="footer-links">
            <a href={appLinks.help}>Help Center</a>
            <a href={appLinks.safetySos}>Emergency</a>
            <a href="mailto:support@safara.app">Contact Us</a>
            <a href={appLinks.safetyReport}>Report an Issue</a>
          </div>
        </div>

        <div>
          <h3 className="footer-heading">Project</h3>
          <div className="footer-links">
            <a href="#how-it-works">About SAFARA</a>
            <a href="#contributors">Contributors</a>
            <a href={appLinks.help}>Documentation</a>
            <a href={appLinks.profile}>Privacy Policy</a>
            <a href={appLinks.admin}>Owner Admin</a>
          </div>
        </div>

        <div>
          <h3 className="footer-heading">Connect With Us</h3>
          <div className="footer-socials">
            <a href="https://linkedin.com" aria-label="LinkedIn"><Briefcase size={14} /></a>
            <a href="https://instagram.com" aria-label="Instagram"><Camera size={14} /></a>
            <a href="https://twitter.com" aria-label="Twitter"><MessageCircle size={14} /></a>
            <a href="https://youtube.com" aria-label="YouTube"><Play size={14} /></a>
          </div>
        </div>
      </div>
      
      <div className="footer-bottom">
        <p>© 2026 SAFARA. All rights reserved.</p>
        <p>Made with care for Safe & Smart Tourism</p>
      </div>
    </footer>
  );
}
