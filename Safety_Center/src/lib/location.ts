import type { LocationSample, LocationState } from '../types';
import { safetyDb } from './db';
import { haversineMeters } from './utils';

export type LocationMode = 'idle' | 'status' | 'tracking' | 'emergency';
type Listener = (state: LocationState) => void;

const valid = (latitude: number, longitude: number) => Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;

export class WebLocationAdapter {
  private mode: LocationMode = 'idle';
  private watchId: number | null = null;
  private pendingRequest: Promise<LocationSample> | null = null;
  private listeners = new Set<Listener>();
  private state: LocationState = { status: 'idle', sample: null, error: null };

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => { this.listeners.delete(listener); };
  }

  get snapshot() { return this.state; }
  private emit(state: LocationState) { this.state = state; this.listeners.forEach((listener) => listener(state)); }

  async hydrateCache() {
    const cached = await safetyDb.cache.get<LocationSample>('last-location');
    if (!cached || !valid(cached.latitude, cached.longitude)) return;
    const age = Date.now() - new Date(cached.capturedAt).getTime();
    this.emit({ status: age > 15 * 60_000 ? 'stale' : 'ready', sample: { ...cached, source: 'cached' }, error: null });
  }

  private convert(position: GeolocationPosition, source: LocationSample['source']): LocationSample {
    const { latitude, longitude, accuracy, altitude, heading, speed } = position.coords;
    if (!valid(latitude, longitude)) throw new Error('The device returned invalid coordinates.');
    if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 10_000) throw new Error('The device returned an invalid accuracy estimate.');
    if (Date.now() - (position.timestamp || Date.now()) > 2 * 60_000) throw new Error('The device returned a stale position.');
    return {
      latitude,
      longitude,
      accuracyMeters: Math.round(accuracy),
      altitudeMeters: altitude ?? undefined,
      headingDegrees: heading ?? undefined,
      speedKmh: speed === null ? undefined : Math.max(0, speed * 3.6),
      source,
      capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
    };
  }

  private geolocationError(error: GeolocationPositionError) {
    const rawMessage=String(error.message||'').toLowerCase();
    const blockedByPolicy=rawMessage.includes('permissions policy')||rawMessage.includes('permission policy');
    const message = error.code === error.PERMISSION_DENIED
      ? blockedByPolicy ? 'Location is blocked by the browser or embedded preview. Open SAFARA directly in a browser and allow Location.' : 'Location permission was denied. Select the location icon in the address bar, choose Allow, then retry.'
      : error.code === error.TIMEOUT ? 'The GPS request timed out. Turn on Windows Location Services, move near a window, and retry.'
      : 'Your device could not determine its position. Check Location Services and retry.';
    this.emit({ status: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable', sample: this.state.sample, error: message });
  }

  private async permissionState(): Promise<PermissionState | 'unknown'> {
    if (!navigator.permissions?.query) return 'unknown';
    try { return (await navigator.permissions.query({ name: 'geolocation' })).state; }
    catch { return 'unknown'; }
  }

  private async acquireFresh(emergency: boolean): Promise<LocationSample> {
    if (!window.isSecureContext) {
      const message='Location cannot be requested from an insecure address. Open SAFARA at http://localhost:5173 on this computer, or deploy it over HTTPS.';
      this.emit({ status: 'unavailable', sample: this.state.sample, error: message });
      throw new Error(message);
    }
    if (!('geolocation' in navigator)) {
      this.emit({ status: 'unsupported', sample: this.state.sample, error: 'This browser does not support geolocation.' });
      throw new Error('Geolocation unsupported');
    }
    if(await this.permissionState()==='denied'){
      const message='Location permission is blocked. Select the location icon in the address bar, choose Allow, then retry.';
      this.emit({status:'denied',sample:this.state.sample,error:message});throw new Error(message);
    }
    this.emit({ status: 'requesting', sample: this.state.sample, error: null });
    const attempt = (enableHighAccuracy: boolean, timeout: number, maximumAge: number) => new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy, timeout, maximumAge }));
    try {
      let position: GeolocationPosition;
      let source: LocationSample['source'] = 'gps_high';
      try { position = await attempt(true, emergency ? 15_000 : 10_000, emergency ? 0 : 5_000); }
      catch (error) {
        if ((error as GeolocationPositionError).code === 1) throw error;
        position = await attempt(false, 10_000, 30_000);
        source = 'gps_balanced';
      }
      if (source === 'gps_high' && position.coords.accuracy > 50) {
        try { const refinement=await attempt(true, emergency ? 8_000 : 5_000, 0);if(refinement.coords.accuracy<position.coords.accuracy)position=refinement; } catch { /* keep the valid first fix */ }
      }
      const sample = this.convert(position, source);
      await safetyDb.cache.put('last-location', sample);
      this.emit({ status: 'ready', sample, error: null });
      return sample;
    } catch (error) {
      this.geolocationError(error as GeolocationPositionError);
      throw error;
    }
  }

  requestFresh(emergency = false): Promise<LocationSample> {
    if(this.pendingRequest)return this.pendingRequest;
    this.pendingRequest=this.acquireFresh(emergency).finally(()=>{this.pendingRequest=null;});
    return this.pendingRequest;
  }

  async setMode(mode: LocationMode) {
    this.mode = mode;
    if (this.watchId !== null) { navigator.geolocation?.clearWatch(this.watchId); this.watchId = null; }
    if (mode === 'idle' || !window.isSecureContext || !('geolocation' in navigator)) return;
    if (mode === 'status' && this.state.status === 'idle') return;
    this.watchId = navigator.geolocation.watchPosition(
      async (position) => {
        try {
          const sample = this.convert(position, mode === 'emergency' || mode === 'tracking' ? 'gps_high' : 'gps_balanced');
          const previous = this.state.sample;
          if (previous) {
            if (new Date(sample.capturedAt).getTime() <= new Date(previous.capturedAt).getTime()) return;
            const seconds = Math.max(1, (new Date(sample.capturedAt).getTime() - new Date(previous.capturedAt).getTime()) / 1000);
            const impliedKmh = haversineMeters(previous, sample) / seconds * 3.6;
            if (impliedKmh > 350 || (sample.accuracyMeters > 150 && mode !== 'status')) return;
          }
          await safetyDb.cache.put('last-location', sample);
          this.emit({ status: 'ready', sample, error: null });
        } catch { /* invalid sensor samples are rejected */ }
      },
      (error) => this.geolocationError(error),
      { enableHighAccuracy: mode === 'tracking' || mode === 'emergency', maximumAge: mode === 'status' ? 60_000 : 0, timeout: 15_000 },
    );
  }

  stop() { this.setMode('idle'); }
}

export const locationEngine = new WebLocationAdapter();
