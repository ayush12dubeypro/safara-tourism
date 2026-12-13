import React, { useEffect, useRef, useState, useLayoutEffect } from 'react';
import { useDestinationContext } from './DestinationContext';

export default function DestinationVideoModal() {
  const { selectedDestination, originRect, isVideoModalOpen, closeDestination, fullyCloseDestination } = useDestinationContext();
  
  const overlayRef = useRef(null);
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const progressPathRef = useRef(null);
  const progressGlowRef = useRef(null);
  const requestRef = useRef();
  
  const [isClosing, setIsClosing] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  
  const [pathData, setPathData] = useState("");

  // Resize observer to generate accurate custom path
  useLayoutEffect(() => {
    if (!containerRef.current) return;
    
    const updatePath = () => {
      if (!containerRef.current) return;
      // Inset by 2px to prevent clipping
      const pad = 2;
      const { clientWidth: cw, clientHeight: ch } = containerRef.current;
      const w = cw - pad * 2;
      const h = ch - pad * 2;
      // Get border radius from computed style, approx 32px (2rem)
      const computedStyle = window.getComputedStyle(containerRef.current);
      const originalR = parseInt(computedStyle.borderRadius) || 32;
      const r = originalR - pad;
      
      const d = `
        M ${w + pad} ${h/2 + pad}
        L ${w + pad} ${h - r + pad}
        A ${r} ${r} 0 0 1 ${w - r + pad} ${h + pad}
        L ${r + pad} ${h + pad}
        A ${r} ${r} 0 0 1 ${pad} ${h - r + pad}
        L ${pad} ${r + pad}
        A ${r} ${r} 0 0 1 ${r + pad} ${pad}
        L ${w - r + pad} ${pad}
        A ${r} ${r} 0 0 1 ${w + pad} ${r + pad}
        Z
      `.replace(/\s+/g, ' ').trim();
      
      setPathData(d);
    };

    updatePath();
    const ro = new ResizeObserver(updatePath);
    ro.observe(containerRef.current);
    
    return () => ro.disconnect();
  }, [isVideoModalOpen, isClosing]);

  // Focus trap
  useEffect(() => {
    if (!isVideoModalOpen) return;
    
    const focusableElements = containerRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusableElements || focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTab = (e) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === lastElement) {
            firstElement.focus();
            e.preventDefault();
          }
        }
      }
    };
    
    document.addEventListener('keydown', handleTab);
    firstElement.focus();
    
    return () => {
      document.removeEventListener('keydown', handleTab);
    };
  }, [isVideoModalOpen]);

  // Escape key to close
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && isVideoModalOpen && !isClosing) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isVideoModalOpen, isClosing]);

  // Lock body scroll
  useEffect(() => {
    if (isVideoModalOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    } else {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    };
  }, [isVideoModalOpen]);

  // Opening animation
  useEffect(() => {
    if (isVideoModalOpen && !isClosing && containerRef.current && originRect) {
      const container = containerRef.current;
      
      const targetWidth = Math.min(window.innerWidth * 0.76, 1050);
      let targetHeight = (targetWidth * 9) / 16;
      
      if (window.innerWidth < 768) {
        const mw = window.innerWidth - 24;
        targetHeight = (mw * 9) / 16;
      }
      
      const targetX = (window.innerWidth - (window.innerWidth < 768 ? window.innerWidth - 24 : targetWidth)) / 2;
      const targetY = (window.innerHeight - targetHeight) / 2;
      
      const animation = container.animate([
        {
          transform: `translate(${originRect.left}px, ${originRect.top}px)`,
          width: `${originRect.width}px`,
          height: `${originRect.height}px`,
          borderRadius: '1.75rem',
          boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)'
        },
        {
          transform: `translate(${targetX}px, ${targetY}px)`,
          width: `${window.innerWidth < 768 ? window.innerWidth - 24 : targetWidth}px`,
          height: `${targetHeight}px`,
          borderRadius: '2rem',
          boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.5)'
        }
      ], {
        duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards'
      });
      
      return () => animation.cancel();
    }
  }, [isVideoModalOpen, isClosing, originRect]);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    closeDestination();
    
    if (videoRef.current) {
      videoRef.current.pause();
    }
    
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    
    if (containerRef.current && originRect) {
      const container = containerRef.current;
      const currentRect = container.getBoundingClientRect();
      
      const animation = container.animate([
        {
          transform: `translate(${currentRect.left}px, ${currentRect.top}px)`,
          width: `${currentRect.width}px`,
          height: `${currentRect.height}px`,
          borderRadius: '2rem'
        },
        {
          transform: `translate(${originRect.left}px, ${originRect.top}px)`,
          width: `${originRect.width}px`,
          height: `${originRect.height}px`,
          borderRadius: '1.75rem'
        }
      ], {
        duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards'
      });
      
      animation.onfinish = () => {
        setIsClosing(false);
        setIsVideoLoaded(false);
        setHasError(false);
        if (videoRef.current) {
          videoRef.current.removeAttribute('src');
          videoRef.current.load();
        }
        fullyCloseDestination();
      };
    } else {
      setIsClosing(false);
      setIsVideoLoaded(false);
      setHasError(false);
      fullyCloseDestination();
    }
  };

  const onVideoLoaded = () => {
    setIsVideoLoaded(true);
    if (videoRef.current) {
      videoRef.current.play().catch(() => {
        console.warn("Autoplay rejected, user must interact");
      });
    }
  };

  const onVideoError = () => {
    setHasError(true);
  };

  const updateProgress = () => {
    if (!videoRef.current) return;
    const { currentTime, duration } = videoRef.current;
    if (duration > 0) {
      const progress = currentTime / duration;
      const offset = 1 - progress;
      if (progressPathRef.current) {
        progressPathRef.current.style.strokeDashoffset = offset;
      }
      if (progressGlowRef.current) {
        progressGlowRef.current.style.strokeDashoffset = offset;
      }
    }
    requestRef.current = requestAnimationFrame(updateProgress);
  };

  useEffect(() => {
    if (isVideoModalOpen && !isClosing && videoRef.current) {
      const video = videoRef.current;
      
      const handlePlay = () => {
        requestRef.current = requestAnimationFrame(updateProgress);
      };
      const handlePause = () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
      };
      const handleSeeked = () => {
        updateProgress();
      };
      
      video.addEventListener('play', handlePlay);
      video.addEventListener('pause', handlePause);
      video.addEventListener('seeked', handleSeeked);
      
      return () => {
        video.removeEventListener('play', handlePlay);
        video.removeEventListener('pause', handlePause);
        video.removeEventListener('seeked', handleSeeked);
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
      };
    }
  }, [isVideoModalOpen, isClosing]);

  const onVideoEnded = () => {
    if (progressPathRef.current) {
      progressPathRef.current.style.strokeDashoffset = 0;
    }
    if (progressGlowRef.current) {
      progressGlowRef.current.style.strokeDashoffset = 0;
    }
    setTimeout(() => {
      handleClose();
    }, 200);
  };

  if (!selectedDestination && !isClosing) return null;
  const targetDest = selectedDestination;

  return (
    <div 
      className={`destination-modal-overlay ${isVideoModalOpen && !isClosing ? 'open' : ''}`}
      ref={overlayRef}
      onClick={(e) => {
        if (e.target === overlayRef.current) handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="destination-modal-container" ref={containerRef}>
        <button 
          className="destination-modal-close" 
          onClick={handleClose}
          aria-label={`Close ${targetDest?.name} video`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
        
        <svg className="destination-modal-progress" preserveAspectRatio="none">
          {pathData && (
            <>
              <path 
                d={pathData}
                fill="none" 
                stroke="rgba(255,255,255,0.16)" 
                strokeWidth="1" 
                strokeLinecap="round"
              />
              <path 
                ref={progressGlowRef}
                d={pathData}
                fill="none" 
                stroke="#FF1F1F" 
                strokeWidth="7" 
                strokeLinecap="round"
                pathLength="1"
                style={{ 
                  strokeDasharray: 1, 
                  strokeDashoffset: 1,
                  opacity: 0.25,
                  filter: 'blur(5px)'
                }}
              />
              <path 
                ref={progressPathRef}
                d={pathData}
                fill="none" 
                stroke="#FF2D2D" 
                strokeWidth="3" 
                strokeLinecap="round"
                pathLength="1"
                style={{ 
                  strokeDasharray: 1, 
                  strokeDashoffset: 1
                }}
              />
            </>
          )}
        </svg>
        
        <div className="destination-modal-inner">
          <img 
            src={targetDest?.poster} 
            alt={targetDest?.alt} 
            className={`destination-modal-poster ${isVideoLoaded && !isClosing ? 'hidden' : ''}`} 
          />
          
          {hasError && (
            <div className="destination-modal-error">
              <p>Video unavailable</p>
            </div>
          )}

          {!isClosing && targetDest && (
            <video
              ref={videoRef}
              className={`destination-modal-video ${isVideoLoaded ? 'visible' : ''}`}
              controls
              playsInline
              preload="metadata"
              poster={targetDest.poster}
              onLoadedData={onVideoLoaded}
              onError={onVideoError}
              onEnded={onVideoEnded}
            >
              <source src={targetDest.video} type="video/mp4" />
            </video>
          )}
        </div>
      </div>
    </div>
  );
}
