import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, PhoneCall, Shield, Volume2, VolumeX } from 'lucide-react';
import { MapPanel } from '../components/MapPanel';
import { audioAdapter } from '../lib/device';
import { formatCoordinates } from '../lib/utils';
import type { LocationSample } from '../types';

interface PublicSOSPayload {
  id: string;
  status: string;
  travelerName: string;
  message: string;
  createdAt: string;
  resolvedAt?: string;
  location: LocationSample | null;
  weather?: { condition?: string; temperatureC?: number; humidityPercent?: number } | null;
  batteryPercent: number | null;
  network: string;
}

const BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export function PublicSOSAlertPage({ token }: { token: string }) {
  const [alert, setAlert] = useState<PublicSOSPayload | null>(null);
  const [error, setError] = useState('');
  const [soundActive, setSoundActive] = useState(false);
  const [strobePhase, setStrobePhase] = useState(false);
  const spokenRef = useRef(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`${BASE}/public/sos-alert/${encodeURIComponent(token)}`);
        const json = await res.json();
        if (!res.ok || !json.ok) throw new Error(json?.error?.message || 'Alert link not found or expired.');
        if (active) {
          setAlert(json.data);
          setError('');
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load emergency alert.');
      }
    };
    void load();
    const poll = window.setInterval(load, 4000);
    return () => {
      active = false;
      window.clearInterval(poll);
    };
  }, [token]);

  const isEmergencyActive = Boolean(alert && !['resolved', 'cancelled'].includes(alert.status));

  useEffect(() => {
    if (!isEmergencyActive) {
      setStrobePhase(false);
      setSoundActive(false);
      audioAdapter.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      return;
    }
    const timer = window.setInterval(() => setStrobePhase((v) => !v), 550);
    return () => {
      window.clearInterval(timer);
      audioAdapter.stop();
    };
  }, [isEmergencyActive]);

  const playVoiceAndSiren = () => {
    if (!alert) return;
    if (soundActive) {
      audioAdapter.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      setSoundActive(false);
      return;
    }
    setSoundActive(true);
    void audioAdapter.start();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(
        `Emergency SOS Danger Alert from ${alert.travelerName}. ${alert.message}. Open live GPS tracking map immediately.`,
      );
      utter.rate = 0.96;
      window.speechSynthesis.speak(utter);
    }
  };

  useEffect(() => {
    if (isEmergencyActive && alert && !spokenRef.current) {
      spokenRef.current = true;
      void audioAdapter.start();
    }
  }, [isEmergencyActive, alert]);

  if (error) {
    return (
      <main className="share-viewer">
        <header>
          <div className="brand"><Shield className="brand-mark" /><span>SAFARA</span></div>
        </header>
        <div className="card share-error">
          <AlertTriangle />
          <h1>Emergency link unavailable</h1>
          <p>{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main
      className="share-viewer"
      style={
        isEmergencyActive
          ? {
              background: strobePhase ? '#fee2e2' : '#fff1f2',
              transition: 'background 0.25s ease',
              minHeight: '100vh',
            }
          : { background: '#ecfdf5', minHeight: '100vh' }
      }
    >
      <header>
        <div className="brand"><Shield className="brand-mark" /><span>SAFARA FAMILY SOS</span></div>
        <span
          style={{
            padding: '5px 12px',
            borderRadius: 999,
            fontWeight: 800,
            fontSize: 12,
            background: isEmergencyActive ? '#dc2626' : '#16a34a',
            color: '#fff',
          }}
        >
          {isEmergencyActive ? 'DANGER · LIVE SOS' : 'RESOLVED · SAFE'}
        </span>
      </header>

      {alert ? (
        <div style={{ display: 'grid', gap: 14, marginTop: 12 }}>
          <section
            className="card"
            style={{
              padding: 18,
              border: isEmergencyActive ? '3px solid #dc2626' : '2px solid #16a34a',
              background: isEmergencyActive && strobePhase ? '#dc2626' : '#ffffff',
              color: isEmergencyActive && strobePhase ? '#ffffff' : '#0f172a',
              transition: 'all 0.25s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {isEmergencyActive ? <AlertTriangle size={28} /> : <CheckCircle2 size={28} color="#16a34a" />}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, textTransform: 'uppercase' }}>
                    {isEmergencyActive ? 'URGENT DANGER ALERT' : 'SOS RESOLVED'}
                  </div>
                  <h2 style={{ margin: 0, fontSize: 22 }}>{alert.travelerName} Needs Immediate Help</h2>
                </div>
              </div>
              {isEmergencyActive && (
                <button
                  type="button"
                  onClick={playVoiceAndSiren}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 10,
                    border: '2px solid currentColor',
                    background: '#0f172a',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  {soundActive ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  <span>{soundActive ? 'Silence Receiver Alarm' : 'Play Siren & Voice Alert'}</span>
                </button>
              )}
            </div>

            <p style={{ marginTop: 12, marginBottom: 8, fontSize: 16, fontWeight: 700 }}>
              Message: &ldquo;{alert.message}&rdquo;
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, opacity: 0.9 }}>
              <span>Triggered: {new Date(alert.createdAt).toLocaleString()}</span>
              <span>Coordinates: {formatCoordinates(alert.location)}</span>
              {alert.batteryPercent !== null && <span>Battery: {alert.batteryPercent}%</span>}
              <span>Network: {alert.network}</span>
            </div>
          </section>

          <section className="card share-map">
            <MapPanel location={alert.location} layer="street" follow />
          </section>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {alert.location && (
              <a
                className="button primary"
                target="_blank"
                rel="noopener noreferrer"
                href={`https://maps.google.com/?q=${alert.location.latitude},${alert.location.longitude}`}
                style={{ flex: 1, minHeight: 42, fontSize: 13 }}
              >
                <MapPin size={16} /> Open Live Location in Google Maps
              </a>
            )}
            <a className="button danger" href="tel:112" style={{ minHeight: 42, fontSize: 13 }}>
              <PhoneCall size={16} /> Call Emergency 112
            </a>
            <a className="button secondary" href="tel:181" style={{ minHeight: 42, fontSize: 13 }}>
              <PhoneCall size={16} /> Women Helpline 181
            </a>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 24, textAlign: 'center', marginTop: 16 }}>Loading live SOS status...</div>
      )}
    </main>
  );
}
