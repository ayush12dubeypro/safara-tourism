import { env } from '../config/env.js';
import { OFFICIAL_PROVIDERS, capabilitiesFor, isAllowedBookingUrl } from '../config/providers.js';
import { sendJson, readJsonBody, notFound } from '../utils/http.js';
import { createTravelProvider } from '../services/travel/providerFactory.js';

const provider = createTravelProvider();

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
    return sendJson(res, 200, provider.search(parts[1], url.searchParams));
  }

  if (url.pathname === '/api/locations' && req.method === 'GET') {
    return sendJson(res, 200, provider.locations(url.searchParams.get('kind'), url.searchParams));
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
    return sendJson(res, 200, {
      live: false,
      message: 'Live PNR status requires an authorized provider. Continue to IRCTC to check securely.',
      provider: OFFICIAL_PROVIDERS.trains,
    });
  }

  if (url.pathname === '/api/trains/running-status' && req.method === 'GET') {
    return sendJson(res, 200, {
      live: false,
      message: 'Live running status requires an authorized provider. Continue to an official service.',
      provider: OFFICIAL_PROVIDERS.trains,
    });
  }

  return notFound(res);
}
