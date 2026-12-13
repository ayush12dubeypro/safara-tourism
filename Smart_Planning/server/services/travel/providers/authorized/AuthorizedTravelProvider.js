import { env } from '../../../../config/env.js';

export class ProviderConfigurationError extends Error {
  constructor(type, missing) {
    super(`Live ${type} data is not configured. Missing: ${missing.join(', ')}`);
    this.status = 503;
    this.details = { type, missing };
  }
}

function requireConfig(type, operation) {
  const config = env.providers[type];
  const urlKey = operation === 'search' ? 'searchUrl' : operation === 'revalidate' ? 'revalidateUrl' : 'checkoutUrl';
  const prefixes = { trains: 'RAIL', flights: 'FLIGHT', buses: 'BUS', hotels: 'HOTEL' };
  const prefix = prefixes[type] || type.toUpperCase();
  const missing = [];
  if (!config?.enabled) missing.push(`${prefix}_PROVIDER_ENABLED=true`);
  if (!config?.[urlKey]) missing.push(`${prefix}_${operation.toUpperCase()}_URL`);
  if (!config?.apiKey && !(config?.clientId && config?.clientSecret)) missing.push('provider credentials');
  if (missing.length) throw new ProviderConfigurationError(type, missing);
  return { ...config, url: config[urlKey] };
}

function headersFor(config) {
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  if (config.clientId) headers['X-Client-Id'] = config.clientId;
  if (config.clientSecret) headers['X-Client-Secret'] = config.clientSecret;
  return headers;
}

async function fetchJson(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload.message || `Provider request failed with ${response.status}`;
      throw Object.assign(new Error(message), { status: response.status, details: payload });
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

function normalizedPayload(type, payload) {
  const results = payload.results || payload.data || payload[type] || [];
  if (!Array.isArray(results)) {
    throw Object.assign(new Error('Provider response did not include a normalized results array.'), {
      status: 502,
      details: { expected: '{ results: NormalizedTravelItem[] }' },
    });
  }
  return {
    mode: 'authorized_api',
    demo: false,
    live: true,
    source: payload.source || 'authorized_provider',
    results: results.map((item) => ({ ...item, demo: false })),
    message: payload.message || 'Live provider data loaded through SAFARA backend.',
  };
}

export class AuthorizedTravelProvider {
  async search(type, query) {
    const config = requireConfig(type, 'search');
    const url = new URL(config.url);
    for (const [key, value] of query.entries()) url.searchParams.set(key, value);
    const payload = await fetchJson(url, { method: 'GET', headers: headersFor(config) });
    return normalizedPayload(type, payload);
  }

  async revalidate(selection) {
    const config = requireConfig(selection.type, 'revalidate');
    const payload = await fetchJson(config.url, {
      method: 'POST',
      headers: headersFor(config),
      body: JSON.stringify(selection),
    });
    return {
      mode: 'authorized_api',
      demo: false,
      live: true,
      ...payload,
    };
  }

  async checkout(selection) {
    const config = requireConfig(selection.type, 'checkout');
    const payload = await fetchJson(config.url, {
      method: 'POST',
      headers: headersFor(config),
      body: JSON.stringify(selection),
    });
    if (!payload.paymentUrl && !payload.checkoutUrl) {
      throw Object.assign(new Error('Provider checkout did not return a hosted payment URL.'), { status: 502 });
    }
    return {
      mode: 'authorized_api',
      demo: false,
      live: true,
      checkoutUrl: payload.paymentUrl || payload.checkoutUrl,
      providerReference: payload.providerReference,
    };
  }
}
