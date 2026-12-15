import { useEffect, useState } from 'react';
import { Ambulance, Check, Headphones, MessageCircle, Pencil, Phone, Plus, Save, ShieldCheck, Siren, Trash2, Users, Venus, X } from 'lucide-react';
import type { ContactPermissionKey, EmergencyContact } from '../types';
import { Modal } from '../components/Modal';
import { api } from '../lib/api';
import { safetyDb } from '../lib/db';
import { enqueue } from '../lib/outbox';
import { maskPhone, normalizeIndianPhone, nowIso, uuid } from '../lib/utils';

const defaultPermissions = { sosAlerts: true, liveLocation: false, routeDeviation: false, tripCheckIns: false, batteryNetwork: false, incidentUpdates: false, locationAccess: 'during_trip' as const, profileAccess: { bloodGroup: false, allergies: false, emergencyNotes: false } };
const permissionRows: Array<{ key: ContactPermissionKey; label: string; copy: string }> = [
  { key: 'sosAlerts', label: 'SOS Alerts', copy: 'Receive emergency alert and map link' }, { key: 'liveLocation', label: 'Live Location', copy: 'View real-time position during trips' },
  { key: 'routeDeviation', label: 'Route Deviation', copy: 'Notify when you leave the planned route' }, { key: 'tripCheckIns', label: 'Trip Check-ins', copy: 'Receive missed check-in notifications' },
  { key: 'batteryNetwork', label: 'Battery & Network Status', copy: 'See low battery or connection loss' }, { key: 'incidentUpdates', label: 'Incident Updates', copy: 'Receive submitted incident reports' },
];

