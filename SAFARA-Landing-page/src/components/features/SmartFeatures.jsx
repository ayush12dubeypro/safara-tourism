import React from 'react';
import { MapPin, ShieldAlert, AlertTriangle, Building, CreditCard, Activity } from 'lucide-react';
import { features } from '../../data/features';

const iconMap = {
  '01': MapPin,
  '02': Activity,
  '03': AlertTriangle,
  '04': Building,
  '05': CreditCard,
  '06': ShieldAlert
};

export default function SmartFeatures() {
  return (
    <section className="container section-wrapper" id="safety-features">
      <div className="section-title-wrap" style={{ textAlign: 'center' }}>
        <p className="section-subtitle">Features</p>
        <h2 className="section-title">SAFARA Smart Features</h2>
      </div>

      <div className="features-grid">
        {features.map((feature) => {
          const Icon = iconMap[feature.id];
          return (
            <button key={feature.id} type="button" className="feature-card">
              <div className="feature-icon-wrap" style={{ backgroundColor: '#eff6ff', color: 'var(--safara-blue)' }}>
                {Icon && <Icon size={24} color="var(--safara-blue)" />}
              </div>
              <div>
                <span className="feature-title">{feature.title}</span>
                <span className="feature-desc">{feature.description}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
