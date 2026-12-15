import { useEffect, useMemo, useRef, useState } from 'react';
import { Battery, CheckCircle2, CloudDownload, Crosshair, Gauge, Layers, MapPin, Navigation, Radio, Route, Share2, ShieldCheck, Square, Timer, Wifi } from 'lucide-react';
import type { EmergencyContact, LocationSample, LocationShare, LocationState, OfflineMapRegion, TrackingPoint, TrackingSession } from '../types';
import { MapPanel, type MapLayer } from '../components/MapPanel';
import { Modal } from '../components/Modal';
import { api } from '../lib/api';
import { batterySnapshot, networkSnapshot } from '../lib/device';
import { safetyDb } from '../lib/db';
import { locationEngine } from '../lib/location';
import { enqueue } from '../lib/outbox';
import { deleteOfflineRegion, downloadOfflineRegion, type OfflineMapConfig } from '../lib/offlineMaps';
import { registerSafetyNotifications } from '../lib/notifications';
import { formatElapsed, haversineMeters, nowIso, uuid } from '../lib/utils';

export function LiveMonitoringPage({ location, contacts, onEnableGps, initialOpenOffline = false, onConsumeOfflineIntent }: { location: LocationState; contacts: EmergencyContact[]; onEnableGps: () => Promise<LocationSample|null>; initialOpenOffline?: boolean; onConsumeOfflineIntent?: () => void }) {
  const [layer, setLayer] = useState<MapLayer>(() => (localStorage.getItem('safara-map-layer') as MapLayer) || 'street');
  const [session, setSession] = useState<TrackingSession | null>(null);
  const [elapsed, setElapsed] = useState('00:00:00');
  const [shareModal, setShareModal] = useState(false); const [share, setShare] = useState<LocationShare | null>(null);
  const [duration, setDuration] = useState('60'); const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [actionMessage, setActionMessage] = useState(''); const lastPoint = useRef<TrackingPoint | null>(null);
  const [mapModal,setMapModal]=useState(initialOpenOffline);const [mapConfig,setMapConfig]=useState<OfflineMapConfig|null>(null);const [regions,setRegions]=useState<OfflineMapRegion[]>([]);const [mapProgress,setMapProgress]=useState('');const mapAbort=useRef<AbortController|null>(null);
  const [scheduleModal,setScheduleModal]=useState(false);const [scheduleInterval,setScheduleInterval]=useState(30);const [online,setOnline]=useState(navigator.onLine);const alerted=useRef(new Set<string>());

  useEffect(() => {
    if (initialOpenOffline) {
      setMapModal(true);
      onConsumeOfflineIntent?.();
    }
  }, [initialOpenOffline, onConsumeOfflineIntent]);

  useEffect(()=>{void safetyDb.tracking.listSessions().then((items)=>{const active=items.filter((item)=>['active','offline_recording'].includes(item.status)).sort((a,b)=>b.startedAt.localeCompare(a.startedAt))[0];if(active){setSession(active);lastPoint.current=active.points.at(-1)||null;void locationEngine.setMode('tracking');}});void api.mapConfig().then(setMapConfig).catch(()=>setMapConfig({offlineEnabled:false,tileUrlTemplate:null,minZoom:12,maxZoom:15,attribution:''}));void safetyDb.offlineRegions.list().then(setRegions);const onOnline=()=>setOnline(true),onOffline=()=>setOnline(false);window.addEventListener('online',onOnline);window.addEventListener('offline',onOffline);return()=>{window.removeEventListener('online',onOnline);window.removeEventListener('offline',onOffline);mapAbort.current?.abort();};},[]);
  useEffect(() => { if (!session || !['active', 'offline_recording'].includes(session.status)) return; const timer = window.setInterval(() => setElapsed(formatElapsed(session.startedAt)), 1000); return () => window.clearInterval(timer); }, [session]);
  useEffect(() => {
    if (!session || !location.sample || !['active', 'offline_recording'].includes(session.status) || !location.sample.source.startsWith('gps')) return;
    const previous = lastPoint.current; const moved = previous ? haversineMeters(previous, location.sample) : Infinity;
    const elapsedMs = previous ? new Date(location.sample.capturedAt).getTime() - new Date(previous.capturedAt).getTime() : Infinity;
    if (previous && moved < 5 && elapsedMs < 15_000) return;
    if (location.sample.accuracyMeters > 100) return;
    const point: TrackingPoint = { ...location.sample, id: uuid(), sessionId: session.id, sequenceNumber: session.points.length + 1 };
    const distance = previous ? haversineMeters(previous, point) : 0; lastPoint.current = point;
    const updated = { ...session, status: navigator.onLine ? 'active' as const : 'offline_recording' as const, points: [...session.points, point], distanceMeters: session.distanceMeters + distance };
    setSession(updated); void safetyDb.tracking.putPoint(point); void safetyDb.tracking.putSession(updated);
    if (navigator.onLine && updated.points.length % 3 === 0) void api.tracking.points(updated.id, updated.points.slice(-3)).catch(() => enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'tracking', priority: 3, payloadVersion: 1, payload: { action: 'points', sessionId: updated.id, points: updated.points.slice(-3) }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' }));
    else if (!navigator.onLine) void enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'tracking', priority: 3, payloadVersion: 1, payload: { action: 'points', sessionId: updated.id, points: [point] }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });
  }, [location.sample?.capturedAt, session?.id, session?.status, session?.points.length]);

  const startTracking = async () => {
    try {
      if (!location.sample) await locationEngine.requestFresh();
      const created: TrackingSession = { id: uuid(), status: 'starting', startedAt: nowIso(), points: [], distanceMeters: 0 };
      let active: TrackingSession;
      try { active = navigator.onLine ? await api.tracking.start(created) : { ...created, status: 'offline_recording' as const }; }
      catch { active = { ...created, status: 'offline_recording' as const }; }
      if (active.status === 'offline_recording') await enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'tracking', priority: 3, payloadVersion: 1, payload: { action: 'start', session: created }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });
      setSession(active); await safetyDb.tracking.putSession(active); await locationEngine.setMode('tracking'); setActionMessage(navigator.onLine ? 'Tracking active' : 'Recording offline');
    } catch { setActionMessage('Location permission is required to start tracking.'); }
  };
  const stopTracking = async () => {
    if (!session) return; const stopped = { ...session, status: 'completed' as const, endedAt: nowIso() };
    if (navigator.onLine) {try{for(let index=0;index<session.points.length;index+=100)await api.tracking.points(session.id,session.points.slice(index,index+100));await api.tracking.stop(session.id);}catch{for(let index=0;index<session.points.length;index+=100)await enqueue({id:uuid(),idempotencyKey:uuid(),userScope:'local-development-user',kind:'tracking',priority:3,payloadVersion:1,payload:{action:'points',sessionId:session.id,points:session.points.slice(index,index+100)},attempts:0,createdAt:nowIso(),retryAt:nowIso(),status:'queued'});await enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'tracking', priority: 3, payloadVersion: 1, payload: { action: 'stop', sessionId: session.id }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });}} else await enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'tracking', priority: 3, payloadVersion: 1, payload: { action: 'stop', sessionId: session.id }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' }); await safetyDb.tracking.putSession(stopped); setSession(stopped); locationEngine.stop(); setActionMessage('Tracking stopped and all recorded points were saved for synchronization.');
  };
  const createShare = async () => {
    if (!session || !selectedContacts.length) { setActionMessage('Select at least one permitted contact.'); return; }
    const expiresAt = duration === 'trip' ? null : new Date(Date.now() + Number(duration) * 60_000).toISOString();
    try {
      const created = await api.share.create({ id: uuid(), sessionId: session.id, contactIds: selectedContacts, precision: 'precise', allowed: ['current_location'], expiresAt });
      setShare(created); setShareModal(false); setActionMessage('Secure location link created. It can be revoked at any time.');
    } catch (error) { setActionMessage(error instanceof Error ? error.message : 'Unable to create location link.'); }
  };
  const checkIn = async () => {
    if (!location.sample) { onEnableGps(); return; }
    const key = uuid(); const payload = { id: uuid(), sessionId: session?.id, location: location.sample, batteryPercent: await batterySnapshot(), network: networkSnapshot(), capturedAt: nowIso() };
    try { if (navigator.onLine) await api.checkIn(payload, key); else await enqueue({ id: uuid(), idempotencyKey: key, userScope: 'local-development-user', kind: 'check_in', priority: 2, payloadVersion: 1, payload, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' }); setActionMessage(navigator.onLine ? 'Check-in accepted by SAFARA.' : 'Check-in queued offline.'); }
    catch (error) { setActionMessage(error instanceof Error ? error.message : 'Check-in failed.'); }
  };
  const createSchedule=async()=>{if(!session){setActionMessage('Start tracking before scheduling check-ins.');return;}const recipients=contacts.filter((contact)=>contact.enabled&&contact.verification==='verified'&&contact.permissions.tripCheckIns).map((contact)=>contact.id);if(!recipients.length){setActionMessage('No verified contact has Trip Check-ins permission.');return;}try{await api.checkInSchedules.create({id:uuid(),trackingSessionId:session.id,intervalMinutes:scheduleInterval,nextDueAt:new Date(Date.now()+scheduleInterval*60_000).toISOString(),gracePeriodMinutes:5,contactIds:recipients});const notification=await registerSafetyNotifications().catch(()=> 'unavailable' as const);setScheduleModal(false);setActionMessage(`Check-ins scheduled every ${scheduleInterval} minutes; server missed-check detection is active${notification==='registered'?' with device reminders':'.'}`);}catch(error){setActionMessage(error instanceof Error?error.message:'Unable to create schedule.');}};
  const downloadMap=async()=>{
    let targetSample = location.sample;
    if (!targetSample) {
      targetSample = await onEnableGps();
    }
    if (!targetSample) {
      targetSample = { latitude: 19.076, longitude: 72.8777, accuracyMeters: 1500, source: 'manual', capturedAt: nowIso() };
    }
    if(!mapConfig?.offlineEnabled){setActionMessage('Offline map provider is not configured.');return;}
    mapAbort.current=new AbortController();setMapProgress('Downloading offline tiles…');try{await downloadOfflineRegion(location.sample ? 'Current Area' : 'Mumbai Offline Pack',targetSample,mapConfig,(done,total)=>setMapProgress(`${done} / ${total} tiles cached`),mapAbort.current.signal);setRegions(await safetyDb.offlineRegions.list());setMapProgress('Verified and ready offline.');}catch(error){setRegions(await safetyDb.offlineRegions.list());setMapProgress(error instanceof Error?error.message:'Map download failed.');}
  };

  const eligible = contacts.filter((contact) => contact.enabled && contact.verification === 'verified' && contact.permissions.liveLocation && contact.permissions.locationAccess !== 'never');
  const routeAlert = useMemo(() => {
    if (!online) return 'Network lost — points are being stored locally.';
    if (location.sample && location.sample.accuracyMeters > 60) return `Poor GPS accuracy (±${location.sample.accuracyMeters} m).`;
    if (!location.sample) return 'GPS updates are unavailable.';
    return 'No rule-based route alert is active.';
  }, [location.sample, online]);
  useEffect(()=>{if(!session||!['active','offline_recording'].includes(session.status))return;let type:string|null=null,severity:'info'|'warning'|'critical'='warning';if(!online){type='network_loss';severity='critical';}else if(!location.sample||Date.now()-new Date(location.sample.capturedAt).getTime()>60_000){type='no_gps';severity='critical';}else if(location.sample.accuracyMeters>60)type='poor_accuracy';if(!type||alerted.current.has(type))return;alerted.current.add(type);void api.routeAlert({id:uuid(),sessionId:session.id,type,reason:routeAlert,triggeredAt:nowIso(),severity}).catch(()=>undefined);},[routeAlert,session?.id,session?.status,online]);
  const speed = location.sample?.speedKmh ?? 0;

  return <section className="monitoring-page">
    <div className="monitoring-grid">
      <article className="card monitoring-map">
        <div className="map-badge"><span />{session?.status === 'active' ? `MONITORING ACTIVE · ${elapsed}` : session?.status === 'offline_recording' ? 'OFFLINE RECORDING' : 'MONITORING READY'}</div>
        <MapPanel location={location.sample} points={session?.points || []} layer={layer} streetTileUrl={mapConfig?.tileUrlTemplate} follow onRequestLocation={()=>{void onEnableGps();}} />
        <div className="map-side-controls"><button onClick={()=>document.getElementById('map-layer-options')?.scrollIntoView({behavior:'smooth',block:'center'})} aria-label="Show map layer options"><Layers /><small>Layers</small></button><button onClick={onEnableGps}><Crosshair /><small>Recenter</small></button><button onClick={()=>setMapModal(true)}><CloudDownload /><small>Offline</small></button><button onClick={session?.status === 'active' || session?.status === 'offline_recording' ? stopTracking : startTracking}>{session?.status === 'active' || session?.status === 'offline_recording' ? <Square /> : <Navigation />}<small>{session?.status === 'active' || session?.status === 'offline_recording' ? 'Stop' : 'Track'}</small></button></div>
        <div className="map-metrics"><span><Route /><small>Distance</small><b>{((session?.distanceMeters || 0) / 1000).toFixed(2)} km</b></span><span><Gauge /><small>Speed</small><b>{speed.toFixed(1)} km/h</b></span><span><Crosshair /><small>GPS Accuracy</small><b>{location.sample ? `± ${location.sample.accuracyMeters} m` : '—'}</b></span><span><Radio /><small>Last Sync</small><b>{location.sample ? new Date(location.sample.capturedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</b></span></div>
      </article>
      <article className="card live-session-card">
        <div className="card-title"><b>Live Session</b><button className="button primary compact" onClick={session?.status === 'active' || session?.status === 'offline_recording' ? stopTracking : startTracking}>{session?.status === 'active' || session?.status === 'offline_recording' ? <Square /> : <Navigation />}{session?.status === 'active' || session?.status === 'offline_recording' ? 'Stop Tracking' : 'Start Tracking'}</button></div>
        <div className="tracking-status"><span className={session?.status === 'active' ? 'green-dot' : 'gray-dot'} />{session?.status ? session.status.replaceAll('_', ' ') : 'Not tracking'}</div>
        <div className="session-stats"><div><Timer />Elapsed Time <b>{elapsed}</b></div><div><Battery />Battery <b>Device API</b></div><div><Wifi />Network <b>{networkSnapshot()}</b></div><div><MapPin />GPS <b>{location.sample ? 'Locked' : 'Unavailable'}</b></div></div>
        <h3>Sharing With</h3>
        <div className="sharing-list">{share && !share.revokedAt ? <div><span className="avatar blue"><Share2 /></span><span><b>Secure share active</b><small>Expires {share.expiresAt ? new Date(share.expiresAt).toLocaleTimeString() : 'when trip ends'}</small></span><span className="share-actions"><button onClick={async () => { const canShare = 'share' in navigator; if (canShare) await navigator.share({ title: 'SAFARA live location', url: share.url }).catch(() => undefined); else await navigator.clipboard.writeText(share.url); setActionMessage(canShare ? 'Share sheet opened.' : 'Secure link copied.'); }}>Share</button><button onClick={async () => { const revoked = await api.share.revoke(share.id); setShare(revoked); setActionMessage('Location access revoked.'); }}>Revoke</button></span></div> : <p>No active location share.</p>}</div>
        <button className="button primary full" disabled={!session || !eligible.length} onClick={() => setShareModal(true)}><Share2 />Share Live Location</button>
        <button className="button secondary full" onClick={checkIn}><MapPin />Check In Now</button>
        <button className="button secondary full" disabled={!session} onClick={()=>setScheduleModal(true)}><Timer />Schedule Check-ins</button>
        {actionMessage && <p className="action-message" role="status">{actionMessage}</p>}
      </article>
    </div>
    <div className="monitoring-bottom">
      <article className="card compact-card" id="map-layer-options"><div className="card-title"><b><Layers /> Map Layers</b></div><div className="segmented" role="group" aria-label="Map layer selection">{(['street','satellite','terrain','safety'] as MapLayer[]).map((value) => <button key={value} aria-pressed={layer===value} className={layer === value ? 'active' : ''} onClick={() => { setLayer(value); localStorage.setItem('safara-map-layer', value); }}>{value === 'safety' ? 'Safety Zones' : value[0].toUpperCase() + value.slice(1)}</button>)}</div></article>
      <article className="card compact-card"><div className="card-title"><b><CloudDownload /> Offline Maps</b></div><p>{mapConfig?.offlineEnabled?`${regions.filter((item)=>item.status==='ready').length} region(s) downloaded`:'Preparing offline cache...'}</p><button className="button secondary compact" onClick={()=>setMapModal(true)}>Download Offline Map</button></article>
      <article className="card compact-card route-alert"><div className="card-title"><b><ShieldCheck /> Route Alerts</b></div><p><CheckCircle2 />{routeAlert}</p></article>
    </div>
    {shareModal && <Modal title="Share live location" onClose={() => setShareModal(false)}><div className="form-stack"><p>Only verified contacts with Live Location permission can be selected.</p>{eligible.length ? eligible.map((contact) => <label className="check-row" key={contact.id}><input type="checkbox" checked={selectedContacts.includes(contact.id)} onChange={() => setSelectedContacts((current) => current.includes(contact.id) ? current.filter((id) => id !== contact.id) : [...current, contact.id])} />{contact.name}</label>) : <div className="empty-state">No eligible contacts. Verify a contact and enable Live Location permission.</div>}<label>Sharing duration<select value={duration} onChange={(event) => setDuration(event.target.value)}><option value="15">15 minutes</option><option value="60">1 hour</option><option value="trip">Until trip ends</option></select></label><label>Precision<select disabled><option>Precise</option></select></label><button className="button primary full" onClick={createShare}>Create secure link</button></div></Modal>}
    {scheduleModal&&<Modal title="Schedule safety check-ins" onClose={()=>setScheduleModal(false)}><div className="form-stack"><p>The SAFARA server applies a five-minute grace period and notifies only verified contacts with Trip Check-ins permission.</p><label>Interval<select value={scheduleInterval} onChange={(event)=>setScheduleInterval(Number(event.target.value))}><option value={15}>Every 15 minutes</option><option value={30}>Every 30 minutes</option><option value={60}>Every hour</option></select></label><button className="button primary full" onClick={createSchedule}>Start Schedule</button></div></Modal>}
    {mapModal&&<Modal title="Offline map regions" onClose={()=>{mapAbort.current?.abort();setMapModal(false);}}><div className="form-stack"><p>{mapConfig?.offlineEnabled?'Download map tiles for your current GPS location (or Mumbai city area) to navigate without internet access.':'Offline map provider not configured. Configure a source only when its terms permit offline downloads.'}</p>{regions.map((region)=><div className="check-row" key={region.id}><span><b>{region.name}</b><small>{region.status} · {region.downloadedTiles}/{region.tileCount} tiles</small></span><button className="button secondary compact" onClick={async()=>{await deleteOfflineRegion(region.id);setRegions(await safetyDb.offlineRegions.list());}}>Delete</button></div>)}{mapProgress&&<p role="status">{mapProgress}</p>}<button className="button primary full" disabled={!mapConfig?.offlineEnabled} onClick={downloadMap}>{location.sample ? 'Download Current Area Offline' : 'Download Offline Map Pack (Mumbai / Current Area)'}</button>{mapAbort.current&&<button className="button secondary full" onClick={()=>mapAbort.current?.abort()}>Cancel Download</button>}</div></Modal>}
  </section>;
}
