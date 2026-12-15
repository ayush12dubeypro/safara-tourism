export type SafetyTab = 'sos' | 'monitoring' | 'incident' | 'contacts';
export type LocationSource = 'gps_high' | 'gps_balanced' | 'cached' | 'manual';

export interface LocationSample {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  altitudeMeters?: number;
  headingDegrees?: number;
  speedKmh?: number;
  source: LocationSource;
  capturedAt: string;
}

export type LocationState =
  | { status: 'idle' | 'requesting'; sample: LocationSample | null; error: null }
  | { status: 'ready' | 'stale'; sample: LocationSample; error: null }
  | { status: 'denied' | 'unavailable' | 'unsupported'; sample: LocationSample | null; error: string };

export interface WeatherSnapshot {
  condition: string;
  temperatureC: number;
  humidityPercent: number;
  code: number;
  fetchedAt: string;
  cached: boolean;
}

export type ContactPermissionKey = 'sosAlerts' | 'liveLocation' | 'routeDeviation' | 'tripCheckIns' | 'batteryNetwork' | 'incidentUpdates';
export interface ContactPermissions {
  sosAlerts: boolean;
  liveLocation: boolean;
  routeDeviation: boolean;
  tripCheckIns: boolean;
  batteryNetwork: boolean;
  incidentUpdates: boolean;
  locationAccess: 'during_trip' | 'always' | 'never';
  profileAccess: { bloodGroup: boolean; allergies: boolean; emergencyNotes: boolean };
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phoneE164: string;
  alternatePhoneE164?: string;
  primary: boolean;
  enabled: boolean;
  verification: 'pending' | 'verified' | 'failed';
  permissions: ContactPermissions;
  createdAt: string;
  updatedAt: string;
}

export type DeliveryStatus = 'pending' | 'queued' | 'provider_accepted' | 'delivered' | 'failed';
export interface SOSDelivery {
  id: string;
  sosEventId: string;
  contactId: string;
  channel: 'sms' | 'push' | 'realtime' | 'device_sms';
  status: DeliveryStatus;
  providerMessageId?: string;
  failureCode?: string;
  attemptedAt?: string;
  deliveredAt?: string;
}

export type SOSStatus = 'idle' | 'holding' | 'activating' | 'acquiring_location' | 'dispatching' | 'queued_offline' | 'partially_delivered' | 'delivered' | 'active' | 'resolving' | 'resolved' | 'cancelled' | 'failed';
export interface SOSEvent {
  id: string;
  idempotencyKey: string;
  status: SOSStatus;
  travelerName: string;
  message: string;
  language?: 'en-IN' | 'hi-IN' | 'mr-IN';
  transcript?: string;
  location: LocationSample | null;
  weather: WeatherSnapshot | null;
  batteryPercent: number | null;
  network: string;
  createdAt: string;
  resolvedAt?: string;
  publicAlertUrl?: string;
  fallbackMode?: string;
  deliveries: SOSDelivery[];
}

export type TrackingStatus = 'idle' | 'requesting_permission' | 'starting' | 'active' | 'paused' | 'offline_recording' | 'synchronizing' | 'stopping' | 'completed' | 'failed';
export interface TrackingPoint extends LocationSample {
  id: string;
  sessionId: string;
  sequenceNumber: number;
}
export interface TrackingSession {
  id: string;
  status: TrackingStatus;
  startedAt: string;
  endedAt?: string;
  points: TrackingPoint[];
  distanceMeters: number;
}

export interface LocationShare {
  id: string;
  token: string;
  sessionId: string;
  contactIds: string[];
  precision: 'precise' | 'approximate';
  allowed: string[];
  expiresAt: string | null;
  revokedAt?: string;
  url: string;
}

export interface OfflineMapRegion {
  id: string;
  name: string;
  center: { latitude: number; longitude: number };
  minZoom: number;
  maxZoom: number;
  tileCount: number;
  downloadedTiles: number;
  bytes: number;
  status: 'downloading' | 'ready' | 'partial' | 'failed';
  createdAt: string;
  updatedAt: string;
}

export type IncidentType = 'accident' | 'harassment' | 'theft' | 'unsafe_area' | 'medical' | 'other';
export type IncidentStatus = 'draft' | 'validating' | 'preparing_evidence' | 'uploading' | 'queued_offline' | 'submitting' | 'submitted' | 'failed' | 'under_review' | 'resolved';
export interface EvidenceItem {
  id: string;
  kind: 'photo' | 'video' | 'audio';
  file: File;
  previewUrl?: string;
  status: 'ready' | 'uploading' | 'uploaded' | 'failed';
  progress: number;
}
export interface IncidentDraft {
  id: string;
  idempotencyKey: string;
  type: IncidentType;
  customType: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
  occurredAt: string;
  location: LocationSample | null;
  anonymous: boolean;
  allowContact: boolean;
  status: IncidentStatus;
}

export type OutboxKind = 'sos' | 'check_in' | 'tracking' | 'incident' | 'evidence' | 'contact';
export interface EncryptedOutboxPayload {
  encrypted: true;
  algorithm: 'AES-GCM';
  keyId: 'sos-outbox-v1';
  iv: string;
  ciphertext: string;
}
export interface OutboxItem<T = unknown> {
  id: string;
  idempotencyKey: string;
  userScope: string;
  kind: OutboxKind;
  priority: number;
  payloadVersion: 1;
  payload: T;
  attempts: number;
  createdAt: string;
  lastAttemptAt?: string;
  retryAt: string;
  status: 'queued' | 'syncing' | 'failed';
  lastError?: string;
}

export interface ApiSuccess<T> { ok: true; data: T; requestId: string; serverTime: string }
export interface ApiFailure { ok: false; error: { code: string; message: string; fieldErrors?: Record<string, string>; retryable: boolean }; requestId: string; serverTime: string }
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
