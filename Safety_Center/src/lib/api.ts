import type { ApiResponse, EmergencyContact, IncidentDraft, LocationShare, SOSEvent, TrackingPoint, TrackingSession } from '../types';

const BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const LOCAL_USER = 'local-development-user';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(import.meta.env.DEV ? { 'x-safara-user-id': LOCAL_USER } : {}), ...init.headers },
  });
  const payload = await response.json() as ApiResponse<T>;
  if (!payload.ok) {
    const error = new Error(payload.error.message) as Error & { code?: string; retryable?: boolean };
    error.code = payload.error.code; error.retryable = payload.error.retryable;
    throw error;
  }
  return payload.data;
}

export const api = {
  health: () => request<{ smsConfigured: boolean; storageConfigured: boolean; locationAvailable: boolean; authConfigured: boolean; deliveryCallbacksConfigured: boolean }>('/health'),
  mapConfig: () => request<{ offlineEnabled: boolean; tileUrlTemplate: string | null; minZoom: number; maxZoom: number; attribution: string }>('/map/config'),
  emergencyServices: (country='IN') => request<Array<{id:string;countryCode:string;category:string;name:string;phoneNumber:string;availableHours?:string;source:string;verifiedAt:string}>>(`/emergency-services?country=${encodeURIComponent(country)}`),
  notifications: {
    config: () => request<{configured:boolean;vapidPublicKey:string|null}>('/notifications/config'),
    subscribe: (body:PushSubscriptionJSON) => request<{status:string}>('/notifications/subscriptions',{method:'POST',body:JSON.stringify(body)}),
  },
  contacts: {
    list: () => request<EmergencyContact[]>('/contacts'),
    create: (contact: EmergencyContact) => request<EmergencyContact>('/contacts', { method: 'POST', body: JSON.stringify(contact) }),
    update: (contact: EmergencyContact) => request<EmergencyContact>(`/contacts/${contact.id}`, { method: 'PUT', body: JSON.stringify(contact) }),
    delete: (id: string) => request<{ id: string }>(`/contacts/${id}`, { method: 'DELETE' }),
    verify: (id: string) => request<{ status: string }>(`/contacts/${id}/verification`, { method: 'POST' }),
  },
  sos: {
    dispatch: (event: SOSEvent) => request<SOSEvent>('/sos/send', { method: 'POST', headers: { 'Idempotency-Key': event.idempotencyKey }, body: JSON.stringify(event) }),
    resolve: (id: string) => request<SOSEvent>(`/sos/${id}/resolve`, { method: 'POST' }),
  },
  tracking: {
    start: (session: TrackingSession) => request<TrackingSession>('/tracking/sessions', { method: 'POST', body: JSON.stringify(session) }),
    points: (sessionId: string, points: TrackingPoint[]) => request<{ accepted: number }>(`/tracking/sessions/${sessionId}/points`, { method: 'POST', body: JSON.stringify({ points }) }),
    stop: (sessionId: string) => request<TrackingSession>(`/tracking/sessions/${sessionId}/stop`, { method: 'POST' }),
  },
  share: {
    create: (body: Omit<LocationShare, 'token' | 'url'>) => request<LocationShare>('/shares', { method: 'POST', body: JSON.stringify(body) }),
    revoke: (id: string) => request<LocationShare>(`/shares/${id}/revoke`, { method: 'POST' }),
  },
  checkIn: (body: unknown, key: string) => request<{ id: string; status: string }>('/check-ins', { method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify(body) }),
  checkInSchedules: {
    list: () => request<Array<Record<string, unknown>>>('/check-in-schedules'),
    create: (body: unknown) => request<Record<string, unknown>>('/check-in-schedules', { method: 'POST', body: JSON.stringify(body) }),
    cancel: (id: string) => request<{ id: string; status: string }>(`/check-in-schedules/${id}`, { method: 'DELETE' }),
  },
  routeAlert: (body: unknown) => request<Record<string, unknown>>('/route-alerts', { method: 'POST', body: JSON.stringify(body) }),
  incident: {
    create: (draft: IncidentDraft) => request<{ id: string; reference: string; status: string }>('/incidents', { method: 'POST', headers: { 'Idempotency-Key': draft.idempotencyKey }, body: JSON.stringify(draft) }),
    uploadTarget: (body: { incidentId: string; name: string; type: string; size: number }) => request<{ evidenceId: string; uploadUrl: string; expiresAt: string; headers: Record<string,string>; requiresCompletion: boolean }>('/evidence/upload-target', { method: 'POST', body: JSON.stringify(body) }),
    completeEvidence: (id: string) => request<{ evidenceId: string; status: string }>(`/evidence/${id}/complete`, { method: 'POST' }),
  },
  geocode: {
    search: (query: string) => request<Array<{ name: string; latitude: number; longitude: number }>>(`/geocode/search?q=${encodeURIComponent(query)}`),
    reverse: (latitude: number, longitude: number) => request<{ name: string }>(`/geocode/reverse?latitude=${latitude}&longitude=${longitude}`),
  },
  testAlert: (contactIds: string[]) => request<{ deliveries: Array<{ contactId: string; status: string }> }>('/test-alerts', { method: 'POST', body: JSON.stringify({ contactIds }) }),
};
