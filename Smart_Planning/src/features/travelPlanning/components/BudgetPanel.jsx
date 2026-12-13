import React, { useMemo, useState } from 'react';
import { Edit3, IndianRupee, Plus, Trash2 } from 'lucide-react';
import { formatDateShort } from '../../../utils/date';
import { formatCurrency } from '../../../utils/format';
import {
  applyEstimatedTripTotal,
  calculateBudgetUsedPercent,
  calculateCategoryTotals,
  calculateEstimatedTripCost,
  calculateRemainingBudget,
  calculateSuggestedDailyBudget,
  calculateTotalSpent,
  expenseCategories,
  getBudgetState,
} from '../utils/budget';
import ExpenseModal from './ExpenseModal';

const currency = (amount) => formatCurrency({ amount, currency: 'INR' });

const BudgetPanel = ({ budget, expenses, remainingDays, plannedCosts, expensePreset, onBudgetChange, onPlannedCostsChange, onPlannedCostChange, onAddExpense, onEditExpense, onDeleteExpense, onPresetConsumed }) => {
  const [modalState, setModalState] = useState(null);
  const [budgetDraft, setBudgetDraft] = useState(String(budget));
  const [estimateDraft, setEstimateDraft] = useState('');
  const [editingBudget, setEditingBudget] = useState(false);
  const [editingEstimate, setEditingEstimate] = useState(false);

  const actualSpent = useMemo(() => calculateTotalSpent(expenses), [expenses]);
  const remaining = calculateRemainingBudget(budget, actualSpent);
  const estimated = calculateEstimatedTripCost(plannedCosts);
  const usedPercent = calculateBudgetUsedPercent(budget, actualSpent);
  const cappedPercent = Math.min(100, usedPercent);
  const categoryTotals = calculateCategoryTotals(expenses);
  const state = getBudgetState(budget, actualSpent);
  const dailyBudget = calculateSuggestedDailyBudget(remaining, remainingDays);
  const activeModal = modalState || (expensePreset ? { preset: expensePreset } : null);

  const saveBudget = () => {
    onBudgetChange(Number(budgetDraft || 0));
    setEditingBudget(false);
  };

  const saveEstimate = () => {
    onPlannedCostsChange(applyEstimatedTripTotal(plannedCosts, Number(estimateDraft || 0)));
    setEditingEstimate(false);
  };

  const saveExpense = (expense) => {
    if (modalState?.expense) onEditExpense(modalState.expense.id, expense);
    else onAddExpense(expense);
    setModalState(null);
    onPresetConsumed();
  };

  const closeExpenseModal = () => {
    setModalState(null);
    onPresetConsumed();
  };

  return (
    <section className="space-y-5">
      <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div>
            <p className="text-xs font-bold text-blue-600 uppercase">Trip budget</p>
            <h2 className="text-4xl font-bold text-gray-900 mt-1">{currency(budget)}</h2>
            <p className="text-sm text-gray-500 mt-2">Estimated trip cost is tracked separately from actual money spent.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setEditingBudget(true)} className="rounded-full border border-gray-200 px-4 py-3 text-sm font-semibold hover:bg-gray-50 flex items-center gap-2"><Edit3 size={16} /> Edit budget</button>
            <button type="button" onClick={() => setModalState({})} className="rounded-full bg-[#0055FF] text-white px-5 py-3 text-sm font-semibold hover:bg-blue-700 flex items-center gap-2"><Plus size={16} /> Add expense</button>
          </div>
        </div>

        {editingBudget && (
          <div className="mt-5 rounded-2xl bg-[#f5f6f8] p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
            <label className="flex-1">
              <span className="block text-[10px] uppercase font-bold text-gray-500 mb-1">New budget</span>
              <input type="number" min="0" value={budgetDraft} onChange={(event) => setBudgetDraft(event.target.value)} className="w-full bg-white rounded-full px-4 py-3 outline-none font-bold" />
            </label>
            <button type="button" onClick={saveBudget} className="rounded-full bg-black text-white px-5 py-3 font-semibold">Save</button>
          </div>
        )}

        <div className="grid md:grid-cols-4 gap-3 mt-6">
          <div className="rounded-2xl bg-blue-50 p-4">
            <p className="text-[11px] uppercase font-bold text-blue-900">Estimated trip cost</p>
            <p className="text-2xl font-bold text-blue-700 mt-1">{currency(estimated)}</p>
            <p className="text-[11px] text-blue-900/70 font-semibold mt-1">Auto-estimated from city, dates, travellers, and mode</p>
            <button
              type="button"
              onClick={() => {
                setEstimateDraft(String(estimated));
                setEditingEstimate(true);
              }}
              className="text-[11px] text-blue-700 font-bold mt-2"
            >
              Edit estimate
            </button>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4">
            <p className="text-[11px] uppercase font-bold text-amber-900">Actually spent</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{currency(actualSpent)}</p>
          </div>
          <div className="rounded-2xl bg-green-50 p-4">
            <p className="text-[11px] uppercase font-bold text-green-900">Remaining</p>
            <p className="text-2xl font-bold text-green-700 mt-1">{currency(remaining)}</p>
          </div>
          <div className="rounded-2xl bg-gray-50 p-4">
            <p className="text-[11px] uppercase font-bold text-gray-500">Suggested daily budget</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{currency(dailyBudget)}</p>
            <p className="text-[11px] text-gray-500 font-semibold">{remainingDays} days remaining</p>
          </div>
        </div>

        {editingEstimate && (
          <div className="mt-5 rounded-2xl bg-blue-50 border border-blue-100 p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
            <label className="flex-1">
              <span className="block text-[10px] uppercase font-bold text-blue-900 mb-1">New estimated trip cost</span>
              <input type="number" min="0" value={estimateDraft} onChange={(event) => setEstimateDraft(event.target.value)} className="w-full bg-white rounded-full px-4 py-3 outline-none font-bold" />
            </label>
            <button type="button" onClick={saveEstimate} className="rounded-full bg-black text-white px-5 py-3 font-semibold">Save estimate</button>
          </div>
        )}

        <div className="mt-6">
          <div className="flex justify-between text-sm font-bold text-gray-700 mb-2">
            <span>{usedPercent}% used</span>
            <span>{state.label}</span>
          </div>
          <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${state.tone === 'over' ? 'bg-red-500' : state.tone === 'watch' || state.tone === 'full' ? 'bg-amber-500' : 'bg-[#0055FF]'}`} style={{ width: `${cappedPercent}%` }} />
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-5">
        <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent spending</h2>
          <div className="space-y-3">
            {expenses.length === 0 && <p className="text-sm text-gray-500">No expenses recorded yet. Add the first confirmed spend to start tracking actual money.</p>}
            {expenses.map((expense) => {
              const category = expenseCategories.find((item) => item.id === expense.category);
              return (
                <div key={expense.id} className="flex items-center gap-3 rounded-2xl bg-[#f5f6f8] p-4">
                  <div className="w-10 h-10 rounded-full bg-white text-blue-600 flex items-center justify-center shrink-0"><IndianRupee size={17} /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 truncate">{category?.label || 'Miscellaneous'}</p>
                    <p className="text-sm text-gray-500 truncate">{expense.description || 'Expense'} · {formatDateShort(expense.date)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{currency(expense.amount)}</p>
                    <div className="flex justify-end gap-1 mt-1">
                      <button type="button" onClick={() => setModalState({ expense })} className="text-xs font-bold text-blue-600">Edit</button>
                      <button type="button" onClick={() => onDeleteExpense(expense.id)} className="text-xs font-bold text-red-600 flex items-center gap-1"><Trash2 size={12} /> Delete</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-1">Where your money went</h2>
          <p className="text-sm text-gray-500 mb-4">Edit estimated amounts here. Actual spending updates only from expenses.</p>
          <div className="space-y-4">
            {expenseCategories.slice(0, 8).map((category) => {
              const actual = categoryTotals[category.id] || 0;
              const planned = plannedCosts[category.id] || 0;
              const percent = planned ? Math.min(100, Math.round((actual / planned) * 100)) : 0;
              return (
                <div key={category.id}>
                  <div className="flex justify-between text-sm font-bold text-gray-700 mb-1">
                    <span>{category.label}</span>
                    <span>{currency(planned)}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#0055FF] rounded-full" style={{ width: `${percent}%` }} />
                  </div>
                  <div className="mt-2 grid grid-cols-[1fr_auto] gap-2 items-center">
                    <label className="rounded-full bg-[#f5f6f8] px-3 py-2">
                      <span className="sr-only">Estimated {category.label}</span>
                      <input
                        type="number"
                        min="0"
                        value={planned}
                        onChange={(event) => onPlannedCostChange(category.id, Number(event.target.value || 0))}
                        className="w-full bg-transparent outline-none text-xs font-bold text-gray-700"
                      />
                    </label>
                    <p className="text-[11px] text-gray-500 font-semibold">Actual {currency(actual)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {activeModal && <ExpenseModal key={activeModal.expense?.id || JSON.stringify(activeModal.preset) || 'new'} expense={activeModal.expense} preset={activeModal.preset} onClose={closeExpenseModal} onSave={saveExpense} />}
    </section>
  );
};

export default BudgetPanel;
