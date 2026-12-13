export const uuid = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();

export function haversineMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = (value: number) => value * Math.PI / 180;
  const earth = 6_371_000;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const lat1 = rad(a.latitude);
  const lat2 = rad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earth * Math.asin(Math.sqrt(h));
}

export function formatCoordinates(sample: { latitude: number; longitude: number } | null) {
  if (!sample) return 'Location unavailable';
  const ns = sample.latitude >= 0 ? 'N' : 'S';
  const ew = sample.longitude >= 0 ? 'E' : 'W';
  return `${Math.abs(sample.latitude).toFixed(4)}° ${ns}, ${Math.abs(sample.longitude).toFixed(4)}° ${ew}`;
}

export function maskPhone(phone: string) {
  const suffix = phone.replace(/\D/g, '').slice(-4);
  return `${phone.startsWith('+') ? phone.slice(0, 3) : '+**'} •••••• ${suffix}`;
}

export function formatElapsed(startedAt: string, end = Date.now()) {
  const seconds = Math.max(0, Math.floor((end - new Date(startedAt).getTime()) / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export function describeWeather(code: number) {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Partly cloudy';
  if ([45, 48].includes(code)) return 'Fog';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorm';
}

export function normalizeIndianPhone(input: string, countryCode = '+91') {
  const compact = input.replace(/[\s()-]/g, '');
  const normalized = compact.startsWith('+') ? compact : `${countryCode}${compact.replace(/^0+/, '')}`;
  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : null;
}

export function safeJson<T>(key: string): T | null {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : null; } catch { return null; }
}
