import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration } from '../src/utils/format.js';
import { encodeSearchParams, validateSearch } from '../src/utils/search.js';
import { isAllowedBookingUrl } from '../server/config/providers.js';
import { AuthorizedTravelProvider, ProviderConfigurationError } from '../server/services/travel/providers/authorized/AuthorizedTravelProvider.js';
import { todayISO } from '../src/utils/date.js';

test('serializes only meaningful search params', () => {
  assert.equal(encodeSearchParams({ from: 'NDLS', to: 'MMCT', empty: '', skip: undefined }), 'from=NDLS&to=MMCT');
});

test('validates duplicate train origin and destination', () => {
  const errors = validateSearch('trains', { from: 'NDLS', to: 'NDLS', date: todayISO() });
  assert.equal(errors.to, 'Origin and destination must differ');
});

test('validates hotel checkout after checkin', () => {
  const today = todayISO();
  const errors = validateSearch('hotels', { city: 'GOA', checkIn: today, checkOut: today });
  assert.equal(errors.checkOut, 'Checkout must be after check-in');
});

test('formats duration in hours and minutes', () => {
  assert.equal(formatDuration(932), '15h 32m');
});

test('allows only configured booking providers', () => {
  assert.equal(isAllowedBookingUrl('https://www.irctc.co.in/'), true);
  assert.equal(isAllowedBookingUrl('https://attacker.example/'), false);
  assert.equal(isAllowedBookingUrl('http://www.irctc.co.in/'), false);
});

test('authorized provider refuses live search without credentials', async () => {
  const provider = new AuthorizedTravelProvider();
  await assert.rejects(
    () => provider.search('trains', new URLSearchParams({ from: 'NDLS', to: 'MMCT' })),
    ProviderConfigurationError,
  );
});
