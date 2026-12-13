const buckets = new Map();

export function rateLimit(req, res) {
  const key = req.socket.remoteAddress || 'local';
  const now = Date.now();
  const windowMs = 60_000;
  const limit = 120;
  const bucket = buckets.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + windowMs;
  }
  bucket.count += 1;
  buckets.set(key, bucket);
  if (bucket.count > limit) {
    res.writeHead(429, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: true, message: 'Too many requests. Please try again shortly.' }));
    return true;
  }
  return false;
}
