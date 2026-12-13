import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import DestinationCard from './DestinationCard';
import { useDestinationContext } from './DestinationContext';

export default function DestinationMarquee({ destinations, direction }) {
  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const originalGroupRef = useRef(null);
  
  const [repeatCount, setRepeatCount] = useState(1);
  const [isVisible, setIsVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  
  const { isVideoModalOpen } = useDestinationContext();
  
  const animationRef = useRef(null);
  const progressRef = useRef(0);

  const setupAnimation = () => {
    if (!trackRef.current || !originalGroupRef.current) return;
    
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (animationRef.current) {
        animationRef.current.cancel();
        animationRef.current = null;
      }
      return;
    }

    const origGroup = originalGroupRef.current;
    const dupGroup = trackRef.current.children[1];
    if (!origGroup || !dupGroup || origGroup.children.length === 0) return;

    const firstCard = origGroup.children[0];
    let nextUniqueCard;
    
    if (repeatCount > 1) {
      nextUniqueCard = origGroup.children[destinations.length];
    } else {
      nextUniqueCard = dupGroup.children[0];
    }

    if (!firstCard || !nextUniqueCard) return;

    const distance = nextUniqueCard.getBoundingClientRect().left - firstCard.getBoundingClientRect().left;
    if (distance <= 0) return;

    const speed = 60; // 60 pixels per second
    const duration = (distance / speed) * 1000;

    console.log(`Region distance: ${distance}px, calculated duration: ${duration / 1000}s`);

    const keyframes = direction === 'left'
      ? [ { transform: 'translateX(0px)' }, { transform: `translateX(-${distance}px)` } ]
      : [ { transform: `translateX(-${distance}px)` }, { transform: 'translateX(0px)' } ];

    if (animationRef.current) {
      const timing = animationRef.current.effect.getComputedTiming();
      const currentDuration = timing.duration || 1;
      let progress = (animationRef.current.currentTime / currentDuration) % 1;
      if (!isNaN(progress)) progressRef.current = progress;
      animationRef.current.cancel();
    }

    const animation = trackRef.current.animate(keyframes, {
      duration: duration,
      iterations: Infinity,
      easing: 'linear'
    });

    animation.currentTime = progressRef.current * duration;
    animationRef.current = animation;
    
    if (!isVisible || isVideoModalOpen || isHovered) {
      animation.pause();
    }
  };

  useLayoutEffect(() => {
    if (containerRef.current && originalGroupRef.current && destinations.length > 0) {
      const containerWidth = containerRef.current.offsetWidth || window.innerWidth;
      const currentOrigWidth = originalGroupRef.current.offsetWidth;
      if (currentOrigWidth > 0 && containerWidth > 0) {
        const singleSetWidth = currentOrigWidth / repeatCount;
        if (singleSetWidth > 0) {
          const neededCopies = Math.max(1, Math.ceil(containerWidth / singleSetWidth) + 1);
          if (neededCopies > repeatCount) {
            setRepeatCount(neededCopies);
            return;
          }
        }
      }
    }

    setupAnimation();
    
    return () => {
      if (animationRef.current) {
        animationRef.current.cancel();
        animationRef.current = null;
      }
    };
  }, [repeatCount, destinations, direction]);

  useLayoutEffect(() => {
    if (animationRef.current) {
      if (!isVisible || isVideoModalOpen || isHovered) {
        animationRef.current.pause();
      } else {
        animationRef.current.play();
      }
    }
  }, [isVisible, isVideoModalOpen, isHovered]);

  useLayoutEffect(() => {
    if (!containerRef.current || !originalGroupRef.current) return;

    let timeoutId;
    let widthCache = {
      container: containerRef.current.offsetWidth,
      original: originalGroupRef.current.offsetWidth
    };

    const resizeObserver = new ResizeObserver((entries) => {
      let hasWidthChanged = false;
      for (let entry of entries) {
        if (entry.target === containerRef.current && entry.contentRect.width !== widthCache.container) {
          hasWidthChanged = true;
          widthCache.container = entry.contentRect.width;
        }
        if (entry.target === originalGroupRef.current && entry.contentRect.width !== widthCache.original) {
          hasWidthChanged = true;
          widthCache.original = entry.contentRect.width;
        }
      }

      if (!hasWidthChanged) return;

      if (animationRef.current) {
        animationRef.current.pause();
        const timing = animationRef.current.effect.getComputedTiming();
        const currentDuration = timing.duration || 1;
        let progress = (animationRef.current.currentTime / currentDuration) % 1;
        if (!isNaN(progress)) progressRef.current = progress;
      }
      
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        if (!containerRef.current || !originalGroupRef.current) return;
        
        const containerWidth = containerRef.current.offsetWidth || window.innerWidth;
        const currentOrigWidth = originalGroupRef.current.offsetWidth;
        if (currentOrigWidth > 0 && containerWidth > 0) {
          const singleSetWidth = currentOrigWidth / repeatCount;
          if (singleSetWidth > 0) {
            const neededCopies = Math.max(1, Math.ceil(containerWidth / singleSetWidth) + 1);
            if (neededCopies !== repeatCount) {
              setRepeatCount(neededCopies);
              return;
            }
          }
        }
        setupAnimation();
      }, 150);
    });

    resizeObserver.observe(containerRef.current);
    resizeObserver.observe(originalGroupRef.current);

    return () => {
      resizeObserver.disconnect();
      clearTimeout(timeoutId);
    };
  }, [repeatCount]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0 }
    );
    
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, []);

  // Hover detection using closest region-row
  useEffect(() => {
    if (!containerRef.current) return;
    const regionRow = containerRef.current.closest('.region-row');
    if (!regionRow) return;

    const handleMouseEnter = () => setIsHovered(true);
    const handleMouseLeave = () => setIsHovered(false);

    regionRow.addEventListener('mouseenter', handleMouseEnter);
    regionRow.addEventListener('mouseleave', handleMouseLeave);
    regionRow.addEventListener('focusin', handleMouseEnter);
    regionRow.addEventListener('focusout', handleMouseLeave);

    return () => {
      regionRow.removeEventListener('mouseenter', handleMouseEnter);
      regionRow.removeEventListener('mouseleave', handleMouseLeave);
      regionRow.removeEventListener('focusin', handleMouseEnter);
      regionRow.removeEventListener('focusout', handleMouseLeave);
    };
  }, []);

  const RepeatedDestinations = ({ prefix }) => (
    <>
      {Array.from({ length: repeatCount }).map((_, rIndex) => (
        <React.Fragment key={`${prefix}-${rIndex}`}>
          {destinations.map((dest, i) => (
            <DestinationCard key={`${prefix}-${rIndex}-${i}`} dest={dest} />
          ))}
        </React.Fragment>
      ))}
    </>
  );

  return (
    <div className="marquee-container" ref={containerRef}>
      <div 
        className="marquee-track" 
        ref={trackRef}
        // Fallback for reduced motion is still handled by CSS classes if needed, 
        // but we removed the animation classes from here.
      >
        {/* First Half (Original) */}
        <div ref={originalGroupRef} style={{ display: 'flex', gap: '1.5rem', width: 'max-content' }}>
          <RepeatedDestinations prefix="orig" />
        </div>
        
        {/* Second Half (Duplicate) */}
        <div aria-hidden="true" style={{ display: 'flex', gap: '1.5rem', width: 'max-content' }}>
          <RepeatedDestinations prefix="dup" />
        </div>
      </div>
    </div>
  );
}
