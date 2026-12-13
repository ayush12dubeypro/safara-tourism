import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DeleteObjectCommand, HeadObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PutObjectCommand } from '@aws-sdk/client-s3';

export interface UploadAuthorization { uploadUrl: string; storageId: string; expiresAt: string; headers: Record<string, string>; direct: boolean }
export interface StorageAdapter {
  readonly provider: 'local' | 's3';
  authorize(id: string, mime: string, originalName: string): Promise<UploadAuthorization>;
  verify(storageId: string, size: number, mime: string): Promise<boolean>;
  delete(storageId: string): Promise<void>;
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly provider = 'local' as const;
  constructor(readonly uploadDir: string, private readonly appBaseUrl: string) {}
  async initialize() { await fs.mkdir(this.uploadDir, { recursive: true }); }
  async authorize(id: string, _mime: string, originalName: string) {
    const token = crypto.randomBytes(32).toString('base64url');
    const extension = path.extname(originalName).replace(/[^.a-z0-9]/gi, '').slice(0, 8);
    return { uploadUrl: `${this.appBaseUrl}/api/uploads/${token}`, storageId: `${id}${extension}`, expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(), headers: {}, direct: false };
  }
  async verify(storageId: string, size: number) {
    try { return (await fs.stat(path.join(this.uploadDir, storageId))).size === size; } catch { return false; }
  }
  async delete(storageId: string) { await fs.unlink(path.join(this.uploadDir, storageId)).catch(() => undefined); }
}

export class S3StorageAdapter implements StorageAdapter {
  readonly provider = 's3' as const;
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly prefix: string;
  constructor() {
    this.bucket = process.env.STORAGE_BUCKET!;
    this.prefix = (process.env.STORAGE_PREFIX || 'safara-evidence').replace(/^\/+|\/+$/g, '');
    this.client = new S3Client({ region: process.env.AWS_REGION || 'ap-south-1', endpoint: process.env.STORAGE_ENDPOINT || undefined, forcePathStyle: process.env.STORAGE_FORCE_PATH_STYLE === 'true' });
  }
  async authorize(id: string, mime: string, originalName: string) {
    const extension = path.extname(originalName).replace(/[^.a-z0-9]/gi, '').slice(0, 8);
    const storageId = `${this.prefix}/${id}${extension}`;
    const command = new PutObjectCommand({ Bucket: this.bucket, Key: storageId, ContentType: mime, ServerSideEncryption: process.env.STORAGE_SSE === 'aws:kms' ? 'aws:kms' : 'AES256', ...(process.env.STORAGE_KMS_KEY_ID ? { SSEKMSKeyId: process.env.STORAGE_KMS_KEY_ID } : {}) });
    return { uploadUrl: await getSignedUrl(this.client, command, { expiresIn: 600 }), storageId, expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(), headers: { 'Content-Type': mime }, direct: true };
  }
  async verify(storageId: string, size: number, mime: string) {
    try {
      const result = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: storageId }));
      return result.ContentLength === size && result.ContentType === mime;
    } catch { return false; }
  }
  async delete(storageId: string) { await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: storageId })); }
}

export async function createStorage(uploadDir: string, appBaseUrl: string) {
  if ((process.env.STORAGE_PROVIDER || '').toLowerCase() === 's3') {
    if (!process.env.STORAGE_BUCKET) throw new Error('STORAGE_BUCKET is required when STORAGE_PROVIDER=s3.');
    return new S3StorageAdapter();
  }
  if (process.env.NODE_ENV === 'production') throw new Error('STORAGE_PROVIDER=s3 is required in production.');
  const adapter = new LocalStorageAdapter(uploadDir, appBaseUrl); await adapter.initialize(); return adapter;
}
