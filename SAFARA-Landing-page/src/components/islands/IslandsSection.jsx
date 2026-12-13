import React from 'react';
import generatedManifest from '../../data/destinations.generated.json';
import DestinationCard from '../destinations/DestinationCard';

export default function IslandsSection() {
  const islands = generatedManifest['islands'] || [];
  
  if (islands.length === 0) return null;

  return (
    <section className="container section-wrapper">
      <div className="section-title-wrap">
        <h2 className="section-title">India’s Islands</h2>
      </div>
      
      <div className="islands-grid">
        {islands.map((island, i) => (
          <DestinationCard key={i} dest={island} large={true} />
        ))}
      </div>
    </section>
  );
}
