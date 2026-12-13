export const OFFICIAL_PROVIDERS = {
  trains: { name: 'IRCTC', bookingUrl: 'https://www.irctc.co.in/' },
  flights: { name: 'IRCTC Air', bookingUrl: 'https://www.air.irctc.co.in/' },
  buses: { name: 'IRCTC Bus', bookingUrl: 'https://www.bus.irctc.co.in/' },
  hotels: { name: 'IRCTC Hotels', bookingUrl: 'https://hotels.irctc.co.in/' },
};

export const ALLOWED_BOOKING_HOSTS = [
  'www.irctc.co.in',
  'www.air.irctc.co.in',
  'air.irctc.co.in',
  'www.bus.irctc.co.in',
  'bus.irctc.co.in',
  'hotels.irctc.co.in',
];

export function isAllowedBookingUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && ALLOWED_BOOKING_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

export function capabilitiesFor(mode) {
  const handoff = mode !== 'authorized_api';
  const live = mode === 'authorized_api';
  return {
    trains: { search: true, availability: live || mode === 'demo', booking: live, cancellation: live, handoff },
    flights: { search: true, availability: live || mode === 'demo', booking: live, cancellation: live, handoff },
    buses: { search: true, availability: live || mode === 'demo', booking: live, cancellation: live, handoff },
    hotels: { search: true, availability: live || mode === 'demo', booking: live, cancellation: live, handoff },
  };
}
