import { env } from '../config/env.js';

export function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin || origin === env.clientOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin || env.clientOrigin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Idempotency-Key');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
}

export function handleOptions(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return true;
  }
  return false;
}
