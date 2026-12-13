import { openDB, type DBSchema } from 'idb';
import type { EmergencyContact, LocationSample, OfflineMapRegion, OutboxItem, TrackingPoint, TrackingSession, WeatherSnapshot } from '../types';

interface SafaraDB extends DBSchema {
  outbox: { key: string; value: OutboxItem; indexes: { 'by-priority': number; 'by-status': string } };
  contacts: { key: string; value: EmergencyContact; indexes: { 'by-updated': string } };
  tracking: { key: string; value: TrackingSession };
  points: { key: string; value: TrackingPoint; indexes: { 'by-session': string } };
  cache: { key: string; value: { key: string; value: LocationSample | WeatherSnapshot | unknown; updatedAt: string } };
  drafts: { key: string; value: { id: string; value: unknown; updatedAt: string } };
  offlineRegions: { key: string; value: OfflineMapRegion };
  keyring: { key: string; value: { id: string; key: CryptoKey; createdAt: string } };
}

const database = openDB<SafaraDB>('safara-safety-center', 4, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('outbox')) {
      const store = db.createObjectStore('outbox', { keyPath: 'id' });
      store.createIndex('by-priority', 'priority');
      store.createIndex('by-status', 'status');
    }
    if (!db.objectStoreNames.contains('contacts')) {
      const store = db.createObjectStore('contacts', { keyPath: 'id' });
      store.createIndex('by-updated', 'updatedAt');
    }
    if (!db.objectStoreNames.contains('tracking')) db.createObjectStore('tracking', { keyPath: 'id' });
    if (!db.objectStoreNames.contains('points')) {
      const store = db.createObjectStore('points', { keyPath: 'id' });
      store.createIndex('by-session', 'sessionId');
    }
    if (!db.objectStoreNames.contains('cache')) db.createObjectStore('cache', { keyPath: 'key' });
    if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts', { keyPath: 'id' });
    if (!db.objectStoreNames.contains('offlineRegions')) db.createObjectStore('offlineRegions', { keyPath: 'id' });
    if (!db.objectStoreNames.contains('keyring')) db.createObjectStore('keyring', { keyPath: 'id' });
  },
});

export const safetyDb = {
  ready: async () => { await database; return true; },
  contacts: {
    list: async () => (await database).getAll('contacts'),
    put: async (contact: EmergencyContact) => (await database).put('contacts', contact),
    delete: async (id: string) => (await database).delete('contacts', id),
  },
  outbox: {
    list: async () => (await database).getAll('outbox'),
    put: async (item: OutboxItem) => (await database).put('outbox', item),
    delete: async (id: string) => (await database).delete('outbox', id),
  },
  tracking: {
    listSessions: async () => (await database).getAll('tracking'),
    putSession: async (session: TrackingSession) => (await database).put('tracking', session),
    getSession: async (id: string) => (await database).get('tracking', id),
    putPoint: async (point: TrackingPoint) => (await database).put('points', point),
    points: async (sessionId: string) => (await database).getAllFromIndex('points', 'by-session', sessionId),
  },
  cache: {
    put: async (key: string, value: unknown) => (await database).put('cache', { key, value, updatedAt: new Date().toISOString() }),
    get: async <T>(key: string) => (await database).get('cache', key).then((item) => item?.value as T | undefined),
  },
  drafts: {
    put: async (id: string, value: unknown) => (await database).put('drafts', { id, value, updatedAt: new Date().toISOString() }),
    delete: async (id: string) => (await database).delete('drafts', id),
  },
  offlineRegions: {
    list: async () => (await database).getAll('offlineRegions'),
    put: async (region: OfflineMapRegion) => (await database).put('offlineRegions', region),
    delete: async (id: string) => (await database).delete('offlineRegions', id),
  },
  keyring: {
    get: async (id: string) => (await database).get('keyring', id),
    put: async (entry: { id: string; key: CryptoKey; createdAt: string }) => (await database).put('keyring', entry),
  },
  clearPrivateData: async () => {
    const db=await database;const names:Array<'outbox'|'contacts'|'tracking'|'points'|'cache'|'drafts'|'offlineRegions'|'keyring'>=['outbox','contacts','tracking','points','cache','drafts','offlineRegions','keyring'];
    const transaction=db.transaction(names,'readwrite');await Promise.all(names.map((name)=>transaction.objectStore(name).clear()));await transaction.done;
  },
};
