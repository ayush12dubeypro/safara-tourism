import React, { useState } from 'react';
import { appLinks } from '../../config/appLinks';

// TODO: Supply YouTube ID
const YOUTUBE_VIDEO_ID = ""; 

export default function HowSafaraWorks() {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <section className="container section-wrapper" id="how-it-works" style={{ padding: '0', overflow: 'hidden' }}>
      <div className="video-grid">
        <div className="video-steps">
          <div className="section-title-wrap">
            <p className="section-subtitle">Demo</p>
            <h2 className="section-title">How SAFARA Works</h2>
          </div>
          
          <div className="video-steps-inner">
            <div className="video-step">
              <span className="step-number">1</span>
              <div>
                <span className="step-title">Create Profile</span>
                <span className="step-desc">Register securely using digital identity verification.</span>
              </div>
            </div>
            <div className="video-step">
              <span className="step-number">2</span>
              <div>
                <span className="step-title">Select Destination</span>
                <span className="step-desc">Pick your destination and set up geofencing alerts.</span>
              </div>
            </div>
            <div className="video-step">
              <span className="step-number">3</span>
              <div>
                <span className="step-title">Travel Safely</span>
                <span className="step-desc">Receive real-time risk intelligence and emergency support.</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div 
            className="youtube-facade" 
            style={{ 
              position: 'relative', 
              width: '100%', 
              aspectRatio: '16/9', 
              borderRadius: '2rem', 
              overflow: 'hidden',
              backgroundColor: 'var(--deep-navy)',
              boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
              cursor: isPlaying ? 'default' : 'pointer'
            }}
            onClick={() => {
              if (!isPlaying) {
                setIsPlaying(true);
              }
            }}
          >
            {!isPlaying ? (
              <>
                <img 
                  src="/images/hero/poster.jpg" 
                  alt="How SAFARA Works Poster" 
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  loading="lazy"
                />
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(0,0,0,0.3)'
                }}>
                  <button 
                    aria-label="Play How SAFARA Works demo"
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(0, 0, 0, 0.7)',
                      border: '2px solid white',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                  </button>
                </div>
              </>
            ) : YOUTUBE_VIDEO_ID ? (
              <iframe 
                width="100%" 
                height="100%" 
                src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1`} 
                title="How SAFARA Works Demo"
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen
                loading="lazy"
                style={{ position: 'absolute', top: 0, left: 0 }}
              ></iframe>
            ) : (
              <div style={{
                position: 'absolute',
                inset: 0,
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: '1rem',
                color: 'white',
                background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '1.25rem' }}>SAFARA Live Platform Tour</strong>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setIsPlaying(false); }}
                    style={{ background: 'rgba(255,255,255,0.18)', border: 0, color: 'white', borderRadius: '999px', padding: '0.35rem 0.85rem', cursor: 'pointer' }}
                  >
                    Close
                  </button>
                </div>
                <p style={{ margin: 0, opacity: 0.9, fontSize: '0.95rem' }}>
                  Jump straight into any live SAFARA module right now:
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <a href={appLinks.smartPlanning} className="btn-primary" style={{ textDecoration: 'none' }}>Smart Planning &amp; Nearby</a>
                  <a href={appLinks.safetyCenter} style={{ background: '#dc2626', color: 'white', padding: '0.6rem 1rem', borderRadius: '999px', textDecoration: 'none', fontWeight: 600 }}>Safety Center &amp; Voice SOS</a>
                  <a href={appLinks.travelCommunity} style={{ background: 'rgba(255,255,255,0.16)', color: 'white', padding: '0.6rem 1rem', borderRadius: '999px', textDecoration: 'none', fontWeight: 600 }}>Travel Community</a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
