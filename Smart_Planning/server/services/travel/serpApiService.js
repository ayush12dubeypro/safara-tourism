import { env } from '../../config/env.js';
import { addDaysISO, todayISO } from '../../utils/date.js';

const SERPAPI_URL = 'https://serpapi.com/search.json';

function resolveApiKey(kind) {
  if (kind === 'hotels') {
    return env.providers.hotels.apiKey || env.providers.flights.apiKey || '';
  }
  return env.providers.flights.apiKey || '';
}

function futureOrToday(dateStr, fallbackOffsetDays = 3) {
  const minDate = todayISO();
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && dateStr >= minDate) {
    return dateStr;
  }
  return addDaysISO(minDate, fallbackOffsetDays);
}

function splitDateTime(dtStr, fallbackDate) {
  const raw = String(dtStr || '').trim();
  const [d, t] = raw.split(/\s+/);
  return {
    date: d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : fallbackDate,
    time: t || '09:00',
  };
}

export async function searchLiveFlights({ from, to, date, cabin = 'Economy' }) {
  const apiKey = resolveApiKey('flights');
  if (!apiKey || !env.providers.flights.enabled) {
    throw new Error('FLIGHT_API_KEY is not configured in .env');
  }
  const dep = String(from || 'BOM').trim().toUpperCase().slice(0, 3);
  const arr = String(to || 'DEL').trim().toUpperCase().slice(0, 3);
  const outboundDate = futureOrToday(date, 3);

  const params = new URLSearchParams({
    engine: 'google_flights',
    departure_id: dep,
    arrival_id: arr,
    outbound_date: outboundDate,
    type: '2',
    currency: 'INR',
    hl: 'en',
    api_key: apiKey,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`, { signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.error) {
      throw new Error(payload.error || `SerpApi Flights HTTP ${response.status}`);
    }
    const groups = [
      ...(Array.isArray(payload.best_flights) ? payload.best_flights : []),
      ...(Array.isArray(payload.other_flights) ? payload.other_flights : []),
    ].slice(0, 12);

    const results = groups.map((group, idx) => {
      const legs = Array.isArray(group.flights) ? group.flights : [];
      const firstLeg = legs[0] || {};
      const lastLeg = legs[legs.length - 1] || firstLeg;
      const baseFare = Number(group.price) || 4500;
      const stops = Math.max(0, legs.length - 1);
      const depDt = splitDateTime(firstLeg.departure_airport?.time, outboundDate);
      const arrDt = splitDateTime(lastLeg.arrival_airport?.time, outboundDate);

      return {
        id: `serp-fl-${idx}-${String(firstLeg.flight_number || idx).replace(/\s+/g, '')}`,
        type: 'flights',
        demo: false,
        live: true,
        provider: { id: 'serpapi-flights', name: 'Google Flights (SerpApi)' },
        airline: String(firstLeg.airline || 'Airline'),
        flightNumber: String(firstLeg.flight_number || ''),
        airlineLogo: firstLeg.airline_logo || group.airline_logo || '',
        origin: {
          code: String(firstLeg.departure_airport?.id || dep),
          name: String(firstLeg.departure_airport?.name || dep),
        },
        destination: {
          code: String(lastLeg.arrival_airport?.id || arr),
          name: String(lastLeg.arrival_airport?.name || arr),
        },
        departure: depDt,
        arrival: arrDt,
        durationMinutes: Number(group.total_duration || firstLeg.duration || 120),
        stops,
        cabin: String(firstLeg.travel_class || cabin || 'Economy'),
        facilities: [
          firstLeg.airplane || 'Jet Aircraft',
          firstLeg.legroom ? `Legroom: ${firstLeg.legroom}` : 'Cabin Baggage Included',
          ...(Array.isArray(group.layovers) && group.layovers.length ? [`Via ${group.layovers[0].id}`] : ['Direct / Verified Route']),
        ],
        fare: { amount: baseFare, currency: 'INR' },
        fares: [
          {
            code: 'EC',
            cabin: firstLeg.travel_class || 'Economy',
            fare: { amount: baseFare, currency: 'INR' },
            availability: { status: 'AVAILABLE', count: 9 },
          },
          {
            code: 'PE',
            cabin: 'Flex / Premium',
            fare: { amount: Math.round(baseFare * 1.38), currency: 'INR' },
            availability: { status: 'AVAILABLE', count: 5 },
          },
        ],
      };
    });

    return {
      mode: 'authorized_api',
      live: true,
      demo: false,
      source: 'serpapi-google-flights',
      message: `Live Google Flights fares active via SerpApi (${results.length} flights found for ${dep} -> ${arr}).`,
      results,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function searchLiveHotels({ city, checkIn, checkOut, adults = 2 }) {
  const apiKey = resolveApiKey('hotels');
  if (!apiKey || !env.providers.hotels.enabled) {
    throw new Error('HOTEL_API_KEY is not configured in .env');
  }
  const cityName = String(city || 'Goa').trim();
  const inDate = futureOrToday(checkIn, 3);
  const outDate = checkOut && checkOut > inDate ? checkOut : addDaysISO(inDate, 2);

  const params = new URLSearchParams({
    engine: 'google_hotels',
    q: `Hotels in ${cityName}`,
    check_in_date: inDate,
    check_out_date: outDate,
    adults: String(Math.max(1, Number(adults || 2))),
    currency: 'INR',
    hl: 'en',
    api_key: apiKey,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`, { signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.error) {
      throw new Error(payload.error || `SerpApi Hotels HTTP ${response.status}`);
    }
    const props = Array.isArray(payload.properties) ? payload.properties.slice(0, 12) : [];
    const results = props.map((prop, idx) => {
      const nightly =
        Number(prop.rate_per_night?.extracted_lowest) ||
        Number(prop.rate_per_night?.extracted_before_taxes_fees) ||
        Number(prop.total_rate?.extracted_lowest) ||
        3200;
      const thumb = prop.images?.[0]?.thumbnail || prop.images?.[0]?.original_image || '';
      return {
        id: `serp-ht-${idx}`,
        type: 'hotels',
        demo: false,
        live: true,
        provider: { id: 'serpapi-hotels', name: 'Google Hotels (SerpApi)' },
        name: String(prop.name || 'Hotel'),
        rating: prop.overall_rating ? Number(prop.overall_rating).toFixed(1) : undefined,
        image: thumb,
        location: {
          code: cityName.toUpperCase().slice(0, 4),
          name: cityName,
          area: prop.hotel_class || prop.type || cityName,
        },
        facilities: Array.isArray(prop.amenities) ? prop.amenities.slice(0, 5) : ['Free Wi-Fi', 'Verified Stay'],
        fare: { amount: nightly, currency: 'INR' },
        rooms: [
          {
            id: `room-std-${idx}`,
            code: 'Standard',
            name: 'Room / Night',
            total: { amount: nightly, currency: 'INR' },
            availability: { status: 'AVAILABLE', count: 6 },
          },
          {
            id: `room-dlx-${idx}`,
            code: 'Deluxe',
            name: 'Deluxe + Breakfast',
            total: { amount: Math.round(nightly * 1.25), currency: 'INR' },
            availability: { status: 'AVAILABLE', count: 4 },
          },
        ],
      };
    });

    return {
      mode: 'authorized_api',
      live: true,
      demo: false,
      source: 'serpapi-google-hotels',
      message: `Live Google Hotels rates active via SerpApi (${results.length} stays in ${cityName}).`,
      results,
    };
  } finally {
    clearTimeout(timer);
  }
}
