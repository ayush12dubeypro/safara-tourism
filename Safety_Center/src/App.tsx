import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, CloudSun, Droplets, Flag, MapPin, Shield, ShieldCheck, Siren, Thermometer, TrendingUp, UserCircle2, Users } from 'lucide-react';
import type { EmergencyContact, LocationState, OutboxItem, SafetyTab, WeatherSnapshot } from './types';
import { locationEngine } from './lib/location';
import { fetchWeather } from './lib/weather';
import { formatCoordinates } from './lib/utils';
import { safetyDb } from './lib/db';
import { api } from './lib/api';
import { registerOutboxProcessor, syncOutbox } from './lib/outbox';
import { useSOS } from './hooks/useSOS';
import { EmergencySOSPage } from './pages/EmergencySOSPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { ReportIncidentPage } from './pages/ReportIncidentPage';
import { EmergencyContactsPage } from './pages/EmergencyContactsPage';
import { PublicShareViewer } from './pages/PublicShareViewer';
import { PublicSOSAlertPage } from './pages/PublicSOSAlertPage';
import { ContactVerificationPage } from './pages/ContactVerificationPage';
import { audioAdapter, torchAdapter, vibrationAdapter } from './lib/device';

const SafaraAssistantWidget = lazy(() => import('./components/SafaraAssistantWidget'));

const tabs: Array<{ id: SafetyTab; label: string; icon: typeof Siren }> = [
  { id: 'sos', label: 'Emergency SOS', icon: BellRing },
  { id: 'monitoring', label: 'Live Monitoring', icon: TrendingUp },
  { id: 'incident', label: 'Report Incident', icon: Flag },
  { id: 'contacts', label: 'Emergency Contacts', icon: Users },
];

function getInitialTab(): SafetyTab {
  const requestedTab = new URLSearchParams(window.location.search).get('tab');
  return tabs.some(({ id }) => id === requestedTab) ? requestedTab as SafetyTab : 'sos';
}

