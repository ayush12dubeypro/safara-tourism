import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Bike, Check, CircleEllipsis, Crosshair, Image, LockKeyhole, MapPin, Mic, ShieldAlert, Stethoscope, UserRoundX, Upload, Video, X } from 'lucide-react';
import type { EvidenceItem, IncidentDraft, IncidentType, LocationSample, LocationState } from '../types';
import { MapPanel } from '../components/MapPanel';
import { Modal } from '../components/Modal';
import { api } from '../lib/api';
import { safetyDb } from '../lib/db';
import { enqueue } from '../lib/outbox';
import { formatCoordinates, nowIso, uuid } from '../lib/utils';

const incidentTypes: Array<{ id: IncidentType; label: string; icon: typeof AlertTriangle }> = [
  { id: 'accident', label: 'Accident', icon: Bike }, { id: 'harassment', label: 'Harassment', icon: ShieldAlert }, { id: 'theft', label: 'Theft', icon: UserRoundX },
  { id: 'unsafe_area', label: 'Unsafe Area', icon: AlertTriangle }, { id: 'medical', label: 'Medical', icon: Stethoscope }, { id: 'other', label: 'Other', icon: CircleEllipsis },
];
const limits = { photo: 10 * 1024 * 1024, video: 50 * 1024 * 1024, audio: 15 * 1024 * 1024 };

