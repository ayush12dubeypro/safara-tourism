import React from 'react';
import generatedManifest from '../../data/destinations.generated.json';
import DestinationMarquee from './DestinationMarquee';

export default function DestinationRegions() {
  const regions = [
    { id: 'north', label: 'North India', direction: 'left' },
    { id: 'east', label: 'East India', direction: 'right' },
    { id: 'west', label: 'West India', direction: 'left' },
    { id: 'south', label: 'South India', direction: 'right' }
  ];

  return (
    <section className="container section-wrapper" id="explore-india">
      <div className="section-title-wrap">
        <p className="section-subtitle">Explore India</p>
        <h2 className="section-title">Discover the beauty of every state</h2>
      </div>
      
      {regions.map((region) => {
        const destinations = generatedManifest[region.id] || [];
        if (destinations.length === 0) return null;

        return (
          <div key={region.id} className="region-row">
            <div className="region-header">
              <h3 className="region-title">{region.label}</h3>
            </div>
            <DestinationMarquee 
              destinations={destinations} 
              direction={region.direction} 
            />
          </div>
        );
      })}
    </section>
  );
}