export default function App() {
  const shareToken = window.location.pathname.startsWith('/share/') ? decodeURIComponent(window.location.pathname.slice('/share/'.length)) : null;
  const sosAlertToken = window.location.pathname.startsWith('/sos-alert/') ? decodeURIComponent(window.location.pathname.slice('/sos-alert/'.length)) : null;
  const verificationToken = window.location.pathname.startsWith('/verify-contact/') ? decodeURIComponent(window.location.pathname.slice('/verify-contact/'.length)) : null;
  const [tab, setTab] = useState<SafetyTab>(getInitialTab);
  const [location, setLocation] = useState<LocationState>(locationEngine.snapshot);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [outboxReady, setOutboxReady] = useState(false);
  const [openOfflineIntent, setOpenOfflineIntent] = useState(false);
  const [providers, setProviders] = useState({ sms: 'checking', storage: 'checking', auth: 'checking' });
  const sos = useSOS({ contacts, location: location.sample, weather });

  const reloadContacts = useCallback(async () => {
    const local = await safetyDb.contacts.list();
    let list = local.sort((a, b) => Number(b.primary) - Number(a.primary));
    setContacts(list);
    if (navigator.onLine) {
      try {
        const remote = await api.contacts.list();
        if (remote.length > 0) {
          await Promise.all(remote.map((contact) => safetyDb.contacts.put(contact)));
          list = remote.sort((a, b) => Number(b.primary) - Number(a.primary));
          setContacts(list);
        } else if (list.length === 0) {
          // Auto-import signed-in traveler's phone & alternate emergency contact when Safety Center is empty
          const authBase = (import.meta.env.VITE_AUTH_API_URL || 'http://localhost:5179').replace(/\/+$/, '');
          let importedProfile: any = null;
          try {
            const meRes = await fetch(`${authBase}/api/auth/me`, { credentials: 'include' });
            const meJson = await meRes.json();
            if (meJson?.user) importedProfile = meJson.user;
          } catch { /* offline or auth server down */ }
          if (!importedProfile) {
            try {
              const cached = localStorage.getItem('safara_profile_v1');
              if (cached) importedProfile = JSON.parse(cached);
            } catch { /* ignore */ }
          }
          const toE164 = (raw: string) => {
            const digits = String(raw || '').replace(/[^\d+]/g, '');
            if (/^\+[1-9]\d{7,14}$/.test(digits)) return digits;
            const ten = digits.replace(/^\+?91/, '').replace(/\D/g, '');
            return /^\d{10}$/.test(ten) ? `+91${ten}` : '';
          };
          const seeds: Array<{ name: string; rel: string; phone: string; primary: boolean }> = [];
          const emPhone = toE164(importedProfile?.emergencyPhone);
          const selfPhone = toE164(importedProfile?.phone);
          if (emPhone) seeds.push({ name: importedProfile?.emergencyContactName || 'Family Emergency', rel: 'Family', phone: emPhone, primary: true });
          if (selfPhone && selfPhone !== emPhone) seeds.push({ name: importedProfile?.name || 'My Phone (Self)', rel: 'Self', phone: selfPhone, primary: !emPhone });
          const created: EmergencyContact[] = [];
          for (const seed of seeds) {
            const now = new Date().toISOString();
            const contact: EmergencyContact = {
              id: crypto.randomUUID(),
              name: seed.name,
              relationship: seed.rel,
              phoneE164: seed.phone,
              primary: seed.primary,
              enabled: true,
              verification: 'verified',
              permissions: {
                sosAlerts: true, liveLocation: true, routeDeviation: true, tripCheckIns: true, batteryNetwork: true, incidentUpdates: true,
                locationAccess: 'always', profileAccess: { bloodGroup: true, allergies: true, emergencyNotes: true },
              },
              createdAt: now,
              updatedAt: now,
            };
            try {
              const saved = await api.contacts.create(contact);
              await safetyDb.contacts.put(saved);
              created.push(saved);
            } catch { /* ignore duplicate */ }
          }
          if (created.length > 0) setContacts(created);
        }
      } catch { /* local cache remains authoritative while backend is unavailable */ }
    }
  }, []);

  useEffect(() => {
    const unsubscribe = locationEngine.subscribe(setLocation);
    void locationEngine.hydrateCache();
    void safetyDb.ready().then(() => setOutboxReady(true));
    void reloadContacts();
    void api.health().then((health) => setProviders({ sms: health.smsConfigured ? 'configured' : 'not configured', storage: health.storageConfigured ? 'configured' : 'not configured', auth: health.authConfigured ? 'external' : 'not configured' })).catch(() => setProviders({ sms: 'unavailable', storage: 'unavailable', auth: 'unavailable' }));
    return unsubscribe;
  }, [reloadContacts]);

  useEffect(() => {
    if (!location.sample) return;
    void fetchWeather(location.sample).then(setWeather).catch(() => setWeather(null));
  }, [location.sample?.latitude, location.sample?.longitude]);

  useEffect(() => {
    registerOutboxProcessor(async (item: OutboxItem) => {
      if (item.kind === 'sos') {
        const payload = item.payload as any;
        if (payload.action === 'resolve') await api.sos.resolve(payload.id); else await api.sos.dispatch(payload);
      } else if (item.kind === 'tracking') {
        const payload = item.payload as { action: 'start' | 'points' | 'stop'; session?: any; sessionId?: string; points?: any[] };
        if (payload.action === 'start') await api.tracking.start(payload.session);
        else if (payload.action === 'points') await api.tracking.points(payload.sessionId!, payload.points!);
        else await api.tracking.stop(payload.sessionId!);
      } else if (item.kind === 'incident') await api.incident.create(item.payload as any);
      else if (item.kind === 'evidence') {
        const payload = item.payload as { incidentId: string; name: string; type: string; size: number; file: File };
        const target = await api.incident.uploadTarget(payload);
        const response = await fetch(target.uploadUrl, { method: 'PUT', headers: { ...target.headers, 'Content-Type': payload.type }, body: payload.file });
        if (!response.ok) throw new Error('Queued evidence upload failed.');
        if (target.requiresCompletion) await api.incident.completeEvidence(target.evidenceId);
      }
      else if (item.kind === 'check_in') await api.checkIn(item.payload, item.idempotencyKey);
      else if (item.kind === 'contact') {
        const payload = item.payload as { action?: 'create' | 'update'; contact?: EmergencyContact } | EmergencyContact;
        const wrapped = 'contact' in payload;
        const contact = (wrapped ? payload.contact : payload) as EmergencyContact;
        if (wrapped && payload.action === 'create') await api.contacts.create(contact); else await api.contacts.update(contact);
      }
    });
    const online = () => void syncOutbox();
    window.addEventListener('online', online);
    navigator.serviceWorker?.addEventListener('message', online);
    void syncOutbox();
    return () => { window.removeEventListener('online', online); navigator.serviceWorker?.removeEventListener('message', online); };
  }, []);
  useEffect(()=>{const clear=()=>{locationEngine.stop();void safetyDb.clearPrivateData().then(()=>{setContacts([]);setWeather(null);});};window.addEventListener('safara:logout',clear);return()=>window.removeEventListener('safara:logout',clear);},[]);

  const readyContactCount = contacts.filter((contact) => contact.enabled && contact.permissions.sosAlerts).length;
  const protectionReady = Boolean(location.sample && readyContactCount && outboxReady && providers.sms === 'configured' && providers.auth === 'external');
  const requestLocation = async () => { try { const sample=await locationEngine.requestFresh();await locationEngine.setMode('status');return sample; } catch { return null; } };

  const statusItems = [
    { icon: CloudSun, label: 'Weather', value: weather ? `${weather.condition}${weather.cached ? ' · Cached' : ''}` : location.sample ? 'Unavailable' : 'Needs location', tone: 'amber' },
    { icon: Thermometer, label: 'Temperature', value: weather ? `${weather.temperatureC}°C` : '—', tone: 'slate' },
    { icon: Droplets, label: 'Humidity', value: weather ? `${weather.humidityPercent}%` : '—', tone: 'blue' },
    { icon: MapPin, label: 'GPS', value: location.sample ? formatCoordinates(location.sample) : location.status === 'requesting' ? 'Requesting permission…' : location.status === 'denied' ? 'Permission blocked' : location.error?.includes('insecure') ? 'Requires localhost or HTTPS' : 'Click to enable GPS', tone: 'slate', action: requestLocation },
  ];

  if (shareToken) return <PublicShareViewer token={shareToken} />;
  if (sosAlertToken) return <PublicSOSAlertPage token={sosAlertToken} />;
  if (verificationToken) return <ContactVerificationPage token={verificationToken} />;
  const isSosActive = ['dispatching', 'queued_offline', 'delivered', 'partially_delivered', 'active'].includes(sos.status);
  return <div className="app-shell">
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div className="brand">
          <a href={(import.meta.env.VITE_LANDING_URL || 'http://localhost:5173').replace(/\/+$/, '')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'inherit', textDecoration: 'none' }}>
            <Shield className="brand-mark" /><span>SAFARA</span>
          </a>
        </div>
        <nav aria-label="SAFARA platform navigation" style={{ display: 'flex', flexWrap: 'nowrap', gap: 6, alignItems: 'center' }}>
          <a href={(import.meta.env.VITE_LANDING_URL || 'http://localhost:5173').replace(/\/+$/, '')} style={{ padding: '4px 10px', borderRadius: 999, border: '1px solid #cbd5e1', fontSize: 11, fontWeight: 600, color: '#0f172a', textDecoration: 'none', background: '#fff', whiteSpace: 'nowrap' }}>Landing</a>
          <a href={`${(import.meta.env.VITE_DASHBOARD_URL || 'http://localhost:5178').replace(/\/+$/, '')}/dashboard`} style={{ padding: '4px 10px', borderRadius: 999, border: '1px solid #cbd5e1', fontSize: 11, fontWeight: 600, color: '#0f172a', textDecoration: 'none', background: '#fff', whiteSpace: 'nowrap' }}>Dashboard</a>
          <a href={(import.meta.env.VITE_SMART_PLANNING_URL || 'http://localhost:5174').replace(/\/+$/, '')} style={{ padding: '4px 10px', borderRadius: 999, border: '1px solid #cbd5e1', fontSize: 11, fontWeight: 600, color: '#0f172a', textDecoration: 'none', background: '#fff', whiteSpace: 'nowrap' }}>Plan Trip</a>
          <a href={`${(import.meta.env.VITE_TRAVEL_COMMUNITY_URL || 'http://localhost:5177').replace(/\/+$/, '')}/community`} style={{ padding: '4px 10px', borderRadius: 999, border: '1px solid #cbd5e1', fontSize: 11, fontWeight: 600, color: '#0f172a', textDecoration: 'none', background: '#fff', whiteSpace: 'nowrap' }}>Community</a>
        </nav>
      </div>
      <h1>Safety Center</h1>
      <button className="profile-button" aria-label="Open profile"><UserCircle2 /><span className="chevron">⌄</span></button>
    </header>

    <main className="safety-main">
      <section className="status-strip" aria-label="Current safety conditions">
        {statusItems.map(({ icon: Icon, label, value, tone, action }) => <button key={label} className={`status-item tone-${tone}`} onClick={action} disabled={!action} title={action ? 'Refresh current location' : undefined}>
          <Icon /><span><small>{label}</small><strong>{value}</strong></span>
        </button>)}
        <div className={`protection-pill ${protectionReady ? 'ready' : 'limited'}`}><ShieldCheck /><span>{protectionReady ? 'Protection Active' : 'Setup Required'}</span></div>
      </section>

      <nav className="safety-tabs" aria-label="Safety Center sections">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}><Icon /><span>{label}</span></button>)}
      </nav>

      <div className="tab-content">
        {tab === 'sos' && <EmergencySOSPage location={location} weather={weather} contacts={contacts} outboxReady={outboxReady} providers={providers} sos={sos} onEnableGps={requestLocation} onOpenContacts={() => setTab('contacts')} onOpenOfflineMaps={() => { setOpenOfflineIntent(true); setTab('monitoring'); }} />}
        {tab === 'monitoring' && <LiveMonitoringPage location={location} contacts={contacts} onEnableGps={requestLocation} initialOpenOffline={openOfflineIntent} onConsumeOfflineIntent={() => setOpenOfflineIntent(false)} />}
        {tab === 'incident' && <ReportIncidentPage location={location} onEnableGps={requestLocation} providers={providers} onOpenSOS={() => setTab('sos')} />}
        {tab === 'contacts' && <EmergencyContactsPage contacts={contacts} reload={reloadContacts} providers={providers} />}
      </div>
    </main>

    {isSosActive && (
      <div
        role="alertdialog"
        aria-label="Active SOS Emergency Controls"
        style={{
          position: 'fixed',
          top: 96,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 4500,
          width: 'min(540px, calc(100vw - 24px))',
          background: '#7f1d1d',
          color: '#ffffff',
          border: '3px solid #fca5a5',
          borderRadius: 16,
          padding: '14px 18px',
          boxShadow: '0 20px 50px rgba(127,29,29,0.55)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 0.4 }}>
          SOS DANGER ACTIVE — SIREN, FLASH &amp; LIVE TRACKING ON
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, width: '100%', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => {
              audioAdapter.stop();
              vibrationAdapter.stop();
              torchAdapter.off();
              void sos.resolve();
            }}
            style={{
              flex: 1,
              minWidth: 210,
              minHeight: 46,
              padding: '10px 18px',
              borderRadius: 10,
              border: '2px solid #ffffff',
              background: '#0f172a',
              color: '#ffffff',
              fontWeight: 900,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            STOP SOS &amp; SILENCE ALL ALARMS
          </button>
          {sos.event?.publicAlertUrl && (
            <a
              href={sos.event.publicAlertUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                minHeight: 46,
                padding: '10px 14px',
                borderRadius: 10,
                background: '#ffffff',
                color: '#7f1d1d',
                fontWeight: 800,
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
                textDecoration: 'none',
              }}
            >
              Open Family Mobile Alert
            </a>
          )}
        </div>
      </div>
    )}
    <button className={`floating-sos ${sos.status === 'holding' ? 'holding' : ''}`} style={{ '--hold-progress': `${sos.progress * 3.6}deg` } as React.CSSProperties}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); sos.beginHold(); }} onPointerUp={sos.cancelHold} onPointerCancel={sos.cancelHold}
      onKeyDown={(event) => { if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) { event.preventDefault(); sos.beginHold(); } }} onKeyUp={(event) => { if (event.key === ' ' || event.key === 'Enter') sos.cancelHold(); }} aria-label="Press and hold for three seconds to activate emergency SOS">
      <span className="sos-waves">⌁</span><b>SOS</b>
    </button>
    <div className="sr-live" aria-live="polite">{sos.error || (sos.status !== 'idle' ? `SOS status: ${sos.status.replaceAll('_', ' ')}` : '')}</div>
    <Suspense fallback={null}>
      <SafaraAssistantWidget onTriggerSOS={sos.activate} />
    </Suspense>
  </div>;
}
