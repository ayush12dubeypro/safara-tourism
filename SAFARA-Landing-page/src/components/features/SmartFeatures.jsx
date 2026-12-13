import React from 'react';
import { MapPin, ShieldAlert, AlertTriangle, Building, CreditCard, Activity } from 'lucide-react';
import { features } from '../../data/features';
import { appLinks } from '../../config/appLinks';

const iconMap = {
  '01': MapPin,
  '02': Activity,
  '03': AlertTriangle,
  '04': Building,
  '05': CreditCard,
  '06': ShieldAlert
};

const featureHrefMap = {
  '01': appLinks.safetyMonitoring,
  '02': appLinks.safetyReport,
  '03': appLinks.safetySos,
  '04': appLinks.safetyContacts,
  '05': appLinks.dashboard,
  '06': appLinks.smartPlanning,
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
          const href = featureHrefMap[feature.id] || appLinks.safetyCenter;
          return (
            <button
              key={feature.id}
              type="button"
              className="feature-card"
              onClick={() => { window.location.href = href; }}
              style={{ cursor: 'pointer', textAlign: 'left' }}
            >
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
