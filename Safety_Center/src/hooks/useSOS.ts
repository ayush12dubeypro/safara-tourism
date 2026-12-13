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
      if (!freshLocation) throw new Error('Current location is required. Enable GPS and try SOS again.');
      const created: SOSEvent = {
        id, idempotencyKey, status: 'dispatching', travelerName: 'SAFARA Traveler', message, language, transcript: transcript || undefined,
        location: freshLocation, weather, batteryPercent: await batterySnapshot(), network: networkSnapshot(), createdAt: nowIso(), deliveries: [],
      };
      setEvent(created);
      if (!contacts.some((contact) => contact.enabled && contact.permissions.sosAlerts)) throw new Error('Add and enable at least one SOS contact before dispatching.');
      if (!navigator.onLine) {
        const queued = { ...created, status: 'queued_offline' as const };
        await enqueue({ id: uuid(), idempotencyKey, userScope: 'local-development-user', kind: 'sos', priority: 1, payloadVersion: 1, payload: queued, attempts: 0, createdAt: nowIso(), retryAt: nowIso(), status: 'queued' });
        setEvent(queued); setStatus('queued_offline'); await locationEngine.setMode('emergency'); return;
      }
      setStatus('dispatching');
      const result = await api.sos.dispatch(created);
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

  const resolve = useCallback(async () => {
    if (!event || !confirm('Resolve this active SOS? Emergency signaling and live emergency tracking will stop.')) return;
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
