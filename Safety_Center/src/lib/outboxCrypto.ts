import type { EncryptedOutboxPayload } from '../types';
import { safetyDb } from './db';

const KEY_ID = 'sos-outbox-v1' as const;
const AAD = new TextEncoder().encode('SAFARA SOS offline outbox v1');

const toBase64 = (bytes: Uint8Array) => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};

const fromBase64 = (value: string) => {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
};

async function deviceKey() {
  if (!globalThis.crypto?.subtle) throw new Error('Encrypted offline storage is unsupported in this browser.');
  const existing = await safetyDb.keyring.get(KEY_ID);
  if (existing?.key) return existing.key;
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await safetyDb.keyring.put({ id: KEY_ID, key, createdAt: new Date().toISOString() });
  return key;
}

export const isEncryptedOutboxPayload = (payload: unknown): payload is EncryptedOutboxPayload => {
  const value = payload as Partial<EncryptedOutboxPayload> | null;
  return Boolean(value?.encrypted && value.algorithm === 'AES-GCM' && value.keyId === KEY_ID && value.iv && value.ciphertext);
};

export async function encryptOutboxPayload(payload: unknown): Promise<EncryptedOutboxPayload> {
  const key = await deviceKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AAD }, key, plaintext);
  return { encrypted: true, algorithm: 'AES-GCM', keyId: KEY_ID, iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) };
}

export async function decryptOutboxPayload(payload: EncryptedOutboxPayload): Promise<unknown> {
  const key = await deviceKey();
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(payload.iv), additionalData: AAD }, key, fromBase64(payload.ciphertext));
  return JSON.parse(new TextDecoder().decode(plaintext));
}
