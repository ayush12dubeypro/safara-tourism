export const STORAGE_KEY = 'safar.travelPlanning.v1';

export const expenseCategories = [
  { id: 'transport', label: 'Transport' },
  { id: 'stay', label: 'Hotel / Stay' },
  { id: 'food', label: 'Food & Dining' },
  { id: 'activities', label: 'Activities' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'local_transport', label: 'Local Transport' },
  { id: 'tickets', label: 'Tickets' },
  { id: 'emergency', label: 'Emergency' },
  { id: 'medical', label: 'Medical' },
  { id: 'misc', label: 'Miscellaneous' },
];

export const paymentMethods = [
  { id: 'upi', label: 'UPI' },
  { id: 'card', label: 'Card' },
  { id: 'cash', label: 'Cash' },
  { id: 'netbanking', label: 'Net banking' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'other', label: 'Other' },
];

export const plannedCategoryCosts = {
  transport: 4200,
  stay: 10000,
  food: 5000,
  activities: 3200,
  shopping: 2100,
  local_transport: 1800,
  tickets: 1200,
  emergency: 2500,
  medical: 0,
  misc: 1500,
};

export const cityCostProfiles = {
  Goa: { stay: 3600, food: 1200, local_transport: 650, activities: 1100, shopping: 550, transport: 2400 },
  Jaipur: { stay: 2800, food: 950, local_transport: 500, activities: 900, shopping: 700, transport: 2100 },
  Delhi: { stay: 3200, food: 1100, local_transport: 600, activities: 750, shopping: 650, transport: 2200 },
};

export const modeCostMultipliers = {
  relaxed: 0.9,
  balanced: 1,
  packed: 1.25,
  safety: 1.1,
};

const modeBudgetUsage = {
  relaxed: 0.72,
  balanced: 0.82,
  packed: 0.92,
  safety: 0.78,
};

export function createExpense(input, tripId = 'trip_demo') {
  return {
    id: input.id || `expense_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    tripId,
    amount: Number(input.amount || 0),
    currency: input.currency || 'INR',
    category: input.category || 'misc',
    description: input.description || '',
    date: input.date,
    paymentMethod: input.paymentMethod || '',
    createdAt: input.createdAt || new Date().toISOString(),
  };
}

export function addExpense(expenses, expense) {
  return [createExpense(expense, expense.tripId), ...expenses];
}

export function editExpense(expenses, expenseId, patch) {
  return expenses.map((expense) => (
    expense.id === expenseId
      ? { ...expense, ...patch, amount: Number(patch.amount ?? expense.amount) }
      : expense
  ));
}

export function deleteExpense(expenses, expenseId) {
  return expenses.filter((expense) => expense.id !== expenseId);
}

export function calculateTotalSpent(expenses) {
  return expenses.reduce((total, expense) => total + Number(expense.amount || 0), 0);
}

export function calculateRemainingBudget(totalBudget, actualSpent) {
  return Number(totalBudget || 0) - Number(actualSpent || 0);
}

export function calculateBudgetUsedPercent(totalBudget, actualSpent) {
  if (!Number(totalBudget)) return 0;
  return Math.max(0, Math.round((Number(actualSpent || 0) / Number(totalBudget)) * 100));
}

export function calculateCategoryTotals(expenses) {
  return expenses.reduce((totals, expense) => {
    totals[expense.category] = (totals[expense.category] || 0) + Number(expense.amount || 0);
    return totals;
  }, {});
}

export function calculateEstimatedTripCost(plannedCosts = plannedCategoryCosts) {
  return Object.values(plannedCosts).reduce((total, value) => total + Number(value || 0), 0);
}

export function calculateTripNights(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const diff = Math.round((end - start) / 86400000);
  return Math.max(1, diff);
}

export function estimatePlannedCosts(plan) {
  const profile = cityCostProfiles[plan.destination] || cityCostProfiles.Goa;
  const travellers = Math.max(1, Number(plan.travellers || 1));
  const nights = calculateTripNights(plan.startDate, plan.endDate);
  const days = nights + 1;
  const modeMultiplier = modeCostMultipliers[plan.mode] || 1;
  const estimated = {
    transport: Math.round(profile.transport * travellers * modeMultiplier),
    stay: Math.round(profile.stay * nights * Math.max(1, Math.ceil(travellers / 2)) * modeMultiplier),
    food: Math.round(profile.food * days * travellers * modeMultiplier),
    activities: Math.round(profile.activities * days * travellers * modeMultiplier),
    shopping: Math.round(profile.shopping * travellers * modeMultiplier),
    local_transport: Math.round(profile.local_transport * days * travellers * modeMultiplier),
    tickets: Math.round(600 * travellers * modeMultiplier),
    emergency: Math.round(1500 * travellers),
    medical: 0,
    misc: Math.round(750 * days * modeMultiplier),
  };
  if (!Number(plan.totalBudget)) return estimated;

  const currentTotal = calculateEstimatedTripCost(estimated);
  const targetTotal = Math.max(0, Math.round(Number(plan.totalBudget) * (modeBudgetUsage[plan.mode] || 0.82)));
  if (!currentTotal || !targetTotal) return estimated;

  const scale = targetTotal / currentTotal;
  return Object.fromEntries(Object.entries(estimated).map(([key, value]) => [
    key,
    key === 'medical' ? value : Math.max(key === 'emergency' ? 500 : 0, Math.round(value * scale)),
  ]));
}

export function applyEstimatedTripTotal(plannedCosts, nextTotal) {
  const currentTotal = calculateEstimatedTripCost(plannedCosts);
  const delta = Number(nextTotal || 0) - currentTotal;
  return {
    ...plannedCosts,
    misc: Math.max(0, Number(plannedCosts.misc || 0) + delta),
  };
}

export function calculateSuggestedDailyBudget(remainingBudget, remainingTripDays) {
  if (!Number(remainingTripDays) || remainingTripDays <= 0) return Number(remainingBudget || 0);
  return Math.max(0, Math.floor(Number(remainingBudget || 0) / Number(remainingTripDays)));
}

export function getBudgetState(totalBudget, actualSpent) {
  const remaining = calculateRemainingBudget(totalBudget, actualSpent);
  const usedPercent = calculateBudgetUsedPercent(totalBudget, actualSpent);
  if (remaining < 0) return { tone: 'over', label: `You are ${Math.abs(remaining).toLocaleString('en-IN')} over budget.` };
  if (usedPercent >= 100) return { tone: 'full', label: "You've reached your planned trip budget." };
  if (usedPercent >= 85) return { tone: 'watch', label: "You're approaching your trip budget." };
  if (usedPercent >= 70) return { tone: 'ok', label: "You're still within your trip budget." };
  return { tone: 'good', label: 'Your trip budget has comfortable room.' };
}
