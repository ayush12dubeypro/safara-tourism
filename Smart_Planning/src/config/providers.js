export const BOOKING_MODE = import.meta.env.VITE_BOOKING_MODE || 'demo';

export const OFFICIAL_PROVIDERS = {
  trains: {
    name: 'IRCTC',
    bookingUrl: 'https://www.irctc.co.in/',
  },
  flights: {
    name: 'IRCTC Air',
    bookingUrl: 'https://www.air.irctc.co.in/',
  },
  buses: {
    name: 'IRCTC Bus',
    bookingUrl: 'https://www.bus.irctc.co.in/',
  },
  hotels: {
    name: 'IRCTC Hotels',
    bookingUrl: 'https://hotels.irctc.co.in/',
  },
};

export const ALLOWED_BOOKING_HOSTS = [
  'www.irctc.co.in',
  'www.air.irctc.co.in',
  'air.irctc.co.in',
  'www.bus.irctc.co.in',
  'bus.irctc.co.in',
  'hotels.irctc.co.in',
];

export const PROVIDER_CAPABILITIES = {
  demo: {
    trains: { search: true, availability: true, booking: false, cancellation: false, handoff: true },
    flights: { search: true, availability: true, booking: false, cancellation: false, handoff: true },
    buses: { search: true, availability: true, booking: false, cancellation: false, handoff: true },
    hotels: { search: true, availability: true, booking: false, cancellation: false, handoff: true },
  },
  handoff: {
    trains: { search: true, availability: false, booking: false, cancellation: false, handoff: true },
    flights: { search: true, availability: false, booking: false, cancellation: false, handoff: true },
    buses: { search: true, availability: false, booking: false, cancellation: false, handoff: true },
    hotels: { search: true, availability: false, booking: false, cancellation: false, handoff: true },
  },
  authorized_api: {
    trains: { search: true, availability: true, booking: true, cancellation: true, handoff: false },
    flights: { search: true, availability: true, booking: true, cancellation: true, handoff: false },
    buses: { search: true, availability: true, booking: true, cancellation: true, handoff: false },
    hotels: { search: true, availability: true, booking: true, cancellation: true, handoff: false },
  },
};

export function getProviderForType(type) {
  return OFFICIAL_PROVIDERS[type];
}

export function isAllowedBookingUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && ALLOWED_BOOKING_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}
