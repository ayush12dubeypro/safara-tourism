import React, { useState } from 'react';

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
              if (YOUTUBE_VIDEO_ID && !isPlaying) {
                setIsPlaying(true);
              } else if (!YOUTUBE_VIDEO_ID) {
                console.warn("YouTube ID must be supplied.");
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
            ) : (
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
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
