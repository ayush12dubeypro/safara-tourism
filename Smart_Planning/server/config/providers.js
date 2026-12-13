export const OFFICIAL_PROVIDERS = {
  trains: { name: 'IRCTC', bookingUrl: 'https://www.irctc.co.in/' },
  flights: { name: 'MakeMyTrip Flights', bookingUrl: 'https://www.makemytrip.com/flights/' },
  buses: { name: 'redBus', bookingUrl: 'https://www.redbus.in/' },
  hotels: { name: 'MakeMyTrip Hotels', bookingUrl: 'https://www.makemytrip.com/hotels/' },
};

export const PARTNER_PROVIDERS = {
  hotels: [
    { id: 'makemytrip-hotels', name: 'MakeMyTrip Hotels', bookingUrl: 'https://www.makemytrip.com/hotels/', specialty: 'Best domestic deals & instant coupons' },
    { id: 'booking-com', name: 'Booking.com', bookingUrl: 'https://www.booking.com/', specialty: 'Free cancellation & verified reviews' },
    { id: 'goibibo-hotels', name: 'Goibibo Hotels', bookingUrl: 'https://www.goibibo.com/hotels/', specialty: 'Budget stays & goCash discounts' },
    { id: 'irctc-hotels', name: 'IRCTC Hotels', bookingUrl: 'https://hotels.irctc.co.in/', specialty: 'Official rail-side retiring & stays' },
  ],
  flights: [
    { id: 'makemytrip-flights', name: 'MakeMyTrip Flights', bookingUrl: 'https://www.makemytrip.com/flights/', specialty: 'Multi-airline fare calendar' },
    { id: 'goibibo-flights', name: 'Goibibo Flights', bookingUrl: 'https://www.goibibo.com/flights/', specialty: 'Domestic low-fare alerts' },
    { id: 'irctc-air', name: 'IRCTC Air', bookingUrl: 'https://www.air.irctc.co.in/', specialty: 'Low convenience fee government portal' },
  ],
  buses: [
    { id: 'redbus', name: 'redBus', bookingUrl: 'https://www.redbus.in/', specialty: 'Largest AC sleeper & state bus network' },
    { id: 'makemytrip-bus', name: 'MakeMyTrip Bus', bookingUrl: 'https://www.makemytrip.com/bus-tickets/', specialty: 'Live bus tracking & seat map' },
    { id: 'irctc-bus', name: 'IRCTC Bus', bookingUrl: 'https://www.bus.irctc.co.in/', specialty: 'Official state transport routes' },
  ],
  trains: [
    { id: 'irctc', name: 'IRCTC', bookingUrl: 'https://www.irctc.co.in/', specialty: 'Official Indian Railways booking' },
    { id: 'makemytrip-rail', name: 'MakeMyTrip Railways', bookingUrl: 'https://www.makemytrip.com/railways/', specialty: 'Train availability & PNR assist' },
  ],
};

export const ALLOWED_BOOKING_HOSTS = [
  'www.irctc.co.in',
  'www.air.irctc.co.in',
  'air.irctc.co.in',
  'www.bus.irctc.co.in',
  'bus.irctc.co.in',
  'hotels.irctc.co.in',
  'www.makemytrip.com',
  'www.booking.com',
  'www.goibibo.com',
  'www.redbus.in',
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
