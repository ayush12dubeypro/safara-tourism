import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ALLOWED_REGIONS = ['north', 'east', 'west', 'south', 'islands'];

export function isValidSlug(slug) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function generateDisplayName(slug) {
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function generateHash(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  const hashSum = crypto.createHash('sha256');
  hashSum.update(fileBuffer);
  return hashSum.digest('hex');
}

export function checkWebPSignature(filePath) {
  const fd = fs.openSync(filePath, 'r');
  const buffer = Buffer.alloc(12);
  fs.readSync(fd, buffer, 0, 12, 0);
  fs.closeSync(fd);
  const isWebP = buffer.toString('utf8', 0, 4) === 'RIFF' && buffer.toString('utf8', 8, 12) === 'WEBP';
  return isWebP;
}

export function checkMP4Signature(filePath) {
  const fd = fs.openSync(filePath, 'r');
  const buffer = Buffer.alloc(8);
  fs.readSync(fd, buffer, 0, 8, 0);
  fs.closeSync(fd);
  const isMP4 = buffer.toString('utf8', 4, 8) === 'ftyp';
  return isMP4;
}

export function formatError(msg, file1 = null, file2 = null) {
  let err = `[ERROR] ${msg}`;
  if (file1) err += `\n  -> ${file1}`;
  if (file2) err += `\n  -> ${file2}`;
  return err;
}

export function deterministicSort(a, b) {
  if (a.order !== undefined && b.order !== undefined) {
    if (a.order !== b.order) return a.order - b.order;
  }
  return a.slug.localeCompare(b.slug);
}
