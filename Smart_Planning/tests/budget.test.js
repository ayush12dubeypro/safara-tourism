import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addExpense,
  calculateCategoryTotals,
  calculateRemainingBudget,
  calculateSuggestedDailyBudget,
  calculateTotalSpent,
  deleteExpense,
  editExpense,
  getBudgetState,
} from '../src/features/travelPlanning/utils/budget.js';

test('calculates total spent and remaining budget separately from estimates', () => {
  const expenses = [
    { amount: 5000, category: 'stay' },
    { amount: 2500, category: 'food' },
  ];
  const spent = calculateTotalSpent(expenses);
  assert.equal(spent, 7500);
  assert.equal(calculateRemainingBudget(20000, spent), 12500);
});

test('add and delete expense recalculates remaining budget', () => {
  const base = [{ id: 'expense_1', amount: 7500, category: 'food' }];
  const added = addExpense(base, { id: 'expense_2', amount: 2000, category: 'transport', date: '2026-09-14' });
  assert.equal(calculateRemainingBudget(20000, calculateTotalSpent(added)), 10500);
  const deleted = deleteExpense(added, 'expense_2');
  assert.equal(calculateRemainingBudget(20000, calculateTotalSpent(deleted)), 12500);
});

test('edits expense and updates category totals', () => {
  const expenses = [
    { id: 'expense_1', amount: 1250, category: 'food' },
    { id: 'expense_2', amount: 280, category: 'local_transport' },
  ];
  const edited = editExpense(expenses, 'expense_1', { amount: 1500, category: 'food' });
  const totals = calculateCategoryTotals(edited);
  assert.equal(calculateTotalSpent(edited), 1780);
  assert.equal(totals.food, 1500);
  assert.equal(totals.local_transport, 280);
});

test('budget change immediately changes remaining amount', () => {
  const spent = 18250;
  assert.equal(calculateRemainingBudget(40000, spent), 21750);
  assert.equal(calculateRemainingBudget(45000, spent), 26750);
});

test('estimated trip cost changes when planned category costs change', async () => {
  const { applyEstimatedTripTotal, calculateEstimatedTripCost, estimatePlannedCosts } = await import('../src/features/travelPlanning/utils/budget.js');
  const planned = { stay: 10000, food: 5000, transport: 2500 };
  assert.equal(calculateEstimatedTripCost(planned), 17500);
  assert.equal(calculateEstimatedTripCost({ ...planned, food: 8000 }), 20500);
  assert.equal(calculateEstimatedTripCost(applyEstimatedTripTotal({ ...planned, misc: 0 }, 22000)), 22000);
  const onePersonGoa = calculateEstimatedTripCost(estimatePlannedCosts({ destination: 'Goa', startDate: '2026-08-24', endDate: '2026-08-26', travellers: 1, mode: 'balanced' }));
  const twoPersonGoa = calculateEstimatedTripCost(estimatePlannedCosts({ destination: 'Goa', startDate: '2026-08-24', endDate: '2026-08-26', travellers: 2, mode: 'balanced' }));
  const twoPersonDelhi = calculateEstimatedTripCost(estimatePlannedCosts({ destination: 'Delhi', startDate: '2026-08-24', endDate: '2026-08-26', travellers: 2, mode: 'balanced' }));
  const leanTrip = calculateEstimatedTripCost(estimatePlannedCosts({ destination: 'Goa', startDate: '2026-08-24', endDate: '2026-08-26', travellers: 2, mode: 'balanced', totalBudget: 20000 }));
  const richerTrip = calculateEstimatedTripCost(estimatePlannedCosts({ destination: 'Goa', startDate: '2026-08-24', endDate: '2026-08-26', travellers: 2, mode: 'balanced', totalBudget: 60000 }));
  assert.ok(twoPersonGoa > onePersonGoa);
  assert.notEqual(twoPersonDelhi, twoPersonGoa);
  assert.ok(richerTrip > leanTrip);
});

test('calculates suggested daily budget', () => {
  assert.equal(calculateSuggestedDailyBudget(21750, 3), 7250);
});

test('detects over-budget state without aggressive language', () => {
  const state = getBudgetState(20000, 22450);
  assert.equal(state.tone, 'over');
  assert.match(state.label, /over budget/);
});
