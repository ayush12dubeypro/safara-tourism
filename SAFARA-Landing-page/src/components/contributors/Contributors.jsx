import React from 'react';
import { Linkedin, Github } from 'lucide-react';
import { contributors } from '../../data/contributors';

export default function Contributors() {
  return (
    <section className="container section-wrapper" id="contributors">
      <div className="section-title-wrap" style={{ textAlign: 'center' }}>
        <p className="section-subtitle">Team</p>
        <h2 className="section-title">Our Contributors</h2>
      </div>

      <div className="contributors-grid">
        {contributors.map((person, i) => (
          <div key={i} className="contributor-card">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <img src={person.image} alt={person.name} className="contributor-img" loading="lazy" decoding="async" />
            </div>
            
            <div className="contributor-info" style={{ textAlign: 'center' }}>
              <h3>{person.name}</h3>
              <p className="contributor-role">{person.role}</p>
              {person.skills && <p className="contributor-skills">{person.skills}</p>}
              
              {(person.linkedin || person.github) && (
                <div className="contributor-socials" style={{ justifyContent: 'center' }}>
                  {person.linkedin && (
                    <a href={person.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${person.name}'s LinkedIn`}>
                      <Linkedin size={16} />
                    </a>
                  )}
                  {person.github && (
                    <a href={person.github} target="_blank" rel="noopener noreferrer" aria-label={`${person.name}'s GitHub`}>
                      <Github size={16} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
