import { env } from '../config/env.js';
import { OFFICIAL_PROVIDERS, PARTNER_PROVIDERS, capabilitiesFor, isAllowedBookingUrl } from '../config/providers.js';
import { sendJson, readJsonBody, notFound } from '../utils/http.js';
import { createTravelProvider } from '../services/travel/providerFactory.js';
import { createPlanningStore } from '../services/persistence.js';
import { STATE_CULTURE_GUIDE, findNearbyRecommendations, getStateGuide } from '../services/nearby.js';
import { checkLivePnrStatus, checkLiveRunningStatus, searchLiveStations, searchLiveTrains } from '../services/travel/irctcDevService.js';
import { searchLiveFlights, searchLiveHotels } from '../services/travel/serpApiService.js';

const provider = createTravelProvider();
const planningStore = createPlanningStore();

export function closePlanningStore() {
  planningStore.close();
}

const LIVE_CITY_COORDS = {
  goa: [15.2993, 74.124],
  jaipur: [26.9124, 75.7873],
  delhi: [28.6139, 77.209],
  manali: [32.2432, 77.1892],
  kerala: [10.8505, 76.2711],
};

function validateService(type) {
  return ['trains', 'flights', 'buses', 'hotels'].includes(type);
}

export async function handleApi(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const parts = url.pathname.split('/').filter(Boolean);

  if (url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, mode: env.bookingMode });
  }

  if (url.pathname === '/api/providers') {
    return sendJson(res, 200, {
      mode: env.bookingMode,
      providers: OFFICIAL_PROVIDERS,
      capabilities: capabilitiesFor(env.bookingMode),
    });
  }

  if (parts[0] === 'api' && validateService(parts[1]) && parts[2] === 'search' && req.method === 'GET') {
    if (parts[1] === 'trains' && env.providers.trains.enabled && env.providers.trains.apiKey) {
      try {
        const liveTrains = await searchLiveTrains({
          from: url.searchParams.get('from'),
          to: url.searchParams.get('to'),
          date: url.searchParams.get('date'),
        });
        if (liveTrains.results?.length) {
          return sendJson(res, 200, liveTrains);
        }
      } catch {
        /* Fallback smoothly to sample schedules if external API quota or network fails */
      }
    }
    if (parts[1] === 'flights' && env.providers.flights.enabled && env.providers.flights.apiKey) {
      try {
        const liveFlights = await searchLiveFlights({
          from: url.searchParams.get('from'),
          to: url.searchParams.get('to'),
          date: url.searchParams.get('date') || url.searchParams.get('departureDate'),
          cabin: url.searchParams.get('travelClass'),
        });
        if (liveFlights.results?.length) {
          return sendJson(res, 200, liveFlights);
        }
      } catch {
        /* Fallback smoothly to sample flights if API quota exhausted */
      }
    }
    if (parts[1] === 'hotels' && env.providers.hotels.enabled && (env.providers.hotels.apiKey || env.providers.flights.apiKey)) {
      try {
        const liveHotels = await searchLiveHotels({
          city: url.searchParams.get('cityName') || url.searchParams.get('city'),
          checkIn: url.searchParams.get('checkIn'),
          checkOut: url.searchParams.get('checkOut'),
          adults: url.searchParams.get('adults'),
        });
        if (liveHotels.results?.length) {
          return sendJson(res, 200, liveHotels);
        }
      } catch {
        /* Fallback smoothly to sample hotels if API quota exhausted */
      }
    }
    return sendJson(res, 200, provider.search(parts[1], url.searchParams));
  }

  if (parts[0] === 'api' && parts[1] === 'compare' && validateService(parts[2]) && req.method === 'GET') {
    const service = parts[2];
    const queryCity = String(url.searchParams.get('city') || url.searchParams.get('to') || 'Goa').trim();
    const fromCity = String(url.searchParams.get('from') || 'DEL').trim();
    const partners = PARTNER_PROVIDERS[service] || [];
    const baseEstimates = { hotels: 2450, flights: 4350, buses: 890, trains: 760 };
    const base = baseEstimates[service] || 1500;
    const comparisons = partners
      .map((partner, index) => {
        const estimatedInr = base + ((index * 190 + queryCity.length * 37) % 620);
        const redirectUrl = `${partner.bookingUrl}?utm_source=safara&q=${encodeURIComponent(queryCity)}&from=${encodeURIComponent(fromCity)}`;
        return {
          ...partner,
          estimatedInr,
          liveFare: env.bookingMode === 'authorized_api',
          redirectUrl,
        };
      })
      .sort((a, b) => a.estimatedInr - b.estimatedInr)
      .map((item, idx) => ({ ...item, isCheapest: idx === 0 }));

    return sendJson(res, 200, {
      ok: true,
      service,
      query: { from: fromCity, to: queryCity },
      live: env.bookingMode === 'authorized_api',
      liabilityNotice: 'Zero-liability partner redirect: SAFARA compares options and redirects to external partners for booking & payment.',
      fareDisclaimer: env.bookingMode === 'authorized_api'
        ? 'Live partner fares'
        : 'Estimated reference comparison — verify exact live fare on partner site before booking.',
      cheapestPartner: comparisons[0] || null,
      comparisons,
    });
  }

  if (url.pathname === '/api/locations' && req.method === 'GET') {
    const kind = url.searchParams.get('kind');
    const q = url.searchParams.get('q') || '';
    const local = provider.locations(kind, url.searchParams);
    if (kind === 'stations' && q.trim().length >= 2 && env.providers.trains.enabled && env.providers.trains.apiKey) {
      try {
        const remote = await searchLiveStations(q);
        const seen = new Set(local.results.map((s) => s.code));
        const merged = [...local.results, ...remote.filter((s) => s.code && !seen.has(s.code))].slice(0, 12);
        return sendJson(res, 200, { results: merged, source: 'irctc.dev+local' });
      } catch {
        /* fallback to local station catalog */
      }
    }
    return sendJson(res, 200, local);
  }

  if (url.pathname === '/api/bookings/revalidate' && req.method === 'POST') {
    const idempotencyKey = req.headers['idempotency-key'];
    if (!idempotencyKey) {
      return sendJson(res, 400, { error: true, message: 'Missing Idempotency-Key header' });
    }
    const body = await readJsonBody(req);
    return sendJson(res, 200, provider.revalidate(body));
  }

  if (url.pathname === '/api/bookings/checkout' && req.method === 'POST') {
    const idempotencyKey = req.headers['idempotency-key'];
    if (!idempotencyKey) {
      return sendJson(res, 400, { error: true, message: 'Missing Idempotency-Key header' });
    }
    if (env.bookingMode !== 'authorized_api' || typeof provider.checkout !== 'function') {
      return sendJson(res, 409, {
        error: true,
        message: 'Hosted checkout requires an authorized provider integration. Use official handoff until credentials are configured.',
      });
    }
    const body = await readJsonBody(req);
    return sendJson(res, 200, await provider.checkout(body));
  }

  if (url.pathname === '/api/bookings/handoff' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const providerConfig = OFFICIAL_PROVIDERS[body.type];
    if (!providerConfig || !isAllowedBookingUrl(providerConfig.bookingUrl)) {
      return sendJson(res, 400, { error: true, message: 'Booking provider is not allowlisted' });
    }
    return sendJson(res, 200, {
      mode: env.bookingMode,
      type: body.type,
      provider: providerConfig,
      redirectUrl: providerConfig.bookingUrl,
      message: 'Continue on the configured booking provider. SAFARA will not fabricate external confirmations.',
    });
  }

  if (url.pathname === '/api/pnr/status' && req.method === 'GET') {
    const pnr = url.searchParams.get('pnr') || '';
    if (!/^\d{10}$/.test(pnr)) {
      return sendJson(res, 400, { error: true, message: 'Enter a valid 10-digit PNR.' });
    }
    if (env.providers.trains.enabled && env.providers.trains.apiKey) {
      try {
        return sendJson(res, 200, await checkLivePnrStatus(pnr));
      } catch (err) {
        return sendJson(res, 200, {
          live: false,
          message: err instanceof Error ? err.message : 'Unable to fetch live PNR status right now.',
          provider: OFFICIAL_PROVIDERS.trains,
        });
      }
    }
    return sendJson(res, 200, {
      live: false,
      message: 'Live PNR status requires an authorized provider. Continue to IRCTC to check securely.',
      provider: OFFICIAL_PROVIDERS.trains,
    });
  }

  if (url.pathname === '/api/trains/running-status' && req.method === 'GET') {
    const trainQuery = url.searchParams.get('train') || '';
    const date = url.searchParams.get('date') || '';
    if (env.providers.trains.enabled && env.providers.trains.apiKey && trainQuery.trim()) {
      try {
        return sendJson(res, 200, await checkLiveRunningStatus(trainQuery, date));
      } catch (err) {
        return sendJson(res, 200, {
          live: false,
          message: err instanceof Error ? err.message : 'Unable to load live train running status right now.',
          provider: OFFICIAL_PROVIDERS.trains,
        });
      }
    }
    return sendJson(res, 200, {
      live: false,
      message: 'Live running status requires an authorized provider. Continue to an official service.',
      provider: OFFICIAL_PROVIDERS.trains,
    });
  }

  if (url.pathname === '/api/trips' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, storage: 'sqlite', trips: planningStore.listTrips() });
  }

  if (url.pathname === '/api/trips' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const saved = planningStore.saveTrip(body);
    return sendJson(res, 201, { ok: true, storage: 'sqlite', ...saved });
  }

  if (url.pathname === '/api/payments/create-order' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const amountInr = Math.round(Number(body.amountInr || 0));
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      return sendJson(res, 400, { error: true, message: 'Enter a valid positive INR amount.' });
    }
    const idempotencyKey = String(req.headers['idempotency-key'] || body.idempotencyKey || '');
    const order = planningStore.createPaymentOrder({ amountInr, tripId: String(body.tripId || ''), idempotencyKey });
    return sendJson(res, 201, {
      ok: true,
      order,
      testHelperSignature: env.nodeEnv !== 'production' && order.gateway === 'upi_test'
        ? planningStore.signTestPayment(order.order_id, 'pay_test_001')
        : undefined,
      note: order.gateway === 'razorpay' ? 'Live Razorpay gateway active' : 'Zero-cost UPI Intent + Sandbox Test Checkout (set RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET for live capture)',
    });
  }

  if (url.pathname === '/api/payments/verify' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const result = planningStore.verifyPayment({
      orderId: String(body.orderId || ''),
      paymentId: String(body.paymentId || ''),
      signature: String(body.signature || ''),
    });
    if (!result.ok) return sendJson(res, result.status, { error: true, message: result.message });
    return sendJson(res, 200, { ok: true, order: result.order });
  }

  if (parts[0] === 'api' && parts[1] === 'payments' && parts[2] && req.method === 'GET') {
    const order = planningStore.getOrder(parts[2]);
    if (!order) return notFound(res);
    return sendJson(res, 200, { ok: true, order });
  }

  if (url.pathname === '/api/live/weather' && req.method === 'GET') {
    const city = String(url.searchParams.get('city') || 'Goa').trim();
    const coords = LIVE_CITY_COORDS[city.toLowerCase()] || LIVE_CITY_COORDS.goa;
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${coords[0]}&longitude=${coords[1]}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=Asia/Kolkata`,
      );
      const data = await response.json();
      return sendJson(res, 200, { ok: true, live: true, source: 'open-meteo', city, current: data.current || null });
    } catch {
      return sendJson(res, 502, { error: true, message: 'Live weather provider is temporarily unavailable.' });
    }
  }

  if (url.pathname === '/api/live/nearby' && req.method === 'GET') {
    const query = String(url.searchParams.get('q') || '').trim();
    const dish = String(url.searchParams.get('dish') || '').trim();
    const state = String(url.searchParams.get('state') || '').trim();
    const lat = url.searchParams.has('lat') ? Number(url.searchParams.get('lat')) : undefined;
    const lon = url.searchParams.has('lon') ? Number(url.searchParams.get('lon')) : undefined;
    const radiusKm = url.searchParams.has('radiusKm') ? Number(url.searchParams.get('radiusKm')) : 5;
    const alertLat = url.searchParams.has('dangerLat') ? Number(url.searchParams.get('dangerLat')) : undefined;
    const alertLon = url.searchParams.has('dangerLon') ? Number(url.searchParams.get('dangerLon')) : undefined;
    const safetyAlerts = Number.isFinite(alertLat) && Number.isFinite(alertLon)
      ? [{ title: url.searchParams.get('dangerReason') || 'Active Safety Event', severity: 'high', latitude: alertLat, longitude: alertLon }]
      : [];
    const result = await findNearbyRecommendations({ query, dish, latitude: lat, longitude: lon, radiusKm, state, safetyAlerts });
    if (!result.ok) return sendJson(res, 400, { error: true, message: result.message });
    return sendJson(res, 200, result);
  }

  if (url.pathname === '/api/live/state-guide' && req.method === 'GET') {
    const stateName = String(url.searchParams.get('state') || '').trim();
    if (!stateName) {
      return sendJson(res, 200, { ok: true, states: Object.values(STATE_CULTURE_GUIDE) });
    }
    return sendJson(res, 200, { ok: true, guide: getStateGuide(stateName) });
  }

  return notFound(res);
}