export function ReportIncidentPage({ location, onEnableGps, providers, onOpenSOS }: { location: LocationState; onEnableGps: () => Promise<LocationSample|null>; providers: { sms: string; storage: string; auth: string }; onOpenSOS: () => void }) {
  const [type, setType] = useState<IncidentType>('unsafe_area'); const [customType, setCustomType] = useState('');
  const [severity, setSeverity] = useState<'low'|'medium'|'high'>('medium'); const [description, setDescription] = useState('');
  const [incidentLocation, setIncidentLocation] = useState<LocationSample | null>(location.sample); const [locationModal, setLocationModal] = useState(false);
  const [manualLat, setManualLat] = useState(''); const [manualLng, setManualLng] = useState('');
  const [addressQuery,setAddressQuery]=useState(''); const [addressResults,setAddressResults]=useState<Array<{name:string;latitude:number;longitude:number}>>([]); const [locationLabel,setLocationLabel]=useState('');
  const [anonymous, setAnonymous] = useState(false); const [allowContact, setAllowContact] = useState(true); const [occurredAt, setOccurredAt] = useState(() => new Date().toISOString().slice(0,16));
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]); const [status, setStatus] = useState<IncidentDraft['status']>('draft'); const [receipt, setReceipt] = useState(''); const [error, setError] = useState('');
  const photoInput = useRef<HTMLInputElement>(null); const videoInput = useRef<HTMLInputElement>(null); const audioInput = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!incidentLocation && location.sample) setIncidentLocation(location.sample); }, [location.sample]);
  useEffect(() => () => evidence.forEach((item) => item.previewUrl && URL.revokeObjectURL(item.previewUrl)), [evidence]);

  const addFiles = (kind: EvidenceItem['kind'], event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []); setError('');
    if (evidence.length + files.length > 8) { setError('A maximum of 8 evidence files is allowed.'); return; }
    const accepted = files.filter((file) => {
      const prefix = kind === 'photo' ? 'image/' : kind === 'video' ? 'video/' : 'audio/';
      if (!file.type.startsWith(prefix) || file.size > limits[kind]) { setError(`${file.name} has an unsupported type or exceeds the size limit.`); return false; }
      return true;
    }).map((file) => ({ id: uuid(), kind, file, previewUrl: kind === 'photo' ? URL.createObjectURL(file) : undefined, status: 'ready' as const, progress: 0 }));
    setEvidence((current) => [...current, ...accepted]); event.target.value = '';
  };
  const removeEvidence = (id: string) => setEvidence((current) => { const item = current.find((value) => value.id === id); if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl); return current.filter((value) => value.id !== id); });

  const setManualLocation = () => {
    const latitude = Number(manualLat); const longitude = Number(manualLng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) { setError('Enter valid latitude and longitude.'); return; }
    setIncidentLocation({ latitude, longitude, accuracyMeters: 0, source: 'manual', capturedAt: nowIso() }); setLocationModal(false);
  };
  const searchAddress = async () => { if(addressQuery.trim().length<2)return;setError('');try{setAddressResults(await api.geocode.search(addressQuery.trim()));}catch(cause){setError(cause instanceof Error?cause.message:'Address search failed.');} };

  const submit = async () => {
    setError(''); setReceipt(''); setStatus('validating');
    if (!description.trim() || description.trim().length < 10) { setError('Describe what happened in at least 10 characters.'); setStatus('draft'); return; }
    if (!incidentLocation) { setError('Add an incident location.'); setStatus('draft'); return; }
    if (type === 'other' && !customType.trim()) { setError('Provide a custom incident type.'); setStatus('draft'); return; }
    const draft: IncidentDraft = { id: uuid(), idempotencyKey: uuid(), type, customType, severity, description: description.trim(), occurredAt: new Date(occurredAt).toISOString(), location: incidentLocation, anonymous, allowContact, status: 'submitting' };
    if (!navigator.onLine) {
      await safetyDb.drafts.put(draft.id, { draft, evidence: evidence.map(({ file, ...item }) => ({ ...item, file })) });
      await enqueue({ id: uuid(), idempotencyKey: draft.idempotencyKey, userScope: 'local-development-user', kind: 'incident', priority: 4, payloadVersion: 1, payload: draft, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });
      for (const item of evidence) await enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'evidence', priority: 5, payloadVersion: 1, payload: { incidentId: draft.id, name: item.file.name, type: item.file.type, size: item.file.size, file: item.file }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });
      setStatus('queued_offline'); return;
    }
    try {
      if (evidence.length && providers.storage !== 'local' && providers.storage !== 'configured') throw new Error('Evidence storage provider is not configured. Remove evidence or configure storage before submitting.');
      const result = await api.incident.create(draft);
      for (const item of evidence) {
        setStatus('uploading'); setEvidence((current) => current.map((value) => value.id === item.id ? { ...value, status: 'uploading', progress: 10 } : value));
        const target = await api.incident.uploadTarget({ incidentId: result.id, name: item.file.name, type: item.file.type, size: item.file.size });
        const upload = await fetch(target.uploadUrl, { method: 'PUT', headers: { ...target.headers, 'Content-Type': item.file.type }, body: item.file });
        if (!upload.ok) throw new Error(`Upload failed for ${item.file.name}.`);
        if (target.requiresCompletion) await api.incident.completeEvidence(target.evidenceId);
        setEvidence((current) => current.map((value) => value.id === item.id ? { ...value, status: 'uploaded', progress: 100 } : value));
      }
      setStatus('submitted'); setReceipt(result.reference); await safetyDb.drafts.delete(draft.id);
    } catch (cause) { setStatus('failed'); setError(cause instanceof Error ? cause.message : 'Incident submission failed.'); await safetyDb.drafts.put(draft.id, { draft, evidence }); }
  };

  return <section className="incident-page">
    <div className="warning-banner"><AlertTriangle /><span>For immediate danger, use Emergency SOS.</span><button onClick={onOpenSOS}>Open SOS</button></div>
    <div className="incident-grid">
      <article className="card incident-form">
        <div className="section-heading"><h2>Report an Incident</h2><p>Share accurate details to help keep travelers safe.</p></div>
        <label className="field-label">Incident Type</label>
        <div className="incident-types">{incidentTypes.map(({ id, label, icon: Icon }) => <button key={id} className={type === id ? 'active' : ''} onClick={() => setType(id)}><Icon /><span>{label}</span></button>)}</div>
        {type === 'other' && <label className="field-label">Custom type<input value={customType} onChange={(event) => setCustomType(event.target.value)} /></label>}
        <label className="field-label">Severity</label><div className="severity"><button className={severity === 'low' ? 'active low' : ''} onClick={() => setSeverity('low')}>Low</button><button className={severity === 'medium' ? 'active medium' : ''} onClick={() => setSeverity('medium')}>Medium</button><button className={severity === 'high' ? 'active high' : ''} onClick={() => setSeverity('high')}>High</button></div>
        <label className="field-label">Describe What Happened<textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the incident, people involved, and immediate risks." /><span className="voice-hint"><Mic /> Voice input is available through your device keyboard</span></label>
        <label className="field-label">Evidence</label><div className="evidence-actions"><button onClick={() => photoInput.current?.click()}><Image />Add Photos</button><button onClick={() => videoInput.current?.click()}><Video />Upload Video</button><button onClick={() => audioInput.current?.click()}><Mic />Add Audio</button></div>
        <input ref={photoInput} hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => addFiles('photo', event)} /><input ref={videoInput} hidden type="file" accept="video/mp4,video/webm" onChange={(event) => addFiles('video', event)} /><input ref={audioInput} hidden type="file" accept="audio/*" onChange={(event) => addFiles('audio', event)} />
        <div className="evidence-list">{evidence.map((item) => <div key={item.id}>{item.previewUrl ? <img src={item.previewUrl} alt="Evidence preview" /> : item.kind === 'video' ? <Video /> : <Mic />}<span><b>{item.file.name}</b><small>{(item.file.size / 1024 / 1024).toFixed(1)} MB · {item.status}</small></span><button onClick={() => removeEvidence(item.id)} aria-label={`Remove ${item.file.name}`}><X /></button></div>)}</div>
        <div className="incident-options"><label><input type="datetime-local" value={occurredAt} onChange={(event) => setOccurredAt(event.target.value)} /> Incident Time</label><label><input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} /> Report anonymously</label><label><input type="checkbox" checked={allowContact} onChange={(event) => setAllowContact(event.target.checked)} /> Allow authorities to contact me</label></div>
      </article>
      <aside className="incident-side">
        <article className="card incident-location"><h3>Incident Location</h3><MapPanel location={incidentLocation} layer="street" adjustable onAdjust={setIncidentLocation} onRequestLocation={()=>{void onEnableGps();}} /><div className={incidentLocation?.source.startsWith('gps') ? 'gps-verified' : 'gps-manual'}><Check />{incidentLocation?.source.startsWith('gps') ? 'GPS Verified' : incidentLocation ? 'Manually positioned' : 'Location required'}</div><b>{locationLabel || formatCoordinates(incidentLocation)}</b><small>{incidentLocation?.accuracyMeters ? `Accuracy ±${incidentLocation.accuracyMeters} m` : 'Manual locations are not GPS verified'}</small><div className="location-actions"><button className="button primary" onClick={async () => { const sample=await onEnableGps(); if (sample) { setIncidentLocation(sample); try { setLocationLabel((await api.geocode.reverse(sample.latitude,sample.longitude)).name); } catch { setLocationLabel(''); } } }}><Crosshair />Use Current Location</button><button className="button secondary" onClick={() => setLocationModal(true)}><MapPin />Adjust Pin</button></div></article>
        <article className="card report-delivery"><h3>Report Delivery</h3><p><Check />Location {incidentLocation ? 'attached' : 'required'}</p><p><Check />Evidence {evidence.length ? 'selected' : 'optional'}</p><p><Upload />{navigator.onLine ? 'Online submission ready' : 'Offline queue ready'}</p><p className="delivery-copy">If connection is lost, SAFARA stores the validated report in IndexedDB and retries when you are online.</p>{error && <div className="inline-error">{error}</div>}{receipt && <div className="receipt"><b>Report accepted</b><span>Reference: {receipt}</span></div>}<button className="button primary full submit-report" onClick={submit} disabled={['validating','uploading','submitting'].includes(status)}>{status === 'uploading' ? 'Uploading Evidence…' : status === 'queued_offline' ? 'Queued Offline' : status === 'submitted' ? 'Submitted' : 'Submit Incident Report'}</button><small className="secure-note"><LockKeyhole />Your report is handled as private safety data.</small></article>
      </aside>
    </div>
    {locationModal && <Modal title="Adjust incident location" onClose={() => setLocationModal(false)}><div className="form-stack"><p>Search an address, click the map to place the pin, or enter coordinates manually.</p><div className="address-search"><input value={addressQuery} onChange={(event)=>setAddressQuery(event.target.value)} onKeyDown={(event)=>{if(event.key==='Enter')void searchAddress();}} placeholder="Search address or landmark"/><button className="button secondary" onClick={searchAddress}>Search</button></div>{addressResults.length>0&&<div className="address-results">{addressResults.map((result)=><button key={`${result.latitude},${result.longitude}`} onClick={()=>{setIncidentLocation({latitude:result.latitude,longitude:result.longitude,accuracyMeters:0,source:'manual',capturedAt:nowIso()});setLocationLabel(result.name);setAddressResults([]);}}>{result.name}</button>)}</div>}<div className="modal-map"><MapPanel location={incidentLocation} layer="street" adjustable onAdjust={(sample)=>{setIncidentLocation(sample);setLocationLabel('');}} /></div><div className="two-fields"><label>Latitude<input inputMode="decimal" value={manualLat} onChange={(event) => setManualLat(event.target.value)} /></label><label>Longitude<input inputMode="decimal" value={manualLng} onChange={(event) => setManualLng(event.target.value)} /></label></div><button className="button primary full" onClick={setManualLocation}>Use manual coordinates</button><button className="button secondary full" onClick={() => setLocationModal(false)}>Keep map pin</button></div></Modal>}
  </section>;
}
