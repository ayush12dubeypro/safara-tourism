import { todayISO } from './date.js';

export const SERVICE_ROUTES = {
  Trains: '/trains/results',
  Flights: '/flights/results',
  Bus: '/buses/results',
  Hotels: '/hotels/results',
};

export function encodeSearchParams(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return query.toString();
}

export function parseSearchParams(search) {
  return Object.fromEntries(new URLSearchParams(search).entries());
}

export function validateSearch(type, values) {
  const errors = {};
  const minDate = todayISO();
  if (type === 'hotels') {
    if (!values.city) errors.city = 'Choose a destination';
    if (!values.checkIn || values.checkIn < minDate) errors.checkIn = 'Choose a valid check-in date';
    if (!values.checkOut || values.checkOut <= values.checkIn) errors.checkOut = 'Checkout must be after check-in';
    return errors;
  }
  if (!values.from) errors.from = 'Choose an origin';
  if (!values.to) errors.to = 'Choose a destination';
  if (values.from && values.to && values.from === values.to) errors.to = 'Origin and destination must differ';
  const date = values.date || values.departureDate;
  if (!date || date < minDate) errors.date = 'Choose today or a future date';
  if (type === 'flights' && values.tripType === 'round' && values.returnDate < values.departureDate) {
    errors.returnDate = 'Return date must be after departure';
  }
  return errors;
}

export function buildResultUrl(mode, values) {
  const path = SERVICE_ROUTES[mode];
  return `${path}?${encodeSearchParams(values)}`;
}
