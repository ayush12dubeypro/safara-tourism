import type { OutboxItem } from '../types';
import { safetyDb } from './db';
import { decryptOutboxPayload, encryptOutboxPayload, isEncryptedOutboxPayload } from './outboxCrypto';

type Processor = (item: OutboxItem) => Promise<void>;
let processor: Processor | null = null;
let syncing = false;

export function registerOutboxProcessor(value: Processor) { processor = value; }

export async function enqueue(item: OutboxItem) {
  const stored = item.kind === 'sos' && !isEncryptedOutboxPayload(item.payload)
    ? { ...item, payload: await encryptOutboxPayload(item.payload) }
    : item;
  await safetyDb.outbox.put(stored);
  const registration = await navigator.serviceWorker?.ready.catch(() => null);
  if (registration && 'sync' in registration) await (registration as ServiceWorkerRegistration & { sync: { register: (tag: string) => Promise<void> } }).sync.register('safara-outbox').catch(() => undefined);
}

export async function syncOutbox() {
  if (syncing || !navigator.onLine || !processor) return;
  syncing = true;
  try {
    const items = (await safetyDb.outbox.list()).filter((item) => new Date(item.retryAt).getTime() <= Date.now()).sort((a, b) => a.priority - b.priority || a.createdAt.localeCompare(b.createdAt));
    for (const item of items) {
      const syncingItem = { ...item, status: 'syncing' as const, lastAttemptAt: new Date().toISOString() };
      await safetyDb.outbox.put(syncingItem);
      try {
        const processingItem = item.kind === 'sos' && isEncryptedOutboxPayload(item.payload)
          ? { ...syncingItem, payload: await decryptOutboxPayload(item.payload) }
          : syncingItem;
        await processor(processingItem); await safetyDb.outbox.delete(item.id);
      }
      catch (error) {
        const attempts = item.attempts + 1;
        const retryAt = new Date(Date.now() + Math.min(3_600_000, 2 ** attempts * 5_000)).toISOString();
        await safetyDb.outbox.put({ ...item, attempts, status: 'failed', lastAttemptAt: new Date().toISOString(), retryAt, lastError: error instanceof Error ? error.message : 'Synchronization failed' });
      }
    }
  } finally { syncing = false; }
}
