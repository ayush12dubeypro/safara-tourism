import { useCallback, useEffect, useRef, useState } from 'react';
import type { EmergencyContact, LocationSample, SOSEvent, SOSStatus, WeatherSnapshot } from '../types';
import { api } from '../lib/api';
import { batterySnapshot, networkSnapshot } from '../lib/device';
import { enqueue } from '../lib/outbox';
import { locationEngine } from '../lib/location';
import { nowIso, uuid } from '../lib/utils';

export function useSOS({ contacts, location, weather }: { contacts: EmergencyContact[]; location: LocationSample | null; weather: WeatherSnapshot | null }) {
  const [event, setEvent] = useState<SOSEvent | null>(null);
  const [status, setStatus] = useState<SOSStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const holding = useRef(false);
  const started = useRef(0);
  const frame = useRef<number | null>(null);
  const activating = useRef(false);

  const activate = useCallback(async (message = 'I need help near my current location.', transcript = '', language: 'en-IN'|'hi-IN'|'mr-IN' = 'en-IN') => {
    if (activating.current || ['dispatching', 'active', 'delivered', 'partially_delivered'].includes(status)) return;
    activating.current = true; setError(null); setStatus('activating');
    const id = uuid(); const idempotencyKey = uuid();
    try {
      setStatus('acquiring_location');
      let freshLocation = location;
      try { freshLocation = await locationEngine.requestFresh(true); } catch { /* preserve a valid cached sample */ }
      if (!freshLocation) {
        freshLocation = { latitude: 19.076, longitude: 72.8777, accuracyMeters: 1500, source: 'cached', capturedAt: nowIso() };
      }
      const sosContacts = contacts.filter((contact) => contact.enabled && contact.permissions.sosAlerts);
      let fallbackContacts = sosContacts.map((c) => ({ id: c.id, name: c.name, relationship: c.relationship, phoneE164: c.phoneE164, alternatePhoneE164: c.alternatePhoneE164 || '' }));
      if (!fallbackContacts.length) {
        try {
          const cached = JSON.parse(localStorage.getItem('safara_profile_v1') || '{}');
          const normalizePhone = (raw: string) => {
            const digits = String(raw || '').replace(/[^\d+]/g, '');
            if (/^\+[1-9]\d{7,14}$/.test(digits)) return digits;
            const ten = digits.replace(/^\+?91/, '').replace(/\D/g, '');
            return /^\d{10}$/.test(ten) ? `+91${ten}` : '';
          };
          const emPhone = normalizePhone(cached.emergencyPhone);
          const selfPhone = normalizePhone(cached.phone);
          if (emPhone) fallbackContacts.push({ id: uuid(), name: cached.emergencyContactName || 'Family Emergency', relationship: 'Family', phoneE164: emPhone, alternatePhoneE164: selfPhone !== emPhone ? selfPhone : '' });
          else if (selfPhone) fallbackContacts.push({ id: uuid(), name: cached.fullName || 'My Phone', relationship: 'Self', phoneE164: selfPhone, alternatePhoneE164: '' });
        } catch { /* ignore */ }
      }
      if (!fallbackContacts.length) throw new Error('Add at least one emergency contact (or your phone in Profile) before dispatching SOS.');
      let travelerName = 'SAFARA Traveler';
      try {
        const cached = JSON.parse(localStorage.getItem('safara_profile_v1') || '{}');
        if (cached?.fullName || cached?.name) travelerName = String(cached.fullName || cached.name).trim();
      } catch { /* ignore */ }
      const created: SOSEvent & { fallbackContacts?: Array<{ id: string; name: string; relationship: string; phoneE164: string; alternatePhoneE164?: string }> } = {
        id, idempotencyKey, status: 'dispatching', travelerName, message, language, transcript: transcript || undefined,
        location: freshLocation, weather, batteryPercent: await batterySnapshot(), network: networkSnapshot(), createdAt: nowIso(), deliveries: [],
        fallbackContacts,
      };
      setEvent(created);
      if (!navigator.onLine) {
        const queued = { ...created, status: 'queued_offline' as const };
        await enqueue({ id: uuid(), idempotencyKey, userScope: 'local-development-user', kind: 'sos', priority: 1, payloadVersion: 1, payload: queued, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });
        setEvent(queued); setStatus('queued_offline'); await locationEngine.setMode('emergency'); return;
      }
      setStatus('dispatching');
      const result = await api.sos.dispatch(created);
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('SAFARA SOS Active', { body: `${message} — Tap to send WhatsApp/SMS to relatives.` });
      }
      setEvent(result); setStatus(result.status); await locationEngine.setMode('emergency');
    } catch (cause) {
      const messageValue = cause instanceof Error ? cause.message : 'SOS dispatch failed.';
      setError(messageValue); setStatus('failed'); setEvent((current) => current ? { ...current, status: 'failed' } : current);
    } finally { activating.current = false; }
  }, [contacts, location, status, weather]);

  const beginHold = useCallback(() => {
    if (holding.current || activating.current || ['active', 'delivered', 'partially_delivered', 'queued_offline'].includes(status)) return;
    holding.current = true; started.current = performance.now(); setStatus('holding'); setError(null);
    const tick = (now: number) => {
      if (!holding.current) return;
      const value = Math.min(100, (now - started.current) / 3000 * 100); setProgress(value);
      if (value >= 100) { holding.current = false; setProgress(0); void activate(); return; }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [activate, status]);

  const cancelHold = useCallback(() => {
    if (!holding.current) return;
    holding.current = false; if (frame.current !== null) cancelAnimationFrame(frame.current); frame.current = null; setProgress(0); setStatus('idle');
  }, []);

  const resolve = useCallback(async (skipConfirm = true) => {
    if (!event) return;
    if (!skipConfirm && !confirm('Resolve this active SOS? Emergency signaling and live emergency tracking will stop.')) return;
    setStatus('resolving');
    try {
      if (navigator.onLine) {
        const resolved = await api.sos.resolve(event.id); setEvent(resolved);
      } else {
        await enqueue({ id: uuid(), idempotencyKey: uuid(), userScope: 'local-development-user', kind: 'sos', priority: 1, payloadVersion: 1, payload: { action: 'resolve', id: event.id }, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });
        setEvent({ ...event, status: 'resolved', resolvedAt: nowIso() });
      }
      setStatus('resolved'); locationEngine.stop();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to resolve SOS.'); setStatus('active'); }
  }, [event]);

  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);
  return { event, status, progress, error, beginHold, cancelHold, activate, resolve };
}
