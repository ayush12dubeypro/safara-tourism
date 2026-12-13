const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), options.timeout || 12000);
  const signal = options.signal || controller.signal;

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.error) {
      throw new ApiError(payload.message || 'Request failed', response.status, payload.details);
    }
    return payload;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ApiError('The request timed out. Please try again.', 408);
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function searchService(type, params, signal) {
  const query = new URLSearchParams(params).toString();
  return apiRequest(`/${type}/search?${query}`, { signal });
}

export function revalidateBooking(selection) {
  return apiRequest('/bookings/revalidate', {
    method: 'POST',
    body: selection,
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });
}

export function createCheckout(selection) {
  return apiRequest('/bookings/checkout', {
    method: 'POST',
    body: selection,
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });
}
