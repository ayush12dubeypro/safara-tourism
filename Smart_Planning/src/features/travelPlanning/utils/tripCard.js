import { calculateRemainingBudget, calculateTotalSpent } from './budget.js';

const cityCodes = {
  Goa: 'GOA',
  Jaipur: 'JAI',
  Delhi: 'DEL',
  'New Delhi': 'DEL',
  Mumbai: 'BOM',
};

export function createSafaraTripId(city, startDate, sequence = 1) {
  const year = String(startDate || '').slice(0, 4) || new Date().getFullYear();
  const cityCode = cityCodes[city] || String(city || 'TRP').slice(0, 3).toUpperCase();
  return `SFR-${year}-${cityCode}-${String(sequence).padStart(3, '0')}`;
}

export function buildTripCardModel({ plan, budget, expenses, regions = [], status = 'planned' }) {
  const actualSpent = calculateTotalSpent(expenses);
  return {
    id: 'trip_001',
    safaraTripId: createSafaraTripId(plan.destination, plan.startDate),
    title: `${plan.destination} ${plan.mode === 'relaxed' ? 'Slow' : plan.mode === 'packed' ? 'Express' : 'Golden'} Trip`,
    city: plan.destination,
    startDate: plan.startDate,
    endDate: plan.endDate,
    status,
    totalBudget: Number(budget || 0),
    actualSpent,
    remainingBudget: calculateRemainingBudget(budget, actualSpent),
    regions: regions.length ? regions : [plan.destination],
    expiresAt: plan.endDate,
    createdAt: new Date().toISOString(),
  };
}
