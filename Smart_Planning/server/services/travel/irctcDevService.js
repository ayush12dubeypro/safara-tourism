import { env } from '../../config/env.js';
import { addDaysISO, todayISO } from '../../utils/date.js';

const BASE_URL = 'https://api.irctc.dev/api/v1';

async function fetchIrctcDev(path, timeoutMs = 9000) {
  const apiKey = env.providers.trains.apiKey;
  if (!apiKey || !env.providers.trains.enabled) {
    throw new Error('IRCTC API key is not configured in .env');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.success === false) {
      throw new Error(payload.message || payload.error || `IRCTC API HTTP ${response.status}`);
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

function buildClassesForTrain(raw) {
  if (Array.isArray(raw.classes) && raw.classes.length) {
    return raw.classes.map((cls) => {
      if (typeof cls === 'string') {
        const base = Number(raw.estimatedFare) || 950;
        const mult = cls === '1A' ? 4.2 : cls === '2A' ? 2.4 : cls === '3A' ? 1.7 : cls === 'EC' ? 2.2 : cls === 'CC' ? 1.4 : 1;
        return {
          code: cls,
          name: cls,
          fare: { amount: Math.round(base * mult), currency: 'INR' },
          availability: { status: 'AVAILABLE', count: 14 },
        };
      }
      return {
        code: cls.code || cls.classCode || '3A',
        name: cls.name || cls.code || 'AC 3 Tier',
        fare: { amount: Number(cls.fare?.amount || cls.fare || raw.estimatedFare || 1200), currency: 'INR' },
        availability: cls.availability || { status: 'AVAILABLE', count: 12 },
      };
    });
  }
  const base = Math.max(350, Number(raw.estimatedFare) || 650);
  const typeUpper = String(raw.trainType || '').toUpperCase();
  if (typeUpper.includes('RAJDHANI') || typeUpper.includes('TEJAS') || typeUpper.includes('VANDE')) {
    return [
      { code: '3A', name: 'AC 3 Tier', fare: { amount: Math.round(base * 2.9), currency: 'INR' }, availability: { status: 'AVAILABLE', count: 22 } },
      { code: '2A', name: 'AC 2 Tier', fare: { amount: Math.round(base * 4.1), currency: 'INR' }, availability: { status: 'RAC', count: 6 } },
      { code: '1A', name: 'AC First Class', fare: { amount: Math.round(base * 6.8), currency: 'INR' }, availability: { status: 'WL', count: 3 } },
    ];
  }
  if (typeUpper.includes('SHATABDI')) {
    return [
      { code: 'CC', name: 'AC Chair Car', fare: { amount: Math.round(base * 1.9), currency: 'INR' }, availability: { status: 'AVAILABLE', count: 18 } },
      { code: 'EC', name: 'Executive Chair Car', fare: { amount: Math.round(base * 3.4), currency: 'INR' }, availability: { status: 'AVAILABLE', count: 5 } },
    ];
  }
  return [
    { code: 'SL', name: 'Sleeper', fare: { amount: base, currency: 'INR' }, availability: { status: 'AVAILABLE', count: 36 } },
    { code: '3A', name: 'AC 3 Tier', fare: { amount: Math.round(base * 2.5), currency: 'INR' }, availability: { status: 'AVAILABLE', count: 16 } },
    { code: '2A', name: 'AC 2 Tier', fare: { amount: Math.round(base * 3.6), currency: 'INR' }, availability: { status: 'RAC', count: 7 } },
  ];
}

export async function searchLiveTrains({ from, to, date }) {
  const journeyDate = date || todayISO();
  const params = new URLSearchParams({
    from: String(from || 'MMCT').trim().toUpperCase(),
    to: String(to || 'NDLS').trim().toUpperCase(),
    date: journeyDate,
  });
  const payload = await fetchIrctcDev(`/trains/search?${params.toString()}`);
  const rows = Array.isArray(payload.data) ? payload.data : [];
  return {
    mode: 'authorized_api',
    live: true,
    demo: false,
    source: 'irctc.dev',
    message: `Live Indian Railways schedule feed active via irctc.dev (${rows.length} train${rows.length === 1 ? '' : 's'} found).`,
    results: rows.map((raw) => {
      const dayOffset = Number(raw.toStationDayOffset || (raw.arrival < raw.departure ? 1 : 0));
      return {
        id: `irctc-${raw.trainNo}`,
        type: 'train',
        demo: false,
        live: true,
        provider: { id: 'irctc-dev', name: 'IRCTC Feed (irctc.dev)' },
        trainNumber: String(raw.trainNo || ''),
        trainName: String(raw.trainName || 'Express Train'),
        origin: {
          code: String(raw.fromStation || from).toUpperCase(),
          name: String(raw.fromStationName || raw.fromStation || from),
        },
        destination: {
          code: String(raw.toStation || to).toUpperCase(),
          name: String(raw.toStationName || raw.toStation || to),
        },
        departure: { date: journeyDate, time: String(raw.departure || '00:00') },
        arrival: { date: dayOffset > 0 ? addDaysISO(journeyDate, dayOffset) : journeyDate, time: String(raw.arrival || '00:00') },
        durationMinutes: Number(raw.durationMin || 0),
        trainType: String(raw.trainType || 'Express'),
        runningDays: Array.isArray(raw.runningDays) ? raw.runningDays : undefined,
        distanceKm: raw.distance ? Number(raw.distance) : undefined,
        halts: typeof raw.halts === 'number' ? raw.halts : undefined,
        classes: buildClassesForTrain(raw),
      };
    }),
  };
}

export async function searchLiveStations(query) {
  const clean = String(query || '').trim();
  if (clean.length < 2) return [];
  let rows = [];
  try {
    const payload = await fetchIrctcDev(`/trains/stations?q=${encodeURIComponent(clean)}`, 5000);
    rows = Array.isArray(payload.data) ? payload.data : [];
  } catch {
    rows = [];
  }
  const mapped = rows.slice(0, 10).map((item) => ({
    code: String(item.code || '').toUpperCase(),
    name: String(item.name || item.code || ''),
    city: String(item.state || ''),
    state: String(item.state || ''),
  }));
  if (mapped.length >= 3) return mapped;

  try {
    const osmUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&q=${encodeURIComponent(`${clean} railway station`)}`;
    const osmRes = await fetch(osmUrl, {
      headers: { 'User-Agent': 'SAFARA-Travel/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (osmRes.ok) {
      const osmRows = await osmRes.json();
      if (Array.isArray(osmRows)) {
        for (const place of osmRows) {
          const shortName = String(place.name || place.display_name || '').split(',')[0].trim();
          if (!shortName) continue;
          const codeGuess = shortName.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4) || 'STN';
          if (!mapped.some((m) => m.name.toLowerCase() === shortName.toLowerCase())) {
            mapped.push({
              code: codeGuess,
              name: shortName,
              city: String(place.display_name || '').split(',')[1]?.trim() || 'India',
              state: String(place.display_name || '').split(',')[2]?.trim() || 'India',
            });
          }
        }
      }
    }
  } catch {
    /* ignore Nominatim timeout and return IRCTC/local matches */
  }
  return mapped.slice(0, 10);
}

export async function checkLiveRunningStatus(trainQuery, date = '') {
  const trainNo = String(trainQuery || '').match(/\d{4,5}/)?.[0] || String(trainQuery || '').trim();
  if (!trainNo) {
    throw new Error('Enter a valid 4- or 5-digit train number (e.g., 12951).');
  }
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  try {
    const payload = await fetchIrctcDev(`/live/${encodeURIComponent(trainNo)}${qs}`);
    return {
      live: true,
      source: 'irctc.dev',
      data: payload.data,
      message: `Live running status loaded from irctc.dev for train #${trainNo}.`,
    };
  } catch (liveErr) {
    // Fallback to train schedule from irctc.dev if the train does not run on today's weekday
    try {
      const schedPayload = await fetchIrctcDev(`/trains/${encodeURIComponent(trainNo)}`);
      const sched = schedPayload.data || {};
      const stops = Array.isArray(sched.stations)
        ? sched.stations.map((st) => ({
            stationName: `${st.name || st.stationName || st.code} (${st.code || ''})`,
            arrives: st.arrival || st.arrives || '—',
            departs: st.departure || st.departs || '—',
            delayStr: 'Scheduled',
            status: 'scheduled',
          }))
        : [];
      return {
        live: true,
        source: 'irctc.dev',
        data: {
          trainNumber: sched.trainNo || trainNo,
          trainName: sched.trainName || `Train #${trainNo}`,
          currentLocation: `${sched.originCode || 'Origin'} → ${sched.destinationCode || 'Destination'}`,
          locationStatus: 'Not running live today · Schedule loaded for',
          currentDelayStr: `Runs: ${(sched.runningDays || []).join(', ') || 'Check days'}`,
          stops,
        },
        message: liveErr instanceof Error ? `${liveErr.message} Showing full irctc.dev schedule.` : 'Showing irctc.dev schedule.',
      };
    } catch {
      throw liveErr;
    }
  }
}

export async function checkLivePnrStatus(pnr) {
  const cleanPnr = String(pnr || '').trim();
  if (!/^\d{10}$/.test(cleanPnr)) {
    throw new Error('Enter a valid 10-digit PNR.');
  }
  const payload = await fetchIrctcDev(`/pnr/${encodeURIComponent(cleanPnr)}`);
  return {
    live: true,
    source: 'irctc.dev',
    data: payload.data || payload,
    message: `PNR #${cleanPnr} fetched from irctc.dev.`,
  };
}
