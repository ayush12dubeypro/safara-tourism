import React, { useRef } from 'react';
import { useDestinationContext } from './DestinationContext';

export default function DestinationCard({ dest, large }) {
  const cardRef = useRef(null);
  const { openDestination, originElement, selectedDestination } = useDestinationContext();

  const handleClick = () => {
    if (cardRef.current && dest) {
      const rect = cardRef.current.getBoundingClientRect();
      openDestination(dest, rect, cardRef.current);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  if (!dest) return null;

  const isSelected = !!selectedDestination && originElement === cardRef.current;

  return (
    <div 
      className={`dest-card ${large ? 'large' : ''} ${isSelected ? 'is-selected' : ''}`}
      ref={cardRef}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Watch video of ${dest.name}`}
    >
      <img src={dest.poster} alt={dest.alt} loading="eager" decoding="async" />
      <div className="dest-card-overlay">
        <h3 className="dest-card-title">{dest.name}</h3>
        {dest.subtitle && <p className="dest-card-subtitle">{dest.subtitle}</p>}
      </div>
    </div>
  );
}
