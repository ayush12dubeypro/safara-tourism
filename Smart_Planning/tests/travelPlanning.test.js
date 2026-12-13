import test from 'node:test';
import assert from 'node:assert/strict';
import { buildItinerary, countActivities, getTripDays, plannedCostsFromItinerary } from '../src/features/travelPlanning/utils/itinerary.js';

test('creates inclusive trip days', () => {
  assert.deepEqual(getTripDays('2026-08-24', '2026-08-26'), ['2026-08-24', '2026-08-25', '2026-08-26']);
});

test('builds itinerary activities for every day', () => {
  const days = buildItinerary({ destination: 'Goa', startDate: '2026-08-24', endDate: '2026-08-25', travellers: 2, mode: 'safety', totalBudget: 40000 });
  assert.equal(days.length, 2);
  assert.equal(days[0].activities[0].title, 'Route check-in');
  assert.equal(countActivities(days), 8);
});

test('itinerary stop costs react to travellers and mode', () => {
  const relaxed = buildItinerary({ destination: 'Delhi', startDate: '2026-08-24', endDate: '2026-08-25', travellers: 1, mode: 'relaxed', totalBudget: 20000 });
  const packed = buildItinerary({ destination: 'Delhi', startDate: '2026-08-24', endDate: '2026-08-25', travellers: 3, mode: 'packed', totalBudget: 60000 });
  assert.ok(packed[0].dailyEstimatedCost > relaxed[0].dailyEstimatedCost);
  assert.ok(packed[0].activities.length > relaxed[0].activities.length);
});

test('planned costs can be generated from itinerary stops', () => {
  const plan = { destination: 'Jaipur', startDate: '2026-08-24', endDate: '2026-08-26', travellers: 2, mode: 'balanced', totalBudget: 30000 };
  const days = buildItinerary(plan);
  const planned = plannedCostsFromItinerary(plan, days);
  const activityTotal = days.flatMap((day) => day.activities).reduce((total, activity) => total + activity.estimatedCost, 0);
  const plannedStopTotal = ['food', 'activities', 'shopping', 'local_transport', 'tickets', 'misc'].reduce((total, key) => total + Number(planned[key] || 0), 0);
  assert.ok(plannedStopTotal >= activityTotal);
});

test('planned costs decrease when an itinerary stop is removed', () => {
  const plan = { destination: 'Goa', startDate: '2026-08-24', endDate: '2026-08-25', travellers: 2, mode: 'balanced', totalBudget: 20000 };
  const days = buildItinerary(plan);
  const before = plannedCostsFromItinerary(plan, days);
  const firstDay = {
    ...days[0],
    activities: days[0].activities.slice(1),
  };
  firstDay.dailyEstimatedCost = firstDay.activities.reduce((total, activity) => total + activity.estimatedCost, 0);
  const after = plannedCostsFromItinerary(plan, [firstDay, ...days.slice(1)]);
  assert.ok(after.activities + after.food + after.shopping + after.local_transport + after.tickets + after.misc < before.activities + before.food + before.shopping + before.local_transport + before.tickets + before.misc);
});
