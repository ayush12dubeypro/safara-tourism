import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTripCardModel, createSafaraTripId } from '../src/features/travelPlanning/utils/tripCard.js';

test('creates structured SAFARA trip id', () => {
  assert.equal(createSafaraTripId('Delhi', '2026-08-24'), 'SFR-2026-DEL-001');
});

test('builds trip card budget progress from actual expenses', () => {
  const trip = buildTripCardModel({
    plan: { destination: 'Delhi', startDate: '2026-08-24', endDate: '2026-08-27', mode: 'balanced' },
    budget: 60000,
    expenses: [{ amount: 12000, category: 'food' }],
    regions: ['Delhi', 'Old Delhi'],
  });
  assert.equal(trip.safaraTripId, 'SFR-2026-DEL-001');
  assert.equal(trip.actualSpent, 12000);
  assert.equal(trip.remainingBudget, 48000);
  assert.deepEqual(trip.regions, ['Delhi', 'Old Delhi']);
});