export function EmergencyContactsPage({ contacts, reload, providers }: { contacts: EmergencyContact[]; reload: () => Promise<void>; providers: { sms: string; storage: string; auth: string } }) {
  const [selectedId, setSelectedId] = useState<string | null>(contacts[0]?.id || null); const selected = contacts.find((contact) => contact.id === selectedId) || contacts[0] || null;
  const [editingPermissions, setEditingPermissions] = useState<EmergencyContact['permissions'] | null>(selected?.permissions || null);
  const [formOpen, setFormOpen] = useState(false); const [editing, setEditing] = useState<EmergencyContact | null>(null); const [deleteTarget, setDeleteTarget] = useState<EmergencyContact | null>(null);
  const [name, setName] = useState(''); const [relationship, setRelationship] = useState(''); const [phone, setPhone] = useState(''); const [alternatePhone, setAlternatePhone] = useState(''); const [primary, setPrimary] = useState(false); const [consent, setConsent] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [services,setServices]=useState<Array<{id:string;category:string;name:string;phoneNumber:string;availableHours?:string;source:string;verifiedAt:string}>>([]);
  useEffect(() => { if (!selectedId && contacts[0]) setSelectedId(contacts[0].id); }, [contacts, selectedId]);
  useEffect(() => { setEditingPermissions(selected?.permissions || null); }, [selected?.id]);
  useEffect(()=>{void api.emergencyServices('IN').then(setServices).catch(()=>setServices([]));},[]);

  const openForm = (contact?: EmergencyContact) => { setEditing(contact || null); setName(contact?.name || ''); setRelationship(contact?.relationship || ''); setPhone(contact?.phoneE164 || ''); setAlternatePhone(contact?.alternatePhoneE164 || ''); setPrimary(contact ? contact.primary : contacts.length === 0); setConsent(Boolean(contact)); setError(''); setFormOpen(true); };
  const saveContact = async () => {
    const normalized = normalizeIndianPhone(phone);
    const normalizedAlt = alternatePhone.trim() ? normalizeIndianPhone(alternatePhone) : null;
    if (!name.trim() || !relationship.trim() || !normalized || !normalizedAlt || !consent) {
      setError('Enter name, relationship, primary phone, compulsory alternate family/friend phone, and confirm consent.');
      return;
    }
    if (normalized === normalizedAlt) {
      setError('Alternate family/friend emergency number must be different from the primary phone number.');
      return;
    }
    if (contacts.some((contact) => contact.phoneE164 === normalized && contact.id !== editing?.id)) { setError('This phone number is already in your trusted contacts.'); return; }
    const now = nowIso(); const value: EmergencyContact = editing ? { ...editing, name: name.trim(), relationship: relationship.trim(), phoneE164: normalized, alternatePhoneE164: normalizedAlt, primary, updatedAt: now } : { id: uuid(), name: name.trim(), relationship: relationship.trim(), phoneE164: normalized, alternatePhoneE164: normalizedAlt, primary, enabled: true, verification: 'pending', permissions: defaultPermissions, createdAt: now, updatedAt: now };
    try {
      if (primary) await Promise.all(contacts.filter((contact) => contact.primary && contact.id !== value.id).map(async (contact) => { const updated = { ...contact, primary: false, updatedAt: now }; await safetyDb.contacts.put(updated); if (navigator.onLine) await api.contacts.update(updated).catch(() => undefined); }));
      const saved = navigator.onLine ? editing ? await api.contacts.update(value) : await api.contacts.create(value) : value;
      if (!navigator.onLine) await enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'contact', priority: 6, payloadVersion: 1, payload: { action: editing ? 'update' : 'create', contact: value }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });
      await safetyDb.contacts.put(saved); setFormOpen(false); setSelectedId(saved.id); await reload(); setMessage(navigator.onLine ? 'Contact saved. Verification remains pending until confirmed.' : 'Contact saved on this device. Server sync is pending.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to save contact.'); }
  };
  const savePermissions = async () => {
    if (!selected || !editingPermissions) return;
    if (selected.verification !== 'verified' && editingPermissions.liveLocation) { setMessage('Live Location cannot be enabled until the contact verifies the invitation.'); return; }
    const value = { ...selected, permissions: editingPermissions, updatedAt: nowIso() };
    try { const saved = navigator.onLine ? await api.contacts.update(value) : value; if (!navigator.onLine) await enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'contact', priority: 6, payloadVersion: 1, payload: { action: 'update', contact: value }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' }); await safetyDb.contacts.put(saved); await reload(); setMessage(navigator.onLine ? 'Permissions saved and enforced.' : 'Permissions saved locally; server enforcement awaits sync.'); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Permission update failed.'); }
  };
  const deleteContact = async () => { if (!deleteTarget) return; if (!navigator.onLine) { setDeleteTarget(null); setMessage('Reconnect before deleting a contact so active server shares can be revoked safely.'); return; } try { await api.contacts.delete(deleteTarget.id); await safetyDb.contacts.delete(deleteTarget.id); setDeleteTarget(null); setSelectedId(null); await reload(); setMessage('Contact removed and active shares revoked.'); } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Unable to remove contact.'); } };
  const requestVerification = async (contact: EmergencyContact) => { try { const result = await api.contacts.verify(contact.id); setMessage(result.status === 'pending' ? 'Verification invitation accepted by the provider and remains pending.' : result.status); } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Verification provider is not configured.'); } };
  const testAlert = async () => { if (!contacts.length || !confirm('Send a clearly labeled, non-alarming TEST alert to enabled SOS contacts?')) return; try { const result = await api.testAlert(contacts.filter((contact) => contact.enabled && contact.permissions.sosAlerts).map((contact) => contact.id)); setMessage(`Test alert results: ${result.deliveries.map((delivery) => delivery.status.replaceAll('_',' ')).join(', ')}`); } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Test alert failed.'); } };

  return <section className="contacts-page">
    <div className="contacts-banner"><ShieldCheck /> <span>Your trusted contacts receive only the alert types and live-location access you permit.</span><b>{contacts.length} contact{contacts.length === 1 ? '' : 's'} configured</b></div>
    <div className="contacts-grid">
      <div className="contacts-left">
        <div className="contacts-head"><div><h2>Emergency Contacts</h2><p>Manage trusted people, emergency services and sharing permissions.</p></div><button className="button primary" onClick={() => openForm()}><Plus />Add Contact</button></div>
        <article className="card trusted-card"><h3>Trusted Contacts</h3>{contacts.length ? <div className="contact-list">{contacts.map((contact) => <div key={contact.id} role="button" tabIndex={0} className={`contact-row ${selected?.id === contact.id ? 'selected' : ''}`} onClick={() => setSelectedId(contact.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedId(contact.id); } }}><span className="contact-avatar">{contact.name.split(' ').map((part) => part[0]).slice(0,2).join('').toUpperCase()}</span><span className="contact-name"><b>{contact.name}</b><small>{contact.relationship}{contact.primary ? ' · Primary' : ''}{contact.alternatePhoneE164 ? ` · Alt ${maskPhone(contact.alternatePhoneE164)}` : ''}</small></span><span className="phone-mask">{maskPhone(contact.phoneE164)}</span><span className={`verify-badge ${contact.verification}`}>{contact.verification}</span><a href={`tel:${contact.phoneE164}`} onClick={(event) => event.stopPropagation()} aria-label={`Call ${contact.name}`}><Phone /></a><a href={`sms:${contact.phoneE164}`} onClick={(event) => event.stopPropagation()} aria-label={`Message ${contact.name}`}><MessageCircle /></a><span className="row-actions"><button type="button" onClick={(event) => { event.stopPropagation(); openForm(contact); }} aria-label={`Edit ${contact.name}`}><Pencil /></button><button type="button" onClick={(event) => { event.stopPropagation(); setDeleteTarget(contact); }} aria-label={`Delete ${contact.name}`}><Trash2 /></button></span></div>)}</div> : <div className="empty-state"><Users /><b>No trusted contacts yet</b><span>Add a contact to prepare SOS dispatch and live sharing.</span><button className="button primary" onClick={() => openForm()}>Add your first contact</button></div>}</article>
        <article className="card services-card"><h3>Emergency Services <small>India · verified public emergency directory</small></h3><div className="services-grid">{services.length?services.map((service)=><Service key={service.id} icon={service.category==='national_emergency'?Siren:service.category==='ambulance'?Ambulance:service.category==='tourist_helpline'?Headphones:Venus} name={service.name} status={`${service.availableHours||'Hours vary'} · verified ${service.verifiedAt}`} phone={service.phoneNumber}/>):<><Service icon={Siren} name="National Emergency" status="Directory unavailable"/><Service icon={Ambulance} name="Ambulance" status="Directory unavailable"/><Service icon={Headphones} name="Tourist Helpline" status="Directory unavailable"/><Service icon={Venus} name="Women Helpline" status="Directory unavailable"/></>}</div></article>
      </div>
      <article className="card permissions-card">
        <h2>Permissions for {selected?.name || 'contact'}</h2><p>Choose what this contact can receive during an emergency or active trip.</p>
        {selected && editingPermissions ? <><h3>Alerts & Updates</h3><div className="permission-list">{permissionRows.map((row) => <label key={row.key}><span><b>{row.label}</b><small>{row.copy}</small></span><input type="checkbox" checked={editingPermissions[row.key]} onChange={(event) => setEditingPermissions({ ...editingPermissions, [row.key]: event.target.checked })} /><i /></label>)}</div>
          <h3>Location Access</h3><div className="segmented three"><button className={editingPermissions.locationAccess === 'during_trip' ? 'active' : ''} onClick={() => setEditingPermissions({ ...editingPermissions, locationAccess: 'during_trip' })}>During Active Trip</button><button className={editingPermissions.locationAccess === 'always' ? 'active' : ''} onClick={() => setEditingPermissions({ ...editingPermissions, locationAccess: 'always' })}>Always</button><button className={editingPermissions.locationAccess === 'never' ? 'active' : ''} onClick={() => setEditingPermissions({ ...editingPermissions, locationAccess: 'never' })}>Never</button></div>
          <h3>Emergency Profile Access</h3><div className="profile-checks">{(['bloodGroup','allergies','emergencyNotes'] as const).map((key) => <label key={key}><input type="checkbox" checked={editingPermissions.profileAccess[key]} onChange={(event) => setEditingPermissions({ ...editingPermissions, profileAccess: { ...editingPermissions.profileAccess, [key]: event.target.checked } })} />{key === 'bloodGroup' ? 'Blood Group' : key === 'allergies' ? 'Allergies' : 'Emergency Notes'}</label>)}</div>
          {selected.verification !== 'verified' && <button className="button secondary full" onClick={() => requestVerification(selected)}>Resend Verification</button>}<button className="button primary full" onClick={savePermissions}><Save />Save Permissions</button></> : <div className="empty-state"><Users /><b>Select or add a contact</b><span>Per-contact permissions will appear here.</span></div>}
      </article>
    </div>
    <article className="card readiness-footer"><div><Check />{contacts.length} contacts saved on device</div><div><MessageCircle />SMS provider: {providers.sms}</div><div><ShieldCheck />Authorization mode: {providers.auth}</div><button className="button secondary" onClick={testAlert}>Test Emergency Alert</button></article>
    {message && <div className="toast-message" role="status">{message}<button onClick={() => setMessage('')}><X /></button></div>}
    {formOpen && <Modal title={editing ? 'Edit emergency contact' : 'Add emergency contact'} onClose={() => setFormOpen(false)}><div className="form-stack"><label>Name<input value={name} onChange={(event) => setName(event.target.value)} autoFocus /></label><label>Relationship<input value={relationship} onChange={(event) => setRelationship(event.target.value)} placeholder="Family, friend, hotel…" /></label><label>Primary phone number<input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91 98765 43210" inputMode="tel" /></label><label>Alternate Family / Friend Number (Required for Safety)<input value={alternatePhone} onChange={(event) => setAlternatePhone(event.target.value)} placeholder="+91 98111 22334" inputMode="tel" /></label><label className="check-row"><input type="checkbox" checked={primary} onChange={(event) => setPrimary(event.target.checked)} />Set as primary contact</label><label className="check-row"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />I confirm this person has agreed to be an emergency contact.</label>{error && <div className="inline-error">{error}</div>}<button className="button primary full" onClick={saveContact}>Save Contact</button></div></Modal>}
    {deleteTarget && <Modal title="Delete emergency contact" onClose={() => setDeleteTarget(null)} dangerous><div className="form-stack"><p>Delete <b>{deleteTarget.name}</b>? Active location shares for this contact will be revoked.</p><div className="modal-actions"><button className="button secondary" onClick={() => setDeleteTarget(null)}>Keep Contact</button><button className="button danger" onClick={deleteContact}>Delete Contact</button></div></div></Modal>}
  </section>;
}

function Service({ icon: Icon, name, status, phone }: { icon: typeof Siren; name: string; status: string; phone?: string }) {
  return <div><Icon /><b>{name}</b><small>{status}</small>{phone ? <a className="button secondary" href={`tel:${phone}`}><Phone />Call Now</a> : <button className="button secondary" disabled>Unavailable</button>}</div>;
}
